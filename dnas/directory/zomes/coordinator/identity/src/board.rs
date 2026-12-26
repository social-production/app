//! Platform moderators (ADR 0095), web-backend's `services/board.py`: candidacies on the
//! "board" path and votes on each account, replayed by every reader (`sp_board::replay`)
//! with the quorum from the weekly active count (`active.rs`).

use std::collections::{BTreeMap, BTreeSet};

use acting::create_link;
use hdk::prelude::*;
use identity_integrity::{
    LinkTypes, BOARD_NEUTRAL, BOARD_NO, BOARD_PATH, BOARD_YES, VOLUNTEER, WITHDRAW,
};
use sp_board::{replay, Act, Kind, Standing, State};
use sp_governance::quorum::required_votes;

use crate::active::Window;
use crate::guest_error;
use crate::records::links;
use crate::standing::votes_at;

#[derive(Serialize, Deserialize, Debug)]
pub struct BoardRow {
    pub agent: AgentPubKey,
    /// "candidate", "moderator" or "grace" (a moderator short of the quorum).
    pub standing: String,
    pub grace_ends: Option<Timestamp>,
    pub yes: u32,
    pub no: u32,
    /// The caller's counted vote (true = yes).
    pub my_vote: Option<bool>,
    /// Founders and moderators people voted for may remove child abuse material (ADR 0184).
    pub may_remove: bool,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct BoardView {
    pub weekly_active: u32,
    pub quorum: u32,
    /// Moderators first, then candidates, most yes votes first.
    pub rows: Vec<BoardRow>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct BoardVote {
    pub account: AgentPubKey,
    /// "yes", "no" or "neutral" (withdraws the vote), as web.
    pub vote: String,
}

fn board_path() -> ExternResult<EntryHash> {
    Path::from(BOARD_PATH).path_entry_hash()
}

fn now() -> ExternResult<i64> {
    Ok(sys_time()?.as_micros())
}

/// Every act by someone not found to be a bot when they acted (ADR 0118), by account (web's `ensure_established_voter`).
fn counted(
    acts: Vec<Link>,
    kind: impl Fn(u8) -> Option<Kind>,
) -> ExternResult<Vec<Act<AgentPubKey>>> {
    let mut out = Vec::new();
    for l in acts {
        let Some(k) = l.tag.0.first().copied().and_then(&kind) else {
            continue;
        };
        if l.target.into_agent_pub_key().as_ref() != Some(&l.author) {
            continue;
        }
        if votes_at(&l.author, l.timestamp)? {
            out.push(Act {
                who: l.author,
                at: l.timestamp.as_micros(),
                kind: k,
            });
        }
    }
    Ok(out)
}

fn candidacy(tag: u8) -> Option<Kind> {
    match tag {
        VOLUNTEER => Some(Kind::Volunteer(true)),
        WITHDRAW => Some(Kind::Volunteer(false)),
        _ => None,
    }
}

fn vote_kind(tag: u8) -> Option<Kind> {
    match tag {
        BOARD_YES => Some(Kind::Vote(Some(true))),
        BOARD_NO => Some(Kind::Vote(Some(false))),
        BOARD_NEUTRAL => Some(Kind::Vote(None)),
        _ => None,
    }
}

/// Everything the board is replayed from, read once: a removal (ADR 0184) asks about several
/// moments, and each is a replay without more reads.
pub struct Ledger {
    acts: BTreeMap<AgentPubKey, Vec<Act<AgentPubKey>>>,
    window: Window,
}

impl Ledger {
    /// The board's acts and the weekly active counts up to `until`.
    pub fn load(until: i64) -> ExternResult<Self> {
        let candidacies = counted(links(board_path()?, LinkTypes::BoardCandidacy)?, candidacy)?;
        let accounts: BTreeSet<AgentPubKey> = candidacies.iter().map(|a| a.who.clone()).collect();
        let mut acts: BTreeMap<AgentPubKey, Vec<Act<AgentPubKey>>> = BTreeMap::new();
        for c in candidacies {
            acts.entry(c.who.clone()).or_default().push(c);
        }
        for account in &accounts {
            let votes = counted(links(account.clone(), LinkTypes::BoardVotes)?, vote_kind)?;
            acts.entry(account.clone()).or_default().extend(votes);
        }
        // A network's founders are its first moderators (ADR 0126): seated before any other act,
        // so votes and withdrawals after it still count.
        let founders = crate::seats::all_founders()?;
        for founder in founders.iter().filter(|f| !accounts.contains(*f)) {
            let votes = counted(links(founder.clone(), LinkTypes::BoardVotes)?, vote_kind)?;
            acts.entry(founder.clone()).or_default().extend(votes);
        }
        for founder in founders {
            acts.entry(founder.clone()).or_default().push(Act {
                who: founder,
                at: START,
                kind: Kind::Founding,
            });
        }
        // A deactivated account leaves the board when it deactivates (ADR 0088).
        for (who, list) in &mut acts {
            if let Some(d) = crate::deactivation::since(who)?.map(|d| d.as_micros()) {
                list.push(Act {
                    who: who.clone(),
                    at: d,
                    kind: Kind::Volunteer(false),
                });
            }
        }
        let first = acts
            .values()
            .flatten()
            .map(|a| a.at)
            .filter(|at| *at != START);
        let first = first.min().unwrap_or(until).min(until);
        Ok(Self {
            window: Window::load(first, until)?,
            acts,
        })
    }

    /// Each account that ever volunteered, and the founders, replayed to `at`.
    pub fn states(&self, at: i64) -> BTreeMap<AgentPubKey, State<AgentPubKey>> {
        // The quorum at any moment: `required_votes` of the rolling count then (ADR 0121).
        let quorum = |t: i64| required_votes(self.window.count(t));
        let first = self.acts.values().flatten().map(|a| a.at);
        let first = first.filter(|t| *t != START && *t <= at).min();
        // Founders sit from just before anyone's first act.
        let start = first.unwrap_or(at) - 1;
        self.acts
            .iter()
            .map(|(who, acts)| {
                let acts: Vec<Act<AgentPubKey>> = acts
                    .iter()
                    .map(|a| Act {
                        at: if a.at == START { start } else { a.at },
                        ..a.clone()
                    })
                    .collect();
                (who.clone(), replay(who, &acts, at, quorum))
            })
            .collect()
    }

    /// Everyone who may remove child abuse material at `at` (ADR 0184).
    pub fn removers(&self, at: i64) -> BTreeSet<AgentPubKey> {
        self.states(at)
            .into_iter()
            .filter(|(_, s)| s.may_remove())
            .map(|(who, _)| who)
            .collect()
    }
}

/// A founder's seat in `Ledger::acts`, before any real time (`Ledger::states` places it).
const START: i64 = i64::MIN;

/// Each account's standing at `at`, and the rolling active count then.
pub fn states(at: i64) -> ExternResult<(BTreeMap<AgentPubKey, State<AgentPubKey>>, u32)> {
    let ledger = Ledger::load(at)?;
    Ok((ledger.states(at), ledger.window.count(at)))
}

pub fn view() -> ExternResult<BoardView> {
    let me = acting::me()?;
    let at = now()?;
    let (states, weekly_active) = states(at)?;
    let mut rows: Vec<BoardRow> = states
        .into_iter()
        .filter_map(|(agent, s)| {
            let (standing, grace_ends) = match s.standing {
                Standing::None => return None,
                Standing::Candidate => ("candidate", None),
                Standing::Moderator => ("moderator", None),
                Standing::Grace { ends } => ("grace", Some(Timestamp(ends))),
            };
            Some(BoardRow {
                my_vote: s.votes.get(&me).copied(),
                may_remove: s.may_remove(),
                agent,
                standing: standing.into(),
                grace_ends,
                yes: s.stats.yes,
                no: s.stats.no,
            })
        })
        .collect();
    rows.sort_by_key(|r| (r.standing == "candidate", std::cmp::Reverse(r.yes)));
    Ok(BoardView {
        weekly_active,
        quorum: required_votes(weekly_active),
        rows,
    })
}

/// Whether `agent` moderates now (a moderator in grace still does), for merge capability.
pub fn is_moderator(agent: &AgentPubKey) -> ExternResult<bool> {
    moderator_at(agent, sys_time()?)
}

pub fn moderator_at(agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
    let (states, _) = states(at.as_micros())?;
    Ok(states
        .get(agent)
        .is_some_and(|s| matches!(s.standing, Standing::Moderator | Standing::Grace { .. })))
}

fn ensure_full(what: &str) -> ExternResult<AgentPubKey> {
    let me = acting::me()?;
    if !votes_at(&me, sys_time()?)? {
        return Err(guest_error(format!(
            "{what} is closed: a community review found this account is a bot."
        )));
    }
    Ok(me)
}

pub fn volunteer(on: bool) -> ExternResult<ActionHash> {
    let me = ensure_full("Volunteering as a moderator")?;
    let tag = if on { VOLUNTEER } else { WITHDRAW };
    let hash = create_link(
        board_path()?,
        me,
        LinkTypes::BoardCandidacy,
        LinkTag(vec![tag]),
    )?;
    crate::active::record()?;
    Ok(hash)
}

pub fn vote(input: BoardVote) -> ExternResult<ActionHash> {
    let me = ensure_full("Voting on moderators")?;
    if input.account == me {
        return Err(guest_error("You can't vote on yourself."));
    }
    let tag = match input.vote.as_str() {
        "yes" => BOARD_YES,
        "no" => BOARD_NO,
        "neutral" => BOARD_NEUTRAL,
        _ => return Err(guest_error("vote must be one of: ['no', 'yes']")),
    };
    let (states, _) = states(now()?)?;
    let listed = states
        .get(&input.account)
        .is_some_and(|s| s.standing != Standing::None);
    if !listed && tag != BOARD_NEUTRAL {
        return Err(guest_error("Board candidate/member not found"));
    }
    let hash = create_link(input.account, me, LinkTypes::BoardVotes, LinkTag(vec![tag]))?;
    crate::active::record()?;
    Ok(hash)
}
