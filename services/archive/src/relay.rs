//! The index relay's messages and rules (ADR 0124), shared by the desktop that answers, the
//! light device that asks, and the scenario that proves it. The messages mirror the directory's
//! `index_relay` zome (a zome crate can't be linked here).

use std::collections::{HashMap, VecDeque};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use holochain_types::prelude::AgentPubKey;
use serde::{Deserialize, Serialize};

use crate::api::{answer as api_answer, Refusal};
use crate::{PeopleIndex, ProjectIndex};

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct Ask {
    pub id: u64,
    pub route: String,
    /// URL-encoded parameters, as a browser sends them.
    pub query: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct Answer {
    pub id: u64,
    /// 200, or the refusal's status.
    pub status: u16,
    /// The answer's JSON, or `{"error": code}`.
    pub body: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Relay {
    Ask(Ask),
    Answer(Answer),
}

/// What the zome emits to its own app: a message and its sender.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Heard {
    pub from: AgentPubKey,
    pub relay: Relay,
}

/// `index_relay::ask`'s input.
#[derive(Serialize, Deserialize, Debug)]
pub struct AskInput {
    pub to: Vec<AgentPubKey>,
    pub ask: Ask,
}

/// `index_relay::answer`'s input.
#[derive(Serialize, Deserialize, Debug)]
pub struct AnswerInput {
    pub to: AgentPubKey,
    pub answer: Answer,
}

/// The zome's cap on an answer: a bigger one would be dropped on the way.
pub const BODY_MAX: usize = 512 * 1024;
/// Asks one asker may make in `WINDOW`; more are refused with 429.
pub const PER_ASKER: usize = 60;
const WINDOW: Duration = Duration::from_mins(1);

/// Asks per asker in the last minute.
#[derive(Debug, Default)]
pub struct Limiter(Mutex<HashMap<AgentPubKey, VecDeque<Instant>>>);

impl Limiter {
    /// Count an ask from `who` at `now`; false once they asked `PER_ASKER` times this minute.
    pub fn allow(&self, who: &AgentPubKey, now: Instant) -> bool {
        let mut seen = self
            .0
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        seen.retain(|_, times| {
            times
                .back()
                .is_some_and(|t| now.duration_since(*t) < WINDOW)
        });
        let times = seen.entry(who.clone()).or_default();
        while times
            .front()
            .is_some_and(|t| now.duration_since(*t) >= WINDOW)
        {
            times.pop_front();
        }
        if times.len() >= PER_ASKER {
            return false;
        }
        times.push_back(now);
        true
    }
}

/// An answer that refuses ask `id`.
#[must_use]
pub fn refusal(id: u64, refused: &Refusal) -> Answer {
    Answer {
        id,
        status: refused.status,
        body: serde_json::json!({ "error": refused.error }).to_string(),
    }
}

/// The desktop's answer to `from`'s `ask`, from its own index.
pub async fn respond(
    index: &ProjectIndex,
    people: &PeopleIndex,
    limiter: &Limiter,
    from: &AgentPubKey,
    ask: &Ask,
) -> Answer {
    if !limiter.allow(from, Instant::now()) {
        return refusal(ask.id, &Refusal::new(429, "too_many_asks"));
    }
    match api_answer(index, people, &ask.route, &ask.query).await {
        Ok(value) => {
            let body = value.to_string();
            if body.len() > BODY_MAX {
                return refusal(ask.id, &Refusal::new(413, "answer_too_long"));
            }
            Answer {
                id: ask.id,
                status: 200,
                body,
            }
        }
        Err(refused) => refusal(ask.id, &refused),
    }
}

/// What an answer says, as the device's own index would say it.
///
/// # Errors
/// The desktop's refusal, or 502 when its answer isn't JSON.
pub fn reading(answer: &Answer) -> Result<serde_json::Value, Refusal> {
    let value: serde_json::Value = serde_json::from_str(&answer.body)
        .map_err(|_| Refusal::new(502, "bad_answer_from_desktop"))?;
    if answer.status == 200 {
        return Ok(value);
    }
    let error = value["error"].as_str().unwrap_or("refused_by_desktop");
    Err(Refusal::new(answer.status, error))
}

#[cfg(test)]
mod tests;
