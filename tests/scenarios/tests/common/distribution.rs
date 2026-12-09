//! Distribution scenario shapes (ADR 0141): the plan with its methods, a produced batch, the
//! view, hand-out activities and the tick and dispute inputs.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};
use sp_governance::plans::PlanKind;

use super::net::Net;
use super::plans::{Plan, PlanStage, VoteInput};

#[derive(Serialize, Debug, Clone)]
pub struct Distribution {
    pub methods: Vec<String>,
    pub rotation: bool,
}

/// `project_integrity::Batch` as the scenarios file one.
#[derive(Serialize, Debug, Clone)]
pub struct Batch {
    pub item: String,
    pub amount: u32,
    pub unit: String,
    pub photo: Option<EntryHash>,
    pub use_by: Option<Timestamp>,
    pub method: String,
    pub to: Option<()>,
    pub from: Option<()>,
    pub follows: Option<ActionHash>,
    pub each: u32,
    pub holder: Option<ActionHash>,
    pub durable: bool,
}

/// The `Plan` mirror plus its distribution rule.
#[derive(Serialize, Debug, Clone)]
pub struct RulePlan {
    #[serde(flatten)]
    pub plan: Plan,
    pub distribution: Distribution,
}

#[derive(Serialize, Debug, Clone)]
#[allow(clippy::large_enum_variant)]
pub enum Propose {
    Plan(RulePlan),
    Batch(Batch),
}

#[derive(Deserialize, Debug, PartialEq)]
pub struct View {
    pub gone_off: bool,
    pub in_stock: u32,
    pub each: u32,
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
    pub amount: u32,
    pub disputed: bool,
    pub returned: bool,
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
    pub batch: ActionHash,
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

/// A plan that shares by lottery (rotating) or open commons, with a hand-out stage.
pub fn methods() -> Propose {
    let mut p = plan(PlanKind::Distribution, "Veggie boxes");
    p.stages[0].title = "Saturday hand-out".into();
    Propose::Plan(RulePlan {
        plan: p,
        distribution: Distribution {
            methods: vec!["lottery".into(), "commons".into()],
            rotation: true,
        },
    })
}

/// Two veggie boxes, shared by `method`, with a use-by date `use_by` seconds away.
pub fn boxes(method: &str, use_by: Option<i64>) -> Propose {
    Propose::Batch(Batch {
        item: "Veggie boxes".into(),
        amount: 2,
        unit: "boxes".into(),
        photo: None,
        use_by: use_by.map(in_secs),
        method: method.into(),
        to: None,
        from: None,
        follows: None,
        each: 1,
        holder: None,
        durable: false,
    })
}

#[derive(Serialize, Debug)]
pub struct UseByInput {
    pub batch: ActionHash,
    pub gone_off: bool,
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

pub fn agent(net: &Net, i: usize) -> AgentPubKey {
    net.cells[i].1.agent_pubkey().clone()
}

pub fn node_of(net: &Net, who: &AgentPubKey) -> usize {
    (0..3)
        .find(|&i| &agent(net, i) == who)
        .expect("one of ours")
}

pub async fn view(net: &Net, i: usize, batch: &ActionHash) -> View {
    let v: Option<View> = net
        .call(i, "governance", "distribution", batch.clone())
        .await;
    v.expect("a batch in stock")
}

/// Every node votes Yes.
pub async fn pass(net: &Net, proposal: &ActionHash) {
    for i in 0..3 {
        let vote = VoteInput {
            proposal: proposal.clone(),
            choice: "Yes",
        };
        let _ = net
            .try_call::<_, ActionHash>(i, "governance", "vote", vote)
            .await;
        net.settle().await;
    }
}

/// Something lasting that's lent: four bikes by lottery, two each (ADR 0144).
pub fn bikes() -> Propose {
    let mut p = boxes("lottery", None);
    if let Propose::Batch(b) = &mut p {
        b.item = "Cargo bikes".into();
        b.amount = 4;
        b.unit = "bikes".into();
        b.each = 2;
        b.durable = true;
    }
    p
}

#[derive(Serialize, Debug)]
pub struct ReturnInput {
    pub activity: ActionHash,
    pub tick: ActionHash,
}
