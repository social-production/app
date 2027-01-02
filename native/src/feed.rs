//! The feed index on this desktop (SEEDLESS B2, ADR 0123): the archivist's rounds over its
//! own copy of the commons, and `feed_index`, which answers the gateway's `/index/*` routes
//! (`archive::api`), so the feed, search, channels and the map work with no gateway.

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::OnceLock;
use std::time::Duration;

use archive::api::Refusal;
use archive::{PeopleIndex, ProjectIndex};
use tauri::{AppHandle, Manager};
use tauri_plugin_hc::HolochainExt;

/// As often as the gateway's rounds.
const EVERY: Duration = Duration::from_secs(15);
/// After this many rounds an empty index is an empty network, not one still syncing.
const PATIENCE: u64 = 8;

#[derive(Default)]
pub struct Indexes {
    pub projects: ProjectIndex,
    pub people: PeopleIndex,
    pub ready: AtomicBool,
}

static INDEXES: OnceLock<Indexes> = OnceLock::new();

/// Keep the index fresh in the background, once the conductor is ready.
pub fn start(handle: AppHandle) {
    static STARTED: AtomicBool = AtomicBool::new(false);
    if STARTED.swap(true, Ordering::Relaxed) {
        return;
    }
    let indexes = INDEXES.get_or_init(Indexes::default);
    tauri::async_runtime::spawn(async move {
        let mut last = usize::MAX;
        for round in 0_u64.. {
            match Box::pin(one_round(&handle, indexes, round)).await {
                Ok(count) => {
                    if count != last {
                        log::info!("feed index: {count} spaces");
                        last = count;
                    }
                    if count > 0 || round >= PATIENCE {
                        indexes.ready.store(true, Ordering::Relaxed);
                    }
                }
                Err(e) => log::warn!("feed index round failed: {e:#}"),
            }
            tokio::time::sleep(EVERY).await;
        }
    });
}

async fn one_round(
    handle: &AppHandle,
    indexes: &'static Indexes,
    round: u64,
) -> anyhow::Result<usize> {
    static SERVING: AtomicBool = AtomicBool::new(false);
    let runtime = handle.holochain()?.try_runtime()?;
    let (calls, cells) = Box::pin(crate::archivist::open(&runtime)).await?;
    if !SERVING.swap(true, Ordering::Relaxed) {
        crate::relay::serve(calls.clone(), cells.directory.clone(), indexes);
        #[cfg(desktop)]
        if let Ok(dir) = handle.path().app_data_dir() {
            crate::push_relay::serve(
                calls.clone(),
                cells.directory.clone(),
                dir.join("holochain"),
            );
        }
    }
    let count = Box::pin(archive::archive_round(
        &calls,
        &cells,
        &indexes.projects,
        round,
    ))
    .await?;
    // People change less often than project counts: everybody every fourth round (a minute), in
    // between only who is new.
    if round.is_multiple_of(4) {
        Box::pin(archive::people_round(
            &calls,
            &cells.directory,
            &indexes.people,
        ))
        .await?;
        // The Network page's numbers; this desktop says what it is once an hour (ADR 0132).
        let dir = handle
            .path()
            .app_data_dir()
            .ok()
            .map(|d| d.join("holochain"));
        let announce = if round.is_multiple_of(240) {
            Some(crate::nodes::dnas(&runtime).await)
        } else {
            None
        };
        if let Err(e) = Box::pin(crate::nodes::round(
            &calls,
            &cells.directory,
            &indexes.people,
            dir,
            announce,
        ))
        .await
        {
            log::warn!("network round failed: {e:#}");
        }
    } else {
        Box::pin(archive::newcomers_round(
            &calls,
            &cells.directory,
            &indexes.people,
        ))
        .await?;
    }
    Ok(count)
}

/// `route` is the gateway's `/index/<route>` (`projects`, `people`, `scopes`, `paused`,
/// `map-markers`, `region`, `links`); `query` holds its parameters. A device that runs no index asks
/// desktops that do (`ask.rs`, ADR 0124). Refuses with 503 while there is no answer here yet,
/// so the UI asks a gateway instead.
#[tauri::command]
pub async fn feed_index(
    app: AppHandle,
    route: String,
    query: HashMap<String, String>,
) -> Result<serde_json::Value, Refusal> {
    let query = serde_urlencoded::to_string(&query)
        .map_err(|e| Refusal::new(Refusal::BAD_REQUEST, e.to_string()))?;
    let Some(indexes) = INDEXES.get() else {
        return Box::pin(crate::ask::ask_desktops(&app, &route, query)).await;
    };
    if !indexes.ready.load(Ordering::Relaxed) {
        return Err(Refusal::new(Refusal::UNAVAILABLE, "index_not_ready"));
    }
    archive::api::answer(&indexes.projects, &indexes.people, &route, &query).await
}
