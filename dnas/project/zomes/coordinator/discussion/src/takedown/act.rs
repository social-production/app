//! Telling moderators about a child abuse report, and one of them removing what it is about
//! (ADR 0184).

use acting::create_link;
use discussion_integrity::{pointer_tag, LinkTypes, Pointer};
use hdk::prelude::*;

use super::{directory, facts, is_child_abuse, pointers};
use crate::report_view::ModerationView;
use crate::{anchor, guest, message_reports, reports, scope};

/// What the public list calls an item: a space by its mode, else a comment or a chat message.
fn kind_of(item: &ActionHash, mode: &str) -> ExternResult<&'static str> {
    let discussion = matches!(mode, "thread" | "post");
    if *item != anchor()? {
        return Ok(if discussion { "comment" } else { "message" });
    }
    Ok(match mode {
        "event" => "event",
        "help-request" => "request",
        "thread" => "thread",
        "post" => "post",
        _ => "project",
    })
}

#[derive(Serialize, Debug)]
struct Urgent {
    space: ActionHash,
    seed: String,
    item: ActionHash,
    kind: String,
    report: ActionHash,
}

#[derive(Serialize, Debug)]
struct Tell {
    urgent: Urgent,
    author: AgentPubKey,
}

/// Tell every moderator who may act about a report just written; returns whom. Nobody outside
/// a private space hears of what is in it.
pub fn tell(
    item: ActionHash,
    report: ActionHash,
    author: AgentPubKey,
) -> ExternResult<Vec<AgentPubKey>> {
    let facts = facts()?;
    if !facts.public {
        return Ok(Vec::new());
    }
    let urgent = Urgent {
        space: anchor()?,
        kind: kind_of(&item, &facts.mode)?.into(),
        seed: facts.seed,
        item,
        report,
    };
    directory("tell_moderators", Tell { urgent, author })
}

#[derive(Serialize, Debug)]
struct TakeDown {
    space: ActionHash,
    item: ActionHash,
    kind: String,
    report: ActionHash,
    seed: Option<String>,
}

/// Remove what a child abuse report is about, alone (founders and moderators people voted for).
/// The directory's record comes first: without it, the pointer means nothing.
pub fn remove(report_id: &ActionHash) -> ExternResult<ModerationView> {
    let Some((_, report)) = reports::decode(report_id)? else {
        return Err(guest("This report isn't here yet. Try again in a moment."));
    };
    if !is_child_abuse(&report) {
        return Err(guest("Members' votes decide this report."));
    }
    let facts = facts()?;
    if !facts.public {
        return Err(guest("Moderators can't act in private spaces."));
    }
    let space = anchor()?;
    let item = report.target;
    let whole = item == space;
    let takedown: ActionHash = directory(
        "take_down",
        TakeDown {
            space: space.clone(),
            item: item.clone(),
            kind: kind_of(&item, &facts.mode)?.into(),
            report: report_id.clone(),
            seed: whole.then_some(facts.seed),
        },
    )?;
    submit_pointer(PointerInput {
        item: item.clone(),
        report: report_id.clone(),
        takedown,
    })?;
    scope::touch()?;
    if whole {
        reports::status()
    } else {
        message_reports::status(&item)
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PointerInput {
    pub item: ActionHash,
    pub report: ActionHash,
    pub takedown: ActionHash,
}

/// Point readers of this space at a removal, once. Tests call it with forged ones.
pub fn submit_pointer(p: PointerInput) -> ExternResult<()> {
    let tag = pointer_tag(&Pointer {
        report: p.report,
        takedown: p.takedown,
    });
    if pointers()?.iter().any(|seen| seen.tag == tag) {
        return Ok(());
    }
    create_link(anchor()?, p.item, LinkTypes::Takedowns, LinkTag::new(tag))?;
    Ok(())
}

/// A removal the directory lists, to check against this network's reports.
#[derive(Serialize, Deserialize, Debug)]
pub struct Claim {
    pub item: ActionHash,
    pub report: ActionHash,
}

/// Whether each removal answers a real child abuse report about its item.
pub fn answers(claims: Vec<Claim>) -> ExternResult<Vec<bool>> {
    claims
        .into_iter()
        .map(|c| {
            Ok(reports::decode(&c.report)?
                .is_some_and(|(_, r)| is_child_abuse(&r) && r.target == c.item))
        })
        .collect()
}
