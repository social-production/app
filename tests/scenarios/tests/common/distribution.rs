//! Distribution scenario shapes (ADR 0141): the plan with its rule, the view, hand-out
//! activities and the tick and dispute inputs.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};
use sp_governance::plans::PlanKind;

use super::plans::{Plan, PlanStage};

#[derive(Serialize, Debug, Clone)]
pub struct Distribution {
    pub rule: String,
    pub item: String,
    pub quantity: Option<u32>,
    pub rotation: bool,
}

/// The `Plan` mirror plus its distribution rule.
#[derive(Serialize, Debug, Clone)]
pub struct RulePlan {
    #[serde(flatten)]
    pub plan: Plan,
    pub distribution: Distribution,
}

#[derive(Serialize, Debug, Clone)]
pub enum Propose {
    Plan(RulePlan),
}

#[derive(Deserialize, Debug, PartialEq)]
pub struct View {
    pub approved: bool,
    pub waiting: usize,
    pub on_list: bool,
    pub hand_out: Option<HandOut>,
    pub order: Vec<AgentPubKey>,
    pub given: usize,
    pub decided: bool,
    pub received: Vec<AgentPubKey>,
    pub ticks: Vec<TickView>,
    pub left: Option<u32>,
}

#[derive(Deserialize, Debug, PartialEq)]
pub struct TickView {
    pub tick: ActionHash,
    pub who: AgentPubKey,
    pub disputed: bool,
}

#[derive(Deserialize, Debug, PartialEq)]
pub struct HandOut {
    pub activity: ActionHash,
}

#[derive(Serialize, Debug)]
pub struct NewActivity {
    pub title: String,
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
    pub online: bool,
    pub place: String,
    pub meeting_url: Option<String>,
    pub note: String,
    pub plan_stage: Option<String>,
    pub roles: Vec<NewRole>,
}

#[derive(Serialize, Debug)]
pub struct NewRole {
    pub label: String,
    pub required: u32,
    pub maximum: Option<u32>,
    pub suggest: Option<AgentPubKey>,
}

#[derive(Serialize, Debug)]
pub struct RoleInput {
    pub activity: ActionHash,
    pub role: u8,
}

#[derive(Serialize, Debug)]
pub struct GiveInput {
    pub plan: ActionHash,
    pub activity: ActionHash,
    pub agent: AgentPubKey,
    pub amount: Option<u32>,
}

#[derive(Serialize, Debug)]
pub struct DisputeInput {
    pub activity: ActionHash,
    pub tick: ActionHash,
}

pub fn plan(kind: PlanKind, title: &str) -> Plan {
    Plan {
        kind,
        title: title.into(),
        description: "Boxes from the beds by the gate.".into(),
        demand_note: "Covers everyone who asked.".into(),
        subtype: (kind == PlanKind::Production).then(|| "standard".into()),
        repository_url: None,
        location: Some("Allotment 4".into()),
        recipients: None,
        stages: vec![PlanStage {
            title: "Share".into(),
            details: "Hand the boxes out.".into(),
            start_date: None,
            end_date: None,
        }],
        schedule: None,
        requests: None,
    }
}

/// A lottery of two boxes each hand-out, with a hand-out stage.
pub fn lottery() -> Propose {
    let mut p = plan(PlanKind::Distribution, "Veggie boxes");
    p.stages[0].title = "Saturday hand-out".into();
    Propose::Plan(RulePlan {
        plan: p,
        distribution: Distribution {
            rule: "lottery".into(),
            item: "Veggie boxes".into(),
            quantity: Some(2),
            rotation: true,
        },
    })
}

pub fn in_secs(secs: i64) -> Timestamp {
    Timestamp::from_micros(Timestamp::now().as_micros() + secs * 1_000_000)
}

pub fn hand_out(stage: Option<&str>, starts: i64) -> NewActivity {
    NewActivity {
        title: "Saturday hand-out".into(),
        starts_at: in_secs(starts),
        ends_at: in_secs(starts + 3600),
        online: false,
        place: "Allotment 4 gate".into(),
        meeting_url: None,
        note: "Bring a bag.".into(),
        plan_stage: stage.map(str::to_string),
        roles: vec![NewRole {
            label: "Hand out".into(),
            required: 1,
            maximum: None,
            suggest: None,
        }],
    }
}

