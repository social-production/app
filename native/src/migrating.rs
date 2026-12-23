//! The desktop's half of ADR 0131: carrying the person's account across an update that changes
//! the network. The person's app id names its integrity version, like the gateway's. On the
//! first start of a new version the app is installed again for the same agent, and every start
//! moves the records still on older versions (`archive::migrate_cell`), creating the same
//! clones. An old app is disabled once nothing of it waits, and removed 30 days after the new
//! one was installed. Apps from before ADR 0175 are not carried.

use anyhow::anyhow;
use archive::{carry_cell, everyone, members_only, migrate_cell, CellReport};
use holochain::conductor::api::{AppInfo, AppRequest, AppResponse, CellInfo};
use holochain::prelude::*;
use holochain_types::app::{AppStatus, CreateCloneCellPayload, InstallAppPayload};
use holochain_types::prelude::AppBundleSource;
use tauri_plugin_hc::Runtime;

use crate::archivist::{provisioned, OnDevice};
use crate::HAPP;

const PREFIX: &str = "social-production-d-";
/// Apps from before each device had a key of its own (ADR 0175): test data, which stays behind.
const LEGACY: &str = "social-production";
const KEEP_OLD_MICROS: i64 = 30 * 24 * 60 * 60 * 1_000_000;

/// The person's app id for the bundled hApp.
pub async fn app_id() -> anyhow::Result<String> {
    Ok(format!(
        "{PREFIX}{}",
        crate::archivist::integrity_version().await?
    ))
}

/// The person's apps of other versions, newest first.
fn older<'a>(apps: &'a [AppInfo], current: &str) -> Vec<&'a AppInfo> {
    let mut old: Vec<&AppInfo> = apps
        .iter()
        .filter(|a| a.installed_app_id.starts_with(PREFIX) && a.installed_app_id != current)
        .collect();
    old.sort_by_key(|a| std::cmp::Reverse(a.installed_at));
    old
}

/// No app of this version yet: install it for the agent of the newest older one (no restore:
/// a new network has no history to wait for). Apps from before ADR 0175 are removed.
pub async fn carry_over(runtime: &Runtime, apps: &[AppInfo]) -> anyhow::Result<Option<AppInfo>> {
    let id = app_id().await?;
    let legacy = |app: &&AppInfo| {
        app.installed_app_id.starts_with(LEGACY) && !app.installed_app_id.starts_with(PREFIX)
    };
    for app in apps.iter().filter(legacy) {
        runtime.uninstall_app(app.installed_app_id.clone()).await?;
    }
    let Some(from) = older(apps, &id).into_iter().next() else {
        return Ok(None);
    };
    let payload = InstallAppPayload {
        source: AppBundleSource::Bytes(HAPP.to_vec().into()),
        agent_key: Some(from.agent_pub_key.clone()),
        installed_app_id: Some(id.clone()),
        network_seed: None,
        roles_settings: None,
        ignore_genesis_failure: false,
        restore_from_dht: false,
    };
    Box::pin(runtime.install_app(payload)).await?;
    let app = runtime.enable_app(id.clone()).await?;
    log::info!("account carried over to {id}");
    Ok(Some(app))
}

/// Move what is still on older versions, then tidy them. Safe to run on every start.
pub async fn move_records(runtime: Runtime) {
    if let Err(e) = Box::pin(move_all(&runtime)).await {
        log::warn!("migration: {e:#}");
    }
}

async fn move_all(runtime: &Runtime) -> anyhow::Result<()> {
    let id = app_id().await?;
    let apps = runtime.list_apps().await?;
    let Some(current) = apps.iter().find(|a| a.installed_app_id == id).cloned() else {
        return Ok(());
    };
    let now = Timestamp::now().as_micros();
    for old in older(&apps, &id) {
        if now - current.installed_at.as_micros() >= KEEP_OLD_MICROS {
            runtime.uninstall_app(old.installed_app_id.clone()).await?;
            continue;
        }
        if !matches!(old.status, AppStatus::Enabled) {
            continue;
        }
        let mut report = CellReport::default();
        for round in 0..3 {
            if round > 0 {
                // A project's listing waits for the project, which moves in another network.
                tokio::time::sleep(std::time::Duration::from_secs(15)).await;
            }
            report = Box::pin(move_app(runtime, old, current.clone(), members_only, &[])).await?;
            if report.waiting == 0 {
                break;
            }
        }
        log::info!("migrated {}: {report:?}", old.installed_app_id);
        if report.waiting == 0 && report.refused == 0 {
            runtime.disable_app(old.installed_app_id.clone()).await?;
        }
    }
    Ok(())
}

/// The archivist's networks (everything public this desktop keeps) carried across for everyone
/// (ADR 0146), from its previous version's app, which stays 30 days for it. Spawned when the
/// archivist opens; cheap once everyone has moved.
pub async fn carry_public(runtime: Runtime, current: AppInfo) {
    let result: anyhow::Result<()> = Box::pin(async {
        let now = Timestamp::now().as_micros();
        for old in runtime.list_apps().await? {
            let id = &old.installed_app_id;
            if !id.starts_with("archivist-") || id == &current.installed_app_id {
                continue;
            }
            // From before ADR 0175: test data, which stays behind.
            if !id.starts_with(crate::archivist::PREFIX) {
                runtime.uninstall_app(id.clone()).await?;
                continue;
            }
            if now - current.installed_at.as_micros() >= KEEP_OLD_MICROS {
                runtime.uninstall_app(id.clone()).await?;
                continue;
            }
            let from = OnDevice {
                runtime: runtime.clone(),
                app_id: id.clone(),
                agent: old.agent_pub_key.clone(),
            };
            // The archivist wrote nothing itself, so it starts from everyone in the directory.
            let people = match provisioned(&old, "directory") {
                Ok(directory) => everyone(&from, &directory).await,
                Err(_) => Vec::new(),
            };
            let carry = move_app(&runtime, &old, current.clone(), |_, _| true, &people);
            let report = Box::pin(carry).await?;
            log::info!("public records carried from {id}: {report:?}");
        }
        Ok(())
    })
    .await;
    if let Err(e) = result {
        log::warn!("carrying public records: {e:#}");
    }
}

/// Each cell of `old` into its counterpart in `new`, creating the same clones. Others' records
/// are carried too in the networks `carries` picks (role, network seed).
async fn move_app(
    runtime: &Runtime,
    old: &AppInfo,
    mut new: AppInfo,
    carries: fn(&str, &str) -> bool,
    start: &[AgentPubKey],
) -> anyhow::Result<CellReport> {
    let from = OnDevice {
        runtime: runtime.clone(),
        app_id: old.installed_app_id.clone(),
        agent: old.agent_pub_key.clone(),
    };
    let to = OnDevice {
        runtime: runtime.clone(),
        app_id: new.installed_app_id.clone(),
        agent: new.agent_pub_key.clone(),
    };
    let mut sum = CellReport::default();
    for (role, cells) in &old.cell_info {
        for cell in cells {
            let (a, b, seed) = match cell {
                CellInfo::Provisioned(c) => (
                    c.cell_id.clone(),
                    provisioned(&new, role)?,
                    c.dna_modifiers.network_seed.clone(),
                ),
                CellInfo::Cloned(c) => {
                    let b = Box::pin(same_clone(runtime, &mut new, role, c)).await?;
                    (c.cell_id.clone(), b, c.dna_modifiers.network_seed.clone())
                }
                CellInfo::Stem(_) => continue,
            };
            let r = Box::pin(migrate_cell(&from, &a, &to, &b)).await?;
            // Then everyone else's records here (ADR 0146); what they moved themselves is
            // skipped, and none of it holds up finishing one's own.
            if carries(role, &seed) {
                if let Err(e) = Box::pin(carry_cell(&from, &a, &to, &b, start)).await {
                    log::warn!("carrying others' records: {e}");
                }
            }
            sum.moved += r.moved;
            sum.already += r.already;
            sum.waiting += r.waiting;
            sum.dropped += r.dropped;
            sum.refused += r.refused;
        }
    }
    Ok(sum)
}

/// The new app's clone with the old clone's seed and properties, created when missing.
async fn same_clone(
    runtime: &Runtime,
    new: &mut AppInfo,
    role: &str,
    old: &ClonedCell,
) -> anyhow::Result<CellId> {
    let same = |c: &CellInfo| match c {
        CellInfo::Cloned(c)
            if c.dna_modifiers.network_seed == old.dna_modifiers.network_seed
                && c.dna_modifiers.properties == old.dna_modifiers.properties =>
        {
            Some(c.cell_id.clone())
        }
        _ => None,
    };
    if let Some(id) = new.cell_info.get(role).into_iter().flatten().find_map(same) {
        return Ok(id);
    }
    // The conductor stored the clone's properties as msgpack of the YAML value.
    let properties = YamlProperties::try_from(old.dna_modifiers.properties.clone())
        .map_err(|e| anyhow!("clone properties: {e:?}"))?;
    let payload = CreateCloneCellPayload {
        role_name: role.to_string(),
        modifiers: DnaModifiersOpt::none()
            .with_network_seed(old.dna_modifiers.network_seed.clone())
            .with_properties(properties),
        membrane_proof: None,
        name: Some(old.name.clone()),
    };
    let request = AppRequest::CreateCloneCell(Box::new(payload));
    let answer = Box::pin(runtime.handle_app_request(new.installed_app_id.clone(), request));
    let AppResponse::CloneCellCreated(clone) = answer.await? else {
        return Err(anyhow!("clone {role}: unexpected answer"));
    };
    new.cell_info
        .entry(role.to_string())
        .or_default()
        .push(CellInfo::Cloned(clone.clone()));
    Ok(clone.cell_id)
}
