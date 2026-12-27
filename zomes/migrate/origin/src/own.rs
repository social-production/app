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
    Carried = 5,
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

/// These are asked on nearly every call, a person's own writes included, so a server that doesn't
/// answer must cost a moment and not the minute Holochain waits by default: that made sign-up in
/// the apps fail (24 Dec 2026). A node keeps what it fetched, for the next time.
const WAIT_MS: u64 = 1_500;

fn links(
    people: Vec<AgentPubKey>,
    link: HealthLink,
    options: &GetOptions,
) -> ExternResult<Vec<Vec<Link>>> {
    let inputs = people
        .into_iter()
        .map(|p| {
            let query = LinkQuery::new(p, link.filter());
            GetLinksInput::from_query(query, options.clone())
        })
        .collect();
    HDK.with(|h| h.borrow().get_links(inputs))
}

fn briefly() -> GetOptions {
    GetOptions::network().with_timeout_ms(WAIT_MS)
}

/// From the network if it answers soon, else as this node has them.
fn links_soon(people: Vec<AgentPubKey>, link: HealthLink) -> ExternResult<Vec<Vec<Link>>> {
    links(people.clone(), link, &briefly()).or_else(|_| links(people, link, &GetOptions::local()))
}

/// Every device that listed itself for `person`, oldest first, removed ones included.
pub fn devices_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    listed(links_soon(vec![person], HealthLink::Devices)?)
}

/// What this node has about where a person's records are.
#[derive(Clone, Debug, Default)]
pub struct KnownHere {
    pub devices: Vec<AgentPubKey>,
    /// Lists of their records that others carried here (`health_integrity::Carried`).
    pub carried: Vec<ActionHash>,
}

/// [`devices_of`] as this node has them, without asking the network when it knows of several: every
/// start asks (`holo/devices.ts`), and one added since shows from then on. The lists come in the
/// same read.
pub fn known_here(person: &AgentPubKey) -> ExternResult<KnownHere> {
    let local = GetOptions::local();
    let input = |link: HealthLink| {
        GetLinksInput::from_query(LinkQuery::new(person.clone(), link.filter()), local.clone())
    };
    let inputs = vec![input(HealthLink::Devices), input(HealthLink::Carried)];
    let mut found = HDK.with(|h| h.borrow().get_links(inputs))?;
    let lists = found.pop().unwrap_or_default().into_iter();
    let devices = listed(found)?;
    Ok(KnownHere {
        devices: if devices.len() > 1 {
            devices
        } else {
            devices_of(person.clone())?
        },
        carried: lists.filter_map(|l| l.target.into_action_hash()).collect(),
    })
}

fn listed(found: Vec<Vec<Link>>) -> ExternResult<Vec<AgentPubKey>> {
    let mut found = found.into_iter().flatten().collect::<Vec<_>>();
    found.sort_by_key(|l| l.timestamp);
    Ok(found
        .into_iter()
        .filter_map(|l| l.target.into_agent_pub_key())
        .collect())
}

/// Every letterbox key `person` has named, the current one first. The tag starts with its turn.
/// Fails when the network doesn't answer and nothing is known here: "none" would seal to the wrong key.
pub fn letterboxes_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let here = links(
        vec![person.clone()],
        HealthLink::Letterboxes,
        &GetOptions::local(),
    )?;
    let found = match links(vec![person], HealthLink::Letterboxes, &briefly()) {
        Ok(found) => found,
        Err(e) if here.iter().all(Vec::is_empty) => return Err(e),
        Err(_) => here,
    };
    let mut found: Vec<(u32, AgentPubKey)> = found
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
    Ok(links_soon(people, HealthLink::Removals)?
        .into_iter()
        .map(cuts)
        .collect())
}

fn cuts(links: Vec<Link>) -> Vec<Cut> {
    let mut out: Vec<Cut> = Vec::new();
    for link in links {
        let removal = Removal::from_tag(own_tag(&link.tag));
        let (Some(device), Some(removal)) = (link.target.into_agent_pub_key(), removal) else {
            continue;
        };
        match out.iter_mut().find(|c| c.device == device) {
            Some(cut) => {
                cut.at = cut.at.min(removal.at);
                cut.last = match (cut.last, removal.last) {
                    (Some(a), Some(b)) => Some(a.min(b)),
                    (a, b) => a.or(b),
                };
            }
            None => out.push(Cut {
                device,
                at: removal.at,
                keep: removal.keep,
                last: removal.last,
            }),
        }
    }
    out
}
