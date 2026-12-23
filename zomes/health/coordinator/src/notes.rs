//! Notes a person keeps for their own devices (ADR 0175), sealed so nobody else can read them.

use std::collections::BTreeMap;

use acting::{query, Opener};
use hdk::prelude::*;
use health_integrity::LinkTypes;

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
