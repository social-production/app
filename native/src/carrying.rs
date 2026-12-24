//! Everything public, carried across an integrity change by this desktop's archivist for people who
//! never come back (ADR 0146). The person's own account moves in `migrating.rs`.

use archive::everyone;
use holochain::conductor::api::AppInfo;
use holochain::prelude::*;
use tauri_plugin_hc::Runtime;

use crate::archivist::provisioned;
use crate::migrating::{move_app, on_device, Whose, KEEP_OLD_MICROS};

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
