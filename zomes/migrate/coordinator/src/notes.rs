//! A person's sealed notes (read marks, chat settings, blocks; ADR 0175) in a new network. What a
//! note says may name records by their hashes, which nobody else can swap, as nobody else can read
//! it: the person's own device writes each again.

use std::collections::BTreeSet;

use acting::Note;
use hdk::prelude::*;

use crate::plan::Swapping;
use crate::Unmoved;

#[derive(Serialize, Deserialize, Debug)]
pub struct NoteBatch {
    pub notes: Vec<Note>,
    pub known: Vec<(ActionHash, ActionHash)>,
    #[serde(default)]
    pub unmoved: Unmoved,
}

pub fn run(batch: NoteBatch) -> ExternResult<usize> {
    let mut swapping = Swapping::new(&batch.known, batch.unmoved);
    // Anything kept here is newer.
    let mut here: BTreeSet<(String, Vec<u8>)> = acting::opened(&acting::me()?)?
        .into_iter()
        .map(|(_, _, note)| (note.kind, note.scope))
        .collect();
    let mut waiting = 0;
    for note in batch.notes {
        let (Ok(scope), Ok(value)) = (
            swapping.swapped(&note.scope)?,
            swapping.swapped(&note.value)?,
        ) else {
            waiting += 1;
            continue;
        };
        if here.insert((note.kind.clone(), scope.clone())) {
            acting::keep_again(Note {
                scope,
                value,
                ..note
            })?;
        }
    }
    Ok(waiting)
}
