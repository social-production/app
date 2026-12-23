//! Health coordinator zome. Zome API used by the UI (`ui/src/lib/services/health.ts`)
//! and by the scenario tests (`tests/scenarios`).

use std::collections::BTreeMap;

use acting::{query, Opener};
use hdk::prelude::*;
use health_integrity::{Acting, EntryTypes, Heartbeat, Letterbox, LinkTypes, Removal};
use pass_proof::Cut;

const ANCHOR: &str = "all_heartbeats";
/// Desktops in "Help the network" mode announce their bootstrap server here (ADR 0094).
const SERVERS: &str = "bootstrap_servers";
/// An announcement older than this is not listed: a helping desktop re-announces on start.
const SERVER_FRESH_US: i64 = 14 * 24 * 3600 * 1_000_000;
/// Desktops that run the feed index announce their archivist here (ADR 0124).
const INDEX_NODES: &str = "index_nodes";
/// An index node not re-announced for this long is not listed (desktops announce daily).
const INDEX_FRESH_US: i64 = 2 * 24 * 3600 * 1_000_000;
/// Every node says what it is about once a day (the Network page, ADR 0132).
const NODES: &str = "nodes";
/// A node not heard from for this long is not counted as online.
const NODE_FRESH_US: i64 = 26 * 3600 * 1_000_000;
const HOUR_US: i64 = 3600 * 1_000_000;
/// The week a node's hours are counted over.
const WEEK_US: i64 = 7 * 24 * HOUR_US;
/// A node's note is a short JSON object (`{"kind":"desktop","storage":"everything",…}`).
const NODE_NOTE_MAX: usize = 400;
/// An announcement is a short JSON note (`{"bootstrap":…,"relay":…}`), kept in the link tag.
const SERVER_NOTE_MAX: usize = 280;

/// Cheapest possible round trip: proves the client reached a running cell.
#[hdk_extern]
pub fn ping(_: ()) -> ExternResult<String> {
    Ok("pong".to_string())
}

/// A device with a pass lists itself under its person, so their other devices find it
/// (ADR 0175). Runs once, before this cell's first call.
#[hdk_extern]
pub fn init(_: ()) -> ExternResult<InitCallbackResult> {
    if acting::pass()?.is_some() {
        let device = agent_info()?.agent_initial_pubkey;
        let me = acting::me()?;
        acting::create_link(me.clone(), device, LinkTypes::Devices, ())?;
        if let Some(l) = acting::letterbox()? {
            let mut tag = l.turn.to_be_bytes().to_vec();
            tag.extend_from_slice(&l.signature.0);
            acting::create_link(me, l.key, LinkTypes::Letterboxes, tag)?;
        }
    }
    Ok(InitCallbackResult::Pass)
}

/// Every device that listed itself for `person`, oldest first.
#[hdk_extern]
pub fn devices_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(person, LinkTypes::Devices)?,
        GetStrategy::default(),
    )?;
    links.sort_by_key(|l| l.timestamp);
    Ok(links
        .into_iter()
        .filter_map(|l| l.target.into_agent_pub_key())
        .collect())
}

/// The keys `person`'s apps answer to, for signals: each device that listed itself and wasn't
/// removed, or their own key when they have none.
#[hdk_extern]
pub fn reach_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let removed = cuts_of(vec![person.clone()])?.pop().unwrap_or_default();
    let mut devices = devices_of(person.clone())?;
    devices.retain(|d| !removed.iter().any(|cut| &cut.device == d));
    if devices.is_empty() {
        devices.push(person);
    }
    Ok(devices)
}

/// The person a key acts for: the one its pass names, else itself.
#[hdk_extern]
pub fn person_of(device: AgentPubKey) -> ExternResult<AgentPubKey> {
    let started = get_agent_activity(
        device.clone(),
        ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg),
        ActivityRequest::Full,
        GetOptions::default(),
    )?;
    let Some((_, hash)) = started.valid_activity.into_iter().next() else {
        return Ok(device);
    };
    Ok(get(hash, GetOptions::default())?
        .and_then(|start| pass_proof::person_in(start.action(), &device))
        .unwrap_or(device))
}

#[derive(Serialize, Deserialize, Debug)]
pub struct RemoveInput {
    pub device: AgentPubKey,
    pub at: Timestamp,
    pub keep: Vec<AgentPubKey>,
    /// By the caller's person key, over `pass_proof::removal_bytes`.
    pub signature: Signature,
}

/// Record in this network that the caller removed one of their devices. What it wrote so far, as
/// this device sees it, still counts.
#[hdk_extern]
pub fn remove_device(input: RemoveInput) -> ExternResult<ActionHash> {
    let seen = get_agent_activity(
        input.device.clone(),
        ChainQueryFilter::new(),
        ActivityRequest::Full,
        GetOptions::default(),
    );
    let last = seen
        .ok()
        .and_then(|a| a.valid_activity.into_iter().max_by_key(|(seq, _)| *seq))
        .map(|(_, hash)| hash);
    let removal = Removal {
        at: input.at,
        keep: input.keep,
        signature: input.signature,
        last,
    };
    let tag = SerializedBytes::try_from(removal).map_err(|e| wasm_error!(e))?;
    acting::create_link(
        acting::me()?,
        input.device,
        LinkTypes::Removals,
        tag.bytes().clone(),
    )
}

/// The devices each of `people` removed, as readers apply it (`migrate_origin`). The earliest
/// end counts when several devices wrote one down.
#[hdk_extern]
pub fn cuts_of(people: Vec<AgentPubKey>) -> ExternResult<Vec<Vec<Cut>>> {
    let inputs = people
        .into_iter()
        .map(|p| {
            LinkQuery::try_new(p, LinkTypes::Removals)
                .map(|q| GetLinksInput::from_query(q, GetStrategy::default()))
        })
        .collect::<ExternResult<Vec<_>>>()?;
    let found = HDK.with(|h| h.borrow().get_links(inputs))?;
    found.into_iter().map(cuts).collect()
}

fn cuts(links: Vec<Link>) -> ExternResult<Vec<Cut>> {
    let mut out: Vec<Cut> = Vec::new();
    for link in links {
        let removal = Removal::from_tag(acting::own_tag(&link.tag));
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

/// Every letterbox key `person` has named, the current one first.
#[hdk_extern]
pub fn letterboxes_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(person, LinkTypes::Letterboxes)?,
        GetStrategy::default(),
    )?;
    let mut found: Vec<Letterbox> = links
        .iter()
        .filter_map(|l| health_integrity::letterbox_in(&l.target, &l.tag.0))
        .collect();
    found.sort_by(|a, b| b.turn.cmp(&a.turn).then_with(|| a.key.cmp(&b.key)));
    found.dedup_by(|a, b| a.key == b.key);
    Ok(found.into_iter().map(|l| l.key).collect())
}

/// One of the caller's notes: `scope` is what it is about, and one is kept for each.
#[derive(Serialize, Deserialize, Debug)]
pub struct Note {
    pub kind: String,
    pub scope: Vec<u8>,
    pub value: Vec<u8>,
}

/// Their live notes, from this device's chain and the network, still sealed.
fn sealed_notes(me: &AgentPubKey) -> ExternResult<BTreeMap<ActionHash, (Timestamp, Vec<u8>)>> {
    let mut out = BTreeMap::new();
    for l in migrate_origin::get_links(
        LinkQuery::try_new(me.clone(), LinkTypes::Notes)?,
        GetStrategy::default(),
    )? {
        if &l.author == me {
            out.insert(l.create_link_hash, (l.timestamp, l.tag.0));
        }
    }
    let notes: ScopedLinkType = LinkTypes::Notes.try_into()?;
    for r in query(ChainQueryFilter::new().action_type(ActionType::CreateLink))? {
        if let ActionData::CreateLink(c) = &r.action().data {
            if c.zome_index == notes.zome_index && c.link_type == notes.zome_type {
                let tag = acting::own_tag(&c.tag).to_vec();
                out.insert(r.action_address().clone(), (migrate_origin::time(&r), tag));
            }
        }
    }
    for r in query(ChainQueryFilter::new().action_type(ActionType::DeleteLink))? {
        if let ActionData::DeleteLink(d) = &r.action().data {
            out.remove(&d.link_add_address);
        }
    }
    Ok(out)
}

fn opened(me: &AgentPubKey) -> ExternResult<Vec<(ActionHash, Timestamp, Note)>> {
    let sealed = sealed_notes(me)?;
    if sealed.is_empty() {
        return Ok(Vec::new());
    }
    let opener = Opener::new()?;
    let mut out: Vec<(ActionHash, Timestamp, Note)> = sealed
        .into_iter()
        .filter_map(|(hash, (at, tag))| {
            let note = ExternIO(opener.open(me, &tag)?).decode::<Note>().ok()?;
            Some((hash, at, note))
        })
        .collect();
    out.sort_by(|a, b| (a.1, &a.0).cmp(&(b.1, &b.0)));
    Ok(out)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct KeepInput {
    pub kind: String,
    pub scope: Vec<u8>,
    /// `None` takes the note back.
    pub value: Option<Vec<u8>>,
}

/// Keep a note for every device the caller has, in place of the one about the same thing
/// (`acting::keep`).
#[hdk_extern]
pub fn keep(input: KeepInput) -> ExternResult<()> {
    let me = acting::me()?;
    let old = opened(&me)?;
    if let Some(value) = input.value {
        let note = Note {
            kind: input.kind.clone(),
            scope: input.scope.clone(),
            value,
        };
        let plain = ExternIO::encode(note).map_err(|e| wasm_error!(e))?.0;
        let tag = acting::seal(&me, plain)?;
        acting::create_link(me.clone(), me, LinkTypes::Notes, tag)?;
    }
    for (hash, _, note) in old {
        if note.kind == input.kind && note.scope == input.scope {
            acting::delete_link(hash, GetOptions::default())?;
        }
    }
    Ok(())
}

/// The caller's notes of one kind, oldest first: when, about what, and what they say
/// (`acting::kept`).
#[hdk_extern]
pub fn kept(kind: String) -> ExternResult<Vec<(Timestamp, Note)>> {
    let mut out: Vec<(Timestamp, Note)> = Vec::new();
    for (_, at, note) in opened(&acting::me()?)? {
        if note.kind == kind {
            // Two devices may each have kept one before they met: the newest counts.
            out.retain(|(_, n)| n.scope != note.scope);
            out.push((at, note));
        }
    }
    Ok(out)
}

/// Written right before a delete of something another of the caller's devices made (ADR 0175);
/// `acting::delete_link` and `delete_entry` call it.
#[hdk_extern]
pub fn say_who(pass: ActionHash) -> ExternResult<ActionHash> {
    create_entry(&EntryTypes::Acting(Acting {
        magic: pass_proof::ACTING_MAGIC.into(),
        pass,
    }))
}

#[hdk_extern]
pub fn post_heartbeat(note: String) -> ExternResult<ActionHash> {
    let hash = create_entry(&EntryTypes::Heartbeat(Heartbeat { note }))?;
    let anchor = Path::from(ANCHOR).path_entry_hash()?;
    create_link(anchor, hash.clone(), LinkTypes::AllHeartbeats, ())?;
    Ok(hash)
}

/// Heartbeat action hashes this node can currently see, oldest first.
#[hdk_extern]
pub fn list_heartbeats(_: ()) -> ExternResult<Vec<ActionHash>> {
    let anchor = Path::from(ANCHOR).path_entry_hash()?;
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    links.sort_by_key(|link| link.timestamp);
    Ok(links
        .into_iter()
        .filter_map(|link| link.target.into_action_hash())
        .collect())
}

#[hdk_extern]
pub fn get_heartbeat(hash: ActionHash) -> ExternResult<Option<Record>> {
    get(hash, GetOptions::default())
}

/// Announce this node's bootstrap server: a link from the servers anchor to the author, the
/// note in its tag (no entry, so nothing to fetch when listing). The integrity zome already
/// accepts any heartbeat link, so this needs no network reset (ADR 0094).
#[hdk_extern]
pub fn announce_server(note: String) -> ExternResult<ActionHash> {
    if note.is_empty() || note.len() > SERVER_NOTE_MAX {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "an announcement must be 1-{SERVER_NOTE_MAX} bytes"
        ))));
    }
    let anchor = Path::from(SERVERS).path_entry_hash()?;
    let me = agent_info()?.agent_initial_pubkey;
    create_link(anchor, me, LinkTypes::AllHeartbeats, LinkTag::new(note))
}

/// An announced server as listed: the note, who announced it and when.
#[derive(Serialize, Deserialize, Debug)]
pub struct Announced {
    pub note: String,
    pub author: AgentPubKey,
    pub at: Timestamp,
    /// Nodes only: the hours of the last week this node was heard in, so the Network page can
    /// tell an always-on computer from one that comes and goes.
    #[serde(default)]
    pub hours: u32,
}

/// Announcements from the last two weeks, newest first. Readers check each note themselves.
#[hdk_extern]
pub fn list_servers(_: ()) -> ExternResult<Vec<Announced>> {
    let anchor = Path::from(SERVERS).path_entry_hash()?;
    let links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    let since = sys_time()?.as_micros() - SERVER_FRESH_US;
    let mut fresh: Vec<Announced> = links
        .into_iter()
        .filter(|link| link.timestamp.as_micros() >= since)
        .filter_map(|link| {
            let note = String::from_utf8(link.tag.into_inner()).ok()?;
            Some(Announced {
                note,
                author: link.author,
                at: link.timestamp,
                hours: 0,
            })
        })
        .collect();
    fresh.sort_by_key(|a| std::cmp::Reverse(a.at));
    Ok(fresh)
}

/// Announce this agent as one that answers index asks (ADR 0124): a link from the index-nodes
/// anchor to the author, as `announce_server`. A desktop running the index calls it daily.
#[hdk_extern]
pub fn announce_index(_: ()) -> ExternResult<ActionHash> {
    let anchor = Path::from(INDEX_NODES).path_entry_hash()?;
    let me = agent_info()?.agent_initial_pubkey;
    create_link(anchor, me, LinkTypes::AllHeartbeats, ())
}

/// Agents announced as index nodes in the last two days, most recently announced first, each
/// once.
#[hdk_extern]
pub fn list_index_nodes(_: ()) -> ExternResult<Vec<AgentPubKey>> {
    let anchor = Path::from(INDEX_NODES).path_entry_hash()?;
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    let since = sys_time()?.as_micros() - INDEX_FRESH_US;
    links.retain(|link| link.timestamp.as_micros() >= since);
    links.sort_by_key(|link| std::cmp::Reverse(link.timestamp));
    let mut agents: Vec<AgentPubKey> = Vec::new();
    for link in links {
        if !agents.contains(&link.author) {
            agents.push(link.author);
        }
    }
    Ok(agents)
}

/// Say what this node is (ADR 0132): a link from the nodes anchor to the author, the JSON note
/// in its tag, as `announce_server`. Desktops and seeds call it daily; no reset.
#[hdk_extern]
pub fn announce_node(note: String) -> ExternResult<ActionHash> {
    if note.is_empty() || note.len() > NODE_NOTE_MAX {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "a node note must be 1-{NODE_NOTE_MAX} bytes"
        ))));
    }
    let anchor = Path::from(NODES).path_entry_hash()?;
    let me = agent_info()?.agent_initial_pubkey;
    create_link(anchor, me, LinkTypes::AllHeartbeats, LinkTag::new(note))
}

/// Nodes heard from in the last 26 hours, each once (its newest note, and how many hours of
/// the last week it was heard in), newest first.
#[hdk_extern]
pub fn list_nodes(_: ()) -> ExternResult<Vec<Announced>> {
    let anchor = Path::from(NODES).path_entry_hash()?;
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    let now = sys_time()?.as_micros();
    let mut heard: Vec<(AgentPubKey, i64)> = links
        .iter()
        .filter(|l| l.timestamp.as_micros() >= now - WEEK_US)
        .map(|l| (l.author.clone(), l.timestamp.as_micros() / HOUR_US))
        .collect();
    heard.sort();
    heard.dedup();
    links.retain(|link| link.timestamp.as_micros() >= now - NODE_FRESH_US);
    links.sort_by_key(|link| std::cmp::Reverse(link.timestamp));
    let mut nodes: Vec<Announced> = Vec::new();
    for link in links {
        if nodes.iter().any(|n| n.author == link.author) {
            continue;
        }
        let Ok(note) = String::from_utf8(link.tag.into_inner()) else {
            continue;
        };
        let hours = heard.iter().filter(|(a, _)| a == &link.author).count();
        nodes.push(Announced {
            note,
            author: link.author,
            at: link.timestamp,
            hours: u32::try_from(hours).unwrap_or(u32::MAX),
        });
    }
    Ok(nodes)
}
