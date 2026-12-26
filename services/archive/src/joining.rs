//! What a device joins a network with after a reset (ADR 0175): the pass it has and, in a chat, its
//! person's admission. Without them it would be somebody else there: a key without a pass is its own
//! person.

use std::collections::BTreeSet;

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

use crate::importing::{Export, ExportPage, Moving};
use crate::Calls;

/// Every chain starts with its DNA, this proof and its key.
const START: u32 = 3;

/// The membrane proof at the start of `cell`'s own chain (`None`: it joined without one).
pub async fn joined_with(
    calls: &impl Calls,
    cell: &CellId,
) -> anyhow::Result<Option<MembraneProof>> {
    let page = ExportPage {
        from: 0,
        limit: START,
    };
    let start: Export = calls.call(cell, "migrate", "export_own", page).await?;
    start
        .records
        .iter()
        .find_map(|r| match &r.action().data {
            ActionData::AgentValidationPkg(start) => Some(start.membrane_proof.clone()),
            _ => None,
        })
        .ok_or_else(|| anyhow::anyhow!("a chain without a start"))
}

/// Whether what was written in `cell`'s network can move to another: from ADR 0188 on.
pub async fn can_move(calls: &impl Calls, cell: &CellId) -> anyhow::Result<bool> {
    let page = ExportPage {
        from: 0,
        limit: START,
    };
    let start: Export = calls.call(cell, "migrate", "export_own", page).await?;
    Ok(start.start.is_some())
}

/// The proof to join `cell`'s network with after a reset, `cell` being a clone of `role`. An
/// admission to a chat names records of the old one, so the chat puts those into it (ADR 0188).
pub async fn rejoins_with(
    calls: &impl Calls,
    role: &str,
    cell: &CellId,
) -> anyhow::Result<Option<MembraneProof>> {
    if role != "conversation" {
        return joined_with(calls, cell).await;
    }
    let proof: Option<SerializedBytes> = calls.call(cell, "messages", "rejoining", ()).await?;
    Ok(proof.map(std::sync::Arc::new))
}

/// Somebody to send a note to (the messages zome's `Again` and `InviteInput`).
#[derive(Serialize, Deserialize, Debug)]
struct Again {
    to: AgentPubKey,
    seed: String,
    proof: Option<SerializedBytes>,
}

/// Right after a chat moved, tell those a co-manager invited what lets their devices in now
/// (`messages::invited_again`); whoever moves their invitation does it, once.
pub async fn invite_again(
    to: &impl Calls,
    inbox: &CellId,
    chat: &CellId,
    moving: &Moving,
) -> anyhow::Result<()> {
    for some in moving.fresh.chunks(100) {
        let again: Vec<Again> = to
            .call(chat, "messages", "invited_again", some.to_vec())
            .await?;
        for note in again {
            let () = to.call(inbox, "messages", "send_invite", note).await?;
        }
    }
    Ok(())
}

/// A chat its person deleted (the messages zome's `DeletedChat`).
#[derive(Deserialize, Debug)]
struct Deleted {
    seed: String,
}

/// The chats this person deleted (ADR 0197), as the inboxes of the old and the new version know it.
/// Such a chat doesn't move: a device that hadn't removed its copy yet would bring it back, and one
/// that had would join it a second time.
pub async fn deleted_chats(
    from: &impl Calls,
    old_inbox: &CellId,
    to: &impl Calls,
    new_inbox: &CellId,
) -> anyhow::Result<BTreeSet<String>> {
    let was: Vec<Deleted> = from
        .call(old_inbox, "messages", "deleted_chats", ())
        .await?;
    let since: Vec<Deleted> = to.call(new_inbox, "messages", "deleted_chats", ()).await?;
    Ok(was.into_iter().chain(since).map(|d| d.seed).collect())
}
