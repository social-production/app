//! One moderator removing child abuse material (ADR 0184). The record lives here, beside the
//! board that says who moderates; the item and the report it answers are in the project network,
//! named by their hashes. Validators check what they can from the records a removal cites: its
//! author is a founder, or enough people had voted for them. Whether they still held the seat,
//! and whether the report exists, is for every reader (`identity::takedown`, `discussion`).

use hdi::prelude::*;
use sp_takedown::{check_seat_votes, is_kind, is_vote_tag};

use crate::board::BOARD_YES;
use crate::{create_origin, founders, invalid, typed_entry, EntryTypes, LinkTypes};

/// The path every removal is listed on, so anyone can read them all.
pub const TAKEDOWN_PATH: &str = "takedowns";

/// The longest sealed notice to a moderator, in bytes (a link's tag holds 1,000).
pub const URGENT_MAX: usize = 900;

/// Why its author's seat lets them remove something.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum Seat {
    /// A founder listed in `dna.yaml` (test networks).
    Founder,
    /// A founding seat given to this person (ADR 0135).
    Founding(ActionHash),
    /// Yes votes for this person on the board, by different people.
    Voted(Vec<ActionHash>),
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Takedown {
    /// The space it was in: its charter, in the commons.
    pub space: ActionHash,
    /// What was removed: the space itself, or one of its comments or messages.
    pub item: ActionHash,
    /// The space's own listing here, when the whole space was removed: pages find it by this.
    pub listing: Option<ActionHash>,
    /// `sp_takedown::KINDS`, for the public list. Never anything of the item itself.
    pub kind: String,
    /// The "Child abuse" report it answers.
    pub report: ActionHash,
    pub seat: Seat,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

pub fn validate_create(
    t: &Takedown,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    if !is_kind(&t.kind) {
        return invalid("a removal says what kind of thing was removed");
    }
    let origin = create_origin(action, t)?;
    let ok = match &t.seat {
        Seat::Founder => founders::is_founder(&origin.author)?,
        Seat::Founding(seat) => founders::seat_holder(seat)?
            .is_some_and(|(who, at)| who == origin.author && at < origin.time),
        Seat::Voted(votes) => {
            let mut voters = Vec::with_capacity(votes.len());
            for vote in votes {
                match yes_vote(vote, &origin.author)? {
                    Some((voter, at)) if at < origin.time => voters.push(voter),
                    _ => return invalid("a seat's votes are earlier yes votes for its holder"),
                }
            }
            if let Err(reason) = check_seat_votes(&voters) {
                return invalid(&reason);
            }
            true
        }
    };
    if ok {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("only a moderator removes something")
    }
}

/// Who said yes to `moderator` in the board vote at `hash`, and when.
fn yes_vote(
    hash: &ActionHash,
    moderator: &AgentPubKey,
) -> ExternResult<Option<(AgentPubKey, Timestamp)>> {
    let record = must_get_valid_record(hash.clone())?;
    let scoped: ScopedLinkType = LinkTypes::BoardVotes.try_into()?;
    let ActionData::CreateLink(link) = &record.action().data else {
        return Ok(None);
    };
    if link.zome_index != scoped.zome_index
        || link.link_type != scoped.zome_type
        || link.base_address != AnyLinkableHash::from(moderator.clone())
        || pass_proof::own_tag(&link.tag) != [BOARD_YES]
    {
        return Ok(None);
    }
    // A board vote's target is its voter (`board.rs`).
    let voter = link.target_address.clone().into_agent_pub_key();
    let at = migrate_proof::record_time(&record)?;
    Ok(voter.map(|v| (v, at)))
}

/// A removal is listed by its author: for everyone, on the item and on its directory listing.
pub fn validate_listing(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let Some((record, t)) = takedown_at(&action.target_address)? else {
        return invalid("a removal's listing points at a removal");
    };
    if migrate_proof::record_author(&record)? != migrate_proof::link_origin(action)?.author {
        return invalid("moderators list only their own removals");
    }
    let path = AnyLinkableHash::from(Path::from(TAKEDOWN_PATH).path_entry_hash()?);
    let bases = [Some(t.item), t.listing].into_iter().flatten();
    if action.base_address == path
        || bases
            .map(AnyLinkableHash::from)
            .any(|b| b == action.base_address)
    {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("a removal is listed for everyone and on its item")
    }
}

/// People vote on putting an item back as themselves; readers count moderators only.
pub fn validate_vote(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let author = migrate_proof::link_origin(action)?.author;
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(&author) {
        return invalid("people vote as themselves");
    }
    if !is_vote_tag(pass_proof::own_tag(&action.tag)) {
        return invalid("a vote puts the item back or keeps it removed");
    }
    if takedown_at(&action.base_address)?.is_none() {
        return invalid("a vote to put something back is on its removal");
    }
    Ok(ValidateCallbackResult::Valid)
}

/// A report for one moderator's eyes: sealed, from the reporter.
pub fn validate_urgent(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let author = migrate_proof::link_origin(action)?.author;
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(&author) {
        return invalid("an urgent report is signed by its reporter");
    }
    if action.base_address.clone().into_agent_pub_key().is_none() {
        return invalid("an urgent report is for a person");
    }
    if pass_proof::own_tag(&action.tag).len() > URGENT_MAX {
        return invalid("an urgent report is a short sealed notice");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn takedown_at(address: &AnyLinkableHash) -> ExternResult<Option<(Record, Takedown)>> {
    let Some(hash) = address.clone().into_action_hash() else {
        return Ok(None);
    };
    let record = must_get_valid_record(hash)?;
    Ok(match typed_entry(&record)? {
        Some(EntryTypes::Takedown(t)) => Some((record, t)),
        _ => None,
    })
}
