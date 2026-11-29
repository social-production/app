//! The index relay (ADR 0124, SEEDLESS B3): a light device asks a desktop that runs the feed
//! index (ADR 0123) with a remote signal, and the desktop's app answers with another. The
//! index lives in the desktop's native process, not here, so this zome only carries messages:
//! `recv_remote_signal` checks one and re-emits it to the app with its sender's key.
//!
//! Only the directory DNA has this zome, and it has no integrity of its own (signals are never
//! stored), so it changes no DNA hash and needs no network reset.

use hdk::prelude::*;

/// The grant's tag, so `enable_relay` finds the one it made before.
const TAG: &str = "index_relay";
/// The gateway's `/index/*` routes (`archive::api::answer`).
pub const ROUTES: [&str; 6] = [
    "projects",
    "people",
    "scopes",
    "paused",
    "map-markers",
    "region",
];
/// A query is URL-encoded parameters.
pub const QUERY_MAX: usize = 4 * 1024;
/// An answer is JSON: a feed page of 50 cards is about 100 KB.
pub const BODY_MAX: usize = 512 * 1024;
/// One ask goes to at most this many desktops at once.
pub const ASK_MAX: usize = 3;

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct Ask {
    pub id: u64,
    pub route: String,
    pub query: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct Answer {
    pub id: u64,
    /// The gateway's HTTP status: 200, or a refusal's.
    pub status: u16,
    /// The answer's JSON, or `{"error": code}`.
    pub body: String,
}

/// What travels between apps.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Relay {
    Ask(Ask),
    Answer(Answer),
}

/// What this app hears: a message and who sent it (the call's provenance, not a claim).
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Heard {
    pub from: AgentPubKey,
    pub relay: Relay,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AskInput {
    pub to: Vec<AgentPubKey>,
    pub ask: Ask,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AnswerInput {
    pub to: AgentPubKey,
    pub answer: Answer,
}

/// Why a message is refused, if it is (on sending and on receiving: a peer's app may not be
/// ours).
#[must_use]
pub fn problem(relay: &Relay) -> Option<&'static str> {
    match relay {
        Relay::Ask(ask) if !ROUTES.contains(&ask.route.as_str()) => Some("Unknown index route."),
        Relay::Ask(ask) if ask.query.len() > QUERY_MAX => Some("The query is too long."),
        Relay::Answer(answer) if answer.body.len() > BODY_MAX => Some("The answer is too long."),
        _ => None,
    }
}

fn guest(reason: &str) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(reason.into()))
}

/// Let anyone's app send asks and answers to this one: an unrestricted grant for
/// `recv_remote_signal` only. Written once; true when it was written now.
#[hdk_extern]
pub fn enable_relay(_: ()) -> ExternResult<bool> {
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::CapGrant)
        .include_entries(true);
    let has = query(filter)?.iter().any(|record| {
        matches!(
            record.entry().as_option(),
            Some(Entry::CapGrant(grant)) if grant.tag == TAG
        )
    });
    if has {
        return Ok(false);
    }
    let mut functions = HashSet::new();
    functions.insert((zome_info()?.name, "recv_remote_signal".into()));
    create_cap_grant(CapGrant::new_zome_call_grant(
        TAG.into(),
        GrantConstraint::Unrestricted,
        GrantedFunctions::Listed(functions),
    ))?;
    Ok(true)
}

fn send(relay: Relay, to: Vec<AgentPubKey>) -> ExternResult<usize> {
    if let Some(reason) = problem(&relay) {
        return Err(guest(reason));
    }
    let me = agent_info()?.agent_initial_pubkey;
    let mut unique: Vec<AgentPubKey> = Vec::new();
    for agent in to {
        if agent != me && !unique.contains(&agent) {
            unique.push(agent);
        }
    }
    unique.truncate(ASK_MAX);
    let count = unique.len();
    if count > 0 {
        send_remote_signal(relay, unique)?;
    }
    Ok(count)
}

/// Ask up to three desktops (yourself left out). Returns how many were asked.
#[hdk_extern]
pub fn ask(input: AskInput) -> ExternResult<usize> {
    send(Relay::Ask(input.ask), input.to)
}

/// Answer one asker.
#[hdk_extern]
pub fn answer(input: AnswerInput) -> ExternResult<usize> {
    send(Relay::Answer(input.answer), vec![input.to])
}

/// A message from someone's app: pass it to this app, with who sent it, if it is well formed.
#[hdk_extern]
pub fn recv_remote_signal(relay: Relay) -> ExternResult<()> {
    if problem(&relay).is_some() {
        return Ok(());
    }
    emit_signal(&Heard {
        from: call_info()?.provenance,
        relay,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ask(route: &str, query: &str) -> Relay {
        Relay::Ask(Ask {
            id: 1,
            route: route.into(),
            query: query.into(),
        })
    }

    #[test]
    fn asks_name_a_route_and_stay_short() {
        assert_eq!(problem(&ask("projects", "sort=recent")), None);
        assert!(problem(&ask("accounts", "")).is_some());
        assert!(problem(&ask("people", &"q".repeat(QUERY_MAX + 1))).is_some());
    }

    #[test]
    fn answers_stay_under_the_cap() {
        let answer = |len: usize| {
            Relay::Answer(Answer {
                id: 1,
                status: 200,
                body: "x".repeat(len),
            })
        };
        assert_eq!(problem(&answer(BODY_MAX)), None);
        assert!(problem(&answer(BODY_MAX + 1)).is_some());
    }
}
