//! Calls this zome makes: the project zome of the same cell (membership, signals, charter)
//! and the agent's directory cell (standing, ADR 0033).

use std::cell::RefCell;
use std::collections::BTreeMap;

use hdk::prelude::*;
use project_integrity::Charter;
use serde::de::DeserializeOwned;

fn decode<T: DeserializeOwned + std::fmt::Debug>(
    response: ZomeCallResponse,
    what: &str,
) -> ExternResult<T> {
    match response {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(wasm_error!(WasmErrorInner::Guest(format!(
            "{what}: {other:?}"
        )))),
    }
}

thread_local! {
    /// What the project zome answered in a call that writes nothing: the charter is asked for by
    /// the roll and again for what was decided, each time a call of its own (ADR 0205).
    static ANSWERS: RefCell<BTreeMap<String, ZomeCallResponse>> = const { RefCell::new(BTreeMap::new()) };
}

fn project<T: DeserializeOwned + std::fmt::Debug>(func: &str) -> ExternResult<T> {
    if !crate::reads::reading() {
        return decode(ask_project(func)?, func);
    }
    if let Some(known) = ANSWERS.with(|a| a.borrow().get(func).cloned()) {
        return decode(known, func);
    }
    let response = ask_project(func)?;
    ANSWERS.with(|a| a.borrow_mut().insert(func.into(), response.clone()));
    decode(response, func)
}

fn ask_project(func: &str) -> ExternResult<ZomeCallResponse> {
    call(
        CallTargetCell::Local,
        ZomeName::from("project"),
        func.into(),
        None,
        space_scope::pass(())?,
    )
}

/// Whether an asset may move to the holding body `to` (`assets/check_transfer`, ADR 0136).
pub fn check_transfer(asset: &ActionHash, to: &ActionHash) -> ExternResult<()> {
    #[derive(Serialize, Debug)]
    struct TransferInput {
        asset: ActionHash,
        to: ActionHash,
    }
    let input = TransferInput {
        asset: asset.clone(),
        to: to.clone(),
    };
    let response = call(
        CallTargetCell::Local,
        ZomeName::from("assets"),
        "check_transfer".into(),
        None,
        space_scope::pass(input)?,
    )?;
    decode(response, "assets/check_transfer")
}

pub fn my_membership() -> ExternResult<Option<ActionHash>> {
    project("my_membership")
}

pub fn member_snapshot() -> ExternResult<Vec<ActionHash>> {
    project("member_snapshot")
}

/// What makes the caller an organizer of this event, if anything (ADR 0061).
pub fn my_organizer_role() -> ExternResult<Option<project_integrity::OrganizerRole>> {
    project("my_organizer_role")
}

/// Removed organizer grants and when each ended (ADR 0073).
pub fn organizer_ends() -> ExternResult<std::collections::BTreeMap<ActionHash, Timestamp>> {
    let ends: Vec<(ActionHash, Timestamp)> = project("organizer_ends")?;
    Ok(ends.into_iter().collect())
}

/// Whether something cites a grant that had already been removed when it was written.
pub fn lapsed(
    ends: &std::collections::BTreeMap<ActionHash, Timestamp>,
    grant: Option<&ActionHash>,
    at: Timestamp,
) -> bool {
    grant
        .and_then(|g| ends.get(g))
        .is_some_and(|end| *end <= at)
}

pub fn base_charter() -> ExternResult<Option<Charter>> {
    project("base_charter")
}

/// Who founded the space this call is for (its charter's author).
pub fn base_creator() -> ExternResult<Option<AgentPubKey>> {
    let space = space_scope::current()?;
    Ok(get(space, GetOptions::default())?.map(|r| migrate_origin::author(&r)))
}

#[derive(Deserialize, Debug)]
pub struct SignalCounts {
    pub demand: u32,
    pub opposition: u32,
}

pub fn signal_counts() -> ExternResult<SignalCounts> {
    project("signal_counts")
}

#[derive(Serialize, Debug)]
struct StandingAt {
    agent: AgentPubKey,
    at: Timestamp,
}

/// Whether `agent`'s votes count at `at` (not found to be a bot then; ADR 0118), from the
/// caller's own directory cell.
pub fn full_before(agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
    let query = StandingAt {
        agent: agent.clone(),
        at,
    };
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "full_standing_before".into(),
        None,
        query,
    )?;
    decode(response, "identity/full_standing_before")
}

/// What the directory knows of an agent's standing (its `StandingHistory`).
#[derive(Deserialize, Debug)]
pub struct History {
    pub gone: Option<Timestamp>,
    pub paused: Vec<(i64, Option<i64>)>,
}

/// Many agents' standing histories in one call to the caller's directory cell (ADR 0161).
pub fn standing_histories(agents: &[AgentPubKey]) -> ExternResult<Vec<History>> {
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "standing_histories".into(),
        None,
        agents.to_vec(),
    )?;
    decode(response, "identity/standing_histories")
}

/// When `agent` deactivated its account, if it did, from the caller's directory cell (ADR 0088).
pub fn deactivated_since(agent: &AgentPubKey) -> ExternResult<Option<Timestamp>> {
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "deactivated_since".into(),
        None,
        agent.clone(),
    )?;
    decode(response, "identity/deactivated_since")
}

/// Whether `agent` was a platform moderator at `at`, from the caller's directory cell
/// (ADR 0095): a #platform software project's merges count from moderators too.
pub fn moderator_at(agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
    let query = StandingAt {
        agent: agent.clone(),
        at,
    };
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "moderator_at".into(),
        None,
        query,
    )?;
    decode(response, "identity/moderator_at")
}

#[derive(Deserialize, Debug)]
struct WeeklyActive {
    count: u32,
}

/// People (not bots; ADR 0118) active in the seven days before `at` (ADR 0121), from the
/// caller's directory cell (ADR 0095): a #platform project's population (ADR 0109).
pub fn weekly_active(at: Timestamp) -> ExternResult<u32> {
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "weekly_active".into(),
        None,
        Some(at),
    )?;
    decode::<WeeklyActive>(response, "identity/weekly_active").map(|w| w.count)
}

#[derive(Serialize, Debug)]
struct Among {
    agents: Vec<AgentPubKey>,
    at: Timestamp,
}

/// Which of `agents` were active (not as bots) in the seven days before `at` (ADR 0121).
pub fn active_among(agents: Vec<AgentPubKey>, at: Timestamp) -> ExternResult<Vec<AgentPubKey>> {
    if agents.is_empty() {
        return Ok(agents);
    }
    // Without a directory cell (a lone project network) everyone counts, as before ADR 0121.
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("identity"),
        "active_among".into(),
        None,
        Among {
            agents: agents.clone(),
            at,
        },
    );
    match response {
        Ok(ok @ ZomeCallResponse::Ok(_)) => decode(ok, "identity/active_among"),
        _ => Ok(agents),
    }
}
