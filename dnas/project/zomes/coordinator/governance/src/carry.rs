//! Missing out moves you to the next batch of the same thing (owner, 9 Dec; ADR 0142). When a
//! batch runs out (or a member marks it gone off) with people still on its list, they are on
//! the list of the next batch of the same item and unit, keeping when they joined, so a first
//! come queue serves them first. What counts is the state when a hand-out starts, so a draw
//! never changes once made.

use hdk::prelude::*;
use project_integrity::ProposalKind;
use sp_distribution::keeps_list;

use crate::distribution as list;
use crate::reads;
use crate::stock::{self, Shared};
use crate::ticks::{self, Tick};

/// A batch of the same thing in stock.
struct Kin {
    hash: ActionHash,
    since: Timestamp,
    amount: u32,
    list: bool,
    /// When a member marked it gone off.
    gone_at: Option<Timestamp>,
    claims: Vec<Link>,
    ticks: Vec<Tick>,
}

impl Kin {
    fn ticks_before(&self, cutoff: Timestamp) -> Vec<&Tick> {
        self.ticks
            .iter()
            .filter(|t| t.stands() && t.at < cutoff)
            .collect()
    }

    /// Nothing left, or gone off, before `cutoff`.
    fn done(&self, cutoff: Timestamp) -> bool {
        let taken: u32 = self.ticks_before(cutoff).iter().map(|t| t.amount).sum();
        taken >= self.amount || self.gone_at.is_some_and(|at| at < cutoff)
    }
}

fn key(item: &str, unit: &str) -> (String, String) {
    (item.trim().to_lowercase(), unit.trim().to_lowercase())
}

/// Every batch in stock with the same item and unit as `d`, `batch` included, oldest first.
pub struct Family(Vec<Kin>);

impl Family {
    pub fn load(batch: &ActionHash, d: &Shared, ticks: &[Tick]) -> ExternResult<Family> {
        let want = key(&d.batch.item, &d.batch.unit);
        let mut out = Vec::new();
        for p in reads::proposals()? {
            let ProposalKind::Batch(b) = &p.entry.kind else {
                continue;
            };
            if key(&b.item, &b.unit) != want {
                continue;
            }
            let Some(s) = (if &p.hash == batch {
                Some(Shared {
                    batch: d.batch.clone(),
                    ..*d
                })
            } else {
                stock::shared(&p.hash)?
            }) else {
                continue;
            };
            let gone_at = if s.gone_off {
                stock::use_by_check(&p.hash)?.map(|(_, _, at)| at)
            } else {
                None
            };
            out.push(Kin {
                claims: list::claims(&p.hash)?,
                ticks: ticks
                    .iter()
                    .filter(|t| t.batch == p.hash)
                    .cloned()
                    .collect(),
                hash: p.hash,
                since: s.since,
                amount: s.batch.amount,
                list: keeps_list(s.rule),
                gone_at,
            });
        }
        out.sort_by_key(|k| (k.since, k.hash.clone()));
        Ok(Family(out))
    }

    /// `batch`'s own claims, plus those carried onto it at `cutoff`: still waiting on an
    /// earlier batch that was done by then, when `batch` is the next one not done.
    pub fn claims_at(&self, batch: &ActionHash, cutoff: Timestamp) -> Vec<Link> {
        let Some(me) = self.0.iter().find(|k| &k.hash == batch) else {
            return Vec::new();
        };
        let mut out = me.claims.clone();
        for e in self
            .0
            .iter()
            .filter(|e| e.since < me.since && e.done(cutoff))
        {
            let next = self
                .0
                .iter()
                .find(|k| k.since > e.since && k.list && !k.done(cutoff));
            if next.map(|k| &k.hash) != Some(batch) {
                continue;
            }
            let before: Vec<Tick> = e.ticks_before(cutoff).into_iter().cloned().collect();
            out.extend(
                list::waiting(&e.claims, &before, None)
                    .into_iter()
                    .filter(|c| c.timestamp < cutoff)
                    .cloned(),
            );
        }
        earliest_each(out)
    }

    /// Every batch in the family: leaving one list leaves them all.
    pub fn hashes(&self) -> impl Iterator<Item = &ActionHash> {
        self.0.iter().map(|k| &k.hash)
    }
}

/// A batch's list with whoever was carried onto it (`carry`), as it stood at a time.
pub struct Pool {
    family: Family,
    batch: ActionHash,
}

impl Pool {
    /// The batch's list with its family, and the batch's own ticks.
    pub fn load(batch: &ActionHash, d: &Shared) -> ExternResult<(Pool, Vec<Tick>)> {
        let everything = ticks::ticks(&list::hand_outs()?)?;
        let own = everything
            .iter()
            .filter(|t| &t.batch == batch)
            .cloned()
            .collect();
        let pool = Pool {
            family: Family::load(batch, d, &everything)?,
            batch: batch.clone(),
        };
        Ok((pool, own))
    }

    pub fn at(&self, cutoff: Timestamp) -> Vec<Link> {
        self.family.claims_at(&self.batch, cutoff)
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
