//! The relay for calls on this desktop (ADR 0209): a TURN server that joins only the two phones of
//! one call (`services/call_relay`). It runs while the person has it on **and** members approve this
//! computer, and it says so in the directory, with its address and the key phones write their passes
//! to.

use std::net::{Ipv4Addr, SocketAddr, SocketAddrV4};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use archive::Calls;
use call_relay::{is_public_v4, serve, Keys, Note, Relay};
use holochain::prelude::{ActionHash, AgentPubKey, CellId};
use tauri::async_runtime::JoinHandle;
use tokio::net::TcpListener;

use crate::call_relaying::Settings;

/// Notes are listed for two days after the last one.
const SAY_EVERY: Duration = Duration::from_hours(24);
/// Without an answer about the vote it goes on this long, and then stops.
const TRUST: Duration = Duration::from_hours(2);

/// Whether it runs, and what went wrong, for the page (which can't wait for a look to end).
static SHOWN: Mutex<(bool, Option<String>)> = Mutex::new((false, None));

struct Running {
    port: u16,
    keys: String,
    serving: JoinHandle<()>,
}

/// Dropping it hangs up on every phone and gives the port back.
impl Drop for Running {
    fn drop(&mut self) {
        self.serving.abort();
    }
}

pub struct Host {
    running: Option<Running>,
    /// Members' last yes.
    yes: Option<Instant>,
    /// What this relay last said of itself, and when.
    said: Option<(Note, Instant)>,
}

#[derive(serde::Deserialize, Debug)]
struct Listed {
    agent: AgentPubKey,
    standing: String,
}

impl Host {
    pub const fn new() -> Self {
        Self {
            running: None,
            yes: None,
            said: None,
        }
    }

    /// It does nothing, and said so if it ever said otherwise.
    pub fn quiet(&self) -> bool {
        let silent = self
            .said
            .as_ref()
            .is_none_or(|(n, _)| *n == Note::default());
        self.running.is_none() && silent
    }

    pub fn stop(&mut self) {
        self.running = None;
        show(false, None);
    }

    /// Ask whether members still approve this computer (`me`), run or stop, and say what it does.
    pub async fn look<C: Calls>(
        &mut self,
        calls: &C,
        me: &AgentPubKey,
        directory: &CellId,
        settings: &Settings,
        wakes: bool,
    ) -> anyhow::Result<()> {
        let approved = (settings.enabled || wakes) && self.approved(calls, me, directory).await?;
        if settings.enabled && approved {
            self.run(settings).await;
        } else {
            self.stop();
        }
        let mut note = Note {
            wakes: wakes && approved,
            ..Note::default()
        };
        if let Some(running) = &self.running {
            match public_at(&settings.public_url).await {
                Ok(at) => {
                    note.calls = true;
                    note.at = Some(at);
                    note.key = Keys::from_text(&running.keys).map(|k| k.public());
                }
                Err(e) => {
                    log::warn!("call relay: {}: {e}", settings.public_url);
                    return Ok(()); // A name that can't be looked up now; what it said stands.
                }
            }
        }
        self.say(calls, directory, note).await
    }

    async fn approved<C: Calls>(
        &mut self,
        calls: &C,
        me: &AgentPubKey,
        directory: &CellId,
    ) -> anyhow::Result<bool> {
        let listed: anyhow::Result<Vec<Listed>> =
            calls.call(directory, "relays", "list_relays", ()).await;
        match listed {
            Ok(all) => {
                let yes = all
                    .iter()
                    .any(|r| r.agent == *me && matches!(r.standing.as_str(), "approved" | "grace"));
                self.yes = yes.then(Instant::now);
                Ok(yes)
            }
            Err(e) => {
                if self.yes.is_none_or(|at| at.elapsed() > TRUST) {
                    self.stop();
                }
                Err(e)
            }
        }
    }

    async fn run(&mut self, settings: &Settings) {
        let same = |r: &Running| {
            r.port == settings.port && r.keys == settings.keys && !r.serving.inner().is_finished()
        };
        if self.running.as_ref().is_some_and(same) {
            return;
        }
        self.running = None;
        let Some(keys) = Keys::from_text(&settings.keys) else {
            return show(false, Some("could not read the relay's keys".into()));
        };
        let at = (Ipv4Addr::UNSPECIFIED, settings.port);
        match TcpListener::bind(at).await {
            Ok(listener) => {
                let relay = Arc::new(Relay::at_home(keys));
                self.running = Some(Running {
                    port: settings.port,
                    keys: settings.keys.clone(),
                    serving: tauri::async_runtime::spawn(serve(relay, listener)),
                });
                log::info!("call relay: on at port {}", settings.port);
                show(true, None);
            }
            Err(e) => {
                let port = settings.port;
                show(false, Some(format!("could not open port {port}: {e}")));
            }
        }
    }

    async fn say<C: Calls>(
        &mut self,
        calls: &C,
        directory: &CellId,
        note: Note,
    ) -> anyhow::Result<()> {
        let enough = match &self.said {
            Some((said, at)) => *said == note && (at.elapsed() < SAY_EVERY || self.quiet()),
            None => note == Note::default(),
        };
        if enough {
            return Ok(());
        }
        let text = serde_json::to_string(&note)?;
        let _one = crate::push_relay_host::WRITES.lock().await;
        let _: ActionHash = calls
            .call(directory, "health", "announce_relay", text)
            .await?;
        self.said = Some((note, Instant::now()));
        Ok(())
    }
}

pub fn shown() -> (bool, Option<String>) {
    match SHOWN.lock() {
        Ok(shown) => shown.clone(),
        Err(_) => (false, None),
    }
}

fn show(running: bool, error: Option<String>) {
    if let Some(e) = &error {
        log::warn!("call relay: {e}");
    }
    if let Ok(mut shown) = SHOWN.lock() {
        *shown = (running, error);
    }
}

/// Where `url` (`http://host:port`) leads, in numbers. A name is looked up here, because the phones
/// that read the note can't tell where one leads.
pub async fn public_at(url: &str) -> Result<SocketAddrV4, String> {
    let wrong = || "Use the address other people reach, not this computer's own.".to_string();
    let url = url2::Url2::try_parse(url).map_err(|_| wrong())?;
    let (host, port) = url
        .host_str()
        .zip(url.port_or_known_default())
        .ok_or_else(wrong)?;
    let mut found = tokio::net::lookup_host((host.to_string(), port))
        .await
        .map_err(|e| e.to_string())?;
    found
        .find_map(|at| match at {
            SocketAddr::V4(v4) if is_public_v4(*v4.ip()) => Some(v4),
            _ => None,
        })
        .ok_or_else(wrong)
}

#[cfg(test)]
#[path = "call_relay_host_tests.rs"]
mod tests;
