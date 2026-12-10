//! Proposal → Vote → Outcome inside one project (ADR 0009, ADR 0033). Integrity checks what
//! every validator can reproduce. Standing, the signal gate and the full recount happen when a
//! node applies an outcome.

use crate::kind_rules::check_scope_kind;
use std::collections::BTreeSet;

use hdi::prelude::*;
use sp_core::limits::LONG_TEXT_MAX;
use sp_governance::phases::Phase;
use sp_governance::{tally, Choice, Threshold, Verdict};

use crate::links::is_membership;
use crate::{invalid, EntryTypes, Outcome, Proposal, ProposalKind, Vote, VoteChoice};

/// Large enough for any project; bounds validation work.
pub const SNAPSHOT_MAX: usize = 10_000;

pub fn validate_proposal(
    p: &Proposal,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, p)?;
    let at = origin.time;
    if let Err(reason) = check_kind(&p.kind) {
        return invalid(&reason);
    }
    if let Err(reason) = check_space(p, &origin.author)? {
        return invalid(&reason);
    }
    if let ProposalKind::Phase {
        plan: Some(plan), ..
    } = &p.kind
    {
        if crate::plan::plan_of(plan)?.is_none() {
            return invalid("a phase move cites a plan proposal");
        }
    }
    if let Err(reason) = check_cited(p, at)? {
        return invalid(&reason);
    }
    let at = Some(at);
    let mirrored = p.kind.mirrored();
    if !mirrored {
        let grant = p.organizer.as_ref();
        if let Some(refused) =
            crate::organizer::require_in_organized(&origin.author, grant, "propose")?
        {
            return Ok(refused);
        }
    }
    if crate::organized()?
        && matches!(&p.kind, ProposalKind::Return { to, .. } if to.as_str() == Phase::P1.id())
    {
        return invalid("an organizer-controlled event can't return to Proposal");
    }
    match &p.membership {
        Some(m) if !is_membership(m, &origin.author, at, Some(&p.space))? => {
            return invalid("only members can propose");
        }
        None if !mirrored => return invalid("only members can propose"),
        _ => {}
    }
    let includes_proposer = p.membership.as_ref().is_none_or(|m| p.members.contains(m));
    if p.members.len() > SNAPSHOT_MAX || !includes_proposer {
        return invalid("the member snapshot must include the proposer");
    }
    let mut seen = BTreeSet::new();
    for hash in &p.members {
        let signed = must_get_action(hash.clone())?;
        let member = migrate_proof::action_author(signed.action())?;
        if !seen.insert(member.clone()) || !is_membership(hash, &member, at, Some(&p.space))? {
            return invalid(
                "the member snapshot lists one membership per member, made before the proposal",
            );
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

/// What a link or a software request cites must exist as it says (ADR 0042, 0086).
fn check_cited(p: &Proposal, at: Timestamp) -> ExternResult<Result<(), String>> {
    match &p.kind {
        ProposalKind::Link(link) => crate::link::check(link, &p.space),
        ProposalKind::Software(request) => crate::software::check_cited(request, &p.space),
        ProposalKind::Asset(motion) => crate::asset_motion::check_cited(motion, &p.space, at),
        _ => Ok(Ok(())),
    }
}

fn check_kind(kind: &ProposalKind) -> Result<(), String> {
    match kind {
        ProposalKind::Edit {
            title,
            description,
            location,
            place,
            picture,
            cover,
            tags,
            pins,
        } => crate::kind_rules::check_edit(&crate::kind_rules::EditFields {
            title,
            description,
            location,
            place,
            art: picture.is_some() || cover.is_some(),
            tags,
            pins,
        }),
        ProposalKind::Update { body }
            if !body.trim().is_empty() && body.chars().count() <= LONG_TEXT_MAX =>
        {
            Ok(())
        }
        ProposalKind::Update { .. } => Err("an update needs text".into()),
        ProposalKind::Phase { to, reason, .. } => {
            if Phase::parse(to).is_none() {
                return Err("unknown phase".into());
            }
            if reason.trim().is_empty() || reason.chars().count() > LONG_TEXT_MAX {
                return Err("a phase change needs a reason".into());
            }
            Ok(())
        }
        ProposalKind::Convert { reason }
            if reason.trim().is_empty() || reason.chars().count() > LONG_TEXT_MAX =>
        {
            Err("a conversion needs a reason".into())
        }
        ProposalKind::Plan(plan) => crate::plan::check(plan),
        ProposalKind::Software(request) => crate::software::check(request),
        ProposalKind::Asset(motion) => crate::asset_motion::check(motion),
        ProposalKind::Batch(batch) => crate::distribution::check_batch_entry(batch),
        ProposalKind::Arrival(a) => crate::distribution::check_arrival(a),
        ProposalKind::Return { to, reason } => {
            if Phase::parse(to).is_none() {
                return Err("unknown phase".into());
            }
            if reason.trim().is_empty() || reason.chars().count() > LONG_TEXT_MAX {
                return Err("a return needs a reason".into());
            }
            Ok(())
        }
        // A link needs the DNA's seed and the cited create half (`link::check`); a removal
        // needs the space's mode (`check_scope_kind`).
        // Request settings need the space's mode too (whether a reason is needed).
        ProposalKind::Link(_)
        | ProposalKind::RemoveMember { .. }
        | ProposalKind::RequestSettings { .. }
        | ProposalKind::Convert { .. } => Ok(()),
    }
}

/// The Platform channel takes one proposal: an edit of its pins and nothing else (ADR 0129).
fn platform_pins_only(kind: &ProposalKind) -> Result<(), String> {
    match kind {
        ProposalKind::Edit {
            title: None,
            description: None,
            location: None,
            place: None,
            picture: None,
            cover: None,
            tags: None,
            pins: Some(_),
        } => Ok(()),
        _ => Err("the Platform channel takes only pin changes".into()),
    }
}

/// What the space's mode allows, and who may change a personal service's request settings.
fn check_space(p: &Proposal, author: &AgentPubKey) -> ExternResult<Result<(), String>> {
    let Some((charter, founder)) = crate::charter_at(&p.space)? else {
        return Ok(Err("a proposal decides for a space".into()));
    };
    if sp_scope::is_platform(&charter.mode, &charter.title) {
        // Its pins are the one thing the network decides there (ADR 0129).
        return Ok(platform_pins_only(&p.kind));
    }
    if let Err(reason) = check_scope_kind(&charter.mode, &p.kind) {
        return Ok(Err(reason));
    }
    // The Network software keeps its name and #platform (ADR 0126).
    let fixed = sp_scope::is_network_software(&charter.mode, &charter.title, &charter.tags);
    if fixed
        && matches!(p.kind, ProposalKind::Edit { ref title, ref tags, .. } if title.is_some() || tags.is_some())
    {
        return Ok(Err(
            "the Network software keeps its name and #platform".into()
        ));
    }
    if crate::space::personal_settings(&charter.mode, &p.kind) && author != &founder {
        return Ok(Err(
            "only a personal service's creator changes its request settings".into(),
        ));
    }
    Ok(Ok(()))
}

pub fn validate_vote(
    v: &Vote,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, v)?;
    let at = origin.time;
    let Some(EntryTypes::Proposal(proposal)) =
        crate::typed_entry(&must_get_valid_record(v.proposal.clone())?)?
    else {
        return invalid("a vote must be on a proposal");
    };
    let at = Some(at);
    let member = match &v.membership {
        Some(m) => is_membership(m, &origin.author, at, Some(&proposal.space))?,
        None => false,
    };
    if member || (v.membership.is_none() && crate::space::platform_tagged(&proposal.space)?) {
        return Ok(ValidateCallbackResult::Valid);
    }
    invalid("only members can vote")
}

/// Proposals that pass at once, without votes: an organizer's (ADR 0061), the Network
/// software's founding plan (ADR 0130), a personal service creator's request settings (ADR 0076).
fn passes_unvoted(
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
    if crate::space::founding_plan(proposal, proposal_record, &closer)? {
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
    Ok(crate::space::personal_settings(&charter.mode, &proposal.kind) && by_founder)
}

/// The claimed result must be what the cited votes (one per voter, neutrals not counted) give
/// against the proposal's snapshot, enlarged by the members its cited challenges add (ADR 0040).
pub fn validate_outcome(
    o: &Outcome,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, o)?;
    let at = origin.time;
    let proposal_record = must_get_valid_record(o.proposal.clone())?;
    let Some(EntryTypes::Proposal(proposal)) = crate::typed_entry(&proposal_record)? else {
        return invalid("an outcome must close a proposal");
    };
    if o.passed && o.votes.is_empty() && passes_unvoted(&proposal, &proposal_record, o, action)? {
        return Ok(ValidateCallbackResult::Valid);
    }
    let mut voters = BTreeSet::new();
    let mut choices = Vec::new();
    for hash in &o.votes {
        let record = must_get_valid_record(hash.clone())?;
        let Some(EntryTypes::Vote(vote)) = crate::typed_entry(&record)? else {
            return invalid("an outcome cites only votes");
        };
        let late = migrate_proof::record_time(&record)? > at;
        if vote.proposal != o.proposal
            || late
            || !voters.insert(migrate_proof::record_author(&record)?)
        {
            return invalid("an outcome cites one earlier vote per voter on its proposal");
        }
        match vote.choice {
            VoteChoice::Yes => choices.push(Choice::Yes),
            VoteChoice::No => choices.push(Choice::No),
            VoteChoice::Neutral => {}
        }
    }
    let added = match crate::challenge::added(&o.proposal, &o.challenges, at)? {
        Ok(added) => added,
        Err(reason) => return invalid(reason),
    };
    // #platform: the weekly active count sizes it, which only readers can read (ADR 0109).
    if crate::space::platform_tagged(&proposal.space)? {
        return Ok(ValidateCallbackResult::Valid);
    }
    let population = u32::try_from(proposal.members.len() + added).unwrap_or(u32::MAX);
    let verdict = tally(&choices, population, Threshold::DEFAULT).verdict();
    let claimed = if o.passed {
        Verdict::Passed
    } else {
        Verdict::Rejected
    };
    if verdict == claimed {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("the outcome's result doesn't match its votes")
    }
}
