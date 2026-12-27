//! What only one person can read, on any of their devices (ADR 0175): sealed to the letterbox their
//! devices share, and the private notes kept that way.

use std::collections::{BTreeMap, BTreeSet};

use hdk::prelude::*;
use migrate_origin::HealthLink;

use crate::{health, me, own_tag, query};

/// Something only one person can read, on any of their devices.
#[derive(Serialize, Deserialize, Debug)]
struct Sealed {
    /// The device that sealed it, which opening needs.
    by: AgentPubKey,
    data: XSalsa20Poly1305EncryptedData,
}

fn letterboxes(person: &AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut keys = migrate_origin::letterboxes_of(person.clone())?;
    // A cell says who it is when it is first used, which a new person's inbox may not have been;
    // their directory was, for the profile.
    if keys.is_empty() {
        keys = directory_letterboxes(person).unwrap_or_default();
    }
    // Someone without a letterbox is their own key.
    if keys.is_empty() {
        keys.push(person.clone());
    }
    Ok(keys)
}

fn directory_letterboxes(person: &AgentPubKey) -> Option<Vec<AgentPubKey>> {
    let answer = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("health"),
        "letterboxes_of".into(),
        None,
        person.clone(),
    );
    match answer {
        Ok(ZomeCallResponse::Ok(out)) => out.decode().ok(),
        _ => None,
    }
}

/// Seal `plain` to `person`'s letterbox. The sender's name is sealed in, so nobody can pass it
/// on as their own.
pub fn seal(person: &AgentPubKey, plain: Vec<u8>) -> ExternResult<Vec<u8>> {
    let by = agent_info()?.agent_initial_pubkey;
    let to = letterboxes(person)?.swap_remove(0);
    let named = ExternIO::encode((me()?, ExternIO(plain))).map_err(|e| wasm_error!(e))?;
    let data = ed_25519_x_salsa20_poly1305_encrypt(by.clone(), to, named.0.into())?;
    Ok(ExternIO::encode(Sealed { by, data })
        .map_err(|e| wasm_error!(e))?
        .0)
}

/// Opens what [`seal`] made for the caller. Keep one for many: the keys are looked up once.
#[derive(Debug)]
pub struct Opener {
    keys: Vec<AgentPubKey>,
}

impl Opener {
    pub fn new() -> ExternResult<Self> {
        Ok(Self {
            keys: letterboxes(&me()?)?,
        })
    }

    /// What `from` sealed for the caller; `None` when it isn't for them, isn't from `from`, or is
    /// damaged.
    #[must_use]
    pub fn open(&self, from: &AgentPubKey, sealed: &[u8]) -> Option<Vec<u8>> {
        let sealed: Sealed = ExternIO(sealed.to_vec()).decode().ok()?;
        for key in &self.keys {
            let Ok(data) = ed_25519_x_salsa20_poly1305_decrypt(
                key.clone(),
                sealed.by.clone(),
                sealed.data.clone(),
            ) else {
                continue;
            };
            let (sender, plain): (AgentPubKey, ExternIO) =
                ExternIO(data.as_ref().to_vec()).decode().ok()?;
            return (&sender == from).then_some(plain.0);
        }
        None
    }
}

/// One of the caller's notes: `scope` is what it is about, and one is kept for each.
#[derive(Serialize, Deserialize, Debug)]
pub struct Note {
    pub kind: String,
    pub scope: Vec<u8>,
    pub value: Vec<u8>,
    /// When it was first kept, in an earlier network (ADR 0188).
    #[serde(default)]
    pub at: Option<Timestamp>,
}

/// Their live notes, from this device's chain and the network, still sealed.
fn sealed_notes(me: &AgentPubKey) -> ExternResult<BTreeMap<ActionHash, (Timestamp, Vec<u8>)>> {
    let mut out = BTreeMap::new();
    for l in migrate_origin::get_links(
        LinkQuery::new(me.clone(), HealthLink::Notes.filter()),
        GetStrategy::default(),
    )? {
        if &l.author == me {
            out.insert(l.create_link_hash, (l.timestamp, l.tag.0));
        }
    }
    // Taken back first: a read mark is replaced with every message read, so most notes are gone,
    // and what a gone one says needn't be looked up.
    let mut gone: BTreeSet<ActionHash> = BTreeSet::new();
    for r in query(ChainQueryFilter::new().action_type(ActionType::DeleteLink))? {
        if let ActionData::DeleteLink(d) = &r.action().data {
            gone.insert(d.link_add_address.clone());
        }
    }
    out.retain(|hash, _| !gone.contains(hash));
    for r in query(ChainQueryFilter::new().action_type(ActionType::CreateLink))? {
        let hash = r.action_address();
        if gone.contains(hash) || out.contains_key(hash) {
            continue;
        }
        if let ActionData::CreateLink(c) = &r.action().data {
            if HealthLink::Notes.made(c) {
                let tag = own_tag(&c.tag).to_vec();
                out.insert(hash.clone(), (migrate_origin::time(&r), tag));
            }
        }
    }
    Ok(out)
}

/// The caller's notes, oldest first, with the link each is on.
pub fn opened(me: &AgentPubKey) -> ExternResult<Vec<(ActionHash, Timestamp, Note)>> {
    let sealed = sealed_notes(me)?;
    if sealed.is_empty() {
        return Ok(Vec::new());
    }
    let opener = Opener::new()?;
    let mut out: Vec<(ActionHash, Timestamp, Note)> = sealed
        .into_iter()
        .filter_map(|(hash, (at, tag))| {
            let note = ExternIO(opener.open(me, &tag)?).decode::<Note>().ok()?;
            Some((hash, note.at.unwrap_or(at), note))
        })
        .collect();
    out.sort_by(|a, b| (a.1, &a.0).cmp(&(b.1, &b.0)));
    Ok(out)
}

#[derive(Serialize, Debug)]
struct KeepInput {
    kind: String,
    scope: Vec<u8>,
    value: Option<Vec<u8>>,
    at: Option<Timestamp>,
}

fn encode<T: Serialize + std::fmt::Debug>(value: T) -> ExternResult<Vec<u8>> {
    Ok(ExternIO::encode(value).map_err(|e| wasm_error!(e))?.0)
}

/// Keep something private that every device of the caller's sees and nobody else can read: one
/// value for each `kind` and `scope`; `None` takes it back.
pub fn keep<S, V>(kind: &str, scope: S, value: Option<V>) -> ExternResult<()>
where
    S: Serialize + std::fmt::Debug,
    V: Serialize + std::fmt::Debug,
{
    let value = value.map(encode).transpose()?;
    let input = KeepInput {
        kind: kind.into(),
        scope: encode(scope)?,
        value,
        at: None,
    };
    health("keep", input)?;
    Ok(())
}

/// Keep a note from an earlier network as it was.
pub fn keep_again(note: Note) -> ExternResult<()> {
    let input = KeepInput {
        kind: note.kind,
        scope: note.scope,
        value: Some(note.value),
        at: note.at,
    };
    health("keep", input)?;
    Ok(())
}

/// Everything of `kind` the caller keeps, oldest first: when, its scope and its value.
pub fn kept<S, V>(kind: &str) -> ExternResult<Vec<(Timestamp, S, V)>>
where
    S: serde::de::DeserializeOwned + std::fmt::Debug,
    V: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let mut found: Vec<(Timestamp, Note)> = Vec::new();
    for (_, at, note) in opened(&me()?)? {
        if note.kind == kind {
            // Two devices may each have kept one before they met: the newest counts.
            found.retain(|(_, n)| n.scope != note.scope);
            found.push((at, note));
        }
    }
    Ok(found
        .into_iter()
        .filter_map(|(at, note)| {
            let scope = ExternIO(note.scope).decode().ok()?;
            Some((at, scope, ExternIO(note.value).decode().ok()?))
        })
        .collect())
}
