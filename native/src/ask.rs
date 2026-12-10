//! A light device (a phone, or a desktop set to light) asks desktops for the feed (ADR 0124,
//! SEEDLESS B3): up to three announced index nodes at once, through the person's own directory
//! cell, and the first useful answer wins. With none in 4 s, or nothing at all in 8 s (finding
//! desktops is a network read that can take a minute while the node joins), it refuses with
//! 503, and the UI asks the gateways (`holo/feed.ts`). A signed-out device has no cell to ask
//! from.

use std::time::Duration;

use anyhow::anyhow;
use archive::api::Refusal;
use archive::relay::{reading, Answer, Ask, AskInput, Heard, Relay};
use archive::Calls;
use holochain::prelude::{AgentPubKey, CellId, Signal};
use tauri::AppHandle;
use tauri_plugin_hc::HolochainExt;
use tokio::sync::broadcast::error::RecvError;
use tokio::sync::Mutex;
use tokio::time::Instant;

use crate::archivist::{provisioned, OnDevice};
use crate::migrating::app_id;

const WAIT: Duration = Duration::from_secs(4);
/// The whole ask, finding desktops included.
const LIMIT: Duration = Duration::from_secs(8);
const ASK_AT_ONCE: usize = 3;

/// The index's answer to `/index/<route>?<query>` from a desktop.
pub async fn ask_desktops(
    app: &AppHandle,
    route: &str,
    query: String,
) -> Result<serde_json::Value, Refusal> {
    let Ok(asked) = tokio::time::timeout(LIMIT, Box::pin(ask(app, route, query))).await else {
        log::info!("no desktop answered {route} in {LIMIT:?}");
        return Err(Refusal::new(Refusal::UNAVAILABLE, "no_desktop_answered"));
    };
    match asked {
        Ok(Some(answer)) => reading(&answer),
        Ok(None) => Err(Refusal::new(Refusal::UNAVAILABLE, "no_desktop_answered")),
        Err(e) => {
            log::info!("no desktop to ask: {e:#}");
            Err(Refusal::new(Refusal::UNAVAILABLE, "index_off"))
        }
    }
}

/// The person's own agent and directory cell on this device.
pub(crate) async fn person(app: &AppHandle) -> anyhow::Result<(OnDevice, CellId)> {
    let runtime = app.holochain()?.try_runtime()?;
    let id = app_id().await?;
    let info = runtime
        .list_apps()
        .await?
        .into_iter()
        .find(|a| a.installed_app_id == id)
        .ok_or_else(|| anyhow!("no account on this device"))?;
    let directory = provisioned(&info, "directory")?;
    let person = OnDevice {
        runtime,
        app_id: id,
        agent: info.agent_pub_key.clone(),
    };
    Ok((person, directory))
}

/// The relay's grant on the person's directory cell, written once. The UI asks several routes
/// at once: one write at a time, or the others lose the race for the chain head ("the source
/// chain head has moved") and refuse.
async fn enable(person: &OnDevice, directory: &CellId) -> anyhow::Result<()> {
    static ENABLED: Mutex<bool> = Mutex::const_new(false);
    let mut enabled = ENABLED.lock().await;
    if !*enabled {
        let _: bool = person
            .call(directory, "index_relay", "enable_relay", ())
            .await?;
        *enabled = true;
    }
    Ok(())
}

async fn ask(app: &AppHandle, route: &str, query: String) -> anyhow::Result<Option<Answer>> {
    let (person, directory) = Box::pin(person(app)).await?;
    Box::pin(enable(&person, &directory)).await?;
    let nodes: Vec<AgentPubKey> = person
        .call(&directory, "health", "list_index_nodes", ())
        .await?;
    let to: Vec<AgentPubKey> = nodes
        .into_iter()
        .filter(|a| *a != person.agent)
        .take(ASK_AT_ONCE)
        .collect();
    if to.is_empty() {
        return Ok(None);
    }
    let mut signals = person
        .runtime
        .subscribe_to_app_signals(person.app_id.clone())
        .await?;
    let id: u64 = rand::random();
    let input = AskInput {
        to,
        ask: Ask {
            id,
            route: route.to_string(),
            query,
        },
    };
    let _: usize = person.call(&directory, "index_relay", "ask", input).await?;
    let deadline = Instant::now() + WAIT;
    // A desktop still filling its index refuses with 5xx: keep waiting for another.
    let mut fallback = None;
    while let Some(left) = deadline.checked_duration_since(Instant::now()) {
        let Ok(heard) = tokio::time::timeout(left, signals.recv()).await else {
            break;
        };
        let signal = match heard {
            Ok(Signal::App { signal, .. }) => signal,
            Ok(_) | Err(RecvError::Lagged(_)) => continue,
            Err(RecvError::Closed) => break,
        };
        if let Ok(Heard {
            from,
            relay: Relay::Answer(answer),
        }) = signal.into_inner().decode::<Heard>()
        {
            if answer.id != id {
                continue;
            }
            if answer.status < 500 {
                log::info!("{route}: {} from desktop {from}", answer.status);
                return Ok(Some(answer));
            }
            fallback = Some(answer);
        }
    }
    Ok(fallback)
}
