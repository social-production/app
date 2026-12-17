//! Deleting your own post or thread (ADR 0151): its listing says so and it leaves the
//! directory's lists, with no integrity change.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::Net;

/// Mirrors the identity zome's `ListingInput`.
#[derive(Serialize, Debug)]
struct ListingInput {
    network_seed: String,
    title: String,
    summary: String,
    mode: String,
    subtype: String,
    location_label: String,
    phase: String,
    tags: Vec<String>,
}

#[derive(Deserialize, Debug)]
struct ListingView {
    id: ActionHash,
    listing: ListingFields,
}

#[derive(Deserialize, Debug)]
struct ListingFields {
    phase: String,
}

async fn directory<I, O>(net: &Net, i: usize, func: &str, input: I) -> Result<O, String>
where
    I: Serialize + std::fmt::Debug,
    O: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let zome = net.cells[i].0.zome("identity");
    Box::pin(net.conductors[i].call_fallible(&zome, func, input))
        .await
        .map_err(|e| format!("{e:?}"))
}

/// Its author deletes a post: it leaves the directory's list and its listing says so. Nobody
/// else can, and only posts and threads can be deleted.
#[tokio::test(flavor = "multi_thread")]
async fn an_author_deletes_their_post() {
    let net = Net::new(2, 1, "post-delete").await;
    let me = holo_hash::AgentPubKeyB64::from(net.cells[0].0.agent_pubkey().clone());
    let listing = |mode: &str, nonce: &str| ListingInput {
        network_seed: format!("{me}.{nonce}"),
        title: "Planting garlic".into(),
        summary: "Planting garlic this weekend.".into(),
        mode: mode.into(),
        subtype: "standard".into(),
        location_label: String::new(),
        phase: String::new(),
        tags: Vec::new(),
    };
    let post: ActionHash = directory(&net, 0, "create_listing", listing("post", "garlic"))
        .await
        .expect("a post's listing");
    let event: ActionHash = directory(&net, 0, "create_listing", listing("event", "market"))
        .await
        .expect("an event's listing");
    net.settle().await;

    let theirs: Result<(), String> = directory(&net, 1, "delete_listing", post.clone()).await;
    assert!(theirs.is_err(), "only its author deletes it");
    let not_a_post: Result<(), String> = directory(&net, 0, "delete_listing", event.clone()).await;
    assert!(not_a_post.is_err(), "only posts and threads");

    let (): () = directory(&net, 0, "delete_listing", post.clone())
        .await
        .expect("deleted");
    net.settle().await;
    for i in 0..2 {
        let all: Vec<ListingView> = directory(&net, i, "list_projects", ()).await.expect("list");
        let ids: Vec<&ActionHash> = all.iter().map(|l| &l.id).collect();
        assert!(!ids.contains(&&post), "agent {i}: the post left the list");
        assert!(ids.contains(&&event), "agent {i}: the event stays");
        let gone: Option<ListingView> = directory(&net, i, "get_listing", post.clone())
            .await
            .expect("get");
        assert_eq!(gone.map(|l| l.listing.phase).as_deref(), Some("Deleted"));
    }
    net.shut_down().await;
}
