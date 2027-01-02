//! The seed node's conductor, embedded in this process. There is no admin websocket:
//! admin calls go straight to the conductor (as Holochain's runtime-tauri does).

mod archivist;
mod bundle;
mod carrying;
mod erasing;
mod following;
mod granting;
mod hosting;
mod installing;
mod leaving;
mod migrating;
#[cfg(test)]
mod moving_tests;
mod network;
mod public;
mod queues;
#[cfg(test)]
mod queues_gossip_tests;
mod read_cache;
mod relaying;
mod release;
mod seeds;
mod signals;
mod sleeping;

use std::collections::BTreeMap;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use anyhow::{anyhow, Context};
use holochain::conductor::api::{AdminInterfaceApi, AdminRequest, AdminResponse};
use holochain::conductor::config::{ConductorConfig, KeystoreConfig, NetworkConfig};
use holochain::conductor::{ConductorBuilder, ConductorHandle};
use holochain_keystore::MetaLairClient;
use holochain_types::prelude::CoordinatorBundle;
use holochain_types::websocket::AllowedOrigins;

pub use archive::{PeopleIndex, PersonCard, ProjectCard, ProjectIndex};
pub use hosting::{app_id, NeedsWords, Start};

pub use public::{PublicRead, Refused};
pub use relaying::{relay_keys, relay_loop, tell_jobs};

use crate::config::Config;

#[derive(Clone)]
pub struct Node {
    conductor: ConductorHandle,
    keystore: MetaLairClient,
    /// Integrity version of the hosted hApp (part of every hosted app id, ADR 0028).
    pub happ_version: String,
    /// Each role's coordinator zomes from the bundle, for in-place updates.
    coordinators: Arc<BTreeMap<String, CoordinatorBundle>>,
    /// Feed index over every listed public space (refreshed in the background).
    pub index: ProjectIndex,
    /// Set by the first full round, or by what the last run kept (ADR 0211): until then the index is
    /// empty because it hasn't been read, not because the network has nothing in it.
    index_read: Arc<AtomicBool>,
    /// Names and bios of everyone in the directory, for search (refreshed every minute).
    pub people: PeopleIndex,
    /// The conductor's data folder, measured for the Network page (ADR 0132).
    data_root: std::path::PathBuf,
    /// Guest reads of the commons, kept briefly (ADR 0157).
    read_cache: read_cache::ReadCache,
    /// What moderators removed, held back from everyone (ADR 0184).
    erasing: erasing::Erasing,
}

impl std::fmt::Debug for Node {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Node")
    }
}

impl Node {
    /// Open the keystore, boot the conductor and expose the app interface on localhost.
    pub async fn start(config: &Config, passphrase: Vec<u8>) -> anyhow::Result<Self> {
        // Network TLS needs a process-wide crypto provider; a second install is harmless.
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let data_root = config.data_dir.join("conductor");
        std::fs::create_dir_all(&data_root)?;

        let passphrase = Arc::new(Mutex::new(passphrase.into()));
        let keystore = holochain_keystore::lair_keystore::spawn_lair_keystore_in_proc(
            &data_root.join("lair-keystore-config.yaml"),
            passphrase.clone(),
        )
        .await
        .context("open keystore (is LAIR_PASSPHRASE right?)")?;

        let conductor = ConductorBuilder::default()
            .passphrase(Some(passphrase.clone()))
            .config(conductor_config(&data_root, config))
            .with_keystore(keystore.clone())
            .build()
            .await
            .map_err(|e| anyhow!("start conductor: {e:?}"))?;
        let bundle = std::fs::read(&config.happ_path).context("read HAPP_PATH")?;
        let info = bundle::read(&bundle).await?;
        let node = Self {
            conductor,
            keystore,
            happ_version: info.version,
            coordinators: Arc::new(info.coordinators),
            index: ProjectIndex::default(),
            index_read: Arc::default(),
            people: PeopleIndex::default(),
            data_root: data_root.clone(),
            read_cache: read_cache::ReadCache::default(),
            erasing: erasing::Erasing::new(&data_root, passphrase),
        };
        node.restore_index().await;
        node.ensure_app_interface(config.app_ws_port).await?;
        let removed = Box::pin(node.remove_stale_apps()).await?;
        tracing::info!(version = %node.happ_version, removed, "hosting hApp version");
        if removed > 0 && config.restart_after_upgrade {
            // The conductor started the old apps before they were removed, and their compiled
            // zomes stay loaded for the life of the process (ADR 0053): ~0.6 GB live after a
            // network reset. Exit so the platform restarts a clean process (ADR 0064).
            let _ = node.conductor.clone().shutdown().await;
            anyhow::bail!(
                "removed {removed} apps of older hApp versions; restarting once (ADR 0064)"
            );
        }
        Ok(node)
    }

    pub async fn admin(&self, request: AdminRequest) -> anyhow::Result<AdminResponse> {
        let response = AdminInterfaceApi::new(self.conductor.clone())
            .handle_request(Ok(request))
            .await
            .map_err(|e| anyhow!("admin call: {e:?}"))?;
        match response {
            AdminResponse::Error(e) => Err(anyhow!("admin call: {e:?}")),
            ok => Ok(ok),
        }
    }

    /// Whether the feed index holds the network: read since the start, or kept by the last run.
    pub fn index_ready(&self) -> bool {
        self.index_read.load(Ordering::Relaxed)
    }

    /// The conductor answers admin calls.
    pub async fn is_ready(&self) -> bool {
        self.admin(AdminRequest::ListApps {
            status_filter: None,
        })
        .await
        .is_ok()
    }

    pub fn keystore(&self) -> &MetaLairClient {
        &self.keystore
    }

    async fn ensure_app_interface(&self, port: u16) -> anyhow::Result<()> {
        if let AdminResponse::AppInterfacesListed(existing) =
            self.admin(AdminRequest::ListAppInterfaces).await?
        {
            if existing.iter().any(|i| i.port == port) {
                return Ok(());
            }
        }
        self.admin(AdminRequest::AttachAppInterface {
            port: Some(port),
            danger_bind_addr: None,
            allowed_origins: AllowedOrigins::Any,
            installed_app_id: None,
        })
        .await
        .map(|_| ())
    }
}

/// How long the seed waits at most between asking the bootstrap server for new devices. By
/// default this grows to five minutes, and until then their messages are dropped (ADR 0178;
/// `tests/scenarios/tests/first_contact.rs`).
const BOOTSTRAP_POLL_MAX_MS: u32 = 10_000;

fn conductor_config(data_root: &Path, config: &Config) -> ConductorConfig {
    let mut advanced: serde_json::Value =
        serde_json::from_str(sp_core::network::GOSSIP_TUNING_JSON).unwrap_or_default();
    // A new device is answered in all its networks once we ask who is there (ADR 0178).
    // Both values: with one missing, Holochain falls back to its defaults for each network.
    advanced["coreBootstrap"] =
        serde_json::json!({ "backoffMinMs": 5_000, "backoffMaxMs": BOOTSTRAP_POLL_MAX_MS });
    // An http:// relay only happens in local dev (scripts/dev-seed.sh); production is https.
    if config.relay_url.starts_with("http://") {
        advanced["irohTransport"] = serde_json::json!({ "relayAllowPlainText": true });
    }
    ConductorConfig {
        data_root_path: Some(data_root.to_path_buf().into()),
        keystore: KeystoreConfig::LairServerInProc { lair_root: None },
        network: NetworkConfig {
            bootstrap_url: url2::Url2::parse(&config.bootstrap_url),
            relay_url: url2::Url2::parse(&config.relay_url),
            // Full arc: the seed node holds everything (docs/NETWORK.md).
            target_arc_factor: 1,
            advanced: Some(advanced),
            ..NetworkConfig::default()
        },
        db_max_readers: config.db_max_readers,
        // Holochain's own relation: the readers left once workflows have theirs (ADR 0062).
        incoming_request_concurrency_limit: config.db_max_readers.saturating_sub(3).max(1),
        // One holder is enough to restore a log-in (ADR 0128): records are signed by the
        // person, and Holochain's default of 2 never completes on today's network.
        restore_chain_quorum: 1,
        ..ConductorConfig::default()
    }
}
