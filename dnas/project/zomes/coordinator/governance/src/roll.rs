//! The membership roll: every `Members` link with when it was made and, if its member left,
//! when it was deleted. Challenges are checked against it (ADR 0040).

use std::cell::RefCell;
use std::collections::BTreeMap;

use hdk::prelude::*;
use project_integrity::LinkTypes;

pub struct Span {
    pub hash: ActionHash,
    pub agent: AgentPubKey,
    pub at: Timestamp,
    pub left: Option<Timestamp>,
}

impl Span {
    /// Joined before `at` and hadn't left by then.
    fn member_at(&self, at: Timestamp) -> bool {
        self.at < at && self.left.is_none_or(|left| left > at)
    }
}

pub struct Roll {
    spans: Vec<Span>,
    /// A #platform project: its population is the weekly active count (ADR 0109).
    platform: bool,
    weekly: RefCell<BTreeMap<i64, u32>>,
}

impl Roll {
    pub fn load() -> ExternResult<Self> {
        let base = space_scope::base()?;
        let details = get_links_details(
            LinkQuery::try_new(base, LinkTypes::Members)?,
            GetStrategy::default(),
        )?;
        let details = details.into_inner();
        let made = details.iter().map(|(c, _)| c.as_hash().clone()).collect();
        // Joins and leaves by a device its person had taken away are left out (ADR 0175).
        let counts = migrate_origin::counting(made)?;
        let spans = details
            .into_iter()
            .zip(counts)
            .filter_map(|(link, counts)| counts.then_some(link))
            .map(|(create, deletes)| {
                let origin = migrate_origin::action(create.action());
                Span {
                    hash: create.as_hash().clone(),
                    at: origin.time,
                    left: deletes
                        .iter()
                        .filter(|d| migrate_origin::delete_counts(d.action(), &origin.author))
                        .map(|d| migrate_origin::action(d.action()).time)
                        .min(),
                    agent: origin.author,
                }
            })
            .collect();
        let platform = crate::calls::base_charter()?
            .is_some_and(|c| sp_scope::votes_open(&c.mode, &c.title, &c.tags));
        Ok(Self {
            spans,
            platform,
            weekly: RefCell::default(),
        })
    }

    /// Everyone who was ever on the roll.
    pub fn agents(&self) -> Vec<AgentPubKey> {
        self.spans.iter().map(|s| s.agent.clone()).collect()
    }

    /// A #platform project (ADR 0095, 0109).
    pub fn platform(&self) -> bool {
        self.platform
    }

    /// Who made the membership link `hash`; asks the network when the roll hasn't seen it.
    pub fn agent(&self, hash: &ActionHash) -> ExternResult<Option<AgentPubKey>> {
        if let Some(span) = self.spans.iter().find(|s| &s.hash == hash) {
            return Ok(Some(span.agent.clone()));
        }
        Ok(get(hash.clone(), GetOptions::default())?.map(|r| migrate_origin::author(&r)))
    }

    /// The member of link `hash`, if it was a live membership at `at`.
    pub fn member_at(&self, hash: &ActionHash, at: Timestamp) -> Option<&AgentPubKey> {
        self.spans
            .iter()
            .find(|s| &s.hash == hash && s.member_at(at))
            .map(|s| &s.agent)
    }

    /// Everyone who was a member at `at`, each with their earliest membership link then.
    pub fn members_at(&self, at: Timestamp) -> BTreeMap<AgentPubKey, ActionHash> {
        let mut earliest: BTreeMap<AgentPubKey, &Span> = BTreeMap::new();
        for span in self.spans.iter().filter(|s| s.member_at(at)) {
            let entry = earliest.entry(span.agent.clone()).or_insert(span);
            if span.at < entry.at {
                *entry = span;
            }
        }
        earliest
            .into_iter()
            .map(|(agent, span)| (agent, span.hash.clone()))
            .collect()
    }

    /// The population a proposal made at `at` is counted against: the member snapshot, or on
    /// a #platform project the directory's weekly active count then, if larger (ADR 0109).
    pub fn population(&self, members: u32, at: Timestamp) -> ExternResult<u32> {
        if !self.platform {
            return Ok(members);
        }
        let key = at.as_micros();
        if let Some(n) = self.weekly.borrow().get(&key) {
            return Ok(members.max(*n));
        }
        let n = crate::calls::weekly_active(at)?;
        self.weekly.borrow_mut().insert(key, n);
        Ok(members.max(n))
    }
}
