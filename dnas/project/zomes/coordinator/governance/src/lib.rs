//! Project governance API (docs/plans/M3-governance.md, ADR 0033, 0039, 0040): propose, vote,
//! rate plans, challenge a count, add and rate project values (ADR 0041), read proposals and
//! plans with their tallies, links between projects (ADR 0042), software projects' pull
//! requests (ADR 0086), and the applied state the project view is built from.

mod applied;
mod apply;
mod asset_write;
mod ballots;
mod calls;
mod carry;
mod challenge_write;
mod count;
mod decide;
mod distribution;
mod founding;
mod give;
mod handout;
mod link_view;
mod link_write;
mod moves;
mod plan_lead;
mod plan_view;
mod plan_write;
mod plans;
mod reads;
mod roll;
mod software;
mod software_view;
mod stock;
mod ticks;
mod values;
mod views;
mod vote_write;
mod voters;
mod write;

use hdk::prelude::*;
use project_integrity::{Applied, ProposalKind, VoteChoice};
use space_scope::{enter, touch, In};

pub use distribution::DistributionView;
pub use link_view::{HalfView, LinkSides, LinkView, LinksView, RequestView};
pub use plan_lead::LeadChange;
pub use plan_view::{CriterionKind, CriterionView, LeaderStatus, PlanBoard, PlanView};
pub use plan_write::RateInput;
pub use software_view::SoftwareView;
pub use values::{ImportanceInput, ValueView};
pub use views::{ProposalView, TallyView};

#[derive(Serialize, Deserialize, Debug)]
pub struct VoteInput {
    pub proposal: ActionHash,
    pub choice: VoteChoice,
}

/// File a proposal. A phase move's cited plan is filled in here (the current leader); plans,
/// returns and links come without their author's vote. A link request mirrored from another
/// project may be filed by someone who isn't a member here (ADR 0042).
#[hdk_extern]
pub fn propose(call: In<ProposalKind>) -> ExternResult<ActionHash> {
    let kind = enter(call)?;
    let out = write::propose(kind)?;
    touch()?;
    Ok(out)
}

/// Asset decisions in this space (ADR 0136), newest first, with their tallies.
#[hdk_extern]
pub fn asset_decisions(call: In<()>) -> ExternResult<Vec<ProposalView>> {
    enter(call)?;
    reads::only_reading();
    views::asset_decisions()
}

/// Vote, or change your vote while the proposal is undecided (ADR 0191).
#[hdk_extern]
pub fn vote(call: In<VoteInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    let out = vote_write::vote(input.proposal, input.choice)?;
    touch()?;
    Ok(out)
}

/// Rate one rubric criterion of a plan (1–5, or clear it). The latest rating counts.
#[hdk_extern]
pub fn rate(call: In<RateInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    let out = plan_write::rate(input)?;
    touch()?;
    Ok(out)
}

/// Write the Outcome for a settled proposal (anyone may; validators recompute it). Not named
/// `close`: hdk externs are unmangled symbols, and `close` would replace libc's on native builds.
#[hdk_extern]
pub fn close_proposal(call: In<ActionHash>) -> ExternResult<Option<ActionHash>> {
    let proposal = enter(call)?;
    let out = vote_write::close(&proposal)?;
    touch()?;
    Ok(out)
}

/// Cite the members a proposal's count left out (ADR 0040); the proposal reopens with them.
#[hdk_extern]
pub fn challenge(call: In<ActionHash>) -> ExternResult<ActionHash> {
    let proposal = enter(call)?;
    let out = challenge_write::challenge(proposal)?;
    touch()?;
    Ok(out)
}

#[hdk_extern]
pub fn applied(call: In<()>) -> ExternResult<Applied> {
    enter(call)?;
    reads::only_reading();
    applied::applied()
}

/// web's "Add value" (Proposal phase only; a label already listed is refused).
#[hdk_extern]
pub fn add_value(call: In<String>) -> ExternResult<ActionHash> {
    let label = enter(call)?;
    let out = values::add(label)?;
    touch()?;
    Ok(out)
}

/// Rate a value's importance (1–10; Proposal phase only). The latest vote counts.
#[hdk_extern]
pub fn rate_value(call: In<ImportanceInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    let out = values::rate(input)?;
    touch()?;
    Ok(out)
}

/// Every value with its importance, oldest first.
#[hdk_extern]
pub fn list_values(call: In<()>) -> ExternResult<Vec<ValueView>> {
    enter(call)?;
    reads::only_reading();
    values::views(&mut apply::Standing::default())
}

/// Every proposal except plans, newest first.
#[hdk_extern]
pub fn list_proposals(call: In<()>) -> ExternResult<Vec<ProposalView>> {
    enter(call)?;
    reads::only_reading();
    views::list_proposals()
}

/// This project's halves of link requests, for the other projects' Links tabs (ADR 0042).
#[hdk_extern]
pub fn link_sides(call: In<()>) -> ExternResult<LinkSides> {
    enter(call)?;
    reads::only_reading();
    link_view::sides()
}

/// The Links tab: this project's halves paired with the other projects' `link_sides`.
#[hdk_extern]
pub fn list_links(call: In<Vec<LinkSides>>) -> ExternResult<LinksView> {
    let others = enter(call)?;
    reads::only_reading();
    link_view::view(&others)
}

/// Every plan with its assessment, and what the current phase needs.
#[hdk_extern]
pub fn list_plans(call: In<()>) -> ExternResult<PlanBoard> {
    enter(call)?;
    reads::only_reading();
    plan_view::board()
}

/// Every time a plan took its kind's lead, oldest first (`prj-plan-lead`, ADR 0072).
#[hdk_extern]
pub fn plan_lead_changes(call: In<()>) -> ExternResult<Vec<LeadChange>> {
    enter(call)?;
    reads::only_reading();
    plan_lead::lead_changes()
}

/// A software project's repository, mergers, pull requests and requests (ADR 0086).
#[hdk_extern]
pub fn software(call: In<()>) -> ExternResult<SoftwareView> {
    enter(call)?;
    reads::only_reading();
    software_view::view()
}

/// Join a batch's interest list (ADR 0141).
#[hdk_extern]
pub fn claim_share(call: In<ActionHash>) -> ExternResult<ActionHash> {
    let batch = enter(call)?;
    distribution::claim(batch)
}

/// Leave a batch's interest list.
#[hdk_extern]
pub fn withdraw_share(call: In<ActionHash>) -> ExternResult<()> {
    let batch = enter(call)?;
    distribution::withdraw(batch)
}

/// A batch in stock: its method, its list and the hand-out that serves it now.
#[hdk_extern]
pub fn distribution(call: In<ActionHash>) -> ExternResult<Option<DistributionView>> {
    let batch = enter(call)?;
    distribution::view(batch)
}

/// Every produced batch with its vote (ADR 0141): the stock card.
#[hdk_extern]
pub fn batch_decisions(call: In<()>) -> ExternResult<Vec<views::ProposalView>> {
    enter(call)?;
    reads::only_reading();
    views::batch_decisions()
}

#[derive(Serialize, Deserialize, Debug)]
pub struct UseByInput {
    pub batch: ActionHash,
    pub gone_off: bool,
}

/// A member checks a batch past its use-by date: gone off, or still good.
#[hdk_extern]
pub fn check_use_by(call: In<UseByInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    stock::check_use_by(input.batch, input.gone_off)
}

/// The latest use-by check of a batch: (gone off, who, when).
#[hdk_extern]
pub fn use_by_check(call: In<ActionHash>) -> ExternResult<Option<(bool, AgentPubKey, Timestamp)>> {
    let batch = enter(call)?;
    stock::use_by_check(&batch)
}

/// When members voted a delivery's mirror in: (method, who proposed it, when).
#[hdk_extern]
pub fn arrival(call: In<ActionHash>) -> ExternResult<Option<(String, AgentPubKey, Timestamp)>> {
    let batch = enter(call)?;
    Ok(stock::arrival(&batch)?.map(|(r, who, at)| (r.id().to_string(), who, at)))
}

/// When the delivery of the sending project's batch `source` arrived here, if it did.
#[hdk_extern]
pub fn arrived_from(call: In<ActionHash>) -> ExternResult<Option<Timestamp>> {
    let source = enter(call)?;
    stock::arrived_from(&source)
}

/// Tick someone off at a hand-out: they received one, or how much, and leave the list (ADR
/// 0141). The receiver ticks themselves, or someone who took a role at the hand-out.
#[hdk_extern]
pub fn hand_over(call: In<give::GiveInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    give::give(input)
}

/// Undo your own tick at a hand-out.
#[hdk_extern]
pub fn undo_hand_over(call: In<ticks::TickInput>) -> ExternResult<()> {
    let input = enter(call)?;
    ticks::undo(&input)
}

/// Dispute a tick: "that didn't happen".
#[hdk_extern]
pub fn dispute_hand_over(call: In<ticks::DisputeInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    ticks::dispute(input)
}

/// Withdraw your own dispute.
#[hdk_extern]
pub fn undo_dispute(call: In<ticks::DisputeInput>) -> ExternResult<()> {
    let input = enter(call)?;
    ticks::undo_dispute(input)
}

/// A durable thing came back at a hand-out (ADR 0144).
#[hdk_extern]
pub fn take_back(call: In<ticks::ReturnInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    ticks::take_back(input)
}
