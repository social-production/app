//! A Distribution plan's rule (LAUNCH §6, ADR 0141) and the standing interest list it serves
//! (owner, 9 Dec): a `Claims` link from the plan to its author says "I'd like one", any time,
//! and its author can remove it any time. Hand-outs are activities on a stage of the
//! distribution plan; whoever hands out ticks people off with a `HandedOver` link from the
//! activity to them, which takes them off the list.

use hdi::prelude::*;
use sp_distribution::{check_terms, keeps_list, Terms};
use sp_governance::plans::PlanKind;

use crate::activity::activity_at;
use crate::invalid;
use crate::links::{is_membership, membership_space};
use crate::plan::{plan_of, Plan};

/// An activity's `plan_stage` for a stage of the distribution plan: a hand-out.
pub const HAND_OUT_STAGE: &str = "distribution:";

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Distribution {
    /// One of `sp_distribution::Rule`'s ids.
    pub rule: String,
    /// What is shared: "Veggie boxes".
    pub item: String,
    /// How many each hand-out has.
    pub quantity: Option<u32>,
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

/// Whether the plan proposed at `plan` has a rule that keeps an interest list.
fn keeps_a_list(plan: &AnyLinkableHash) -> ExternResult<bool> {
    let Some(hash) = plan.clone().into_action_hash() else {
        return Ok(false);
    };
    Ok(plan_of(&hash)?
        .and_then(|p| p.distribution)
        .and_then(|d| check_terms(&d.terms()).ok())
        .is_some_and(keeps_list))
}

pub fn validate_claim(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(action.author()) {
        return invalid("people ask for a share for themselves");
    }
    if !action.tag.0.is_empty() {
        return invalid("interest has no tag");
    }
    if keeps_a_list(&action.base_address)? {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("interest is shown on a distribution plan whose rule keeps a list")
    }
}

/// A member ticks someone off at a hand-out: the base is an activity on a stage of the
/// distribution plan, the tag is the author's own `Members` link in its space, and it is made
/// once the hand-out has started.
pub fn validate_handed_over(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if action.target_address.clone().into_agent_pub_key().is_none() {
        return invalid("a hand-over names the person who received it");
    }
    let activity = match action.base_address.clone().into_action_hash() {
        Some(hash) => activity_at(&hash)?,
        None => None,
    };
    let Some(activity) = activity else {
        return invalid("a hand-over belongs to a hand-out activity");
    };
    if !activity
        .plan_stage
        .as_deref()
        .is_some_and(|s| s.starts_with(HAND_OUT_STAGE))
    {
        return invalid("only an activity on the distribution plan hands things out");
    }
    let Ok(membership) = ActionHash::try_from_raw_39(action.tag.0.clone()) else {
        return invalid("a hand-over cites its author's membership");
    };
    let space = membership_space(&activity.membership)?;
    if !is_membership(
        &membership,
        action.author(),
        Some(action.timestamp()),
        space.as_ref(),
    )? {
        return invalid("only members hand things out");
    }
    if action.timestamp() < activity.starts_at {
        return invalid("people are ticked off once the hand-out starts");
    }
    Ok(ValidateCallbackResult::Valid)
}
