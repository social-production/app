//! The seed as a push relay (ADR 0150). Its archivist agent, the DNA's founding key, is the
//! network's first approved relay: it turns on the relay grants, applies once, and hears
//! devices registering and sealed notices for its people as signals of its directory cell.

use std::path::Path;

use holochain::prelude::*;
use holochain_types::signal::Signal;
use serde::{Deserialize, Serialize};
use tokio::sync::broadcast::{error::RecvError, Receiver};

use super::archivist::provisioned;
use super::Node;

/// Setting up as a relay and saying what it does both write to the archivist's directory chain, and
/// two writes at once make one fail (`HeadMoved`): one after the other.
static WRITES: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

#[derive(Serialize, Debug)]
struct PushRelay {
    name: String,
    area: String,
}

#[derive(Deserialize, Debug)]
struct RelayView {
    agent: AgentPubKey,
}

impl Node {
    /// Make the archivist a relay (grants, and its application once) and return its signals.
    pub async fn relay_signals(
        &self,
        happ: &Path,
        name: &str,
        area: &str,
    ) -> anyhow::Result<Receiver<Signal>> {
        let app = self.archivist_app(happ).await?;
        let me = app.agent_pub_key.clone();
        let cell = provisioned(&app, "directory")?;
        let _one = WRITES.lock().await;
        let _: bool = self
            .call(&me, cell.clone(), "relays", "enable_relay", ())
            .await?;
        let _: bool = self
            .call(&me, cell.clone(), "notices", "enable_notices", ())
            .await?;
        let listed: Vec<RelayView> = self
            .call(&me, cell.clone(), "relays", "list_relays", ())
            .await?;
        if !listed.iter().any(|r| r.agent == me) {
            let relay = PushRelay {
                name: name.into(),
                area: area.into(),
            };
            let _: ActionHash = self.call(&me, cell, "relays", "apply_relay", relay).await?;
            tracing::info!("applied as a push relay");
        }
        Ok(self.app_signals(&app.installed_app_id))
    }

    async fn announce_relay(&self, happ: &Path, note: &::call_relay::Note) -> anyhow::Result<()> {
        let app = self.archivist_app(happ).await?;
        let cell = provisioned(&app, "directory")?;
        let note = serde_json::to_string(note)?;
        let _one = WRITES.lock().await;
        let _: ActionHash = self
            .call(&app.agent_pub_key, cell, "health", "announce_relay", note)
            .await?;
        Ok(())
    }
}

/// Say once a day what this relay does (ADR 0209), for the list where members vote. It wakes phones
/// always, and passes calls on if `calls`; phones ask for that over the web, so it names no address.
pub async fn tell_jobs(node: Node, happ: std::path::PathBuf, calls: bool) {
    let note = ::call_relay::Note {
        wakes: true,
        calls,
        ..::call_relay::Note::default()
    };
    loop {
        let wait = match Box::pin(node.announce_relay(&happ, &note)).await {
            Ok(()) => std::time::Duration::from_hours(24),
            Err(e) => {
                tracing::warn!(error = %e, "what this relay does is not announced");
                std::time::Duration::from_mins(5)
            }
        };
        tokio::time::sleep(wait).await;
    }
}

/// Hear the relay's signals for as long as the node runs, passing each to `relay`.
pub async fn relay_loop(
    node: Node,
    happ: std::path::PathBuf,
    relay: std::sync::Arc<push::relay::Relay>,
) {
    let name = std::env::var("RELAY_NAME").unwrap_or_else(|_| "Social Production seed".into());
    let area = std::env::var("RELAY_AREA").unwrap_or_else(|_| "Worldwide".into());
    loop {
        let mut signals = match Box::pin(node.relay_signals(&happ, &name, &area)).await {
            Ok(signals) => signals,
            Err(e) => {
                tracing::warn!(error = %e, "push relay not ready");
                tokio::time::sleep(std::time::Duration::from_secs(30)).await;
                continue;
            }
        };
        loop {
            match signals.recv().await {
                Ok(Signal::App { signal, .. }) => {
                    let Ok(heard) = signal.into_inner().decode::<push::relay::Heard>() else {
                        continue;
                    };
                    if let Err(e) = relay.hear(heard, unix_now()).await {
                        tracing::warn!(error = %e, "push relay");
                    }
                }
                Ok(_) => {}
                Err(RecvError::Lagged(missed)) => tracing::warn!(missed, "relay signals lagged"),
                Err(RecvError::Closed) => break,
            }
        }
        tokio::time::sleep(std::time::Duration::from_secs(5)).await;
    }
}

fn unix_now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}

/// The relay's phone keys from the environment (docs/DEPLOYMENT.md). Without them the relay
/// still wakes browsers and `UnifiedPush` phones.
#[must_use]
pub fn relay_keys() -> (
    Option<push::relay::FcmAccount>,
    Option<push::relay::ApnsKey>,
) {
    let fcm = std::env::var("RELAY_FCM_ACCOUNT").ok().and_then(|json| {
        serde_json::from_str(&json)
            .inspect_err(|e| tracing::warn!(error = %e, "RELAY_FCM_ACCOUNT"))
            .ok()
    });
    let apns = match (
        std::env::var("RELAY_APNS_KEY"),
        std::env::var("RELAY_APNS_KEY_ID"),
        std::env::var("RELAY_APNS_TEAM_ID"),
        std::env::var("RELAY_APNS_TOPIC"),
    ) {
        (Ok(key_pem), Ok(key_id), Ok(team_id), Ok(topic)) => Some(push::relay::ApnsKey {
            key_pem,
            key_id,
            team_id,
            topic,
            sandbox: std::env::var("RELAY_APNS_SANDBOX").is_ok_and(|v| v == "1"),
        }),
        _ => None,
    };
    (fcm, apns)
}
