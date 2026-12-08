//! A Distribution plan's rule (LAUNCH §6, ADR 0141) and the claims people make on it: a
//! `Claims` link from the plan to its author, made while the rule takes claims, and withdrawn
//! (deleted) only while it still does, so a draw or a share can't be changed after it closes.

use hdi::prelude::*;
use sp_distribution::{check_terms, claim_open, withdraw_open, Rule, Terms};
use sp_governance::plans::PlanKind;

use crate::invalid;
use crate::plan::{plan_of, Plan};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Distribution {
    /// One of `sp_distribution::Rule`'s ids.
    pub rule: String,
    /// What is shared: "Veggie boxes".
    pub item: String,
    pub quantity: Option<u32>,
    /// When claims close (lottery entries, the equal shares cut-off).
    pub closes: Option<Timestamp>,
    /// When a lottery is drawn.
    pub draw: Option<Timestamp>,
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
            closes: self.closes.map(|t| t.as_micros()),
            draw: self.draw.map(|t| t.as_micros()),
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

/// The rule of the plan proposed at `plan`, if it has one.
fn rule_of(plan: &AnyLinkableHash) -> ExternResult<Option<(Rule, Option<i64>)>> {
    let Some(hash) = plan.clone().into_action_hash() else {
        return Ok(None);
    };
    Ok(plan_of(&hash)?.and_then(|p| p.distribution).and_then(|d| {
        let closes = d.closes.map(|t| t.as_micros());
        check_terms(&d.terms()).ok().map(|rule| (rule, closes))
    }))
}

pub fn validate_claim(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(action.author()) {
        return invalid("people claim a share for themselves");
    }
    if !action.tag.0.is_empty() {
        return invalid("a claim has no tag");
    }
    match rule_of(&action.base_address)? {
        None => invalid("claims are made on a distribution plan with a rule"),
        Some((rule, closes)) if claim_open(rule, closes, action.timestamp().as_micros()) => {
            Ok(ValidateCallbackResult::Valid)
        }
        Some(_) => invalid("this distribution isn't taking claims"),
    }
}

pub fn validate_withdraw(
    base: &AnyLinkableHash,
    at: Timestamp,
) -> ExternResult<ValidateCallbackResult> {
    match rule_of(base)? {
        Some((rule, closes)) if !withdraw_open(rule, closes, at.as_micros()) => {
            invalid("claims can't be withdrawn once they close")
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}
