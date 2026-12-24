//! Rules for spaces (projects, events…). Public spaces share one network, the commons: this
//! DNA's base cell, where a space is its charter record and everything of the space hangs off
//! the charter's hash (ADR 0065). A private space is a clone whose seed names its creator
//! (ADR 0030, 0061) and holds that one space under the same rules.
//! Membership and signals are links from the space to their author, so they need no entries.
//! Decisions are Proposal → Vote → Outcome records (ADR 0009, 0033), links to other projects
//! (ADR 0042) and software pull requests (ADR 0086) among them. Values and their votes (ADR
//! 0041), activities (ADR 0056) and a personal service's weekly hours (ADR 0077) are records.

mod activity;
mod applied;
mod asset;
mod asset_motion;
mod availability;
mod challenge;
mod charter;
mod distribution;
mod fund;
mod governance;
mod handed;
mod handover;
mod history;
mod kind_rules;
mod kinds;
mod link;
mod links;
mod loans;
mod organizer;
mod place;
mod plan;
mod records;
mod scope_item;
mod software;
mod space;
mod util;
mod value;
mod vote;

use hdi::prelude::*;

pub use activity::{Activity, ActivityRole, RoleSuggestion, Safety, SuggestionDecline};
pub use applied::{Applied, AppliedRequests, AppliedUpdate};
pub use asset::{Asset, Source as AssetSource};
pub use asset_motion::{AssetMotion, AssetRequest, BorrowFor, Getting};
pub use availability::{AvailabilityRule, Booking};
pub use distribution::{
    batch_at, Arrival, Batch, Destination, Distribution, Source, HAND_OUT_STAGE,
};
pub use fund::{Donation, Donor, Fund, Receipt};
pub use governance::SNAPSHOT_MAX;
pub use handover::{HandOver, Side as HandOverSide};
pub use history::{ActivityCompletion, ActivityRating};
pub use kind_rules::check_scope_kind;
pub use kinds::{ImageChange, ProposalKind};
pub use link::{LinkRequest, ProjectRef};
pub use organizer::{audience, organized, Invite, Organizer, OrganizerRole};
pub use place::Place;
pub use plan::{check as check_plan, Plan, PlanStage, Rating};
pub use records::{Challenge, Outcome, Proposal, Vote, VoteChoice};
pub use scope_item::SEED_MAX as SCOPE_ITEM_SEED_MAX;
pub use software::{software_repository, SoftwareRequest};
pub use space::{
    charter_at, creator, creator_in_seed, space_creator, space_in_seed, SPACE_SEED_WORD,
};
pub(crate) use util::{create_origin, invalid, typed_entry};
pub use value::{Importance, Value};

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Charter {
    pub title: String,
    pub description: String,
    pub mode: String,
    pub subtype: String,
    pub location_label: String,
    /// The place behind `location_label`, when it was picked with coordinates (ADR 0078).
    #[serde(default)]
    pub place: Option<Place>,
    /// The phase the project was created in; later phases come from passed proposals.
    pub phase: String,
    pub tags: Vec<String>,
    /// A channel's or community's picture and cover: directory `ScopeImage` hashes (ADR 0109).
    #[serde(default)]
    pub picture: Option<EntryHash>,
    #[serde(default)]
    pub cover: Option<EntryHash>,
    /// A channel's or community's pinned items, as directory listings (ADR 0129). Set only by
    /// passed edits, so `None` when founded; on the Platform `None` pins the Network software.
    #[serde(default)]
    pub pins: Option<Vec<ActionHash>>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// The tag byte of a `Signals` link.
pub const DEMAND: u8 = 0;
pub const OPPOSE: u8 = 1;

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    Charter(Charter),
    Proposal(Proposal),
    Vote(Vote),
    Outcome(Outcome),
    Rating(Rating),
    Challenge(Challenge),
    Value(Value),
    Importance(Importance),
    Activity(Activity),
    RoleSuggestion(RoleSuggestion),
    SuggestionDecline(SuggestionDecline),
    ActivityRating(ActivityRating),
    ActivityCompletion(ActivityCompletion),
    Organizer(Organizer),
    AvailabilityRule(AvailabilityRule),
    Invite(Invite),
    Asset(Asset),
    Fund(Fund),
    Donation(Donation),
    Receipt(Receipt),
    HandOver(HandOver),
}

pass_proof::cites!(EntryTypes: Charter, Proposal, Vote, Outcome, Rating, Challenge, Value, Importance, Activity, RoleSuggestion, SuggestionDecline, ActivityRating, ActivityCompletion, Organizer, AvailabilityRule, Invite, Asset, Fund, Donation, Receipt, HandOver);

/// These may name records of other networks (`migrate_proof::refused`): directory listings and
/// holding bodies, another project's half of a link or a loan, the chat message a booking is for.
const ELSEWHERE: migrate_proof::Elsewhere = migrate_proof::Elsewhere {
    entries: &[
        UnitEntryTypes::Charter as u8,
        UnitEntryTypes::Proposal as u8,
        UnitEntryTypes::Activity as u8,
        UnitEntryTypes::Asset as u8,
        UnitEntryTypes::Fund as u8,
    ],
    links: &[],
};

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    /// "charter" anchor → the charter (private clones find their one space through it).
    ProjectCharter,
    /// Space → member agent.
    Members,
    /// Space → signalling agent; tag `[DEMAND]` or `[OPPOSE]`.
    Signals,
    /// Space → proposal.
    Proposals,
    ProposalToVotes,
    ProposalToOutcomes,
    /// Plan proposal → a member's criterion rating.
    ProposalToRatings,
    /// Proposal → a challenge to its count.
    ProposalToChallenges,
    /// Space → value.
    Values,
    /// Value → a member's importance vote.
    ValueToImportance,
    /// Space → activity.
    Activities,
    /// Activity → the member taking a role; tag `[role index]` + their `Members` link hash.
    Assignments,
    /// Activity → a role suggestion or a decline of one.
    ActivityToSuggestions,
    /// Activity → a participant's rating or completion check-in.
    ActivityToRatings,
    /// Space → an `Organizer` record (ADR 0061).
    Organizers,
    /// `recent.<UTC hour>` path → a space with activity in that hour, so indexes re-read only
    /// what changed (ADR 0065).
    Recent,
    /// A private community → a private event for its members; tag: the event's seed (ADR 0069).
    ScopeItems,
    /// A personal service → its creator's weekly hours; deleting the link removes them
    /// (ADR 0077).
    Availability,
    /// Space → itself; tag `[0]` (continues from) or `[1]` (continued by) + the other
    /// project's id (Convert, ADR 0106).
    Lineage,
    /// Space → an `Invite` record (ADR 0111).
    Invites,
    /// A manager space → an asset it records (ADR 0136).
    Assets,
    /// A space → a fund it raises, and the manager → the fund.
    Funds,
    /// A fund → a payment, refund or receipt; an asset or request → a hand-over or a change.
    AssetHistory,
    /// A borrower path (a custodian or a space, ADR 0138) → a manager-side request.
    Loans,
    /// A batch proposal → an agent on its interest list (ADR 0141).
    Claims,
    /// A hand-out activity → someone ticked off as having received some of a batch; tag: amount,
    /// batch, and the ticker's role link unless they ticked themselves (ADR 0141).
    HandedOver,
    /// A hand-out activity → a `HandedOver` tick its receiver or a role holder disputes.
    Disputed,
    /// A batch past its use-by date → the member who checked it; tag `[0]` gone off, `[1]` still
    /// good. The latest check counts.
    UseBy,
    /// A hand-out activity → a `HandedOver` tick of a durable batch that came back; tag: the
    /// role link of whoever took it back at that hand-out (ADR 0144).
    Returned,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    // Open membrane (ADR 0006): anyone may join any project.
    Ok(ValidateCallbackResult::Valid)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    if let Some(reason) = migrate_proof::refused(&op, ELSEWHERE)? {
        return invalid(reason);
    }
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => match app_entry {
            EntryTypes::Charter(c) => {
                charter::validate_create(&c, &create_origin(&action, &c)?.author)
            }
            EntryTypes::Proposal(p) => governance::validate_proposal(&p, &action),
            EntryTypes::Vote(v) => vote::validate(&v, &action),
            EntryTypes::Outcome(o) => governance::validate_outcome(&o, &action),
            EntryTypes::Rating(r) => plan::validate_rating(&r, &action),
            EntryTypes::Challenge(c) => challenge::validate(&c, &action),
            EntryTypes::Value(v) => value::validate_value(&v, &action),
            EntryTypes::Importance(i) => value::validate_importance(&i, &action),
            EntryTypes::Activity(a) => activity::validate_activity(&a, &action),
            EntryTypes::RoleSuggestion(r) => activity::validate_suggestion(&r, &action),
            EntryTypes::SuggestionDecline(d) => activity::validate_decline(&d, &action),
            EntryTypes::ActivityRating(r) => history::validate_rating(&r, &action),
            EntryTypes::ActivityCompletion(c) => history::validate_completion(&c, &action),
            EntryTypes::Organizer(o) => organizer::validate(&o, &action),
            EntryTypes::AvailabilityRule(r) => availability::validate_rule(&r, &action),
            EntryTypes::Invite(i) => organizer::validate_invite(&i, &action),
            EntryTypes::Asset(a) => asset::validate(&a, &action),
            EntryTypes::Fund(f) => fund::validate_fund(&f, &action),
            EntryTypes::Donation(d) => fund::validate_donation(&d),
            EntryTypes::Receipt(r) => fund::validate_receipt(&r),
            EntryTypes::HandOver(h) => handover::validate(&h, &action),
        },
        // Charters change through proposals; a changed vote is a new one; outcomes are history.
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. }) => {
            invalid("project records are never updated")
        }
        FlatOp::CreateRecord(OpRecord::DeleteEntry { .. }) => {
            invalid("project records are never deleted")
        }
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            links::validate_create(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink {
            original_action,
            action,
            link_type,
            ..
        }) => {
            let removal = migrate_proof::removal_origin(&action, migrate_proof::Kind::DeleteLink)?;
            if !migrate_proof::removes_own_link(&action)? {
                invalid("only the link's author can remove it")
            } else if matches!(link_type, LinkTypes::Assignments) {
                activity::validate_leave(&original_action.base_address, removal.time)
            } else {
                Ok(ValidateCallbackResult::Valid)
            }
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}
