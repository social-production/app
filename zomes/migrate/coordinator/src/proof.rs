//! The old → new links (ADR 0131 amendment). The link's tag holds the old signed action, so a
//! reader on the new network alone can check that the old hash is that action's hash and that
//! the action's author (whose key is the same on both networks) made the link. Anyone else's
//! link counts only when the new record is a carried copy of that very action (ADR 0146), so
//! nobody can point someone else's old record at a record of their own.
//!
//! The health zome's generic link carries it, tagged `MIGRATED` first, from the old hash (a base
//! that needs no entry) to the new one. An old action too big for a tag (an invitation, a sealed
//! note) is left out of it, and the new record then has to show what it was, as a carried one does.

use hdk::prelude::*;
use health_integrity::LinkTypes;
use migrate_proof::{moved_copy, proof_in};

use crate::import::Earlier;

pub const MIGRATED: &[u8] = b"migrated:";
/// How long an old network is kept, and a day.
const KEPT_US: i64 = 31 * 24 * 3600 * 1_000_000;
/// Holochain refuses tags over 1 000 bytes.
const TAG_MAX: usize = 1_000;

#[derive(Serialize, Deserialize, Debug)]
struct Proof {
    action: Action,
    signature: Signature,
}

/// Link `old` to `new` with proof.
pub fn link(old: &SignedActionHashed, new: &ActionHash) -> ExternResult<()> {
    let proof = Proof {
        action: old.action().clone(),
        signature: old.signature().clone(),
    };
    let mut tag = MIGRATED.to_vec();
    tag.extend(encode(&proof).map_err(|e| wasm_error!(e))?);
    if tag.len() > TAG_MAX {
        tag.truncate(MIGRATED.len());
    }
    let base = AnyLinkableHash::from(old.as_hash().clone());
    create_link(
        base,
        new.clone(),
        LinkTypes::AllHeartbeats,
        LinkTag::new(tag),
    )?;
    Ok(())
}

/// Link the names `record` had before the network it comes from now, too (ADR 0188). A node keeps an
/// old network for 30 days, so after two resets in a month it still has the first one, and would
/// move everything from there a second time.
pub fn link_earlier(record: &Record, earlier: &Earlier, new: &ActionHash) -> ExternResult<()> {
    let age = sys_time()?.as_micros() - record.action().timestamp().as_micros();
    if age > KEPT_US {
        return Ok(());
    }
    if let Some(proof) = proof_in(&earlier.proof) {
        let first = ActionHashed::from_content_sync(proof.action);
        link(
            &SignedActionHashed::with_presigned(first, proof.signature),
            new,
        )?;
    }
    for stop in &earlier.stops {
        let base = AnyLinkableHash::from(hash_action(stop.record.clone())?);
        let tag = LinkTag::new(MIGRATED.to_vec());
        create_link(base, new.clone(), LinkTypes::AllHeartbeats, tag)?;
    }
    Ok(())
}

/// The new hash each of `old` moved to. Its author's own link wins; otherwise the earliest
/// carried copy (ADR 0146), so everyone following it lands on the same record.
pub fn moved_to(old: &[ActionHash]) -> ExternResult<Vec<Option<ActionHash>>> {
    if old.is_empty() {
        return Ok(Vec::new());
    }
    let filter = LinkQuery::try_new(old[0].clone(), LinkTypes::AllHeartbeats)?.link_type;
    let inputs = old
        .iter()
        .map(|hash| {
            let query = LinkQuery::new(hash.clone(), filter.clone())
                .tag_prefix(LinkTag::new(MIGRATED.to_vec()));
            GetLinksInput::from_query(query, GetOptions::default())
        })
        .collect();
    let found = HDK.with(|h| h.borrow().get_links(inputs))?;
    old.iter()
        .zip(found)
        .map(|(old, links)| pick(old, links))
        .collect()
}

fn pick(old: &ActionHash, mut links: Vec<Link>) -> ExternResult<Option<ActionHash>> {
    links.sort_by(|a, b| {
        (a.timestamp, &a.create_link_hash).cmp(&(b.timestamp, &b.create_link_hash))
    });
    let mut carried = None;
    for link in links {
        let Some(new) = link.target.clone().into_action_hash() else {
            continue;
        };
        if by_its_author(old, &link)? {
            return Ok(Some(new));
        }
        if carried.is_none() && carried_copy(old, &new, &link.author)? {
            carried = Some(new);
        }
    }
    Ok(carried)
}

/// The link holds `old` itself, signed by whoever made the link.
fn by_its_author(old: &ActionHash, link: &Link) -> ExternResult<bool> {
    let proof = link.tag.0.strip_prefix(MIGRATED).unwrap_or_default();
    let Ok(proof) = decode::<_, Proof>(proof) else {
        return Ok(false);
    };
    Ok(proof.action.author() == &link.author
        && hash_action(proof.action.clone())? == *old
        && verify_signature(link.author.clone(), proof.signature, proof.action)?)
}

/// The record at `new` was written by `carrier` right after a `MigratedFrom` proof of `old`.
fn carried_copy(old: &ActionHash, new: &ActionHash, carrier: &AgentPubKey) -> ExternResult<bool> {
    let find = |hash: &ActionHash| get(hash.clone(), GetOptions::default());
    let by_carrier = find(new)?.is_some_and(|r| r.action().author() == carrier);
    Ok(by_carrier && moved_copy(new, old, &find)?)
}
