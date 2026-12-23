//! Identity rules for the directory DNA (docs/GOVERNANCE.md#standing, docs/plans/M1-identity.md).
//! Every rule here is re-checked by every validator. Pure maths lives in `sp_governance`.

mod block;
mod board;
mod bot_review;
mod chain;
mod device;
mod feedback;
mod feedback_comment;
mod follow;
mod founders;
mod listing;
mod notes;
mod profile;
mod standing;
mod vouch;

use hdi::prelude::*;

pub use block::Block;
pub use board::{active_path, BOARD_NEUTRAL, BOARD_NO, BOARD_PATH, BOARD_YES, VOLUNTEER, WITHDRAW};
pub use bot_review::{MARK_BOT, MARK_CLEAR, VOTE_BOT, VOTE_REAL};
pub(crate) use chain::{
    create_origin, earlier_creates, invalid, prev_action, prev_action_of, typed_entry,
};
pub use feedback::{FEEDBACK_DESCRIPTION_MAX, VOTE_DOWN, VOTE_UP};
pub use feedback_comment::{FeedbackComment, FEEDBACK_COMMENT_MAX};
pub use founders::{founder_agents, founding_key, DirectoryProperties, Founder, FoundingSeat};
pub use holo_hash::AgentPubKeyB64;
pub use listing::ProjectListing;
pub use notes::{CommentNote, Cover, ScopeImage, COVER_MAX_BYTES};

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Profile {
    pub name: String,
    pub bio: String,
    pub home_area: String,
    pub avatar: Option<Avatar>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Avatar {
    pub mime: String,
    #[serde(with = "serde_bytes")]
    pub bytes: Vec<u8>,
}

/// How the voucher shows it holds Full standing when the vouch is written.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum StandingProof {
    Founder,
    Grant(ActionHash),
    /// A founding seat given to this agent (ADR 0135).
    Seat(ActionHash),
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Vouch {
    pub vouchee: AgentPubKey,
    pub voucher_standing: StandingProof,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum Evidence {
    /// Action hashes of `Vouch` records for the grantee.
    Vouches(Vec<ActionHash>),
    /// Proven from the grantee's own chain.
    SteadyActivity,
}

/// The grantee claims Full standing for itself; validators re-check the evidence.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct StandingGrant {
    pub evidence: Evidence,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// One side of a device pairing. A link is complete when both agents wrote one.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct DeviceLink {
    pub primary: AgentPubKey,
    pub device: AgentPubKey,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum FeedbackKind {
    Bug,
    Suggestion,
}

/// A platform bug report or suggestion (web's Feedback page).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Feedback {
    pub kind: FeedbackKind,
    pub title: String,
    pub description: String,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    Profile(Profile),
    Vouch(Vouch),
    StandingGrant(StandingGrant),
    DeviceLink(DeviceLink),
    ProjectListing(ProjectListing),
    Feedback(Feedback),
    FeedbackComment(FeedbackComment),
    Cover(Cover),
    CommentNote(CommentNote),
    ScopeImage(ScopeImage),
    FoundingSeat(FoundingSeat),
    #[entry_type(visibility = "private")]
    Block(Block),
}

pass_proof::cites!(EntryTypes: Profile, Vouch, StandingGrant, ProjectListing, Feedback, FeedbackComment, Cover, CommentNote);

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    AgentToProfile,
    AllPeople,
    VoucheeToVouches,
    AgentToGrants,
    AgentToDeviceLinks,
    AllProjects,
    AgentToListings,
    // Follows (ADR 0054).
    Follows,
    Followers,
    FollowAccepts,
    FollowRejects,
    RequiresFollowApproval,
    // Feedback: "feedback" anchor → item; item → voter, tag `[VOTE_UP]` or `[VOTE_DOWN]`.
    AllFeedback,
    FeedbackVotes,
    // Bot reviews (ADR 0074): account → marker / voter / itself; never deleted.
    BotMarks,
    BotReviewVotes,
    ReReviews,
    // Moderators, weekly active and deactivation (ADRs 0095, 0088); never deleted.
    BoardCandidacy,
    BoardVotes,
    Active,
    Deactivated,
    // Feedback comments: item → comment; comment → the person who likes it.
    FeedbackComments,
    FeedbackCommentLikes,
    // A profile's cover, and the notes listing someone's comments (notes.rs).
    AgentToCover,
    AgentToComments,
    // The "founding" anchor → each founding seat, by the founding key (ADR 0135).
    FoundingSeats,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    // Open membrane (ADR 0006): anyone may join the directory.
    Ok(ValidateCallbackResult::Valid)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => {
            validate_create(&app_entry, &action)
        }
        FlatOp::CreateEntry(OpEntry::UpdateEntry {
            app_entry, action, ..
        })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry {
            app_entry, action, ..
        }) => match app_entry {
            EntryTypes::Profile(p) => profile::validate_update(&p, &action),
            EntryTypes::ProjectListing(l) => listing::validate_update(&l, &action),
            _ => invalid("only profiles and project listings can be updated"),
        },
        FlatOp::CreateRecord(OpRecord::DeleteEntry { action, .. }) => validate_delete(&action),
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            validate_create_link(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink {
            link_type: LinkTypes::BotMarks | LinkTypes::BotReviewVotes | LinkTypes::ReReviews,
            ..
        }) => invalid("bot marks and review votes are never taken back; a newer one counts"),
        FlatOp::Link(OpLink::DeleteLink {
            link_type:
                LinkTypes::BoardCandidacy
                | LinkTypes::BoardVotes
                | LinkTypes::Active
                | LinkTypes::Deactivated,
            ..
        }) => invalid("moderator, active and deactivation links are never taken back"),
        FlatOp::AgentActivity(OpActivity::CloseChain { action, .. }) => {
            board::validate_close_chain(&prev_action_of(action.prev_action())?)
        }
        FlatOp::Link(OpLink::DeleteLink { action, .. })
            if !migrate_proof::removes_own_link(&action)? =>
        {
            invalid("only the link author can remove it")
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

fn validate_create(
    entry: &EntryTypes,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    match entry {
        EntryTypes::Profile(p) => profile::validate_fields(p),
        EntryTypes::Vouch(v) => vouch::validate_create(v, action),
        EntryTypes::StandingGrant(g) => standing::validate_create(g, action),
        EntryTypes::DeviceLink(d) => device::validate_create(d, action),
        EntryTypes::ProjectListing(l) => listing::validate_create(l, action),
        EntryTypes::Feedback(f) => feedback::validate_fields(f),
        EntryTypes::FeedbackComment(c) => feedback_comment::validate_create(c),
        EntryTypes::Cover(c) => notes::validate_cover(c),
        EntryTypes::CommentNote(n) => notes::validate_note(n),
        EntryTypes::ScopeImage(i) => notes::validate_scope_image(i),
        EntryTypes::FoundingSeat(seat) => founders::validate_seat(seat, action),
        EntryTypes::Block(b) => block::validate_create(b, action),
    }
}

/// Vouches, device links, covers, comment notes and blocks can be withdrawn by their author.
fn validate_delete(action: &TypedAction<DeleteData>) -> ExternResult<ValidateCallbackResult> {
    let original = must_get_valid_record(action.deletes_address.clone())?;
    let deletable = matches!(
        typed_entry(&original)?,
        Some(
            EntryTypes::Vouch(_)
                | EntryTypes::DeviceLink(_)
                | EntryTypes::Cover(_)
                | EntryTypes::CommentNote(_)
                | EntryTypes::Block(_)
        )
    );
    if !deletable {
        return invalid("only vouches, device links, covers, notes and blocks can be withdrawn");
    }
    if !migrate_proof::removes_own_entry(action)? {
        return invalid("only the author can withdraw this");
    }
    Ok(ValidateCallbackResult::Valid)
}

/// Links that describe an agent must be written by that agent.
fn validate_create_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    match link_type {
        LinkTypes::AgentToProfile
        | LinkTypes::AgentToGrants
        | LinkTypes::AgentToListings
        | LinkTypes::AgentToCover
        | LinkTypes::AgentToComments => {
            let base = action.base_address.clone().into_agent_pub_key();
            if base == Some(migrate_proof::link_origin(action)?.author) {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid(
                    "agents can only link their own profile, grants, listings, cover and comments",
                )
            }
        }
        LinkTypes::Follows
        | LinkTypes::Followers
        | LinkTypes::FollowAccepts
        | LinkTypes::FollowRejects
        | LinkTypes::RequiresFollowApproval => follow::validate_create_link(link_type, action),
        LinkTypes::AllFeedback => feedback::validate_listing_link(action),
        LinkTypes::FeedbackVotes => feedback::validate_vote_link(action),
        LinkTypes::FeedbackComments => feedback_comment::validate_comment_link(action),
        LinkTypes::FeedbackCommentLikes => feedback_comment::validate_like_link(action),
        LinkTypes::BotMarks | LinkTypes::BotReviewVotes | LinkTypes::ReReviews => {
            bot_review::validate_create_link(link_type, action)
        }
        LinkTypes::BoardCandidacy
        | LinkTypes::BoardVotes
        | LinkTypes::Active
        | LinkTypes::Deactivated => board::validate_create_link(link_type, action),
        LinkTypes::FoundingSeats => founders::validate_seat_link(action),
        _ => Ok(ValidateCallbackResult::Valid),
    }
}
