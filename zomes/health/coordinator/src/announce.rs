//! What nodes say about themselves (ADR 0094, 0124, 0132, 0209): bootstrap servers, index nodes,
//! what a relay does, and every node's daily note.

use hdk::prelude::*;
use health_integrity::LinkTypes;

/// Desktops in "Help the network" mode announce their bootstrap server here (ADR 0094).
const SERVERS: &str = "bootstrap_servers";
/// An announcement older than this is not listed: a helping desktop re-announces on start.
const SERVER_FRESH_US: i64 = 14 * 24 * 3600 * 1_000_000;
/// Desktops that run the feed index announce their archivist here (ADR 0124).
const INDEX_NODES: &str = "index_nodes";
/// An index node not re-announced for this long is not listed (desktops announce daily).
const INDEX_FRESH_US: i64 = 2 * 24 * 3600 * 1_000_000;
/// Relays (ADR 0150) say here which of their jobs they do now, and where they pass calls on (ADR
/// 0209). Anyone can write here: readers keep only the notes of relays the members approved.
const RELAY_NOTES: &str = "relay_notes";
/// A relay not re-announced for this long does nothing for all anyone knows (they announce daily).
const RELAY_FRESH_US: i64 = 2 * 24 * 3600 * 1_000_000;
/// Every node says what it is about once a day (the Network page, ADR 0132).
const NODES: &str = "nodes";
/// A node not heard from for this long is not counted as online.
const NODE_FRESH_US: i64 = 26 * 3600 * 1_000_000;
const HOUR_US: i64 = 3600 * 1_000_000;
/// The week a node's hours are counted over.
const WEEK_US: i64 = 7 * 24 * HOUR_US;
/// A node's note is a short JSON object (`{"kind":"desktop","storage":"everything",…}`).
const NODE_NOTE_MAX: usize = 400;
/// An announcement is a short JSON note (`{"bootstrap":…,"relay":…}`), kept in the link tag. A
/// relay's is (`{"wakes":…,"calls":…,"at":…,"key":…}`) too.
const SERVER_NOTE_MAX: usize = 280;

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

/// Say what this relay does now: a link from the relay notes' anchor to the author, the JSON note in
/// its tag, as `announce_server`. A newer note takes the place of an older one; no reset.
#[hdk_extern]
pub fn announce_relay(note: String) -> ExternResult<ActionHash> {
    if note.is_empty() || note.len() > SERVER_NOTE_MAX {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "a relay's note must be 1-{SERVER_NOTE_MAX} bytes"
        ))));
    }
    let anchor = Path::from(RELAY_NOTES).path_entry_hash()?;
    let me = agent_info()?.agent_initial_pubkey;
    create_link(anchor, me, LinkTypes::AllHeartbeats, LinkTag::new(note))
}

/// The newest note of each relay, from the last two days. Readers check who wrote it.
#[hdk_extern]
pub fn list_relay_notes(_: ()) -> ExternResult<Vec<Announced>> {
    let anchor = Path::from(RELAY_NOTES).path_entry_hash()?;
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    let since = sys_time()?.as_micros() - RELAY_FRESH_US;
    links.retain(|link| link.timestamp.as_micros() >= since);
    links.sort_by_key(|link| std::cmp::Reverse(link.timestamp));
    let mut notes: Vec<Announced> = Vec::new();
    for link in links {
        if notes.iter().any(|n| n.author == link.author) {
            continue;
        }
        notes.push(Announced {
            note: String::from_utf8(link.tag.into_inner()).unwrap_or_default(),
            author: link.author,
            at: link.timestamp,
            hours: 0,
        });
    }
    Ok(notes)
}
