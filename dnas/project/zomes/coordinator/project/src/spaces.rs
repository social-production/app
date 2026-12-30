//! Which spaces to look at (ADR 0065): the caller's own, for the rail, notifications and
//! public chats; and the ones written to lately, for an index.

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::{space_creator, LinkTypes, OPPOSE};

use crate::own;
use crate::Stance;

/// Two weeks and a little.
const MOST_HOURS: usize = 400;

/// Spaces whose chat the caller wrote in (the discussion zome of this cell).
fn chat_spaces() -> ExternResult<Vec<ActionHash>> {
    match call(
        CallTargetCell::Local,
        ZomeName::from("discussion"),
        "my_chat_spaces".into(),
        None,
        (),
    )? {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(wasm_error!(WasmErrorInner::Guest(format!(
            "discussion/my_chat_spaces: {other:?}"
        )))),
    }
}

/// One of the caller's spaces, with its creator (the UI names it `<creator>.space.<id>`).
#[derive(Serialize, Deserialize, Debug)]
pub struct MySpace {
    pub space: ActionHash,
    pub creator: AgentPubKey,
}

/// Every space the caller is a member of or wrote in the chat of, from its own chain (ADR
/// 0065): the commons' replacement for "the project clones on this node".
#[hdk_extern]
pub fn my_spaces(_: ()) -> ExternResult<Vec<MySpace>> {
    let members = own::live_anywhere(LinkTypes::Members)?
        .into_iter()
        .filter_map(|(_, link)| link.base_address.into_action_hash());
    let mut spaces: Vec<ActionHash> = Vec::new();
    for space in members.chain(chat_spaces()?) {
        if !spaces.contains(&space) {
            spaces.push(space);
        }
    }
    // A removed space's charter may be erased, and one unreadable space would fail them all.
    let removed = space_scope::removed(&spaces)?;
    let mut out: Vec<MySpace> = Vec::new();
    for space in spaces.into_iter().filter(|s| !removed.contains(s)) {
        if let Some(creator) = space_creator(&space)? {
            out.push(MySpace { space, creator });
        }
    }
    Ok(out)
}

/// Whether moderators can see the current space, what kind it is, and its seed.
#[derive(Serialize, Deserialize, Debug)]
pub struct SpaceFacts {
    pub public: bool,
    pub mode: String,
    pub seed: String,
}

pub fn facts() -> ExternResult<SpaceFacts> {
    let (charter, _) = crate::charter::base()?
        .ok_or_else(|| space_scope::guest("This isn't here yet. Try again in a moment."))?;
    Ok(SpaceFacts {
        public: project_integrity::creator()?.is_none(),
        mode: charter.mode,
        seed: space_scope::seed()?,
    })
}

/// The caller's live Support or Oppose on a space.
#[derive(Serialize, Deserialize, Debug)]
pub struct MySignal {
    pub space: ActionHash,
    pub stance: Stance,
}

/// The caller's signal on every space of this cell, from its own chain: feed cards come from
/// an index that knows only the counts, so this colours the viewer's own vote at once.
#[hdk_extern]
pub fn my_signals(_: ()) -> ExternResult<Vec<MySignal>> {
    let mut out: Vec<MySignal> = Vec::new();
    for (_, link) in own::live_anywhere(LinkTypes::Signals)? {
        let Some(space) = link.base_address.into_action_hash() else {
            continue;
        };
        let stance = match link.tag.0.first() {
            Some(&OPPOSE) => Stance::Oppose,
            _ => Stance::Demand,
        };
        // A newer signal on the same space replaces an older one (chain order).
        out.retain(|s| s.space != space);
        out.push(MySignal { space, stance });
    }
    Ok(out)
}

/// Spaces written to in any of `hours` (hours since the Unix epoch): what an index re-reads.
#[hdk_extern]
pub fn active_spaces(hours: Vec<i64>) -> ExternResult<Vec<ActionHash>> {
    let all = space_scope::active_in(&hours)?.into_iter().flatten();
    Ok(all.collect::<BTreeSet<_>>().into_iter().collect())
}

/// Spaces written to in each of `hours`, in the order asked: which to read first when a page shows
/// the newest of many, and which a repeated look may skip (ADR 0210).
#[hdk_extern]
pub fn active_by_hour(hours: Vec<i64>) -> ExternResult<Vec<Vec<ActionHash>>> {
    if hours.len() > MOST_HOURS {
        return Err(space_scope::guest("That is too long ago."));
    }
    space_scope::active_in(&hours)
}
