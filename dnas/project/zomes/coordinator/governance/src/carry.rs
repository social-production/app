//! Missing out moves you to the next batch (owner, 9 Dec; ADR 0142). Whoever registers a batch
//! may say it follows an earlier one of the same thing. When the earlier batch runs out (or a
//! member marks it gone off) with people still on its list, they are on the new batch's list,
//! keeping when they joined, so a first come queue serves them first. What counts is the state
//! when a hand-out starts, so a draw never changes once made.

use hdk::prelude::*;
use project_integrity::ProposalKind;

use crate::distribution as list;
use crate::reads;
use crate::stock::{self, Shared};
use crate::ticks::{self, Tick};

/// How far back a chain of batches is followed.
const CHAIN_MAX: usize = 24;

/// A batch in the chain.
struct Kin {
    hash: ActionHash,
    amount: u32,
    /// When a member marked it gone off.
    gone_at: Option<Timestamp>,
    claims: Vec<Link>,
    ticks: Vec<Tick>,
}

impl Kin {
    fn load(hash: &ActionHash, s: &Shared, ticks: &[Tick]) -> ExternResult<Kin> {
        let gone_at = if s.gone_off {
            stock::use_by_check(hash)?.map(|(_, _, at)| at)
        } else {
            None
        };
        Ok(Kin {
            hash: hash.clone(),
            amount: s.batch.amount,
            gone_at,
            claims: list::claims(hash)?,
            ticks: ticks.iter().filter(|t| &t.batch == hash).cloned().collect(),
        })
    }

    fn ticks_before(&self, cutoff: Timestamp) -> Vec<Tick> {
        self.ticks
            .iter()
            .filter(|t| t.stands() && t.at < cutoff)
            .cloned()
            .collect()
    }

    /// Nothing left, or gone off, before `cutoff`.
    fn done(&self, cutoff: Timestamp) -> bool {
        let taken: u32 = self
            .ticks_before(cutoff)
            .iter()
            .filter(|t| !t.returned)
            .map(|t| t.amount)
            .sum();
        taken >= self.amount || self.gone_at.is_some_and(|at| at < cutoff)
    }
}

/// A batch and the batches it follows, newest first. Only the first batch in stock that
/// follows a batch takes its list on.
pub struct Family(Vec<Kin>);

impl Family {
    pub fn load(batch: &ActionHash, d: &Shared, ticks: &[Tick]) -> ExternResult<Family> {
        let mut follows: Vec<(Timestamp, ActionHash, ActionHash)> = Vec::new();
        for p in reads::proposals()? {
            if let ProposalKind::Batch(b) = &p.entry.kind {
                if let Some(parent) = &b.follows {
                    follows.push((p.at, p.hash.clone(), parent.clone()));
                }
            }
        }
        follows.sort();
        let mut chain = vec![Kin::load(batch, d, ticks)?];
        let (mut child, mut since, mut parent) = (batch.clone(), d.since, d.batch.follows.clone());
        while let Some(up) = parent {
            if chain.len() >= CHAIN_MAX || chain.iter().any(|k| k.hash == up) {
                break;
            }
            let mut first = None;
            for (_, h, _) in follows.iter().filter(|(_, _, p)| p == &up) {
                if h == &child || stock::shared(h)?.is_some() {
                    first = Some(h.clone());
                    break;
                }
            }
            let Some(s) = stock::shared(&up)?.filter(|s| s.since <= since) else {
                break;
            };
            if first.as_ref() != Some(&child) {
                break;
            }
            chain.push(Kin::load(&up, &s, ticks)?);
            (child, since, parent) = (up, s.since, s.batch.follows.clone());
        }
        Ok(Family(chain))
    }

    /// The batch's own claims, plus whoever was still waiting when each batch before it was
    /// done, as things stood at `cutoff`.
    pub fn claims_at(&self, cutoff: Timestamp) -> Vec<Link> {
        let mut carried: Vec<Link> = Vec::new();
        for (i, k) in self.0.iter().enumerate().rev() {
            let mut all = k.claims.clone();
            all.append(&mut carried);
            let all = earliest_each(all);
            if i == 0 {
                return all;
            }
            if k.done(cutoff) {
                let before = k.ticks_before(cutoff);
                carried = list::waiting(&all, &before, None)
                    .into_iter()
                    .filter(|c| c.timestamp < cutoff)
                    .cloned()
                    .collect();
            }
        }
        Vec::new()
    }

    /// The batch and those it follows: leaving its list leaves theirs too.
    pub fn hashes(&self) -> impl Iterator<Item = &ActionHash> {
        self.0.iter().map(|k| &k.hash)
    }
}

/// A batch's list with whoever was carried onto it (`carry`), as it stood at a time.
pub struct Pool(Family);

impl Pool {
    /// The batch's list with its family, and the batch's own ticks.
    pub fn load(batch: &ActionHash, d: &Shared) -> ExternResult<(Pool, Vec<Tick>)> {
        let everything = ticks::ticks(&list::hand_outs()?)?;
        let own = everything
            .iter()
            .filter(|t| &t.batch == batch)
            .cloned()
            .collect();
        Ok((Pool(Family::load(batch, d, &everything)?), own))
    }

    pub fn at(&self, cutoff: Timestamp) -> Vec<Link> {
        self.0.claims_at(cutoff)
    }
}

/// One claim per person: their earliest.
fn earliest_each(mut all: Vec<Link>) -> Vec<Link> {
    all.sort_by_key(|c| (c.timestamp, c.create_link_hash.clone()));
    let mut seen: Vec<AgentPubKey> = Vec::new();
    all.retain(|c| {
        if seen.contains(&c.author) {
            return false;
        }
        seen.push(c.author.clone());
        true
    });
    all
}
