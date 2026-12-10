//! Carrying other people's records across an update (ADR 0146). Each person's chain is read
//! from the old network (`chain_of`), and `link_authors` finds who else wrote around what a
//! record points at, so a driver can walk outwards from its own records to everyone it can
//! reach. The records are then written through `import_own` like one's own, each after its
//! `MigratedFrom` proof, which makes them carried copies: still their authors' records.

use hdk::prelude::*;

use crate::Export;

/// One page of someone's chain on this (old) network.
#[derive(Serialize, Deserialize, Debug)]
pub struct ChainPage {
    pub author: AgentPubKey,
    pub from: u32,
    pub limit: u32,
}

/// Up to `limit` of `author`'s records from `from` on, as this node can fetch them. Private
/// entries and records nobody holds any more come back without their entry or not at all;
/// the import drops what it can't carry.
pub fn chain_of(page: ChainPage) -> ExternResult<Export> {
    let limit = page.limit.clamp(1, 100);
    let to = page.from.saturating_add(limit - 1);
    let filter = ChainQueryFilter::new()
        .sequence_range(ChainQueryFilterRange::ActionSeqRange(page.from, to));
    let activity = get_agent_activity(
        page.author.clone(),
        filter,
        ActivityRequest::Full,
        GetOptions::default(),
    )?;
    let mut hashes: Vec<(u32, ActionHash)> = activity.valid_activity;
    hashes.sort_by_key(|(seq, _)| *seq);
    let mut records = Vec::with_capacity(hashes.len());
    for (_, hash) in hashes {
        if let Some(record) = get(hash, GetOptions::default())? {
            records.push(record);
        }
    }
    let head = activity.highest_observed.map_or(0, |h| h.action_seq);
    let info = dna_info()?;
    Ok(Export {
        dna: info.hash,
        zomes: info.zome_names.iter().map(|z| z.0.to_string()).collect(),
        records,
        next: (to < head).then(|| to + 1),
    })
}

/// Everyone who wrote a link from one of `bases` (any of this DNA's link types), plus the
/// authors of the bases that are records.
pub fn link_authors(bases: Vec<AnyLinkableHash>) -> ExternResult<Vec<AgentPubKey>> {
    let zomes: Vec<ZomeIndex> = (0..dna_info()?.zome_names.len())
        .filter_map(|i| u8::try_from(i).ok().map(ZomeIndex))
        .collect();
    let mut authors = Vec::new();
    for base in bases.into_iter().take(200) {
        if let Some(hash) = base.clone().into_action_hash() {
            if let Some(record) = get(hash, GetOptions::default())? {
                authors.push(record.action().author().clone());
            }
        }
        let query = LinkQuery::new(base, LinkTypeFilter::Dependencies(zomes.clone()));
        authors.extend(
            get_links(query, GetStrategy::default())?
                .into_iter()
                .map(|l| l.author),
        );
    }
    authors.sort();
    authors.dedup();
    Ok(authors)
}
