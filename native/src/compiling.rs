//! The zomes are compiled before anyone needs them (ADR 0193). Holochain compiles each one on its
//! first call and keeps the result, so on a new phone, and after an update, the first project you
//! opened waited for the largest one (3.6 of 3.8 s on a fast computer). This starts with the app:
//! on a new phone that is while the person picks a name and writes their words down.

use std::sync::atomic::Ordering;
use std::time::{Duration, Instant};

use anyhow::{anyhow, Context};
use holochain::prelude::DnaWasm;
use holochain_types::prelude::{AppBundle, DnaBundle, DnaModifiersOpt};
use tauri::AppHandle;
use tauri_plugin_hc::HolochainExt;

use crate::opening::{half_made, OPENING};
use crate::HAPP;

const LOOK_AGAIN: Duration = Duration::from_millis(500);

/// The networks in the order a new person needs them.
const ROLES: [&str; 3] = ["directory", "project", "conversation"];

/// What someone needs first: every network's rules when the account opens, then these, for signing up,
/// the first feed (your spaces need `project` and, for your chats, `discussion`; so do photos)
/// and reading a first project. The rest follows in the bundle's own order.
const FIRST: [&str; 8] = [
    "health",
    "identity",
    "project",
    "discussion",
    "governance",
    "assets",
    "relays",
    "notices",
];

/// Lower is sooner.
fn turn(zome: &str, integrity: bool) -> usize {
    if integrity {
        return 0;
    }
    let place = FIRST.iter().position(|first| *first == zome);
    1 + place.unwrap_or(FIRST.len())
}

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        // Without it each zome is compiled when it is first called.
        if let Err(e) = Box::pin(all(&app)).await {
            log::warn!("zomes not compiled ahead: {e:#}");
        }
    });
}

/// One at a time and behind everything else, so the phone stays usable. A zome that is needed before
/// its turn is compiled right then, and one whose turn it is gets finished first. While an account is being opened this rests: that needs the whole phone.
async fn all(app: &AppHandle) -> anyhow::Result<()> {
    let started = Instant::now();
    let runtime = app.holochain()?.try_runtime()?;
    let mut compiled = 0;
    for zome in bundled().await? {
        while opening(app) {
            tokio::time::sleep(LOOK_AGAIN).await;
        }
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

/// From "Create account" until the page has shown the account.
fn opening(app: &AppHandle) -> bool {
    OPENING.load(Ordering::SeqCst) || matches!(half_made(app), Ok(Some(_)))
}

/// Every zome in the app, in the order they are needed; one in several networks comes once per
/// network, and is found compiled the next time.
pub async fn bundled() -> anyhow::Result<Vec<DnaWasm>> {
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
        let rules = def.integrity_zomes.iter().map(|(name, _)| (name, true));
        let code = def.coordinator_zomes.iter().map(|(name, _)| (name, false));
        for (name, integrity) in rules.chain(code) {
            let turn = turn(&name.0, integrity);
            zomes.push((turn, file.get_wasm_for_zome(name)?.clone()));
        }
    }
    zomes.sort_by_key(|(turn, _)| *turn); // stable: the bundle's order within a turn
    Ok(zomes.into_iter().map(|(_, code)| code).collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn every_zome_of_the_app_is_found() {
        assert!(bundled().await.expect("the app's zomes").len() >= 20);
    }

    #[test]
    fn signing_up_comes_before_a_project_and_both_before_the_rest() {
        let mut zomes = [
            ("messages", false),
            ("governance", false),
            ("discussion", false),
            ("identity", false),
        ];
        zomes.sort_by_key(|(name, integrity)| turn(name, *integrity));
        assert_eq!(
            zomes.map(|z| z.0),
            ["identity", "discussion", "governance", "messages"]
        );
        assert!(turn("messages_integrity", true) < turn("health", false));
    }
}
