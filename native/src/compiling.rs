//! The zomes are compiled before anyone needs them (ADR 0193). Holochain compiles each one on its
//! first call and keeps the result, so on a new phone, and after an update, the first project you
//! opened waited for the largest one (3.6 of 3.8 s on a fast computer). This starts with the app:
//! on a new phone that is while the person picks a name and writes their words down.

use std::time::Instant;

use anyhow::{anyhow, Context};
use holochain::prelude::DnaWasm;
use holochain_types::prelude::{AppBundle, DnaBundle, DnaModifiersOpt};
use tauri::AppHandle;
use tauri_plugin_hc::HolochainExt;

use crate::HAPP;

/// The networks in the order a new person needs them. Within each, the bundle's own order: signing up
/// calls every zome's `init`, so putting a project page's zomes first made signing up wait 13 s, not 5.
const ROLES: [&str; 3] = ["directory", "project", "conversation"];

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        // Without it each zome is compiled when it is first called.
        if let Err(e) = Box::pin(all(&app)).await {
            log::warn!("zomes not compiled ahead: {e:#}");
        }
    });
}

/// One at a time, each on half the cores and behind everything else, so the phone stays usable. A
/// zome that a page needs before its turn is compiled right then, on all of them.
async fn all(app: &AppHandle) -> anyhow::Result<()> {
    let started = Instant::now();
    let runtime = app.holochain()?.try_runtime()?;
    let mut compiled = 0;
    for zome in bundled().await? {
        if runtime.compile_ahead(zome).await? {
            compiled += 1;
        }
    }
    if compiled > 0 {
        let took = started.elapsed();
        log::info!("{compiled} zomes compiled ahead in {took:.1?}");
    }
    Ok(())
}

/// Every zome in the app, in the order they are needed; one in several networks comes once per
/// network, and is found compiled the next time.
async fn bundled() -> anyhow::Result<Vec<DnaWasm>> {
    let app = AppBundle::unpack(HAPP).context("unpack hApp")?;
    let mut zomes = Vec::new();
    for name in ROLES {
        let role = app
            .manifest()
            .app_roles()
            .into_iter()
            .find(|r| r.name == name);
        let path = role
            .and_then(|r| r.dna.path)
            .ok_or_else(|| anyhow!("role {name} has no DNA"))?;
        let bytes = app
            .get_resource(&path)
            .ok_or_else(|| anyhow!("missing DNA {path}"))?;
        let dna: DnaBundle = mr_bundle::Bundle::unpack(bytes.as_ref())?.into();
        let (file, _) = dna.into_dna_file(DnaModifiersOpt::none()).await?;
        let def = file.dna_def();
        let names = def.integrity_zomes.iter().map(|(name, _)| name);
        for name in names.chain(def.coordinator_zomes.iter().map(|(name, _)| name)) {
            zomes.push(file.get_wasm_for_zome(name)?.clone());
        }
    }
    Ok(zomes)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn every_zome_of_the_app_is_found() {
        assert!(bundled().await.expect("the app's zomes").len() >= 20);
    }
}
