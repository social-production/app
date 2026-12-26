//! Social Production patch (ADR 0182): somebody speaks in a network where this node doesn't know
//! them yet.
//!
//! Kitsune drops what a stranger says. Someone who just joined a private chat knows the others from
//! the bootstrap server at once, but they learn of the newcomer only when they next ask it: after
//! 10, 20, 40 s and so on, up to five minutes. With no server in the chat, nothing arrived until
//! then. So a dropped message is a reason to ask now.

use kitsune2_api::*;
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex, Weak};
use std::time::{Duration, Instant};

/// How often to look at what was dropped. That is a count in memory: nothing is sent.
const LOOK_EVERY: Duration = Duration::from_secs(2);
/// The wait before asking about the same stranger again. It doubles: a blocked peer stays a stranger.
const FIRST_WAIT: Duration = Duration::from_secs(2);
const LONGEST_WAIT: Duration = Duration::from_secs(300);
/// Strangers to remember. Above it they are forgotten and may be asked about sooner.
const MOST: usize = 1024;

/// How to ask the bootstrap server about one network. The network's bootstrap module holds it.
pub(crate) struct Ask {
    server: String,
    auth: Option<Vec<u8>>,
    verifier: DynVerifier,
    peer_store: DynPeerStore,
    space: SpaceId,
}

/// Every open network's [`Ask`].
pub(crate) type Asks = Arc<Mutex<HashMap<SpaceId, Weak<Ask>>>>;

impl std::fmt::Debug for Ask {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Ask").field("space", &self.space).finish()
    }
}

impl Ask {
    pub(crate) fn new(builder: &Builder, peer_store: DynPeerStore, space: SpaceId) -> Option<Self> {
        let config = builder
            .config
            .get_module_config::<kitsune2_core::factories::CoreBootstrapModConfig>()
            .ok()?
            .core_bootstrap;
        // A network with its own credentials keeps to the usual rounds.
        if config.auth_material_base64.is_some() {
            return None;
        }
        Some(Self {
            server: config.server_url?,
            auth: builder.auth_material_bootstrap.clone(),
            verifier: builder.verifier.clone(),
            peer_store,
            space,
        })
    }

    async fn now(self: Arc<Self>) -> K2Result<()> {
        let ask = self.clone();
        let list = tokio::task::spawn_blocking(move || {
            let server = ask
                .server
                .parse()
                .map_err(|_| K2Error::other("invalid bootstrap server_url"))?;
            let auth = ask
                .auth
                .clone()
                .map(kitsune2_bootstrap_client::AuthMaterial::new);
            kitsune2_bootstrap_client::blocking_get_auth(
                server,
                ask.space.clone(),
                ask.verifier.clone(),
                auth.as_ref(),
            )
        })
        .await
        .map_err(|e| K2Error::other_src("task", e))??;
        self.peer_store.insert(list).await
    }
}

/// What was dropped so far, per stranger and network.
#[derive(Default)]
struct Heard(HashMap<(Url, SpaceId), Stranger>);

struct Stranger {
    dropped: u32,
    wait: Duration,
    not_before: Instant,
}

impl Heard {
    /// The networks to ask about, now that `dropped` messages in all came from each stranger.
    fn due(
        &mut self,
        dropped: impl IntoIterator<Item = (Url, SpaceId, u32)>,
        now: Instant,
    ) -> HashSet<SpaceId> {
        if self.0.len() > MOST {
            self.0.clear();
        }
        let mut due = HashSet::new();
        for (url, space, dropped) in dropped {
            let known = self
                .0
                .entry((url, space.clone()))
                .or_insert_with(|| Stranger {
                    dropped: 0,
                    wait: FIRST_WAIT,
                    not_before: now,
                });
            // What came during the wait still counts once it is over.
            if dropped <= known.dropped || now < known.not_before {
                continue;
            }
            known.dropped = dropped;
            known.not_before = now + known.wait;
            known.wait = (known.wait * 2).min(LONGEST_WAIT);
            due.insert(space);
        }
        due
    }
}

/// Ask the bootstrap server about a network as soon as a stranger speaks there.
pub(crate) async fn ask_who_they_are(kitsune: Weak<dyn Kitsune>, asks: Asks) {
    let mut heard = Heard::default();
    loop {
        tokio::time::sleep(LOOK_EVERY).await;
        let Some(kitsune) = kitsune.upgrade() else {
            return;
        };
        let Ok(transport) = kitsune.transport().await else {
            continue;
        };
        let Ok(stats) = transport.dump_network_stats().await else {
            continue;
        };
        let dropped = stats
            .blocked_message_counts
            .into_iter()
            .flat_map(|(url, spaces)| {
                spaces
                    .into_iter()
                    .map(move |(space, count)| (url.clone(), space, count.incoming))
            });
        for space in heard.due(dropped, Instant::now()) {
            let ask = asks.lock().expect("poisoned").get(&space).cloned();
            let Some(ask) = ask.and_then(|ask| ask.upgrade()) else {
                continue;
            };
            tokio::spawn(async move {
                tracing::debug!(?space, "somebody unknown speaks here: asking who is new");
                if let Err(err) = ask.now().await {
                    tracing::debug!(?err, "the bootstrap server didn't answer");
                }
            });
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn url(peer: &str) -> Url {
        Url::from_str(format!("ws://a.b:80/{peer}")).unwrap()
    }

    fn space(name: &'static str) -> SpaceId {
        SpaceId(Id(bytes::Bytes::from_static(name.as_bytes())))
    }

    #[test]
    fn a_stranger_is_asked_about_at_once_and_then_less_and_less_often() {
        let mut heard = Heard::default();
        let start = Instant::now();
        let mut asked = Vec::new();
        for second in 0..60 {
            // It says something every second.
            let dropped = [(url("bob"), space("chat"), second + 1)];
            let now = start + Duration::from_secs(second.into());
            if !heard.due(dropped, now).is_empty() {
                asked.push(second);
            }
        }
        assert_eq!(asked, [0, 2, 6, 14, 30]);
    }

    #[test]
    fn one_who_went_quiet_is_not_asked_about() {
        let mut heard = Heard::default();
        let start = Instant::now();
        let dropped = || [(url("bob"), space("chat"), 1)];
        assert_eq!(heard.due(dropped(), start).len(), 1);
        let later = start + Duration::from_secs(3600);
        assert!(heard.due(dropped(), later).is_empty());
    }

    #[test]
    fn each_network_and_each_stranger_counts_on_its_own() {
        let mut heard = Heard::default();
        let now = Instant::now();
        heard.due([(url("bob"), space("chat"), 1)], now);
        let due = heard.due(
            [
                (url("bob"), space("chat"), 2),
                (url("bob"), space("event"), 1),
                (url("cat"), space("event"), 1),
            ],
            now,
        );
        assert_eq!(due, HashSet::from([space("event")]));
    }
}
