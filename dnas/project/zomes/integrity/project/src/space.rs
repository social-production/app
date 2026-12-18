//! Spaces (ADR 0065): a project, event or other public space is a charter record in the
//! commons (the project DNA's base cell, no network seed); a private space is a clone whose
//! seed names its creator and holds that one space. A space's id is its charter's create
//! action hash, and every record of the space hangs off it, so validators read the creator and
//! kind from the charter itself rather than from the network seed.

use hdi::prelude::*;
use holo_hash::{ActionHashB64, AgentPubKeyB64};

use crate::{typed_entry, Charter, EntryTypes, Outcome, Proposal, ProposalKind};

/// The clone's creator, from the network seed; `None` in the commons (the base cell).
pub fn creator() -> ExternResult<Option<AgentPubKey>> {
    Ok(creator_in_seed(&dna_info()?.modifiers.network_seed))
}

/// `<creator key>.<nonce>` → the creator key.
pub fn creator_in_seed(seed: &str) -> Option<AgentPubKey> {
    let (key, nonce) = seed.split_once('.')?;
    if nonce.is_empty() {
        return None;
    }
    AgentPubKeyB64::from_b64_str(key).ok().map(Into::into)
}

/// The word in a directory listing's seed that marks a commons space: `<creator>.space.<id>`.
pub const SPACE_SEED_WORD: &str = "space";

/// A commons space named by a directory listing's seed (`<creator>.space.<charter hash>`).
pub fn space_in_seed(seed: &str) -> Option<ActionHash> {
    let mut parts = seed.splitn(3, '.');
    let (_creator, word, id) = (parts.next()?, parts.next()?, parts.next()?);
    if word != SPACE_SEED_WORD {
        return None;
    }
    ActionHashB64::from_b64_str(id).ok().map(Into::into)
}

/// The charter at `space` and who wrote it (the space's creator), or `None` when `space` isn't
/// a charter.
pub fn charter_at(space: &ActionHash) -> ExternResult<Option<(Charter, AgentPubKey)>> {
    let record = must_get_valid_record(space.clone())?;
    let author = migrate_proof::record_author(&record)?;
    match typed_entry(&record)? {
        Some(EntryTypes::Charter(c)) => Ok(Some((c, author))),
        _ => Ok(None),
    }
}

/// The creator of the space at `space` (`None` when it isn't a space).
pub fn space_creator(space: &ActionHash) -> ExternResult<Option<AgentPubKey>> {
    Ok(charter_at(space)?.map(|(_, author)| author))
}

/// `base` is a space (a charter's create action).
pub fn is_space(base: &AnyLinkableHash) -> ExternResult<bool> {
    match base.clone().into_action_hash() {
        Some(hash) => Ok(charter_at(&hash)?.is_some()),
        None => Ok(false),
    }
}

/// A #platform project (ADR 0095, 0109): any Full member may vote on it, members or not.
pub(crate) fn platform_tagged(space: &ActionHash) -> ExternResult<bool> {
    Ok(crate::charter_at(space)?.is_some_and(|(charter, _)| {
        sp_scope::votes_open(&charter.mode, &charter.title, &charter.tags)
    }))
}

/// A personal service's creator saves its request settings without a vote (ADR 0076).
pub(crate) fn personal_settings(mode: &str, kind: &crate::ProposalKind) -> bool {
    mode == "personal-service" && matches!(kind, crate::ProposalKind::RequestSettings { .. })
}

/// The Network software's prebuilt operations plan (ADR 0130): its founder's organisation plan,
/// proposed within `sp_scope::NETWORK_SOFTWARE_FOUNDING_MICROS` of founding and closed by them,
/// passes without votes, so the service starts in Activity like any service that ran its course.
pub(crate) fn founding_plan(
    proposal: &crate::Proposal,
    proposed_record: &Record,
    closer: &AgentPubKey,
) -> ExternResult<bool> {
    use sp_governance::plans::PlanKind;
    if !matches!(&proposal.kind, crate::ProposalKind::Plan(p) if p.kind == PlanKind::Organisation) {
        return Ok(false);
    }
    let space = must_get_valid_record(proposal.space.clone())?;
    let Some(EntryTypes::Charter(c)) = typed_entry(&space)? else {
        return Ok(false);
    };
    let founder = migrate_proof::record_author(&space)?;
    let proposer = migrate_proof::record_author(proposed_record)?;
    let after = migrate_proof::record_time(proposed_record)?.as_micros()
        - migrate_proof::record_time(&space)?.as_micros();
    Ok(sp_scope::is_network_software(&c.mode, &c.title, &c.tags)
        && proposer == founder
        && closer == &founder
        && (0..=sp_scope::NETWORK_SOFTWARE_FOUNDING_MICROS).contains(&after))
}

/// Proposals that pass at once, without votes: an organizer's (ADR 0061), the Network
/// software's founding plan (ADR 0130), a personal service creator's request settings (ADR 0076).
pub(crate) fn passes_unvoted(
    proposal: &Proposal,
    proposal_record: &Record,
    o: &Outcome,
    action: &TypedAction<CreateData>,
) -> ExternResult<bool> {
    let mirrored = proposal.kind.mirrored();
    if !mirrored && crate::organized()? {
        return Ok(true);
    }
    let closer = crate::create_origin(action, o)?.author;
    if founding_plan(proposal, proposal_record, &closer)? {
        return Ok(true);
    }
    if !matches!(proposal.kind, ProposalKind::RequestSettings { .. }) {
        return Ok(false);
    }
    let Some((charter, founder)) = crate::charter_at(&proposal.space)? else {
        return Ok(false);
    };
    let proposer = migrate_proof::record_author(proposal_record)?;
    let by_founder = proposer == founder && closer == founder;
    Ok(personal_settings(&charter.mode, &proposal.kind) && by_founder)
}
