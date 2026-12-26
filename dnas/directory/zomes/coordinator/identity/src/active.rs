//! The weekly active count (ADR 0095, rolling since ADR 0121, `sp_active`): `Active` links
//! from `active.day.<day>` to their author, at most one an hour, counted over the seven days
//! before any moment by any reader.

use std::collections::{BTreeMap, BTreeSet};

use acting::{create_link, query};
use hdk::prelude::*;
use identity_integrity::{active_path, LinkTypes};
use sp_active::{active_at, day_of, window_days, RECORD_GAP_US};

use crate::standing;

#[derive(Serialize, Deserialize, Debug, PartialEq, Eq)]
pub struct WeeklyActive {
    /// The moment counted back from (microseconds); the count covers the seven days before it.
    pub at: i64,
    pub count: u32,
}

/// Write an `Active` link unless the caller wrote one in the last hour. Returns whether it
/// wrote. The UI calls it after a meaningful action (a vote, post, comment, role taken).
pub fn record() -> ExternResult<bool> {
    let now = sys_time()?.as_micros();
    if wrote_since(now - RECORD_GAP_US)? {
        return Ok(false);
    }
    let me = acting::me()?;
    let path = active_path(day_of(now)).path_entry_hash()?;
    create_link(path, me, LinkTypes::Active, ())?;
    Ok(true)
}

/// From the caller's own chain, so a second call right after the first sees it.
fn wrote_since(since: i64) -> ExternResult<bool> {
    let active: ScopedLinkType = LinkTypes::Active.try_into()?;
    let filter = ChainQueryFilter::new().action_type(ActionType::CreateLink);
    Ok(query(filter)?.iter().any(|r| match &r.action().data {
        ActionData::CreateLink(l) => {
            migrate_origin::time(r).as_micros() > since
                && l.zome_index == active.zome_index
                && l.link_type == active.zome_type
        }
        _ => false,
    }))
}

/// The `Active` links of a span of days, with each author's bot review and deactivation read
/// once, so any moment in it can be counted without more reads (the board replays many moments).
pub struct Window {
    links: Vec<(AgentPubKey, i64)>,
    reviews: BTreeMap<AgentPubKey, Option<sp_bot_review::State<AgentPubKey>>>,
    /// When each deactivated author deactivated: from then on they leave the count (ADR 0088).
    gone: BTreeMap<AgentPubKey, i64>,
}

impl Window {
    /// Every link that counts at any moment in `from..=to`.
    pub fn load(from: i64, to: i64) -> ExternResult<Self> {
        Self::load_for(from, to, None)
    }

    /// As `load`, but only `only`'s links (when given): asking about a project's members
    /// needn't read every active person's bot review (owner, 2026-12-22: pages took 14 s).
    pub fn load_for(
        from: i64,
        to: i64,
        only: Option<&BTreeSet<AgentPubKey>>,
    ) -> ExternResult<Self> {
        let mut found = Vec::new();
        let days = (*window_days(from).start()..=day_of(to))
            .map(|day| LinkQuery::try_new(active_path(day).path_entry_hash()?, LinkTypes::Active))
            .collect::<ExternResult<Vec<_>>>()?;
        // Each link points at its writer: leave the others out before looking anything up.
        let asked = |l: &Link| {
            let who = l.target.clone().into_agent_pub_key();
            who.is_some_and(|who| only.is_none_or(|o| o.contains(&who)))
        };
        for links in migrate_origin::get_links_where(days, GetStrategy::default(), asked)? {
            for l in links {
                if let Some(who) = l.target.into_agent_pub_key() {
                    if who == l.author {
                        found.push((who, l.timestamp.as_micros()));
                    }
                }
            }
        }
        let mut reviews = BTreeMap::new();
        let mut gone = BTreeMap::new();
        let authors: BTreeSet<AgentPubKey> = found.iter().map(|(who, _)| who.clone()).collect();
        let authors: Vec<AgentPubKey> = authors.into_iter().collect();
        let reads = standing::read_many(&authors)?;
        for (who, (since, review)) in authors.into_iter().zip(reads) {
            if let Some(d) = since {
                gone.insert(who.clone(), d.as_micros());
            }
            reviews.insert(who, review);
        }
        Ok(Self {
            links: found,
            reviews,
            gone,
        })
    }

    /// Whether `who` counts at `at`: not deactivated by then, and not a bot when it wrote `t`.
    fn counts(&self, who: &AgentPubKey, t: i64, at: i64) -> bool {
        self.gone.get(who).is_none_or(|d| *d > at)
            && !self
                .reviews
                .get(who)
                .and_then(Option::as_ref)
                .is_some_and(|s| s.paused_at(t))
    }

    /// Whether `who` was active (not as a bot) in the seven days before `at`.
    pub fn active(&self, who: &AgentPubKey, at: i64) -> bool {
        self.links.iter().any(|(w, t)| {
            w == who && *t > at - sp_active::WINDOW_US && *t <= at && self.counts(w, *t, at)
        })
    }

    /// Distinct people active in the seven days before `at`, leaving out accounts found to
    /// be bots when they wrote (ADR 0118: everyone votes, so everyone counts) and accounts
    /// deactivated by `at` (ADR 0088).
    pub fn count(&self, at: i64) -> u32 {
        active_at(at, self.links.iter().cloned(), |who, t| {
            self.counts(who, t, at)
        })
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Among {
    pub agents: Vec<AgentPubKey>,
    pub at: Timestamp,
}

pub fn among(q: Among) -> ExternResult<Vec<AgentPubKey>> {
    let at = q.at.as_micros();
    let asked: BTreeSet<AgentPubKey> = q.agents.iter().cloned().collect();
    let window = Window::load_for(at, at, Some(&asked))?;
    Ok(q.agents
        .into_iter()
        .filter(|a| window.active(a, at))
        .collect())
}

pub fn count_at(at: Option<Timestamp>) -> ExternResult<WeeklyActive> {
    let at = match at {
        Some(t) => t.as_micros(),
        None => sys_time()?.as_micros(),
    };
    Ok(WeeklyActive {
        at,
        count: Window::load(at, at)?.count(at),
    })
}

/// The weekly active count at each of `ats`, from one read of the activity links and their
/// authors' standing: a holding body's replay asks at every mark and week boundary.
pub fn count_many(ats: Vec<Timestamp>) -> ExternResult<Vec<u32>> {
    let micros: Vec<i64> = ats.iter().map(Timestamp::as_micros).collect();
    let (Some(lo), Some(hi)) = (micros.iter().min(), micros.iter().max()) else {
        return Ok(Vec::new());
    };
    let window = Window::load(*lo, *hi)?;
    Ok(micros.iter().map(|at| window.count(*at)).collect())
}
