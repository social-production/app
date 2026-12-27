//! The charter founds a space; its create hash is the space's id (ADR 0065). Passed edits
//! apply on top (ADR 0033).

use acting::{create_entry, create_link};
use hdk::prelude::*;
use project_integrity::{creator, Applied, Charter, EntryTypes, ImageChange, LinkTypes};

/// Found a space: in the commons any number; in a private clone its one space, which the
/// "charter" anchor then points at. The founder joins it.
pub fn create(charter: Charter) -> ExternResult<ActionHash> {
    let private = creator()?.is_some();
    if private && space_scope::clone_space()?.is_some() {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "this private space already has a charter".into()
        )));
    }
    let hash = create_entry(EntryTypes::Charter(charter))?;
    if private {
        create_link(
            Path::from(space_scope::CHARTER).path_entry_hash()?,
            hash.clone(),
            LinkTypes::ProjectCharter,
            (),
        )?;
    }
    space_scope::set(hash.clone());
    crate::people::join(&[])?;
    space_scope::touch()?;
    Ok(hash)
}

/// The current space's charter as created, and when.
pub fn base() -> ExternResult<Option<(Charter, Timestamp)>> {
    let Some(record) = get(space_scope::current()?, GetOptions::default())? else {
        return Ok(None);
    };
    let charter = record
        .entry()
        .to_app_option::<Charter>()
        .map_err(|e| wasm_error!(e))?;
    Ok(charter.map(|c| (c, migrate_origin::time(&record))))
}

/// The charter with every passed decision applied.
pub fn merge(mut c: Charter, a: &Applied) -> Charter {
    if let Some(t) = &a.title {
        c.title.clone_from(t);
    }
    if let Some(d) = &a.description {
        c.description.clone_from(d);
    }
    if let Some(l) = &a.location {
        c.location_label.clone_from(l);
        c.place.clone_from(&a.place);
    }
    // A scope's picture and cover (ADR 0109).
    for (slot, change) in [(&mut c.picture, &a.picture), (&mut c.cover, &a.cover)] {
        match change {
            Some(ImageChange::Set(hash)) => *slot = Some(hash.clone()),
            Some(ImageChange::Remove) => *slot = None,
            None => {}
        }
    }
    // Where it's shared (ADR 0126).
    if let Some(tags) = &a.tags {
        c.tags.clone_from(tags);
    }
    if a.pins.is_some() {
        c.pins.clone_from(&a.pins); // ADR 0129
    }
    // The production or operations plan chooses the subtype (ADR 0039).
    if let Some(s) = &a.subtype {
        c.subtype.clone_from(s);
    }
    // A proposal's leading plan gives it its type (ADR 0059).
    if let Some(m) = &a.mode {
        c.mode.clone_from(m);
    }
    c
}
