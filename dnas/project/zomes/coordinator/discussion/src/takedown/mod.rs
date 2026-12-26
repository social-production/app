//! What a moderator removed from this space (ADR 0184). The directory keeps the removals, beside
//! the board that says who moderates; `Takedowns` links here point at them, so a space with none
//! costs nothing extra to read. Everything below asks the directory only once there is one.

pub mod act;
pub mod api;
mod behind;

use std::collections::{BTreeMap, BTreeSet};

use discussion_integrity::{pointer_in, LinkTypes, Pointer, Report};
use hdk::prelude::*;
use sp_moderation::Reason;

use crate::report_links::{self, Seen};
use crate::report_view::{bare_view, visible, ModerationView, RemovalView};
use crate::{anchor, guest, scope};

/// Mirrors the directory's `TakedownView` (the fields used here).
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Takedown {
    pub id: ActionHash,
    pub by: AgentPubKey,
    pub at: Timestamp,
    pub item: ActionHash,
    pub report: ActionHash,
    pub put_back: Option<PutBack>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PutBack {
    pub at: Timestamp,
}

/// Mirrors the project zome's `SpaceFacts`.
#[derive(Deserialize, Debug)]
pub struct SpaceFacts {
    /// In the commons, where moderators can see it. A private space's clone is its members'.
    pub public: bool,
    pub mode: String,
    pub seed: String,
}

pub fn facts() -> ExternResult<SpaceFacts> {
    scope::call_project("space_facts")
}

pub fn is_child_abuse(report: &Report) -> bool {
    Reason::parse(&report.reason) == Some(Reason::ChildAbuse)
}

pub(crate) fn directory<I, O>(func: &str, input: I) -> ExternResult<O>
where
    I: Serialize + std::fmt::Debug,
    O: serde::de::DeserializeOwned + std::fmt::Debug,
{
    match call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        func.into(),
        None,
        input,
    )? {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(guest(&format!("identity/{func}: {other:?}"))),
    }
}

/// The items `pointers` name that are removed now.
pub fn standing(pointers: &[Seen]) -> ExternResult<BTreeSet<ActionHash>> {
    Ok(judged(pointers)?
        .into_iter()
        .filter(|t| t.put_back.is_none())
        .map(|t| t.item)
        .collect())
}

/// The counted removals `pointers` name, put back ones too.
fn judged(pointers: &[Seen]) -> ExternResult<Vec<Takedown>> {
    let mut named: BTreeMap<ActionHash, Vec<Pointer>> = BTreeMap::new();
    for p in pointers {
        if let (Some(item), Some(pointer)) =
            (p.target.clone().into_action_hash(), pointer_in(&p.tag))
        {
            named.entry(item).or_default().push(pointer);
        }
    }
    if named.is_empty() {
        return Ok(Vec::new());
    }
    let items: Vec<ActionHash> = named.keys().cloned().collect();
    let mut found: Vec<Takedown> = directory("takedowns_of", items)?;
    found.retain(|t| {
        named.get(&t.item).is_some_and(|ps| {
            ps.iter()
                .any(|p| p.takedown == t.id && p.report == t.report)
        })
    });
    Ok(found)
}

/// This space's pointers.
pub fn pointers() -> ExternResult<Vec<Seen>> {
    report_links::on(&anchor()?, LinkTypes::Takedowns)
}

/// Whether any of `items`, all in this space, is removed now.
pub fn any_gone(items: &[ActionHash]) -> ExternResult<bool> {
    let mut found = pointers()?;
    found.retain(|p| {
        p.target
            .clone()
            .into_action_hash()
            .is_some_and(|t| items.contains(&t))
    });
    Ok(!standing(&found)?.is_empty())
}

/// What moderators decided about an item with these reports.
pub enum Decided {
    /// Removed: this is all there is to say about it.
    Removed(Box<ModerationView>),
    /// Reports that ended because moderators put the item back.
    Ended(BTreeSet<ActionHash>),
}

pub fn decided(item: &ActionHash, found: &[(Record, Report)]) -> ExternResult<Decided> {
    if !found.iter().any(|(_, r)| is_child_abuse(r)) {
        return Ok(Decided::Ended(BTreeSet::new()));
    }
    let mut pointers = pointers()?;
    let base = AnyLinkableHash::from(item.clone());
    pointers.retain(|p| p.target == base);
    let judged = judged(&pointers)?;
    for t in judged.iter().filter(|t| t.put_back.is_none()) {
        if let Some((record, report)) = found.iter().find(|(r, _)| *r.action_address() == t.report)
        {
            let mut view = bare_view(record, report)?;
            view.resolution = "removed".into();
            return Ok(Decided::Removed(Box::new(ModerationView {
                state: "removed".into(),
                report: Some(view),
                removal: Some(RemovalView {
                    id: t.id.clone(),
                    by: t.by.clone(),
                    at: t.at,
                }),
                ..visible()
            })));
        }
    }
    Ok(Decided::Ended(
        judged
            .into_iter()
            .filter(|t| t.put_back.is_some())
            .map(|t| t.report)
            .collect(),
    ))
}

#[derive(Serialize, Debug)]
struct Said {
    by: AgentPubKey,
    at: Timestamp,
    yes: bool,
}

#[derive(Serialize, Debug)]
struct Agreed {
    since: Timestamp,
    said: Vec<Said>,
}

/// Whether more than half of the moderators said that this report isn't child abuse (their no
/// votes on it). Nobody else's votes end one (`sp_moderation::replay`).
pub fn cleared(since: Timestamp, votes: &[Seen]) -> ExternResult<bool> {
    let said: Vec<Said> = votes
        .iter()
        .map(|v| Said {
            by: v.author.clone(),
            at: v.at,
            yes: v.tag.as_slice() == [sp_moderation::NO],
        })
        .collect();
    if !said.iter().any(|s| s.yes) {
        return Ok(false);
    }
    directory("moderators_agreed", Agreed { since, said })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `space_scope::removed` reads these links by number, as it can't use this zome's types.
    #[test]
    fn takedowns_keep_their_number() {
        assert_eq!(LinkTypes::Takedowns as u8, 4);
    }
}
