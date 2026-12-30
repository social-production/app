//! Reading many spaces cheaply (ADR 0210): a glance answers for a space where nothing happened yet
//! without asking, and each write marks its space under the hour, for a look at the newest first.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Net};

/// Mirrors `project::glance::{GlanceInput, Glanced}` (ADR 0163).
#[derive(Serialize, Debug)]
struct GlanceInput {
    spaces: Vec<ActionHash>,
    reads: Vec<(String, String)>,
}

#[derive(Deserialize, Debug)]
struct Glanced {
    space: ActionHash,
    func: String,
    ok: Option<ExternIO>,
}

/// Anything with an id: a message, an activity or a proposal.
#[derive(Deserialize, Debug, PartialEq)]
struct Item {
    id: ActionHash,
}

#[derive(Deserialize, Debug, PartialEq)]
struct Moderation {
    state: String,
}

#[derive(Serialize, Debug)]
struct Post {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Serialize, Debug)]
struct Report {
    reason: String,
    description: String,
}

#[derive(Serialize, Debug)]
struct NewActivity {
    title: String,
    starts_at: Timestamp,
    ends_at: Timestamp,
    online: bool,
    place: String,
    meeting_url: Option<String>,
    note: String,
    plan_stage: Option<String>,
    roles: Vec<()>,
}

#[derive(Serialize, Debug)]
enum ProposalKind {
    RequestSettings {
        enabled: bool,
        mode: String,
        off_schedule: bool,
        reason: String,
    },
}

const LISTS: [(&str, &str); 3] = [
    ("discussion", "list_messages"),
    ("activities", "list_activities"),
    ("governance", "list_proposals"),
];

/// How many items each list has and what became of the space, for person `i`: the glance's answer,
/// which must be the reads' own.
async fn glance(net: &Net, i: usize) -> ([usize; 3], String) {
    let space = net.space.clone().expect("a space in the commons");
    let reads = LISTS.iter().chain(&[("discussion", "moderation")]);
    let input = GlanceInput {
        spaces: vec![space.clone(), space.clone()],
        reads: reads.map(|(z, f)| ((*z).into(), (*f).into())).collect(),
    };
    let project = net.cells[i].1.zome("project");
    let found: Vec<Glanced> = Box::pin(net.conductors[i].call(&project, "glance", input)).await;
    assert_eq!(found.len(), 8, "one answer for each read of each space");
    let mut counts = [0; 3];
    let mut state = String::new();
    for (n, glanced) in found.into_iter().enumerate() {
        assert_eq!(glanced.space, space);
        let answer = glanced.ok.expect("the read ran");
        if let Some((zome, func)) = LISTS.get(n % 4) {
            assert_eq!(&glanced.func, func);
            let seen: Vec<Item> = answer.decode().expect("a list");
            let own: Vec<Item> = net.call(i, zome, func, ()).await;
            assert_eq!(seen, own, "{func}");
            counts[n % 4] = seen.len();
        } else {
            let seen: Moderation = answer.decode().expect("a state");
            let own: Moderation = net.call(i, "discussion", "moderation", ()).await;
            assert_eq!(seen, own);
            state = seen.state;
        }
    }
    (counts, state)
}

fn in_secs(secs: i64) -> Timestamp {
    Timestamp::from_micros(Timestamp::now().as_micros() + secs * 1_000_000)
}

#[tokio::test(flavor = "multi_thread")]
async fn a_glance_says_what_each_read_says() {
    let net = Net::with_charter(2, 2, "many-spaces", charter("personal-service")).await;
    assert_eq!(glance(&net, 1).await, ([0, 0, 0], "visible".into()));

    // Each thing shows at once to who did it, and to the other once it has reached them.
    let hello = Post {
        body: "Hello".into(),
        reply_to: None,
    };
    let _: ActionHash = net.call(1, "discussion", "post_message", hello).await;
    assert_eq!(glance(&net, 1).await.0, [1, 0, 0], "a message");
    let planned = NewActivity {
        title: "Mend a chair".into(),
        starts_at: in_secs(3_600),
        ends_at: in_secs(7_200),
        online: false,
        place: "Shed".into(),
        meeting_url: None,
        note: "Bring glue.".into(),
        plan_stage: None,
        roles: Vec::new(),
    };
    let _: ActionHash = net.call(0, "activities", "create_activity", planned).await;
    let edit = ProposalKind::RequestSettings {
        enabled: false,
        mode: "both".into(),
        off_schedule: false,
        reason: "Full for now.".into(),
    };
    let _: ActionHash = net.call(0, "governance", "propose", edit).await;
    assert_eq!(glance(&net, 0).await.0[1..], [1, 1], "a plan and a vote");
    let spam = Report {
        reason: "spam".into(),
        description: "Adverts".into(),
    };
    let _: Moderation = net.call(1, "discussion", "report_space", spam).await;
    assert_eq!(glance(&net, 1).await.1, "under_review");
    net.settle().await;
    for i in 0..2 {
        assert_eq!(glance(&net, i).await, ([1, 1, 1], "under_review".into()));
    }

    // Written to this hour (or the last, when the hour just turned), and not two days ago.
    let now = Timestamp::now().as_micros() / 3_600_000_000;
    let project = net.cells[1].1.zome("project");
    let hours = vec![now, now - 1, now - 48];
    let active: Vec<Vec<ActionHash>> =
        Box::pin(net.conductors[1].call(&project, "active_by_hour", hours)).await;
    let space = net.space.clone().expect("a space");
    assert_eq!(active.len(), 3);
    assert!(active[0].contains(&space) || active[1].contains(&space));
    assert_eq!(active[2], Vec::<ActionHash>::new());
    net.shut_down().await;
}
