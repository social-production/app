//! A real seed node with hosted accounts, before and after an update that changes the network. The
//! next version is this one with a few unread bytes added to a zome all DNAs have, so its networks
//! are new ones and its rules the same. Needs the packed hApp (`scripts/build-happ.sh`).

use std::path::PathBuf;
use std::time::Duration;

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain_types::prelude::{AppBundle, DnaBundle, DnaManifest};
use kitsune2_bootstrap_srv::BootstrapSrv;
use mr_bundle::Bundle;

use super::*;
use crate::config::Config;
use crate::node::{bundle, Start};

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
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../happ/social_production.happ")
}

fn next_version(happ: &[u8], change: Change) -> Vec<u8> {
    let app = AppBundle::unpack(happ).expect("hApp");
    let dnas: Vec<(String, DnaBundle)> = app
        .get_all_resources()
        .into_iter()
        .map(|(id, bytes)| (id.clone(), next_dna(bytes.as_ref(), change)))
        .collect();
    let next = AppBundle::new(app.manifest().clone(), dnas).expect("next hApp");
    next.pack().expect("pack").to_vec()
}

fn next_dna(dna: &[u8], change: Change) -> DnaBundle {
    let dna: DnaBundle = Bundle::unpack(dna).expect("DNA").into();
    let mut manifest = dna.manifest().clone();
    let mut zomes: Vec<(String, Vec<u8>)> = dna
        .get_all_resources()
        .into_iter()
        .map(|(id, bytes)| (id.clone(), bytes.as_ref().to_vec()))
        .collect();
    match change {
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
            let DnaManifest::V0(m) = &mut manifest.0;
            m.integrity.network_seed = Some("next".into());
        }
    }
    let zomes = zomes.into_iter().map(|(id, bytes)| (id, bytes.into()));
    Bundle::new(manifest, zomes).expect("next DNA").into()
}

async fn seed(change: Change) -> Seed {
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
    let happ = this_happ();
    let packed = std::fs::read(&happ).expect("run scripts/build-happ.sh first");
    let packed_next = next_version(&packed, change);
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
    // The same node after its restart with the new hApp.
    let info = bundle::read(&packed_next).await.expect("read");
    let mut after = before.clone();
    after.happ_version = info.version;
    after.coordinators = std::sync::Arc::new(info.coordinators);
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
        let calls = AsArchivist {
            node: &self.before,
            agent: app.agent_pub_key.clone(),
        };
        let inbox = provisioned(app, "conversation").expect("inbox");
        let payload = CreateCloneCellPayload {
            role_name: "conversation".into(),
            modifiers: DnaModifiersOpt::none().with_network_seed(seed.clone()),
            membrane_proof: joined_with(&calls, &inbox).await.expect("its pass"),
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

#[tokio::test(flavor = "multi_thread")]
async fn a_sleeping_account_moves_and_stays_the_same_person() {
    let seed = seed(Change::Rules).await;
    let (ann, old) = Box::pin(seed.person(1, 2)).await;
    let chat = seed.chat(&ann, &old).await;
    tokio::time::sleep(Duration::from_secs(2)).await;
    let slept = Box::pin(seed.before.sleep_idle(&seed.store, 0)).await;
    assert_eq!(slept.expect("sleep"), 1, "Ann closed her page");

    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    println!("{done:?}");
    assert_eq!(done.accounts, 1, "a sleeping account moves too");
    let new = seed.moved_app(&ann).await;
    assert_eq!(new.agent_pub_key, old.agent_pub_key, "the same device");
    let person: AgentPubKey = seed
        .health(&seed.after, &new, "person_of", new.agent_pub_key.clone())
        .await;
    assert_eq!(person, ann, "its pass came along");
    assert!(has_chat(&new, &chat), "and her own chat");
    let notes: Vec<ActionHash> = seed.health(&seed.after, &new, "list_heartbeats", ()).await;
    assert_eq!(notes.len(), 2, "her notes moved");

    // What waits keeps the old app on the list, asleep as it was; the mark takes it off.
    let left = seed.after.unfinished_old_apps(&seed.store).await;
    let left = left.expect("apps");
    assert_eq!(left.len(), 1);
    assert!(matches!(left[0].status, AppStatus::Disabled(_)));
    seed.store
        .mark_moved(&old.installed_app_id)
        .await
        .expect("mark");
    let left = seed.after.unfinished_old_apps(&seed.store).await;
    assert!(left.expect("apps").is_empty());
    seed.close().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn nobody_falls_asleep_while_their_records_move() {
    let seed = seed(Change::Rules).await;
    let (ann, _) = Box::pin(seed.person(1, 60)).await;
    tokio::time::sleep(Duration::from_secs(2)).await;
    // The minute's check for idle accounts, all the time.
    let (node, store) = (seed.after.clone(), seed.store.clone());
    let checks = tokio::spawn(async move {
        loop {
            let _ = Box::pin(node.sleep_idle(&store, 0)).await;
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
    });
    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    checks.abort();
    println!("{done:?}");
    assert_eq!(done.cells.refused, 0, "asleep, her app refuses its records");
    let new = Box::pin(
        seed.after
            .enable(&seed.moved_app(&ann).await.installed_app_id),
    )
    .await
    .expect("awake");
    let notes: Vec<ActionHash> = seed.health(&seed.after, &new, "list_heartbeats", ()).await;
    assert_eq!(notes.len(), 60);
    seed.close().await;
}

/// `scripts/check-dna-hashes.sh` refuses a reset like this one: its chats would be the same
/// networks as before, which the old app is still in.
#[tokio::test(flavor = "multi_thread")]
async fn a_chat_that_cannot_move_waits_and_the_rest_moves() {
    let seed = seed(Change::SeedOnly).await;
    let (ann, old) = Box::pin(seed.person(1, 2)).await;
    let chat = seed.chat(&ann, &old).await;
    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    println!("{done:?}");
    assert!(done.cells.moved > 0, "the rest moved: {done:?}");
    assert_eq!(done.finished, 0, "so the old app is kept");
    assert!(!has_chat(&seed.moved_app(&ann).await, &chat));
    seed.close().await;
}
