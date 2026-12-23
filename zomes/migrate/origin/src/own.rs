//! What the health zome's links say about a person (ADR 0175): their devices, the ones they took
//! away, and their letterboxes. Read straight from the network rather than by calling that zome:
//! nearly every read asks, and a call between zomes starts another copy of one. Validation already
//! holds these links to their person (`health_integrity`), so their own words are enough.

use hdk::prelude::*;
use pass_proof::{own_tag, Cut, Removal};

/// `health_integrity` comes first in every DNA (`dna.yaml`); these are its link types, in order
/// (`health` checks that they still are).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HealthLink {
    Devices = 1,
    Letterboxes = 2,
    Notes = 3,
    Removals = 4,
}

const HEALTH: ZomeIndex = ZomeIndex(0);

impl HealthLink {
    #[must_use]
    pub fn filter(self) -> LinkTypeFilter {
        LinkTypeFilter::single_type(HEALTH, LinkType(self as u8))
    }

    #[must_use]
    pub fn made(self, link: &CreateLinkData) -> bool {
        link.zome_index == HEALTH && link.link_type == LinkType(self as u8)
    }
}

fn links(people: Vec<AgentPubKey>, link: HealthLink) -> ExternResult<Vec<Vec<Link>>> {
    let inputs = people
        .into_iter()
        .map(|p| {
            let query = LinkQuery::new(p, link.filter());
            GetLinksInput::from_query(query, GetStrategy::default())
        })
        .collect();
    HDK.with(|h| h.borrow().get_links(inputs))
}

/// Every device that listed itself for `person`, oldest first, removed ones included.
pub fn devices_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut found = links(vec![person], HealthLink::Devices)?
        .pop()
        .unwrap_or_default();
    found.sort_by_key(|l| l.timestamp);
    Ok(found
        .into_iter()
        .filter_map(|l| l.target.into_agent_pub_key())
        .collect())
}

/// Every letterbox key `person` has named, the current one first. The tag starts with its turn.
pub fn letterboxes_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut found: Vec<(u32, AgentPubKey)> = links(vec![person], HealthLink::Letterboxes)?
        .into_iter()
        .flatten()
        .filter_map(|l| {
            let (turn, _) = own_tag(&l.tag).split_first_chunk::<4>()?;
            Some((u32::from_be_bytes(*turn), l.target.into_agent_pub_key()?))
        })
        .collect();
    found.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));
    found.dedup_by(|a, b| a.1 == b.1);
    Ok(found.into_iter().map(|(_, key)| key).collect())
}

/// The devices each of `people` removed, as readers apply it. The earliest end counts when several
/// devices wrote one down.
pub fn cuts_of(people: Vec<AgentPubKey>) -> ExternResult<Vec<Vec<Cut>>> {
    links(people, HealthLink::Removals)?
        .into_iter()
        .map(cuts)
        .collect()
}

fn cuts(links: Vec<Link>) -> ExternResult<Vec<Cut>> {
    let mut out: Vec<Cut> = Vec::new();
    for link in links {
        let removal = Removal::from_tag(own_tag(&link.tag));
        let (Some(device), Some(removal)) = (link.target.into_agent_pub_key(), removal) else {
            continue;
        };
        let last_seq = match removal.last {
            Some(hash) => get(hash, GetOptions::default())?.map(|r| r.action().action_seq()),
            None => None,
        };
        match out.iter_mut().find(|c| c.device == device) {
            Some(cut) => {
                cut.at = cut.at.min(removal.at);
                cut.last_seq = match (cut.last_seq, last_seq) {
                    (Some(a), Some(b)) => Some(a.min(b)),
                    (a, b) => a.or(b),
                };
            }
            None => out.push(Cut {
                device,
                at: removal.at,
                keep: removal.keep,
                last_seq,
            }),
        }
    }
    Ok(out)
}
