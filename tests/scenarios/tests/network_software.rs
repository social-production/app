//! ADR 0126: the fixed Network software service (its repository starts at the project DNA's
//! `software_repository` and moves by a vote with no pull request; its name and #platform stay;
//! an impostor charter is refused), and edits that change a space's tags, here a private
//! proposal's (the first step of going public).

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Charter, Net};
use common::plans::VoteInput;

const REPOSITORY: &str = "https://github.com/social-production/app";
const DESCRIPTION: &str =
    "Maintain and upgrade the network's software: review pull requests, merge them and publish updates.";

#[derive(Serialize, Debug, Clone)]
enum SoftwareAsk {
    Repository {
        repository_url: String,
        reason: String,
        pull_request: Option<ActionHash>,
    },
}

#[derive(Serialize, Debug, Clone)]
enum Kind {
    Edit {
        title: Option<String>,
        description: Option<String>,
        location: Option<String>,
        tags: Option<Vec<String>>,
    },
    Software(SoftwareAsk),
}

#[derive(Deserialize, Debug)]
struct SoftwareView {
    repository_url: String,
    platform: bool,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    charter: Option<Charter>,
}

fn edit(title: Option<&str>, tags: Option<&[&str]>) -> Kind {
    Kind::Edit {
        title: title.map(Into::into),
        description: None,
        location: None,
        tags: tags.map(|t| t.iter().map(|s| (*s).to_string()).collect()),
    }
}

fn network_software() -> Charter {
    Charter {
        title: "Network software".into(),
        description: DESCRIPTION.into(),
        mode: "collective-service".into(),
        subtype: "software".into(),
        tags: vec!["#platform".into()],
        ..charter("collective-service")
    }
}

/// Everyone votes Yes; a vote that already closed refuses later ones, which is fine.
async fn all_vote_yes(net: &Net, n: usize, proposal: &ActionHash) {
    for i in 0..n {
        let input = VoteInput {
            proposal: proposal.clone(),
            choice: "Yes",
        };
        let voted = net
            .try_call::<_, ActionHash>(i, "governance", "vote", input)
            .await;
        if let Err(e) = voted {
            eprintln!("agent {i}'s vote skipped: {e}");
        }
        net.settle().await;
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn the_network_software_starts_at_the_networks_repository_and_moves_by_vote() {
    let net = Net::with_charter(4, 1, "network-software", network_software()).await;
    let start: SoftwareView = net.call(0, "governance", "software", ()).await;
    assert!(start.platform);
    assert_eq!(start.repository_url, REPOSITORY);

    // Its name and #platform stay.
    let rename = net
        .try_call::<_, ActionHash>(1, "governance", "propose", edit(Some("Mine"), None))
        .await;
    assert!(rename.is_err(), "the name stays: {rename:?}");
    let retag = net
        .try_call::<_, ActionHash>(1, "governance", "propose", edit(None, Some(&["#tools"])))
        .await;
    assert!(retag.is_err(), "#platform stays: {retag:?}");

    // A new repository by vote, citing no pull request.
    let moved = Kind::Software(SoftwareAsk::Repository {
        repository_url: "https://example.org/net/app".into(),
        reason: "A host the network runs itself.".into(),
        pull_request: None,
    });
    let id: ActionHash = net.call(1, "governance", "propose", moved).await;
    net.settle().await;
    all_vote_yes(&net, 4, &id).await;
    let after: SoftwareView = net.call(2, "governance", "software", ()).await;
    assert_eq!(after.repository_url, "https://example.org/net/app");

    // An impostor: the same name in #platform with another description.
    let impostor = Charter {
        description: "Ours now.".into(),
        ..network_software()
    };
    let refused = net
        .try_call::<_, ActionHash>(3, "project", "create_charter", impostor)
        .await;
    assert!(
        refused.is_err(),
        "the Network software is fixed: {refused:?}"
    );
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_private_proposal_changes_its_tags_by_vote() {
    let private = Charter {
        tags: vec!["@riverside".into()],
        ..charter("proposal")
    };
    let net = Net::with_charter(3, 3, "private.proposal-tags", private).await;
    let public = edit(None, Some(&["@riverside", "#tools"]));
    let id: ActionHash = net.call(1, "governance", "propose", public).await;
    net.settle().await;
    all_vote_yes(&net, 3, &id).await;
    let view: Option<ProjectView> = net.call(0, "project", "get_project", ()).await;
    let tags = view.and_then(|v| v.charter).expect("a charter").tags;
    assert_eq!(tags, vec!["@riverside".to_string(), "#tools".to_string()]);
    net.shut_down().await;
}

#[derive(Deserialize, Debug)]
struct StageView {
    phase: String,
    stage: String,
}

fn founding_plan() -> common::plans::ProposalKind {
    common::plans::ProposalKind::Plan(common::plans::Plan {
        kind: sp_governance::plans::PlanKind::Organisation,
        title: "Maintain the network software".into(),
        description: "Pull requests are voted on; moderators merge and publish.".into(),
        demand_note: "Every device takes its updates from here.".into(),
        subtype: Some("software".into()),
        repository_url: Some(REPOSITORY.into()),
        location: None,
        recipients: None,
        stages: vec![common::plans::PlanStage {
            title: "Review and merge".into(),
            details: "Voted, then merged.".into(),
            start_date: None,
            end_date: None,
        }],
        schedule: None,
        requests: None,
    })
}

/// ADR 0130: the founder writes its values and operations plan at founding; the plan passes
/// without votes and the service is in Activity. Nobody else's plan does that.
#[tokio::test(flavor = "multi_thread")]
async fn the_network_software_is_founded_prebuilt() {
    let net = Net::with_charter(3, 1, "network-prebuilt", network_software()).await;
    let _: ActionHash = net
        .call(0, "governance", "add_value", "Open source".to_string())
        .await;
    let other = net
        .try_call::<_, ActionHash>(1, "governance", "propose", founding_plan())
        .await;
    assert!(
        other.is_err(),
        "only the founder, in its Plan phase's place: {other:?}"
    );

    let _: ActionHash = net.call(0, "governance", "propose", founding_plan()).await;
    net.settle().await;
    for i in [0, 2] {
        let view: Option<StageView> = net.call(i, "project", "get_project", ()).await;
        let view = view.expect("the service");
        assert_eq!(view.stage, "Activity", "agent {i}: {view:?}");
        assert_eq!(view.phase, "phase-5");
    }
    net.shut_down().await;
}
