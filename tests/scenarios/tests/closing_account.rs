//! Deleting an account takes the person's own posts and profile away first, whichever of their
//! devices wrote them (ADR 0088, 0175), and then closes it for all of them.

use std::time::Duration;

use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::devices::{install, proof, step};

/// Mirrors the identity zome's `ListingInput`.
#[derive(Serialize, Debug, Clone)]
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

#[derive(Serialize, Debug)]
struct ProfileInput {
    name: String,
    bio: String,
    home_area: String,
}

#[derive(Deserialize, Debug)]
struct Profile {
    name: String,
    bio: String,
}

fn listing(person: &AgentPubKey, mode: &str, nonce: &str) -> ListingInput {
    ListingInput {
        network_seed: format!(
            "{}.{nonce}",
            holo_hash::AgentPubKeyB64::from(person.clone())
        ),
        title: "Planting garlic".into(),
        summary: "This weekend.".into(),
        mode: mode.into(),
        subtype: "standard".into(),
        location_label: String::new(),
        phase: String::new(),
        tags: Vec::new(),
    }
}

/// Call `$func` until `$ok` holds, for at most a minute.
macro_rules! until {
    ($conductor:expr, $zome:expr, $func:expr, $input:expr, $ok:expr) => {{
        let mut last = None;
        for _ in 0..60 {
            let seen = $conductor.call(&$zome, $func, $input).await;
            if $ok(&seen) {
                last = Some(seen);
                break;
            }
            tokio::time::sleep(Duration::from_secs(1)).await;
        }
        last.expect($func)
    }};
}

#[tokio::test(flavor = "multi_thread")]
async fn one_device_takes_down_what_the_other_wrote_and_closes_the_account() {
    let conductors = SweetConductorBatch::standard(2).await;
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let phone = SweetAgents::one(conductors[0].keystore()).await;
    let laptop = SweetAgents::one(conductors[1].keystore()).await;
    let dna = common::directory_with_founders(&[]).await;
    let dnas = [("directory".to_string(), dna)];
    let mut cells = Vec::new();
    for (c, device) in [(0, &phone), (1, &laptop)] {
        let pass = proof(&ann, vec![step(&conductors, 0, &ann, &ann, device).await]);
        let cell = install(&conductors, c, device, &dnas, Some(pass)).await;
        cells.push(cell.expect("device").remove(0).zome("identity"));
    }
    conductors.exchange_peer_info().await;
    let (on_phone, on_laptop) = (&cells[0], &cells[1]);

    // The phone writes a profile, a post and an event.
    let profile = ProfileInput {
        name: "Ann".into(),
        bio: "I grow garlic.".into(),
        home_area: "Fitzroy".into(),
    };
    let _: ActionHash = conductors[0].call(on_phone, "set_profile", profile).await;
    let post: ActionHash = conductors[0]
        .call(on_phone, "create_listing", listing(&ann, "post", "garlic"))
        .await;
    let event: ActionHash = conductors[0]
        .call(on_phone, "create_listing", listing(&ann, "event", "market"))
        .await;

    // The laptop finds the post, not the event, takes it down and empties the profile.
    let found: Vec<ActionHash> = until!(conductors[1], on_laptop, "my_posts", (), |ids: &Vec<
        ActionHash,
    >| !ids
        .is_empty());
    assert_eq!(found, std::slice::from_ref(&post));
    let (): () = conductors[1].call(on_laptop, "delete_listing", post).await;
    let left: Vec<ActionHash> = conductors[1].call(on_laptop, "my_posts", ()).await;
    assert!(left.is_empty(), "nothing is left to take down: {left:?}");
    assert_ne!(event, found[0]);
    let empty = ProfileInput {
        name: "Deleted account".into(),
        bio: String::new(),
        home_area: String::new(),
    };
    let _: ActionHash = conductors[1].call(on_laptop, "set_profile", empty).await;
    let _: Timestamp = conductors[1]
        .call(on_laptop, "deactivate_account", ())
        .await;

    // The phone learns that the account is closed, and shows the empty profile.
    let _: Option<Timestamp> = until!(
        conductors[0],
        on_phone,
        "deactivated_since",
        ann.clone(),
        |at: &Option<Timestamp>| at.is_some()
    );
    let seen: Option<Profile> = until!(
        conductors[0],
        on_phone,
        "get_profile",
        ann.clone(),
        |p: &Option<Profile>| p.as_ref().is_some_and(|p| p.name == "Deleted account")
    );
    assert_eq!(seen.map(|p| p.bio), Some(String::new()));
    common::shut_down(conductors).await;
}
