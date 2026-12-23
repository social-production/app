//! Safety steps on an activity (ADR 0170): everyone sees what they are, nobody takes a role
//! without ticking them, and an activity without them works as it always did.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Net};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
struct Safety {
    needs: Vec<String>,
    ticket: String,
    other: String,
}

#[derive(Serialize, Debug)]
struct NewRole {
    label: String,
    required: u32,
    maximum: Option<u32>,
    suggest: Option<AgentPubKey>,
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
    roles: Vec<NewRole>,
    safety: Option<Safety>,
}

#[derive(Serialize, Debug)]
struct RoleInput {
    activity: ActionHash,
    role: u8,
    ticked: bool,
}

#[derive(Deserialize, Debug)]
struct RoleView {
    people: Vec<AgentPubKey>,
}

#[derive(Deserialize, Debug)]
struct ActivityView {
    id: ActionHash,
    roles: Vec<RoleView>,
    safety: Option<Safety>,
}

fn steps(needs: &[&str], ticket: &str) -> Safety {
    Safety {
        needs: needs.iter().map(ToString::to_string).collect(),
        ticket: ticket.into(),
        other: String::new(),
    }
}

async fn create(net: &Net, safety: Option<Safety>) -> Result<ActionHash, String> {
    let at = |secs: i64| Timestamp::from_micros(Timestamp::now().as_micros() + secs * 1_000_000);
    let activity = NewActivity {
        title: "Put up the shed frame".into(),
        starts_at: at(60),
        ends_at: at(3600),
        online: false,
        place: "Garden".into(),
        meeting_url: None,
        note: "Bring water.".into(),
        plan_stage: None,
        roles: vec![NewRole {
            label: "Builder".into(),
            required: 1,
            maximum: None,
            suggest: None,
        }],
        safety,
    };
    net.try_call(0, "activities", "create_activity", activity)
        .await
}

async fn join(net: &Net, i: usize, activity: &ActionHash, ticked: bool) -> Result<(), String> {
    let input = RoleInput {
        activity: activity.clone(),
        role: 0,
        ticked,
    };
    net.try_call::<_, ActionHash>(i, "activities", "take_role", input)
        .await
        .map(|_| ())
}

async fn view(net: &Net, i: usize, id: &ActionHash) -> ActivityView {
    let all: Vec<ActivityView> = net.call(i, "activities", "list_activities", ()).await;
    all.into_iter().find(|a| a.id == *id).expect("the activity")
}

#[tokio::test(flavor = "multi_thread")]
async fn nobody_joins_without_ticking_the_safety_steps() {
    let net = Net::with_charter(2, 1, "activity-safety", charter("personal-service")).await;
    for bad in [steps(&[], ""), steps(&["cape"], ""), steps(&["ticket"], "")] {
        assert!(create(&net, Some(bad)).await.is_err(), "not safety steps");
    }
    let asked = steps(&["boots", "ticket"], "White card");
    let frame = create(&net, Some(asked.clone())).await.expect("created");
    let plain = create(&net, None).await.expect("created");
    net.settle().await;

    assert_eq!(view(&net, 1, &frame).await.safety, Some(asked));
    assert!(join(&net, 1, &frame, false).await.is_err(), "not ticked");
    join(&net, 1, &frame, true).await.expect("ticked and in");
    assert_eq!(view(&net, 1, &plain).await.safety, None);
    join(&net, 1, &plain, false).await.expect("nothing to tick");
    net.settle().await;

    let me = net.cells[1].1.agent_pubkey().clone();
    for id in [&frame, &plain] {
        assert_eq!(view(&net, 0, id).await.roles[0].people, vec![me.clone()]);
    }
    net.shut_down().await;
}
