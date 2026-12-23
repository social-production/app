//! ADR 0172: pages ask about everyone on them in one call. `get_people` must say what
//! `get_profile` and `get_standing` say about each, in the order asked.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch};
use identity_integrity::Profile;
use serde::{Deserialize, Serialize};
use sp_governance::standing::StandingLevel;

mod common;

#[derive(Serialize, Deserialize, Debug, PartialEq, Eq)]
struct Standing {
    level: StandingLevel,
    votes: bool,
    deactivated: Option<Timestamp>,
    founder: bool,
    grant: Option<ActionHash>,
    vouchers: Vec<AgentPubKey>,
}

#[derive(Serialize, Deserialize, Debug, PartialEq)]
struct Person {
    profile: Option<Profile>,
    standing: Standing,
}

#[derive(Serialize, Debug)]
struct ProfileInput {
    name: String,
    bio: String,
    home_area: String,
    avatar: Option<identity_integrity::Avatar>,
}

#[tokio::test(flavor = "multi_thread")]
async fn people_read_together_are_the_same_as_one_by_one() {
    let mut conductors = SweetConductorBatch::standard(3).await;
    // Ann and Bob are founders. Eve is vouched for; later she closes her account.
    let cells = common::directory_network(&mut conductors, 2).await;
    let keys: Vec<AgentPubKey> = cells.iter().map(|c| c.agent_pubkey().clone()).collect();
    for (i, name) in [(0, "ann"), (2, "eve")] {
        let profile = ProfileInput {
            name: name.into(),
            bio: String::new(),
            home_area: String::new(),
            avatar: None,
        };
        let _: ActionHash = conductors[i]
            .call(&cells[i].zome("identity"), "set_profile", profile)
            .await;
    }
    for i in [0, 1] {
        let _: ActionHash = conductors[i]
            .call(&cells[i].zome("identity"), "vouch", keys[2].clone())
            .await;
    }
    let _: Timestamp = conductors[2]
        .call(&cells[2].zome("identity"), "deactivate_account", ())
        .await;
    await_consistency(&cells).await.expect("consistency");

    let stranger = AgentPubKey::from_raw_36(vec![9; 36]);
    // Out of order, one twice, one nobody knows.
    let asked = vec![
        keys[2].clone(),
        stranger,
        keys[0].clone(),
        keys[1].clone(),
        keys[0].clone(),
    ];
    // From someone else's node, and from Eve's own, which reads her own chain.
    for reader in [1, 2] {
        let zome = cells[reader].zome("identity");
        let together: Vec<Person> = conductors[reader]
            .call(&zome, "get_people", asked.clone())
            .await;
        let mut single = Vec::new();
        for agent in &asked {
            single.push(Person {
                profile: conductors[reader]
                    .call(&zome, "get_profile", agent.clone())
                    .await,
                standing: conductors[reader]
                    .call(&zome, "get_standing", agent.clone())
                    .await,
            });
        }
        assert_eq!(together, single);
        assert_eq!(together[0].standing.vouchers.len(), 2);
        assert!(together[0].standing.deactivated.is_some());
        assert!(together[2].standing.founder);
    }

    let many = vec![keys[0].clone(); 51];
    let refused: Result<Vec<Person>, _> = conductors[0]
        .call_fallible(&cells[0].zome("identity"), "get_people", many)
        .await;
    assert!(refused.is_err(), "at most 50 at a time");
    common::shut_down(conductors).await;
}
