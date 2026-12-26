//! Notes a person keeps for their own devices (ADR 0175), sealed so nobody else can read them.

use acting::{opened, Note};
use hdk::prelude::*;
use health_integrity::LinkTypes;

#[derive(Serialize, Deserialize, Debug)]
pub struct KeepInput {
    pub kind: String,
    pub scope: Vec<u8>,
    /// `None` takes the note back.
    pub value: Option<Vec<u8>>,
    /// When it was first kept, in an earlier network.
    #[serde(default)]
    pub at: Option<Timestamp>,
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
            at: input.at,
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
