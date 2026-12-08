//! A Distribution plan's rule (LAUNCH §6, ADR 0141) and the standing interest list it serves
//! (owner, 9 Dec): a `Claims` link from the plan to its author says "I'd like one", any time,
//! and its author can remove it any time. Hand-outs are activities on a stage of the
//! distribution plan; ticking someone off (`handed`) takes them off the list.

use hdi::prelude::*;
use sp_distribution::{check_terms, keeps_list, Terms};
use sp_governance::plans::PlanKind;

use crate::invalid;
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
