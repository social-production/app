//! ADR 0131 amendment: a migrated record is judged at its original time. Bob takes a role
//! while the activity is still on; it ends; then both move to a new network. Written again
//! after the activity ended, Bob's role would be refused ("roles close when it ends"), but its
//! `MigratedFrom` proof (his old signed action, written right before it) makes the new network
//! judge it at the time he really took it.

use std::time::Duration;

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetDnaFile};
use serde::{Deserialize, Serialize};

mod common;

use common::migrate::{export, import};
use common::net::{charter, Net, Scoped};

#[derive(Serialize, Debug, Clone)]
struct NewRole {
    label: String,
    required: u32,
    maximum: Option<u32>,
    suggest: Option<AgentPubKey>,
}

#[derive(Serialize, Debug, Clone)]
struct NewActivity {
    title: String,
    starts_at: Timestamp,
    ends_at: Timestamp,
    online: bool,
    place: String,
    meeting_url: Option<String>,
    note: String,
    plan_stage: Option<String>,
    roles: Vec<NewRole>,
}

#[derive(Serialize, Debug, Clone)]
struct RoleInput {
    activity: ActionHash,
    role: u8,
}

#[derive(Deserialize, Debug)]
struct RoleView {
    people: Vec<AgentPubKey>,
}

#[derive(Deserialize, Debug)]
struct ActivityView {
    title: String,
    roles: Vec<RoleView>,
}

fn in_secs(secs: i64) -> Timestamp {
    Timestamp::from_micros(Timestamp::now().as_micros() + secs * 1_000_000)
}

/// The same agents on a new directory and project network (a reset).
async fn new_network(net: &mut Net) -> Vec<SweetCell> {
    let agents: Vec<AgentPubKey> = net
        .cells
        .iter()
        .map(|c| c.1.agent_pubkey().clone())
        .collect();
    let directory = common::directory_with_founders_on(&agents[..1], Some("after the reset")).await;
    let modifiers = DnaModifiersOpt::<SerializedBytes>::none()
        .with_network_seed(format!("{}migrate-time-new", common::COMMONS));
    let project = SweetDnaFile::from_bundle_with_overrides(&common::dna_path("project"), modifiers)
        .await
        .expect("load project dna");
    let mut cells = Vec::new();
    for (i, agent) in agents.into_iter().enumerate() {
        let roles = [
            ("directory".to_string(), directory.clone()),
            ("project".to_string(), project.clone()),
        ];
        let app = net.conductors[i]
            .setup_app_for_agent("new", agent, &roles)
            .await
            .expect("new app");
        let cell = app
            .into_cells()
            .into_iter()
            .find(|c| c.cell_id().dna_hash() == project.dna_hash())
            .expect("project cell");
        cells.push(cell);
    }
    net.conductors.exchange_peer_info().await;
    cells
}

#[tokio::test(flavor = "multi_thread")]
async fn a_role_taken_before_the_end_survives_a_migration_after_it() {
    let mut net = Net::with_charter(2, 1, "migrate-time", charter("personal-service")).await;
    net.activities_ready().await;
    let roles = vec![NewRole {
        label: "Helper".into(),
        required: 1,
        maximum: None,
        suggest: None,
    }];
    let activity = NewActivity {
        title: "Short shift".into(),
        starts_at: in_secs(3),
        ends_at: in_secs(8),
        online: false,
        place: "Shed".into(),
        meeting_url: None,
        note: "Weeding the beds".into(),
        plan_stage: None,
        roles,
    };
    let shift: ActionHash = net.call(0, "activities", "create_activity", activity).await;
    net.settle().await;
    let input = RoleInput {
        activity: shift.clone(),
        role: 0,
    };
    let _: ActionHash = net.call(1, "activities", "take_role", input).await;
    net.settle().await;
    tokio::time::sleep(Duration::from_secs(10)).await; // the shift is over

    let new = new_network(&mut net).await;
    let old_dna = net.cells[0].1.dna_hash().clone();
    let dnas = (old_dna, new[0].dna_hash().clone());
    // Ann first (charter, membership, the shift), then Bob (membership, his role).
    for i in 0..2 {
        let old = export(&net.conductors, i, &net.cells[i].1).await;
        let records = old.records.clone();
        let report = import(&net.conductors, i, &new[i], &old, records, &dnas).await;
        assert!(
            report.waiting.is_empty(),
            "agent {i} waits on {:?}",
            report.waiting
        );
        await_consistency(&new).await.expect("consistency");
    }

    let space = new_space(&net, &new).await;
    let seen: Vec<ActivityView> = net.conductors[0]
        .call(
            &new[0].zome("activities"),
            "list_activities",
            Scoped { space, input: () },
        )
        .await;
    let shift = seen
        .iter()
        .find(|a| a.title == "Short shift")
        .expect("the shift moved");
    assert_eq!(
        shift.roles[0].people,
        vec![net.cells[1].1.agent_pubkey().clone()],
        "Bob's role, taken before the end, moved with him"
    );
    common::shut_down(net.conductors).await;
}

/// The charter's new hash: the space every call on the new network is about.
async fn new_space(net: &Net, new: &[SweetCell]) -> ActionHash {
    let old_space = net.space.clone().expect("a commons space");
    let found: Vec<Option<ActionHash>> = net.conductors[1]
        .call(&new[1].zome("migrate"), "resolve", vec![old_space])
        .await;
    found
        .into_iter()
        .next()
        .flatten()
        .expect("the charter moved")
}
