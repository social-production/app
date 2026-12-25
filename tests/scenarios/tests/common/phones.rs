//! A small network as the apps make it: a seed that keeps everything, phones that join through
//! the bootstrap server with a pass (ADR 0175), and closed devices the server still lists
//! (ADR 0187). Nobody is introduced by hand: `exchange_peer_info` would hide what a new phone
//! waits for.

use std::fmt::Write as _;
use std::time::{Duration, Instant};

use holochain::conductor::config::NetworkConfig;
use holochain::prelude::*;
use holochain::sweettest::{
    DynSweetRendezvous, SweetAgents, SweetCell, SweetConductorBatch, SweetConductorConfig,
    SweetLocalRendezvous,
};
use kitsune2_api::{AgentInfo, AgentInfoSigned, DhtArc, Timestamp as Time, Url};
use kitsune2_core::Ed25519LocalAgent;

use super::devices::{install, proof, step};
use super::net::{charter, Scoped};

/// The gateway's `BOOTSTRAP_POLL_MAX_MS` (services/gateway/src/node/mod.rs).
const SEED_ASKS_EVERY_MS: u32 = 10_000;

pub struct World {
    rendezvous: DynSweetRendezvous,
    /// The directory, the commons and the base cell chats are cloned from, by role.
    pub dnas: Vec<(String, DnaFile)>,
}

/// One device: its conductor (a batch of one, which the helpers take) and its cells.
pub struct Device {
    pub conductors: SweetConductorBatch,
    pub person: AgentPubKey,
    pub agent: AgentPubKey,
    pub directory: SweetCell,
    pub commons: SweetCell,
    /// The base conversation cell: chat invitations arrive here.
    pub inbox: SweetCell,
}

/// The apps' own settings (`native/src/network.rs`, `sp_core::network`) on a local server.
fn config(rendezvous: &DynSweetRendezvous, arc: u32, poll_ms: Option<u32>) -> SweetConductorConfig {
    SweetConductorConfig::from(NetworkConfig {
        bootstrap_url: url2::url2!("{}", rendezvous.bootstrap_addr()),
        relay_url: url2::url2!("{}", rendezvous.relay_addr()),
        target_arc_factor: arc,
        advanced: Some(serde_json::json!({
            "k2Gossip": {
                "initiateIntervalMs": 30_000,
                "minInitiateIntervalMs": 60_000,
                "roundTimeoutMs": 60_000
            },
            "coreBootstrap": {
                "backoffMinMs": 5_000,
                "backoffMaxMs": poll_ms.unwrap_or(300_000)
            },
            "irohTransport": { "relayAllowPlainText": true }
        })),
        ..NetworkConfig::default()
    })
}

impl World {
    pub async fn new(name: &str) -> Self {
        let mut dnas = Vec::new();
        for (role, seed) in [
            ("directory", format!("{name}.directory")),
            ("project", format!("{}{name}", super::COMMONS)),
            ("conversation", format!("{name}.chats")),
        ] {
            dnas.push((role.to_string(), super::dna_with(role, seed).await));
        }
        Self {
            rendezvous: SweetLocalRendezvous::new().await,
            dnas,
        }
    }

    /// A node that keeps everything, up long enough to say so.
    pub async fn seed(&self) -> Device {
        let config = config(&self.rendezvous, 1, Some(SEED_ASKS_EVERY_MS));
        let seed = self.device(config).await;
        for (_, dna) in &self.dnas {
            seed.conductors[0]
                .declare_full_storage_arcs(dna.dna_hash())
                .await;
        }
        seed
    }

    /// A phone: nothing of other people's in the public networks (`target_arc_factor` 0).
    pub async fn phone(&self) -> Device {
        self.device(config(&self.rendezvous, 0, None)).await
    }

    /// A phone the app was just put on: no zome is compiled yet.
    pub async fn just_installed(&self) -> Device {
        self.opened(config(&self.rendezvous, 0, None), false).await
    }

    /// A phone as it was before ADR 0187, keeping everything; what a desktop still is.
    pub async fn desktop(&self) -> Device {
        self.device(config(&self.rendezvous, 1, None)).await
    }

    /// A new person opens the app: their key, this device's key and pass, and the three roles.
    async fn device(&self, config: SweetConductorConfig) -> Device {
        self.opened(config, true).await
    }

    async fn opened(&self, config: SweetConductorConfig, compiled: bool) -> Device {
        let conductors = SweetConductorBatch::from_config_rendezvous(1, config).await;
        if compiled {
            super::compile_ahead(&conductors[0], self.dnas.iter().map(|(_, dna)| dna)).await;
        }
        let person = SweetAgents::one(conductors[0].keystore()).await;
        let agent = SweetAgents::one(conductors[0].keystore()).await;
        let pass = step(&conductors, 0, &person, &person, &agent).await;
        let joining = proof(&person, vec![pass]);
        let mut cells = install(&conductors, 0, &agent, &self.dnas, Some(joining))
            .await
            .expect("open the account")
            .into_iter();
        let mut role = || cells.next().expect("role");
        let (directory, commons, inbox) = (role(), role(), role());
        Device {
            conductors,
            person,
            agent,
            directory,
            commons,
            inbox,
        }
    }

    /// `n` devices that keep everything, were just closed, and are still listed in every public
    /// network: they never answer, as a phone or computer that was switched off doesn't.
    pub async fn closed_devices(&self, n: usize) {
        for _ in 0..n {
            let agent = Ed25519LocalAgent::default();
            // Any valid key works as an address nobody is at.
            let mut address = String::new();
            for byte in kitsune2_api::LocalAgent::agent(&agent).iter() {
                write!(address, "{byte:02x}").expect("text");
            }
            let url = format!("{}/{address}", self.rendezvous.relay_addr());
            for (_, dna) in &self.dnas {
                let now = Time::now();
                let info = AgentInfo {
                    agent: kitsune2_api::LocalAgent::agent(&agent).clone(),
                    space: dna.dna_hash().to_k2_space(),
                    created_at: now,
                    expires_at: now + Duration::from_mins(20),
                    is_tombstone: false,
                    url: Some(Url::from_str(&url).expect("address")),
                    storage_arc: DhtArc::FULL,
                };
                let signed = AgentInfoSigned::sign(&agent, info).await.expect("sign");
                let server = self.rendezvous.bootstrap_addr().parse().expect("server");
                tokio::task::spawn_blocking(move || {
                    kitsune2_bootstrap_client::blocking_put(server, &signed)
                })
                .await
                .expect("task")
                .expect("list a closed device");
            }
        }
    }

    /// The devices the bootstrap server lists in the network of `role`: how many, and how many of
    /// them keep everything.
    pub async fn listed(&self, role: &str) -> (usize, usize) {
        let dna = &self.dnas.iter().find(|(r, _)| r == role).expect("role").1;
        let space = dna.dna_hash().to_k2_space();
        let server = self.rendezvous.bootstrap_addr().parse().expect("server");
        let verifier = std::sync::Arc::new(kitsune2_core::Ed25519Verifier);
        let list = tokio::task::spawn_blocking(move || {
            kitsune2_bootstrap_client::blocking_get(server, space, verifier)
        })
        .await
        .expect("task")
        .expect("the list");
        let here = list.iter().filter(|info| !info.is_tombstone);
        let full = here.clone().filter(|i| i.storage_arc == DhtArc::FULL);
        (here.count(), full.count())
    }
}

impl Device {
    pub async fn try_call<I, O>(
        &self,
        cell: &SweetCell,
        zome: &str,
        func: &str,
        input: I,
    ) -> Result<O, String>
    where
        I: serde::Serialize + std::fmt::Debug,
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        Box::pin(self.conductors[0].call_fallible(&cell.zome(zome), func, input))
            .await
            .map_err(|e| format!("{e:?}"))
    }

    /// The first thing the app writes for a new person (`services/account.ts`).
    pub async fn write_profile(&self, name: &str) -> Result<ActionHash, String> {
        let input = Profile {
            name: name.into(),
            bio: String::new(),
            home_area: String::new(),
            avatar: None,
        };
        self.try_call(&self.directory, "identity", "set_profile", input)
            .await
    }

    /// Found a public project; its id.
    pub async fn found_project(&self) -> Result<ActionHash, String> {
        self.try_call(
            &self.commons,
            "project",
            "create_charter",
            charter("productive"),
        )
        .await
    }

    /// Join the public project `space`, which reads its charter from whoever holds it.
    pub async fn join_project(&self, space: &ActionHash) -> Result<(), String> {
        let input = Scoped {
            space: space.clone(),
            input: (),
        };
        self.try_call(&self.commons, "project", "join", input).await
    }

    /// Read the public project `space`, as its page does.
    pub async fn reads_project(&self, space: &ActionHash) -> Result<(), String> {
        let input = Scoped {
            space: space.clone(),
            input: (),
        };
        self.try_call::<_, Option<serde::de::IgnoredAny>>(
            &self.commons,
            "project",
            "get_project",
            input,
        )
        .await
        .map(|_| ())
    }

    /// Someone's profile, as this device sees it.
    pub async fn sees_profile(&self, person: &AgentPubKey) -> Result<bool, String> {
        let found: Option<serde::de::IgnoredAny> = self
            .try_call(&self.directory, "identity", "get_profile", person.clone())
            .await?;
        Ok(found.is_some())
    }

    /// Opened again after [`Device::switch_off`].
    pub async fn switch_on(&mut self) {
        self.conductors[0].startup().await;
    }

    pub async fn switch_off(&mut self) {
        self.conductors[0].shutdown().await;
    }

    /// Switched off, as a person closes the app. Its databases may take a while longer to close;
    /// waiting for that is for the end of a test (`common::shut_down`), when no other is open.
    pub async fn close(mut self) {
        self.switch_off().await;
    }

    /// The last device of a test.
    pub async fn close_last(self) {
        super::shut_down(self.conductors).await;
    }
}

/// Mirrors the identity zome's `ProfileInput`.
#[derive(serde::Serialize, Debug)]
struct Profile {
    name: String,
    bio: String,
    home_area: String,
    avatar: Option<()>,
}

/// Ask `question` every second until it says yes; how long that took, or `None` after `limit`.
pub async fn until<F, Fut>(limit: Duration, question: F) -> Option<Duration>
where
    F: Fn() -> Fut,
    Fut: std::future::Future<Output = Result<bool, String>>,
{
    let started = Instant::now();
    while started.elapsed() < limit {
        let left = limit.saturating_sub(started.elapsed());
        if matches!(tokio::time::timeout(left, question()).await, Ok(Ok(true))) {
            return Some(started.elapsed());
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    None
}
