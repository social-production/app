//! Activities and roles (ADR 0056): web's activity phase. An activity lists its roles; taking
//! one is an `Assignments` link (activity → yourself, tag = role index + your `Members` link),
//! so leaving deletes your own link. Integrity checks what every validator can reproduce
//! (membership, limits, the action's time against the activity's end); the Activity-phase rule
//! and "starts in the future" are the coordinator's, and who holds a role when two people take
//! the last place at once is the view's (`sp_activity::fill`).

use hdi::prelude::*;
use sp_activity::safety::{check_safety, split_ticked};
use sp_activity::{check_activity, roles_open, ActivitySpec, RoleSpec};

use crate::links::{is_membership, membership_space};
use crate::{invalid, EntryTypes};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct ActivityRole {
    pub label: String,
    pub required: u32,
    pub maximum: Option<u32>,
    /// web's help-request role description (ADR 0067); empty elsewhere.
    #[serde(default)]
    pub description: String,
}

/// What people must have to take part (ADR 0170, `sp_activity::safety`).
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Safety {
    /// Picked ones, by their names in `sp_activity::safety::NEEDS`.
    pub needs: Vec<String>,
    /// Which licence or ticket, when `needs` has one.
    pub ticket: String,
    /// The organiser's own words; may be empty.
    pub other: String,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Activity {
    pub title: String,
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
    pub online: bool,
    pub place: String,
    /// The place behind `place` (ADR 0078); online only for an online activity.
    #[serde(default)]
    pub location: Option<crate::Place>,
    pub meeting_url: Option<String>,
    pub note: String,
    /// The approved plan stage this carries out, web's `linked_plan_phase_id`
    /// ("production:<stage>"); its label is resolved from the plans when read.
    pub plan_stage: Option<String>,
    pub roles: Vec<ActivityRole>,
    /// The author's own `Members` link.
    pub membership: ActionHash,
    /// The author's `Organizer` record in an organizer-controlled event (ADR 0061).
    #[serde(default)]
    pub organizer: Option<ActionHash>,
    /// The service request this books (ADR 0077); `None` for every other activity.
    #[serde(default)]
    pub booking: Option<crate::availability::Booking>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
    /// Safety steps (ADR 0170): taking a role then needs the tick in its tag. Left out when
    /// there are none, so an activity without them has the bytes it always had.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub safety: Option<Safety>,
}

/// A member suggests someone else for a role (web's role suggestion); the latest per role
/// stands until the suggested person declines it.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct RoleSuggestion {
    pub activity: ActionHash,
    pub role: u8,
    pub person: AgentPubKey,
    pub membership: ActionHash,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// The suggested person turns a suggestion down.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct SuggestionDecline {
    pub suggestion: ActionHash,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

fn spec(a: &Activity) -> ActivitySpec<'_> {
    ActivitySpec {
        title: &a.title,
        starts_at: a.starts_at.as_micros(),
        ends_at: a.ends_at.as_micros(),
        online: a.online,
        place: &a.place,
        meeting_url: a.meeting_url.as_deref(),
        note: &a.note,
        plan_stage: a.plan_stage.as_deref(),
        roles: a
            .roles
            .iter()
            .map(|r| RoleSpec {
                label: &r.label,
                required: r.required,
                maximum: r.maximum,
                description: &r.description,
            })
            .collect(),
    }
}

pub fn validate_activity(
    a: &Activity,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, a)?;
    let at = origin.time;
    if let Err(reason) = check_activity(&spec(a)) {
        return invalid(&reason);
    }
    if let Some(s) = &a.safety {
        if let Err(reason) = check_safety(&s.needs, &s.ticket, &s.other) {
            return invalid(&reason);
        }
    }
    if let Some(p) = &a.location {
        if let Err(reason) = crate::place::check(p, &a.place) {
            return invalid(&reason);
        }
        if p.online != a.online {
            return invalid("an activity's place is online only when the activity is");
        }
    }
    // The membership chooses the activity's space.
    if !is_membership(&a.membership, &origin.author, Some(at), None)? {
        return invalid("only members can add activities");
    }
    let space = membership_space(&a.membership)?;
    if let Some(booking) = &a.booking {
        return crate::availability::validate_booking(a, booking, space.as_ref(), &origin.author);
    }
    // A help request's one activity is its creator's (ADR 0067).
    if let Some(space) = space {
        if let Some((charter, creator)) = crate::charter_at(&space)? {
            if charter.mode == sp_help::MODE && creator != origin.author {
                return invalid("only the person asking adds a help request's activity");
            }
        }
    }
    let organizer = a.organizer.as_ref();
    if let Some(refused) =
        crate::organizer::require_in_organized(&origin.author, organizer, "add activities")?
    {
        return Ok(refused);
    }
    Ok(ValidateCallbackResult::Valid)
}

pub fn validate_suggestion(
    s: &RoleSuggestion,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, s)?;
    let at = origin.time;
    let Some(activity) = activity_at(&s.activity)? else {
        return invalid("a suggestion is for an activity's role");
    };
    if usize::from(s.role) >= activity.roles.len() {
        return invalid("no such role");
    }
    if s.person == origin.author {
        return invalid("suggest someone else for this role");
    }
    let space = membership_space(&activity.membership)?;
    if !is_membership(&s.membership, &origin.author, Some(at), space.as_ref())? {
        return invalid("only project members can suggest a role");
    }
    Ok(ValidateCallbackResult::Valid)
}

pub fn validate_decline(
    d: &SuggestionDecline,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let record = must_get_valid_record(d.suggestion.clone())?;
    let decliner = crate::create_origin(action, d)?.author;
    match crate::typed_entry(&record)? {
        Some(EntryTypes::RoleSuggestion(s)) if s.person == decliner => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("only the suggested person can decline"),
    }
}

/// Taking a role: activity → yourself, tag `[role]` + your `Members` link (+ the safety
/// steps' tick, ADR 0170), before it ends.
pub fn validate_assignment(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = migrate_proof::link_origin(action)?;
    let at = origin.time;
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(&origin.author) {
        return invalid("people take roles as themselves");
    }
    let Some(activity_hash) = action.base_address.clone().into_action_hash() else {
        return invalid("a role belongs to an activity");
    };
    let Some(activity) = activity_at(&activity_hash)? else {
        return invalid("a role belongs to an activity");
    };
    let Some((&role, rest)) = pass_proof::own_tag(&action.tag).split_first() else {
        return invalid("an assignment names its role");
    };
    let (membership, ticked) = split_ticked(rest);
    if ticked != activity.safety.is_some() {
        return invalid("a role in an activity with safety steps needs their tick, and only there");
    }
    if usize::from(role) >= activity.roles.len() {
        return invalid("no such role");
    }
    let Ok(membership) = ActionHash::try_from_raw_39(membership.to_vec()) else {
        return invalid("an assignment cites its author's membership");
    };
    let space = membership_space(&activity.membership)?;
    if !is_membership(&membership, &origin.author, Some(at), space.as_ref())? {
        return invalid("only members can take roles");
    }
    open_at(&activity, at)
}

/// Leaving a role: only before the activity ends (web's `ensure_activity_roles_unlocked`).
pub fn validate_leave(
    base: &AnyLinkableHash,
    at: Timestamp,
) -> ExternResult<ValidateCallbackResult> {
    let activity = match base.clone().into_action_hash() {
        Some(hash) => activity_at(&hash)?,
        None => None,
    };
    match activity {
        Some(activity) => open_at(&activity, at),
        None => invalid("a role belongs to an activity"),
    }
}

fn open_at(activity: &Activity, at: Timestamp) -> ExternResult<ValidateCallbackResult> {
    if roles_open(activity.ends_at.as_micros(), at.as_micros()) {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("roles are locked once an activity has ended")
    }
}

/// The `Activity` record at `hash`, or `None` when it is something else.
pub fn activity_at(hash: &ActionHash) -> ExternResult<Option<Activity>> {
    let record = must_get_valid_record(hash.clone())?;
    match crate::typed_entry(&record)? {
        Some(EntryTypes::Activity(a)) => Ok(Some(a)),
        _ => Ok(None),
    }
}
