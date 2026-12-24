//! The desktop's half of ADR 0131: carrying the person's account across an update that changes
//! the network. The person's app id names its integrity version, like the gateway's. On the
//! first start of a new version the app is installed again for the same agent, and every start
//! moves the records still on older versions (`archive::migrate_cell`), creating the same
//! clones. An old app is disabled once nothing of it waits, and removed 30 days after the new
//! one was installed. Apps from before ADR 0175 are not carried.

use anyhow::anyhow;
use archive::{
    carry_cell, everyone, invite_again, joined_with, members_only, migrate_cell, rejoins_with,
    CellReport, Moving, Unmoved,
};
use holochain::conductor::api::{AppInfo, AppRequest, AppResponse, CellInfo};
use holochain::prelude::*;
use holochain_types::app::{AppStatus, CreateCloneCellPayload};
use tauri_plugin_hc::Runtime;

use crate::account::installing;
use crate::archivist::{provisioned, OnDevice};

const PREFIX: &str = "social-production-d-";
/// Apps from before each device had a key of its own (ADR 0175): test data, which stays behind.
const LEGACY: &str = "social-production";
const DAY_MICROS: i64 = 24 * 60 * 60 * 1_000_000;
const KEEP_OLD_MICROS: i64 = 30 * DAY_MICROS;
/// Times one start goes over what waits: a project's listing waits for the project.
const ROUNDS: usize = 3;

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

/// Remove the person's apps of other versions: signing out leaves nothing to carry over.
pub async fn remove_older(runtime: &Runtime) -> anyhow::Result<()> {
    let apps = runtime.list_apps().await?;
    for app in older(&apps, &app_id().await?) {
        runtime.uninstall_app(app.installed_app_id.clone()).await?;
    }
    Ok(())
}

/// No app of this version yet: install it for the device key of the newest older one, with the
/// pass it has there, or the device would be a person of its own (ADR 0175). No restore: a new
/// network has no history to wait for. Apps from before ADR 0175 are removed.
pub async fn carry_over(runtime: &Runtime) -> anyhow::Result<Option<AppInfo>> {
    // Reading the pass may take a while, and the page asks again on a reload.
    static ONE: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
    let _one = ONE.lock().await;
    let id = app_id().await?;
    let apps = runtime.list_apps().await?;
    if let Some(app) = apps.iter().find(|a| a.installed_app_id == id) {
        return Ok(Some(app.clone()));
    }
    let legacy = |app: &&AppInfo| {
        app.installed_app_id.starts_with(LEGACY) && !app.installed_app_id.starts_with(PREFIX)
    };
    for app in apps.iter().filter(legacy) {
        runtime.uninstall_app(app.installed_app_id.clone()).await?;
    }
    let Some(from) = older(&apps, &id).into_iter().next() else {
        return Ok(None);
    };
    if !matches!(from.status, AppStatus::Enabled) {
        runtime.enable_app(from.installed_app_id.clone()).await?;
    }
    let pass = Box::pin(joined_with(
        &on_device(runtime, from),
        &provisioned(from, "directory")?,
    ))
    .await?;
    let payload = installing(id.clone(), from.agent_pub_key.clone(), pass);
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
        for round in 0..ROUNDS {
            if round > 0 {
                // A project's listing waits for the project, which moves in another network.
                tokio::time::sleep(std::time::Duration::from_secs(15)).await;
            }
            // As it is now: with the clones the round before made.
            let apps = runtime.list_apps().await?;
            let Some(new) = apps.into_iter().find(|a| a.installed_app_id == id) else {
                return Ok(());
            };
            let last = round + 1 == ROUNDS;
            report = Box::pin(move_app(runtime, old, new, Whose::Own { last })).await?;
            if report.waiting == 0 {
                break;
            }
        }
        log::info!("migrated {}: {report:?}", old.installed_app_id);
        if report.finished() {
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
            let from = on_device(&runtime, &old);
            // The archivist wrote nothing itself, so it starts from everyone in the directory.
            let people = match provisioned(&old, "directory") {
                Ok(directory) => everyone(&from, &directory).await,
                Err(_) => Vec::new(),
            };
            let carry = move_app(&runtime, &old, current.clone(), Whose::Everyone(people));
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

/// Whose records an app moves.
enum Whose {
    /// The person's, and everyone's in the networks only their members hold (ADR 0146). `last`:
    /// this start doesn't try again.
    Own { last: bool },
    /// Everyone's: the archivist, which wrote nothing itself, starts from these people.
    Everyone(Vec<AgentPubKey>),
}

/// Each cell of `old` into its counterpart in `new`, creating the same clones, chats and private
/// projects first (a public project's booking names a message in one).
async fn move_app(
    runtime: &Runtime,
    old: &AppInfo,
    mut new: AppInfo,
    whose: Whose,
) -> anyhow::Result<CellReport> {
    let (from, to) = (on_device(runtime, old), on_device(runtime, &new));
    let days = (Timestamp::now().as_micros() - new.installed_at.as_micros()) / DAY_MICROS;
    let (start, last) = match &whose {
        Whose::Own { last } => (&[][..], *last),
        Whose::Everyone(people) => (people.as_slice(), true),
    };
    let mut sum = CellReport::default();
    let mut moving = Moving::default();
    let mut cells: Vec<(&String, &CellInfo)> = Vec::new();
    for (role, of_role) in &old.cell_info {
        cells.extend(of_role.iter().map(|cell| (role, cell)));
    }
    cells.sort_by_key(|(_, cell)| !matches!(cell, CellInfo::Cloned(_)));
    for (role, cell) in cells {
        let (a, b, seed) = match cell {
            CellInfo::Provisioned(c) => (
                c.cell_id.clone(),
                provisioned(&new, role)?,
                c.dna_modifiers.network_seed.clone(),
            ),
            CellInfo::Cloned(c) => {
                match Box::pin(same_clone(&from, &mut new, role, c)).await {
                    Ok(b) => (c.cell_id.clone(), b, c.dna_modifiers.network_seed.clone()),
                    // One chat that can't move yet doesn't hold up the rest.
                    Err(e) => {
                        log::warn!("{}: {e:#}", old.installed_app_id);
                        sum.waiting += 1;
                        continue;
                    }
                }
            }
            CellInfo::Stem(_) => continue,
        };
        moving.unmoved = Unmoved::now(role, days, last);
        moving.private = members_only(role, &seed);
        sum.add(&Box::pin(migrate_cell(&from, &a, &to, &b, &mut moving)).await?);
        // Then everyone else's records here (ADR 0146); what they moved themselves is
        // skipped, and none of it holds up finishing one's own.
        if moving.private || matches!(whose, Whose::Everyone(_)) {
            if let Err(e) = Box::pin(carry_cell(&from, &a, &to, &b, start, &mut moving)).await {
                log::warn!("carrying others' records: {e}");
            }
        }
        if role == "conversation" && matches!(cell, CellInfo::Cloned(_)) {
            let inbox = provisioned(&new, role)?;
            Box::pin(invite_again(&to, &inbox, &b, &moving)).await?;
        }
    }
    Ok(sum)
}

fn on_device(runtime: &Runtime, app: &AppInfo) -> OnDevice {
    OnDevice {
        runtime: runtime.clone(),
        app_id: app.installed_app_id.clone(),
        agent: app.agent_pub_key.clone(),
    }
}

/// The new app's clone with the old clone's seed and properties, joined with the same proof;
/// created when missing.
async fn same_clone(
    from: &OnDevice,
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
    let proof = rejoins_with(from, role, &old.cell_id).await?;
    // The conductor stored the clone's properties as msgpack of the YAML value.
    let properties = YamlProperties::try_from(old.dna_modifiers.properties.clone())
        .map_err(|e| anyhow!("clone properties: {e:?}"))?;
    let payload = CreateCloneCellPayload {
        role_name: role.to_string(),
        modifiers: DnaModifiersOpt::none()
            .with_network_seed(old.dna_modifiers.network_seed.clone())
            .with_properties(properties),
        membrane_proof: proof,
        name: Some(old.name.clone()),
    };
    let request = AppRequest::CreateCloneCell(Box::new(payload));
    let answer = from
        .runtime
        .handle_app_request(new.installed_app_id.clone(), request);
    let answer = Box::pin(answer);
    let AppResponse::CloneCellCreated(clone) = answer.await? else {
        return Err(anyhow!("clone {role}: unexpected answer"));
    };
    new.cell_info
        .entry(role.to_string())
        .or_default()
        .push(CellInfo::Cloned(clone.clone()));
    Ok(clone.cell_id)
}
