//! A holding body's read-only Stripe key, sealed to each purchaser (ADR 0140 item 3): only a
//! purchaser sets it, each opens only their own copy, a purchaser who joins later gets one when
//! a purchaser holding it reshares, a new key replaces the old, and a removed purchaser can't
//! open it any more.

use holochain::prelude::*;
use serde::Serialize;

mod common;

use common::assets::{HoldingBody, PurchaserInput};
use common::net::Net;

#[derive(Serialize, Debug)]
struct KeyInput {
    body: ActionHash,
    key: String,
}

fn body() -> HoldingBody {
    HoldingBody {
        legal_name: "Fitzroy Tool Library Inc.".into(),
        form: "Incorporated association".into(),
        registration: "A0654321C".into(),
        jurisdictions: vec!["AU-VIC".into()],
        agreement: 1,
        constitution: None,
        pay: None,
    }
}

async fn holding<I, O>(net: &Net, i: usize, func: &str, payload: I) -> Result<O, String>
where
    I: Serialize + std::fmt::Debug,
    O: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let zome = net.cells[i].0.zome("holding");
    Box::pin(net.conductors[i].call_fallible(&zome, func, payload))
        .await
        .map_err(|e| format!("{e:?}"))
}

async fn set(net: &Net, i: usize, body: &ActionHash, key: &str) -> Result<u32, String> {
    let input = KeyInput {
        body: body.clone(),
        key: key.into(),
    };
    holding(net, i, "set_payment_key", input).await
}

async fn open(net: &Net, i: usize, body: &ActionHash) -> Option<String> {
    holding(net, i, "open_payment_key", body.clone())
        .await
        .expect("open_payment_key")
}

async fn change(net: &Net, body: &ActionHash, change: &str, to: usize) {
    let input = PurchaserInput {
        body: body.clone(),
        change: change.into(),
        agent: net.cells[to].0.agent_pubkey().clone(),
    };
    let _: ActionHash = holding(net, 0, "change_purchasers", input)
        .await
        .expect("change_purchasers");
    net.settle().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn purchasers_hold_the_payment_key() {
    let net = Net::new(3, 3, "paykeys").await;
    let id: ActionHash = holding(&net, 0, "apply_holding", body())
        .await
        .expect("apply");
    net.settle().await;

    assert!(
        set(&net, 0, &id, "sk_live_secret").await.is_err(),
        "only a restricted key is taken"
    );
    assert!(
        set(&net, 1, &id, "rk_test_abc123").await.is_err(),
        "only a purchaser sets the key"
    );
    assert_eq!(set(&net, 0, &id, "rk_test_abc123").await, Ok(1));
    net.settle().await;
    assert_eq!(open(&net, 0, &id).await.as_deref(), Some("rk_test_abc123"));
    assert_eq!(
        open(&net, 1, &id).await,
        None,
        "a non-purchaser gets nothing"
    );

    change(&net, &id, "add", 1).await;
    assert_eq!(
        open(&net, 1, &id).await,
        None,
        "no copy until someone reshares"
    );
    let n: u32 = holding(&net, 0, "reshare_payment_key", id.clone())
        .await
        .expect("reshare");
    assert_eq!(n, 1, "the new purchaser gets a copy");
    net.settle().await;
    assert_eq!(open(&net, 1, &id).await.as_deref(), Some("rk_test_abc123"));
    let again: u32 = holding(&net, 1, "reshare_payment_key", id.clone())
        .await
        .expect("reshare");
    assert_eq!(again, 0, "everyone already has it");

    assert_eq!(set(&net, 1, &id, "rk_live_rolled9").await, Ok(2));
    net.settle().await;
    assert_eq!(
        open(&net, 0, &id).await.as_deref(),
        Some("rk_live_rolled9"),
        "a new key replaces the old"
    );

    change(&net, &id, "remove", 1).await;
    assert_eq!(
        open(&net, 1, &id).await,
        None,
        "a removed purchaser can't open it"
    );
    assert_eq!(open(&net, 2, &id).await, None);
    net.shut_down().await;
}
