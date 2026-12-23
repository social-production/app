//! Ticks and disputes at a hand-out (ADR 0141, owner 9 Dec). A `HandedOver` link from a hand-out
//! activity to someone says they received some of a batch, and how much; the receiver makes it, or someone
//! who took a role at that hand-out, citing their `Assignments` link. A `Disputed` link from
//! the activity to a tick says it didn't happen: the receiver disputes a role holder's tick,
//! and a role holder disputes a receiver's own.

use hdi::prelude::*;
use sp_distribution::parse_tick;

use crate::activity::activity_at;
use crate::{invalid, Activity, LinkTypes, HAND_OUT_STAGE};

fn hand_out(base: &AnyLinkableHash) -> ExternResult<Option<Activity>> {
    let Some(hash) = base.clone().into_action_hash() else {
        return Ok(None);
    };
    Ok(activity_at(&hash)?.filter(|a| {
        a.plan_stage
            .as_deref()
            .is_some_and(|s| s.starts_with(HAND_OUT_STAGE))
    }))
}

/// `role` (raw 39 bytes) is `author`'s own `Assignments` link on `activity`, made before `at`.
fn holds_role(
    role: &[u8],
    author: &AgentPubKey,
    activity: &AnyLinkableHash,
    at: Timestamp,
) -> ExternResult<bool> {
    let Ok(hash) = ActionHash::try_from_raw_39(role.to_vec()) else {
        return Ok(false);
    };
    let signed = must_get_action(hash)?;
    let action = signed.action();
    let assignments: ScopedLinkType = LinkTypes::Assignments.try_into()?;
    let ActionData::CreateLink(link) = &action.data else {
        return Ok(false);
    };
    Ok(link.zome_index == assignments.zome_index
        && link.link_type == assignments.zome_type
        && &link.base_address == activity
        && {
            let origin = migrate_proof::action_origin(action)?;
            &origin.author == author && origin.time < at
        })
}

pub fn validate_tick(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let origin = migrate_proof::link_origin(action)?;
    let at = origin.time;
    let Some(receiver) = action.target_address.clone().into_agent_pub_key() else {
        return invalid("a tick names the person who received one");
    };
    let Some(activity) = hand_out(&action.base_address)? else {
        return invalid("only an activity on the distribution plan hands things out");
    };
    if at < activity.starts_at {
        return invalid("people are ticked off once the hand-out starts");
    }
    let Some(tag) = parse_tick(pass_proof::own_tag(&action.tag)) else {
        return invalid("a tick says how much was taken, of which batch");
    };
    let batch = ActionHash::try_from_raw_39(tag.batch.to_vec())
        .map(AnyLinkableHash::from)
        .map_err(|_| wasm_error!(WasmErrorInner::Guest("a tick names a batch".into())))?;
    if crate::distribution::batch_at(&batch)?.is_none() {
        return invalid("a tick names a batch");
    }
    match tag.role {
        None if receiver == origin.author => Ok(ValidateCallbackResult::Valid),
        None => invalid("only the receiver ticks without citing a role"),
        Some(role) if holds_role(role, &origin.author, &action.base_address, at)? => {
            Ok(ValidateCallbackResult::Valid)
        }
        Some(_) => invalid("only whoever took a role at the hand-out ticks others off"),
    }
}

/// The tick `target` names, when it is a `HandedOver` link: its author and tag.
fn tick_at(target: &AnyLinkableHash) -> ExternResult<Option<(AgentPubKey, CreateLinkData)>> {
    let Some(hash) = target.clone().into_action_hash() else {
        return Ok(None);
    };
    let signed = must_get_action(hash)?;
    let ticks: ScopedLinkType = LinkTypes::HandedOver.try_into()?;
    Ok(match &signed.action().data {
        ActionData::CreateLink(l)
            if l.zome_index == ticks.zome_index && l.link_type == ticks.zome_type =>
        {
            Some((migrate_proof::action_author(signed.action())?, l.clone()))
        }
        _ => None,
    })
}

/// A durable thing came back (ADR 0144): whoever took a role at a hand-out takes it back there.
pub fn validate_return(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = migrate_proof::link_origin(action)?;
    let at = origin.time;
    if hand_out(&action.base_address)?.is_none() {
        return invalid("things come back at a hand-out");
    }
    let Some((_, tick)) = tick_at(&action.target_address)? else {
        return invalid("a return names a tick");
    };
    let Some(tag) = parse_tick(pass_proof::own_tag(&tick.tag)) else {
        return invalid("a return names a tick");
    };
    let batch = ActionHash::try_from_raw_39(tag.batch.to_vec())
        .map(AnyLinkableHash::from)
        .map_err(|_| wasm_error!(WasmErrorInner::Guest("a tick names a batch".into())))?;
    if !crate::distribution::batch_at(&batch)?.is_some_and(|b| b.durable) {
        return invalid("only durable things are lent and come back");
    }
    if holds_role(
        pass_proof::own_tag(&action.tag),
        &origin.author,
        &action.base_address,
        at,
    )? {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("whoever took a role at the hand-out takes things back")
    }
}

pub fn validate_dispute(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = migrate_proof::link_origin(action)?;
    let at = origin.time;
    let Some(tick_hash) = action.target_address.clone().into_action_hash() else {
        return invalid("a dispute names a tick");
    };
    let signed = must_get_action(tick_hash)?;
    let tick = signed.action();
    let ticks: ScopedLinkType = LinkTypes::HandedOver.try_into()?;
    let ActionData::CreateLink(link) = &tick.data else {
        return invalid("a dispute names a tick");
    };
    if link.zome_index != ticks.zome_index
        || link.link_type != ticks.zome_type
        || link.base_address != action.base_address
    {
        return invalid("a dispute names a tick at its own hand-out");
    }
    let receiver = link.target_address.clone().into_agent_pub_key();
    let ticker = migrate_proof::action_author(tick)?;
    let self_tick = receiver.as_ref() == Some(&ticker);
    match pass_proof::own_tag(&action.tag) {
        [] if !self_tick && receiver.as_ref() == Some(&origin.author) => {
            Ok(ValidateCallbackResult::Valid)
        }
        role if self_tick
            && role.len() == 39
            && ticker != origin.author
            && holds_role(role, &origin.author, &action.base_address, at)? =>
        {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid(
            "the receiver disputes someone else's tick; a role holder disputes a receiver's own",
        ),
    }
}
