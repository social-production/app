//! A real seed node with hosted accounts, before and after an update that changes the network. The
//! next version is this one with a few unread bytes added to a zome all DNAs have, so its networks
//! are new ones and its rules the same. Needs the packed hApp (`scripts/build-happ.sh`).

use std::path::{Path, PathBuf};
use std::time::Duration;

use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::{AppInfo, CellInfo};
use holochain::prelude::*;
use holochain_types::app::CreateCloneCellPayload;
use holochain_types::prelude::{AppBundle, DnaBundle, DnaManifest};
use kitsune2_bootstrap_srv::BootstrapSrv;
use mr_bundle::Bundle;

mod accounts;
mod commons;
mod directory;
mod fill;
mod forged;
mod old_rules;
mod private;
mod questions;
mod removed;
mod see;
mod stranger;
mod talk;
mod whole;

use super::archivist::provisioned;
use super::hosting::app_id;
use super::*;
use crate::config::Config;
use crate::node::{bundle, Start};
use crate::store::Store;

/// How the next version differs from this one.
#[derive(Clone, Copy)]
enum Change {
    /// Its rules, as in every real reset.
    Rules,
    /// Only `network_seed` in `dna.yaml`, which a clone replaces with its own.
    SeedOnly,
}

struct Seed {
    before: Node,
    after: Node,
    store: Store,
    happ: PathBuf,
    next: PathBuf,
    dir: PathBuf,
    /// Stops when dropped.
    _bootstrap: BootstrapSrv,
}

fn this_happ() -> PathBuf {
    if let Ok(other) = std::env::var("SP_TEST_HAPP") {
        return other.into();
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../happ/social_production.happ")
}

fn next_version(happ: &[u8], change: Change) -> Vec<u8> {
    changed(happ, |_, manifest, zomes| match change {
        Change::Rules => {
            let health = zomes
                .iter_mut()
                .find(|(id, _)| id == "health_integrity.wasm");
            // A custom section: its id, its size, then a name nothing reads.
            health
                .expect("every DNA has the health zome")
                .1
                .extend_from_slice(b"\x00\x05\x04next");
        }
        Change::SeedOnly => {
            let DnaManifest::V0(m) = manifest;
            m.integrity.network_seed = Some("next".into());
        }
    })
}

/// `happ` with each of its DNAs (their id, manifest and zomes) changed.
fn changed(
    happ: &[u8],
    change: impl Fn(&str, &mut DnaManifest, &mut Vec<(String, Vec<u8>)>),
) -> Vec<u8> {
    let app = AppBundle::unpack(happ).expect("hApp");
    let dnas = app.get_all_resources().into_iter().map(|(id, bytes)| {
        let dna: DnaBundle = Bundle::unpack(bytes.as_ref()).expect("DNA").into();
        let mut manifest = dna.manifest().0.clone();
        let zomes = dna.get_all_resources().into_iter();
        let mut zomes = zomes
            .map(|(id, bytes)| (id.clone(), bytes.as_ref().to_vec()))
            .collect();
        change(id, &mut manifest, &mut zomes);
        let zomes = zomes.into_iter().map(|(id, bytes)| (id, bytes.into()));
        let manifest = holochain_types::prelude::ValidatedDnaManifest(manifest);
        let dna: DnaBundle = Bundle::new(manifest, zomes).expect("next DNA").into();
        (id.clone(), dna)
    });
    let dnas: Vec<(String, DnaBundle)> = dnas.collect();
    let next = AppBundle::new(app.manifest().clone(), dnas).expect("next hApp");
    next.pack().expect("pack").to_vec()
}

async fn seed(change: Change) -> Seed {
    let packed = std::fs::read(this_happ()).expect("run scripts/build-happ.sh first");
    seed_with(packed, change).await
}

async fn seed_with(packed: Vec<u8>, change: Change) -> Seed {
    let next = next_version(&packed, change);
    seed_between(packed, next).await
}

/// A seed on `packed`, and the same one after an update to `packed_next`.
async fn seed_between(packed: Vec<u8>, packed_next: Vec<u8>) -> Seed {
    static RUN: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
    let run = RUN.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!("seed-moves-{}-{run}", std::process::id()));
    std::fs::create_dir_all(&dir).expect("folder");
    let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
    let server = || BootstrapSrv::new(kitsune2_bootstrap_srv::Config::testing());
    let bootstrap = tokio::task::spawn_blocking(server)
        .await
        .expect("thread")
        .expect("bootstrap server");
    let url = format!("http://{}", bootstrap.listen_addrs()[0]);
    let happ = dir.join("this.happ");
    std::fs::write(&happ, &packed).expect("write");
    let next = dir.join("next.happ");
    std::fs::write(&next, &packed_next).expect("write");
    let config = Config {
        data_dir: dir.clone(),
        app_ws_port: 0,
        happ_path: happ.clone(),
        bootstrap_url: url.clone(),
        relay_url: url,
        ..Config::from_env()
    };
    let before = Box::pin(Node::start(&config, b"test".to_vec()))
        .await
        .expect("node");
    let after = restarted_on(&before, &packed_next).await;
    assert_ne!(before.happ_version, after.happ_version);
    Seed {
        store: Store::open(&dir).await.expect("store"),
        before,
        after,
        happ,
        next,
        dir,
        _bootstrap: bootstrap,
    }
}

/// The same node after its restart with a new hApp.
async fn restarted_on(node: &Node, packed: &[u8]) -> Node {
    let info = bundle::read(packed).await.expect("read");
    let mut after = node.clone();
    after.happ_version = info.version;
    after.coordinators = std::sync::Arc::new(info.coordinators);
    after
}

impl Seed {
    /// Someone signs up here and writes `notes` heartbeats, which cite no pass and so can move.
    async fn person(&self, words: u8, notes: usize) -> (AgentPubKey, AppInfo) {
        let words = [words; 32];
        let person = account::key_of(&words).expect("key");
        let app = Box::pin(self.before.ensure_hosted(
            &person,
            &self.happ,
            Some(&Start::Words(words)),
        ))
        .await
        .expect("sign-up");
        let name = AgentPubKeyB64::from(person.clone()).to_string();
        self.store.upsert_person(&name).await.expect("person");
        for n in 0..notes {
            let _: ActionHash = self
                .health(&self.before, &app, "post_heartbeat", format!("note {n}"))
                .await;
        }
        (person, app)
    }

    async fn health<I, O>(&self, node: &Node, app: &AppInfo, func: &str, input: I) -> O
    where
        I: serde::Serialize + std::fmt::Debug,
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        let directory = provisioned(app, "directory").expect("directory");
        node.call(&app.agent_pub_key, directory, "health", func, input)
            .await
            .expect("health")
    }

    /// `app`'s person starts a chat with nobody in it yet.
    async fn chat(&self, person: &AgentPubKey, app: &AppInfo) -> String {
        let seed = format!(
            "{}.group.abcdefghijklmnopqrstuv",
            AgentPubKeyB64::from(person.clone())
        );
        let inbox = provisioned(app, "conversation").expect("inbox");
        let proof: rmpv::Value = self
            .before
            .call(&app.agent_pub_key, inbox, "messages", "joining", &seed)
            .await
            .expect("its pass, for this chat");
        let proof = UnsafeBytes::from(proof.as_slice().expect("bytes").to_vec());
        let payload = CreateCloneCellPayload {
            role_name: "conversation".into(),
            modifiers: DnaModifiersOpt::none().with_network_seed(seed.clone()),
            membrane_proof: Some(std::sync::Arc::new(SerializedBytes::from(proof))),
            name: Some("chat".into()),
        };
        self.before
            .conductor
            .clone()
            .create_clone_cell(&app.installed_app_id, payload)
            .await
            .expect("chat");
        seed
    }

    async fn moved_app(&self, person: &AgentPubKey) -> AppInfo {
        self.after
            .find_app(&app_id(person, &self.after.happ_version))
            .await
            .expect("apps")
            .expect("the person has an app on the new version")
    }

    async fn close(self) {
        let _ = self.before.conductor.clone().shutdown().await;
        std::fs::remove_dir_all(&self.dir).ok();
    }
}

fn has_chat(app: &AppInfo, seed: &str) -> bool {
    app.cell_info["conversation"]
        .iter()
        .any(|c| matches!(c, CellInfo::Cloned(c) if c.dna_modifiers.network_seed == seed))
}
