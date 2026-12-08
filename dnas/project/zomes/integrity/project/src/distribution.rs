//! A Distribution plan's rule (LAUNCH §6, ADR 0141) and the claims people make on it: a
//! `Claims` link from the plan to its author, made while the rule takes claims, and withdrawn
//! (deleted) only while it still does, so a draw or a share can't be changed after it closes.
//!
//! Nothing is shared before it is made: claims open when the project moves to its Activity
//! phase citing the plan. A claim's tag is that move's passed `Outcome`, whose time is the
//! start the rule's cut-off and draw count from; a later move into Activity starts a new round.

use hdi::prelude::*;
use sp_distribution::{after, check_terms, claim_open, withdraw_open, Rule, Terms};
use sp_governance::plans::PlanKind;

use crate::plan::{plan_of, Plan};
use crate::{invalid, EntryTypes, ProposalKind};

/// The phase a plan's distribution happens in (ADR 0141).
pub const ACTIVITY: &str = "phase-5";

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Distribution {
    /// One of `sp_distribution::Rule`'s ids.
    pub rule: String,
    /// What is shared: "Veggie boxes".
    pub item: String,
    pub quantity: Option<u32>,
    /// Minutes after the activity starts that claims close (lottery entries, the equal
    /// shares cut-off).
    pub closes_after: Option<u32>,
    /// Minutes after the activity starts that a lottery is drawn.
    pub draw_after: Option<u32>,
    /// Whoever missed out last time goes first.
    pub rotation: bool,
}

impl Distribution {
    #[must_use]
    pub fn terms(&self) -> Terms<'_> {
        Terms {
            rule: &self.rule,
            item: &self.item,
            quantity: self.quantity,
            closes_after: self.closes_after,
            draw_after: self.draw_after,
            rotation: self.rotation,
        }
    }
}

/// Only a distribution plan has a rule, and it must be complete.
pub fn check(plan: &Plan) -> Result<(), String> {
    match (&plan.distribution, plan.kind) {
        (None, _) => Ok(()),
        (Some(d), PlanKind::Distribution) => check_terms(&d.terms()).map(|_| ()),
        (Some(_), _) => Err("only a distribution plan has a distribution rule".into()),
    }
}

/// The rule of the plan proposed at `plan` and its cut-off in minutes, if it has one.
fn rule_of(plan: &AnyLinkableHash) -> ExternResult<Option<(Rule, Option<u32>)>> {
    let Some(hash) = plan.clone().into_action_hash() else {
        return Ok(None);
    };
    Ok(plan_of(&hash)?.and_then(|p| p.distribution).and_then(|d| {
        check_terms(&d.terms())
            .ok()
            .map(|rule| (rule, d.closes_after))
    }))
}

/// When the activity a claim's tag names started: the passed move into Activity that cites
/// the plan at `base`.
fn start_of(base: &AnyLinkableHash, tag: &LinkTag) -> ExternResult<Option<i64>> {
    let Ok(outcome) = ActionHash::try_from_raw_39(tag.0.clone()) else {
        return Ok(None);
    };
    let record = must_get_valid_record(outcome)?;
    let Some(EntryTypes::Outcome(o)) = crate::typed_entry(&record)? else {
        return Ok(None);
    };
    if !o.passed {
        return Ok(None);
    }
    let Some(EntryTypes::Proposal(p)) = crate::typed_entry(&must_get_valid_record(o.proposal)?)?
    else {
        return Ok(None);
    };
    let starts = matches!(&p.kind, ProposalKind::Phase { to, plan: Some(plan), .. }
        if to == ACTIVITY && AnyLinkableHash::from(plan.clone()) == *base);
    Ok(starts.then(|| record.action().timestamp().as_micros()))
}

pub fn validate_claim(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(action.author()) {
        return invalid("people claim a share for themselves");
    }
    let Some((rule, closes)) = rule_of(&action.base_address)? else {
        return invalid("claims are made on a distribution plan with a rule");
    };
    let Some(start) = start_of(&action.base_address, &action.tag)? else {
        return invalid("claims open when the project's activity starts with this plan");
    };
    if claim_open(
        rule,
        start,
        after(start, closes),
        action.timestamp().as_micros(),
    ) {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("this distribution isn't taking claims")
    }
}

pub fn validate_withdraw(
    claim: &TypedAction<CreateLinkData>,
    at: Timestamp,
) -> ExternResult<ValidateCallbackResult> {
    let (Some((rule, closes)), Some(start)) = (
        rule_of(&claim.base_address)?,
        start_of(&claim.base_address, &claim.tag)?,
    ) else {
        return Ok(ValidateCallbackResult::Valid);
    };
    if withdraw_open(rule, start, after(start, closes), at.as_micros()) {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("claims can't be withdrawn once they close")
    }
}
