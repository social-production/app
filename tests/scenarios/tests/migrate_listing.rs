//! ADR 0131/0146: a public project's directory listing names its space in its network seed,
//! as text (`<creator>.space.<charter hash>`). After a reset the listing must name the
//! charter's new hash, or every reader of the feed opens a space that isn't on the network.
//! Found by the local-seed update test (11 Dec).

use holo_hash::{ActionHashB64, AgentPubKeyB64};
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetDnaFile};
use serde::{Deserialize, Serialize};

mod common;

use common::migrate::{export, import};
use common::net::{charter, Net};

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
    listing: Listed,
}

#[derive(Deserialize, Debug)]
struct Listed {
    network_seed: String,
}

fn seed_of(creator: &AgentPubKey, space: &ActionHash) -> String {
    format!(
        "{}.space.{}",
        AgentPubKeyB64::from(creator.clone()),
        ActionHashB64::from(space.clone())
    )
}

/// The same agents on a new directory and project network; returns (directory, project) cells.
async fn new_network(net: &mut Net) -> Vec<(SweetCell, SweetCell)> {
    let agents: Vec<AgentPubKey> = net
        .cells
        .iter()
        .map(|c| c.1.agent_pubkey().clone())
        .collect();
    let directory = common::directory_with_founders_on(&agents[..1], Some("after the reset")).await;
    let modifiers = DnaModifiersOpt::<SerializedBytes>::none()
        .with_network_seed(format!("{}migrate-listing-new", common::COMMONS));
    let project = SweetDnaFile::from_bundle_with_overrides(&common::dna_path("project"), modifiers)
        .await
        .expect("load project dna");
    let mut out = Vec::new();
    for (i, agent) in agents.into_iter().enumerate() {
        let roles = [
            ("directory".to_string(), directory.clone()),
            ("project".to_string(), project.clone()),
        ];
        let app = net.conductors[i]
            .setup_app_for_agent("new", agent, &roles)
            .await
            .expect("new app");
        let (d, p): (Vec<SweetCell>, Vec<SweetCell>) = app
            .into_cells()
            .into_iter()
            .partition(|c| c.cell_id().dna_hash() == directory.dna_hash());
        out.push((
            d.into_iter().next().expect("dir"),
            p.into_iter().next().expect("proj"),
        ));
    }
    net.conductors.exchange_peer_info().await;
    out
}

#[tokio::test(flavor = "multi_thread")]
async fn a_listing_names_its_projects_new_space() {
    let mut net = Net::with_charter(2, 1, "migrate-listing", charter("productive")).await;
    let ann = net.cells[0].1.agent_pubkey().clone();
    let old_space = net.space.clone().expect("a commons space");
    list(&net, &ann, &old_space).await;
    net.settle().await;

    let new = new_network(&mut net).await;
    move_ann(&net, &new).await;

    let found: Vec<Option<ActionHash>> = net.conductors[0]
        .call(
            &new[0].1.zome("migrate"),
            "resolve",
            vec![old_space.clone()],
        )
        .await;
    let new_space = found
        .into_iter()
        .next()
        .flatten()
        .expect("the charter moved");
    let dirs: Vec<SweetCell> = new.iter().map(|c| c.0.clone()).collect();
    await_consistency(&dirs).await.expect("consistency");
    let listed: Vec<ListingView> = net.conductors[1]
        .call(&new[1].0.zome("identity"), "list_projects", ())
        .await;
    let seeds: Vec<_> = listed
        .iter()
        .map(|l| l.listing.network_seed.clone())
        .collect();
    assert_eq!(
        seeds,
        vec![seed_of(&ann, &new_space)],
        "the listing names the new space"
    );
    common::shut_down(net.conductors).await;
}

/// Ann lists her project in the directory, naming its space in the seed.
async fn list(net: &Net, ann: &AgentPubKey, old_space: &ActionHash) {
    let listing = ListingInput {
        network_seed: seed_of(ann, old_space),
        title: "Tool library".into(),
        summary: "Lend tools".into(),
        mode: "productive".into(),
        subtype: "standard".into(),
        location_label: String::new(),
        phase: String::new(),
        tags: Vec::new(),
    };
    let zome = net.cells[0].0.zome("identity");
    let call = net.conductors[0].call(&zome, "create_listing", listing);
    let _: ActionHash = Box::pin(call).await;
}

/// Ann moves her directory (the listing waits), then her project, then the listing again.
async fn move_ann(net: &Net, new: &[(SweetCell, SweetCell)]) {
    // Ann's directory moves first: its listing waits for the project's charter.
    let (old_dir, new_dir) = (&net.cells[0].0, &new[0].0);
    let dir_dnas = (old_dir.dna_hash().clone(), new_dir.dna_hash().clone());
    let dir = export(&net.conductors, 0, old_dir).await;
    let first = Box::pin(import(
        &net.conductors,
        0,
        new_dir,
        &dir,
        dir.records.clone(),
        &dir_dnas,
    ))
    .await;
    assert!(
        !first.waiting.is_empty(),
        "the listing waits for its project"
    );
    // Then the project; then the listing again, which now finds the charter's new hash.
    let (old_proj, new_proj) = (&net.cells[0].1, &new[0].1);
    let proj_dnas = (old_proj.dna_hash().clone(), new_proj.dna_hash().clone());
    let proj = export(&net.conductors, 0, old_proj).await;
    let _ = Box::pin(import(
        &net.conductors,
        0,
        new_proj,
        &proj,
        proj.records.clone(),
        &proj_dnas,
    ))
    .await;
    let projects: Vec<SweetCell> = new.iter().map(|c| c.1.clone()).collect();
    await_consistency(&projects).await.expect("consistency");
    let again: Vec<Record> = dir
        .records
        .iter()
        .filter(|r| first.waiting.contains(r.action_address()))
        .cloned()
        .collect();
    let second = Box::pin(import(&net.conductors, 0, new_dir, &dir, again, &dir_dnas)).await;
    assert!(
        second.waiting.is_empty(),
        "still waiting: {:?}",
        second.waiting
    );
}
