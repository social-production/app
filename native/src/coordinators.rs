//! Coordinator-only releases reach the apps this desktop installed earlier (ADR 0127, after
//! the gateway's ADR 0063). An app keeps the coordinators it was installed with: the
//! archivist's id changes only with integrity, and the person's app is installed once, so a
//! new coordinator zome (B3's `index_relay`) never arrived. Once per run, each of the app's
//! cells gets the bundled coordinators; the conductor stores them with the cell.

use std::collections::{BTreeMap, HashSet};
use std::sync::{Mutex, OnceLock};

use anyhow::{anyhow, Context};
use holochain::conductor::api::{AppInfo, CellInfo};
use holochain_types::app::{CoordinatorSource, UpdateCoordinatorsPayload};
use holochain_types::prelude::{
    AppBundle, CoordinatorBundle, CoordinatorManifest, DnaBundle, DnaManifest, ZomeManifest,
};
use mr_bundle::Bundle;
use tauri_plugin_hc::Runtime;

use crate::HAPP;

/// Give `app`'s cells the bundled coordinators, the first time this run sees the app with
/// this agent. A cell that refuses is logged and skipped (the next start tries again).
pub async fn refresh(runtime: &Runtime, app: &AppInfo) -> anyhow::Result<()> {
    static DONE: Mutex<Option<HashSet<String>>> = Mutex::new(None);
    let id = app.installed_app_id.clone();
    let key = format!("{id} {}", app.agent_pub_key);
    if !DONE
        .lock()
        .map_err(|_| anyhow!("coordinator lock"))?
        .get_or_insert_default()
        .insert(key)
    {
        return Ok(());
    }
    let bundled = bundled()?;
    let mut updated = 0;
    for (role, cells) in &app.cell_info {
        let Some(bundle) = bundled.get(role.as_str()) else {
            continue;
        };
        for cell in cells {
            let cell_id = match cell {
                CellInfo::Provisioned(c) => c.cell_id.clone(),
                CellInfo::Cloned(c) => c.cell_id.clone(),
                CellInfo::Stem(_) => continue,
            };
            let payload = UpdateCoordinatorsPayload {
                cell_id,
                source: CoordinatorSource::Bundle(Box::new(bundle.clone())),
            };
            match runtime.update_coordinators(payload).await {
                Ok(()) => updated += 1,
                Err(e) => log::warn!("{id} {role}: coordinators not updated: {e}"),
            }
        }
    }
    log::info!("{id}: coordinators refreshed in {updated} cells");
    Ok(())
}

/// Role name → that role's coordinator zomes in the bundled hApp (as the gateway's
/// `node/bundle.rs`).
fn bundled() -> anyhow::Result<&'static BTreeMap<String, CoordinatorBundle>> {
    static BUNDLED: OnceLock<BTreeMap<String, CoordinatorBundle>> = OnceLock::new();
    if let Some(b) = BUNDLED.get() {
        return Ok(b);
    }
    let app = AppBundle::unpack(HAPP).context("unpack hApp")?;
    let mut coordinators = BTreeMap::new();
    for role in app.manifest().app_roles() {
        let path = role
            .dna
            .path
            .clone()
            .ok_or_else(|| anyhow!("role {} has no DNA", role.name))?;
        let bytes = app
            .get_resource(&path)
            .ok_or_else(|| anyhow!("missing DNA {path}"))?;
        let dna: DnaBundle = Bundle::unpack(bytes.as_ref())?.into();
        let DnaManifest::V0(manifest) = &dna.manifest().0;
        let zomes = manifest.coordinator.zomes.clone();
        let ids: Vec<String> = zomes.iter().map(ZomeManifest::resource_id).collect();
        let resources = dna
            .get_all_resources()
            .into_iter()
            .filter(|(id, _)| ids.contains(id))
            .map(|(id, bytes)| (id.clone(), bytes.clone()));
        let bundle: CoordinatorBundle =
            Bundle::new(CoordinatorManifest { zomes }, resources)?.into();
        coordinators.insert(role.name.clone(), bundle);
    }
    Ok(BUNDLED.get_or_init(|| coordinators))
}
