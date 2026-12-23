//! ADR 0172: people sign up while everyone else keeps using the node. Every zome call writes to
//! the conductor's one database. A sign-up changes the conductor's state, which reads there and
//! then writes; when a call's write landed in between, `SQLite` refused it ("database is
//! locked", 517) and the sign-up failed. Switching an account's app on and off makes the same
//! change many times over, without installing one each time.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use holochain::conductor::api::{AdminInterfaceApi, AdminRequest, AdminResponse};
use holochain::prelude::*;
use holochain::sweettest::SweetConductor;

mod common;

/// Calls in flight at any moment.
const CALLERS: usize = 16;
const CHANGES: usize = 60;

#[tokio::test(flavor = "multi_thread")]
async fn accounts_open_while_the_node_is_busy() {
    let dna = common::load_dna("directory").await;
    let dnas = std::slice::from_ref(&dna);
    let mut conductor = SweetConductor::standard().await;
    let app = conductor.setup_app("busy", dnas).await.expect("busy");
    conductor.setup_app("person", dnas).await.expect("person");
    let zome = app.into_cells().remove(0).zome("health");
    let _: String = conductor.call(&zome, "ping", ()).await;

    let conductor = Arc::new(conductor);
    let done = Arc::new(AtomicBool::new(false));
    let mut callers = Vec::new();
    for _ in 0..CALLERS {
        let (conductor, zome, done) = (conductor.clone(), zome.clone(), done.clone());
        callers.push(tokio::spawn(async move {
            let mut calls = 0_u32;
            while !done.load(Ordering::Relaxed) {
                let _: String = conductor.call(&zome, "ping", ()).await;
                calls += 1;
            }
            calls
        }));
    }

    let admin = AdminInterfaceApi::new(conductor.raw_handle());
    let person = || "person".to_string();
    let mut refused = Vec::new();
    for i in 0..CHANGES {
        let request = if i % 2 == 0 {
            AdminRequest::DisableApp {
                installed_app_id: person(),
            }
        } else {
            AdminRequest::EnableApp {
                installed_app_id: person(),
            }
        };
        match admin.handle_request(Ok(request)).await {
            Ok(AdminResponse::Error(e)) => refused.push(format!("{i}: {e:?}")),
            Ok(_) => {}
            Err(e) => refused.push(format!("{i}: {e}")),
        }
    }
    done.store(true, Ordering::Relaxed);
    let mut calls = 0;
    for caller in callers {
        calls += caller.await.expect("caller");
    }
    println!("{calls} calls during {CHANGES} changes");
    assert!(calls > 200, "the node wasn't busy: {calls} calls");
    let some = refused.first();
    assert!(refused.is_empty(), "{} refused: {some:?}", refused.len());
}
