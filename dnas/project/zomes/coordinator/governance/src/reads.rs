//! Reading proposals, votes, outcomes and values off the DHT, plus the caller's own fresh writes.

use std::cell::{Cell, RefCell};
use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use acting::query;
use hdk::prelude::*;
use project_integrity::{
    Challenge, LinkTypes, Outcome, Proposal, ProposalKind, Rating, UnitEntryTypes, Vote,
};
use sp_governance::votes::READ_MAX;

/// Whether the `Members` link at `membership` belongs to the current space (a person's own
/// records span every space they are in, ADR 0065).
pub fn in_space(membership: &ActionHash) -> ExternResult<bool> {
    let Some(record) = get(membership.clone(), GetOptions::default())? else {
        return Ok(false);
    };
    let base = space_scope::base()?;
    Ok(matches!(&record.action().data, ActionData::CreateLink(l) if l.base_address == base))
}

fn targets(
    base: impl Into<AnyLinkableHash>,
    link_type: LinkTypes,
) -> ExternResult<Vec<(Timestamp, ActionHash)>> {
    let links =
        migrate_origin::get_links(LinkQuery::try_new(base, link_type)?, GetStrategy::default())?;
    Ok(links
        .into_iter()
        .filter_map(|l| l.target.into_action_hash().map(|h| (l.timestamp, h)))
        .collect())
}

fn decode<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    record: &Record,
) -> ExternResult<Option<T>> {
    record
        .entry()
        .to_app_option::<T>()
        .map_err(|e| wasm_error!(e))
}

pub struct Found<T> {
    pub hash: ActionHash,
    pub author: AgentPubKey,
    pub at: Timestamp,
    pub entry: T,
}

fn read_as<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hash: ActionHash,
    record: &Record,
) -> ExternResult<Option<Found<T>>> {
    let author = migrate_origin::author(record);
    let at = migrate_origin::time(record);
    Ok(decode::<T>(record)?.map(|entry| Found {
        hash,
        author,
        at,
        entry,
    }))
}

pub fn found<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hash: ActionHash,
) -> ExternResult<Option<Found<T>>> {
    Ok(all_found(vec![hash])?.pop())
}

/// [`found`] for many records in one host read, leaving out those not found and those validators
/// refused.
fn all_found<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hashes: Vec<ActionHash>,
) -> ExternResult<Vec<Found<T>>> {
    let records = migrate_origin::valid_records(hashes.clone())?;
    hashes
        .into_iter()
        .zip(records)
        .filter_map(|(hash, record)| read_as(hash, &record?).transpose())
        .collect()
}

thread_local! {
    /// Set by calls that write nothing: they may read ahead.
    static READING: Cell<bool> = const { Cell::new(false) };
}

/// Start a call that only reads: what it will need of every proposal is then asked for at once,
/// not one proposal and one list after another (ADR 0193).
pub fn only_reading() {
    acting::only_reading();
    READING.with(|r| r.set(true));
}

/// From here on the call writes, so what it reads has to be asked for as it is then. The lists read
/// ahead stay: a call that proposes adds nothing to the proposals it read before.
pub fn now_writing() {
    READING.with(|r| r.set(false));
    acting::now_writing();
}

/// Whether this call writes nothing (yet).
pub fn reading() -> bool {
    READING.with(Cell::get)
}

/// Read `lists` hanging off each of `bases` at once, with the records in them, if this call
/// writes nothing.
pub fn ahead(bases: &[ActionHash], lists: &[LinkTypes]) -> ExternResult<()> {
    if !reading() {
        return Ok(());
    }
    let mut queries = Vec::with_capacity(bases.len() * lists.len());
    for base in bases {
        for list in lists {
            queries.push(LinkQuery::try_new(base.clone(), *list)?);
        }
    }
    migrate_origin::look_ahead(queries, true)
}

/// Read ahead what the views and counts of `proposals` are made of.
pub fn ahead_of(proposals: &[Found<Proposal>]) -> ExternResult<()> {
    let hashes = |plans: bool| -> Vec<ActionHash> {
        proposals
            .iter()
            .filter(|p| !plans || matches!(p.entry.kind, ProposalKind::Plan(_)))
            .map(|p| p.hash.clone())
            .collect()
    };
    ahead(
        &hashes(false),
        &[
            LinkTypes::ProposalToVotes,
            LinkTypes::ProposalToOutcomes,
            LinkTypes::ProposalToChallenges,
        ],
    )?;
    ahead(&hashes(true), &[LinkTypes::ProposalToRatings])
}

/// Whether anything was ever proposed here.
pub fn any_proposals() -> ExternResult<bool> {
    Ok(!targets(space_scope::base()?, LinkTypes::Proposals)?.is_empty())
}

/// Every proposal, oldest first.
pub fn proposals() -> ExternResult<Vec<Found<Proposal>>> {
    let mut hashes = targets(space_scope::base()?, LinkTypes::Proposals)?;
    hashes.sort();
    hashes.dedup_by(|a, b| a.1 == b.1);
    all_found(hashes.into_iter().map(|(_, h)| h).collect())
}

pub fn proposal(hash: &ActionHash) -> ExternResult<Option<Found<Proposal>>> {
    found::<Proposal>(hash.clone())
}

/// A vote somebody linked to a proposal.
struct Known {
    vote: ActionHash,
    link: ActionHash,
    by: AgentPubKey,
    since: Timestamp,
}

/// Every vote on `proposal`, replaced ones too (`Ballots` says which count, ADR 0191). A vote
/// is from when its voter made it known: its link comes after it on the same chain, so nobody
/// can keep a vote back, show it once the decision is made and say it was there before.
pub fn votes(proposal: &ActionHash) -> ExternResult<Vec<Found<Vote>>> {
    let query = LinkQuery::try_new(proposal.clone(), LinkTypes::ProposalToVotes)?;
    let mut links = migrate_origin::get_links(query, GetStrategy::default())?;
    links.sort_by(|a, b| {
        (a.timestamp, &a.create_link_hash).cmp(&(b.timestamp, &b.create_link_hash))
    });
    let mut read: BTreeMap<AgentPubKey, BTreeSet<ActionHash>> = BTreeMap::new();
    let mut known = Vec::new();
    for link in links {
        let Some(hash) = link.target.into_action_hash() else {
            continue;
        };
        let theirs = read.entry(link.author.clone()).or_default();
        if theirs.len() < READ_MAX && theirs.insert(hash.clone()) {
            known.push(Known {
                vote: hash,
                by: link.author,
                link: link.create_link_hash,
                since: link.timestamp,
            });
        }
    }
    // The link has to be a sound one too: its time says when the vote was made known.
    let (votes, links): (Vec<_>, Vec<_>) = known
        .iter()
        .map(|k| (k.vote.clone(), k.link.clone()))
        .unzip();
    let mut records = migrate_origin::valid_records([votes, links].concat())?;
    let links = records.split_off(known.len());
    let mut out = Vec::new();
    for ((known, record), link) in known.into_iter().zip(records).zip(links) {
        let (Some(record), Some(_)) = (record, link) else {
            continue;
        };
        let Some(mut vote) = read_as::<Vote>(known.vote, &record)? else {
            continue;
        };
        if vote.entry.proposal == *proposal && vote.author == known.by {
            vote.at = vote.at.max(known.since);
            out.push(vote);
        }
    }
    Ok(out)
}

thread_local! {
    /// The caller's own records of each type, read once per zome call.
    static OWN: RefCell<BTreeMap<u8, Rc<Vec<Record>>>> = const { RefCell::new(BTreeMap::new()) };
}

/// Everything of `kind` the caller wrote, on any of their devices: the network may not show it yet.
fn own(kind: UnitEntryTypes) -> ExternResult<Rc<Vec<Record>>> {
    let place = kind as u8;
    if let Some(known) = OWN.with(|o| o.borrow().get(&place).cloned()) {
        return Ok(known);
    }
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::App(kind.try_into()?))
        .include_entries(true);
    let found = Rc::new(query(filter)?);
    OWN.with(|o| o.borrow_mut().insert(place, found.clone()));
    Ok(found)
}

/// The caller just wrote something this call reads again.
pub fn wrote() {
    OWN.with(|o| o.borrow_mut().clear());
}

/// The caller's own votes on `proposal`.
pub fn my_votes(proposal: &ActionHash) -> ExternResult<Vec<Found<Vote>>> {
    let mut out = Vec::new();
    for record in own(UnitEntryTypes::Vote)?.iter() {
        let hash = record.action_address().clone();
        out.extend(read_as::<Vote>(hash, record)?.filter(|v| &v.entry.proposal == proposal));
    }
    Ok(out)
}

/// Every outcome written for `proposal`, earliest first. Which one decides it depends on its
/// challenges (`count`, ADR 0040).
pub fn outcomes(proposal: &ActionHash) -> ExternResult<Vec<Found<Outcome>>> {
    let hashes = targets(proposal.clone(), LinkTypes::ProposalToOutcomes)?;
    let mut out = all_found::<Outcome>(hashes.into_iter().map(|(_, h)| h).collect())?;
    out.retain(|o| o.entry.proposal == *proposal);
    out.sort_by(|a, b| (a.at, &a.hash).cmp(&(b.at, &b.hash)));
    out.dedup_by(|a, b| a.hash == b.hash);
    Ok(out)
}

/// Every rating on `proposal`: the network's, plus the caller's own (fresh writes lag).
pub fn ratings(proposal: &ActionHash) -> ExternResult<Vec<Found<Rating>>> {
    let all = linked::<Rating>(
        proposal.clone(),
        LinkTypes::ProposalToRatings,
        UnitEntryTypes::Rating,
    )?;
    Ok(all
        .into_iter()
        .filter(|r| r.entry.proposal == *proposal)
        .collect())
}

/// Every challenge to `proposal`'s count, the caller's own included.
pub fn challenges(proposal: &ActionHash) -> ExternResult<Vec<Found<Challenge>>> {
    let all = linked::<Challenge>(
        proposal.clone(),
        LinkTypes::ProposalToChallenges,
        UnitEntryTypes::Challenge,
    )?;
    Ok(all
        .into_iter()
        .filter(|c| c.entry.proposal == *proposal)
        .collect())
}

/// Records linked from `base`, plus the caller's own records of that type.
pub fn linked<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    base: impl Into<AnyLinkableHash>,
    link_type: LinkTypes,
    entry_type: UnitEntryTypes,
) -> ExternResult<Vec<Found<T>>> {
    let mut hashes: Vec<ActionHash> = targets(base, link_type)?
        .into_iter()
        .map(|(_, h)| h)
        .collect();
    let mine = own(entry_type)?;
    hashes.extend(mine.iter().map(|r| r.action_address().clone()));
    hashes.sort();
    hashes.dedup();
    all_found(hashes)
}
