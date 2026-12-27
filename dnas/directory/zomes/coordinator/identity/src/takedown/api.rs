//! The API for removing child abuse material (ADR 0184).

use hdk::prelude::*;

use super::act::{self, PutBackInput, Said, TakeDownInput};
use super::urgent::{self, Urgent, UrgentView};
use super::{copies, TakedownView};

/// Remove a reported item, alone: founders and moderators people voted for. Called by the
/// project network's `discussion.remove_item`, which checks the report first.
#[hdk_extern]
pub fn take_down(input: TakeDownInput) -> ExternResult<ActionHash> {
    act::take_down(input)
}

/// Every removal that counts, newest first, for anyone.
#[hdk_extern]
pub fn takedowns(_: ()) -> ExternResult<Vec<TakedownView>> {
    super::all()
}

/// The counted removals of these items, newest first (put back ones too).
#[hdk_extern]
pub fn takedowns_of(items: Vec<ActionHash>) -> ExternResult<Vec<TakedownView>> {
    super::of(items)
}

/// Vote to put an item back (`yes`) or keep it removed. More than half of the moderators who
/// may remove things put it back.
#[hdk_extern]
pub fn vote_put_back(input: PutBackInput) -> ExternResult<Vec<TakedownView>> {
    act::vote(input)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AgreedInput {
    pub since: Timestamp,
    pub said: Vec<Said>,
}

/// Whether more than half of the moderators said yes at some moment since `since`: how a report
/// they say isn't child abuse ends.
#[hdk_extern]
pub fn moderators_agreed(input: AgreedInput) -> ExternResult<bool> {
    act::agreed(input.since, input.said)
}

/// Seal a child abuse report to every moderator who may act on it; returns whom.
#[hdk_extern]
pub fn tell_moderators(input: Urgent) -> ExternResult<Vec<AgentPubKey>> {
    urgent::tell(&input)
}

/// The child abuse reports sealed to the caller, newest first.
#[hdk_extern]
pub fn urgent_reports(_: ()) -> ExternResult<Vec<UrgentView>> {
    urgent::mine()
}

/// Write a removal exactly as given, skipping `take_down`'s checks (as `submit_vouch`): tests
/// prove that validators refuse a volunteer's and readers ignore a former moderator's.
#[hdk_extern]
pub fn submit_takedown(t: identity_integrity::Takedown) -> ExternResult<ActionHash> {
    act::submit(t)
}

/// The directory's own copies of a removed item's words: its listing's title and summary, in
/// every version, or the note that lists its author's comment. The seed erases these.
#[hdk_extern]
pub fn takedown_copies(q: CopiesInput) -> ExternResult<Vec<EntryHash>> {
    copies::of(q)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct CopiesInput {
    pub item: ActionHash,
    pub listing: Option<ActionHash>,
    pub author: AgentPubKey,
}
