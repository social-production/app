//! Many spaces' reads in one call (ADR 0163). The bell, unread chats and the right rail read
//! every project a person is in, about eight reads each: one signed-in person made ~1,600
//! calls in under four minutes (traced 2026-12-22), each a round trip to the server. This runs
//! those reads inside the cell instead and returns each answer's bytes as the read itself would.

use hdk::prelude::*;
use space_scope::In;

use crate::unused;

/// The reads a glance may run: reads only, so it can never write on the caller's behalf.
const READS: &[(&str, &str)] = &[
    ("project", "get_project"),
    ("discussion", "moderation"),
    ("discussion", "list_messages"),
    ("discussion", "read_at"),
    ("activities", "list_activities"),
    ("governance", "list_proposals"),
    ("governance", "asset_decisions"),
    ("governance", "list_plans"),
    ("governance", "link_sides"),
    ("governance", "plan_lead_changes"),
    ("governance", "software"),
];

/// At most this many spaces, so one glance can't hold the cell for long.
const MAX_SPACES: usize = 8;

#[derive(Serialize, Deserialize, Debug)]
pub struct GlanceInput {
    pub spaces: Vec<ActionHash>,
    /// `(zome, fn)` pairs from `READS`, each run with no input of its own.
    pub reads: Vec<(String, String)>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Glanced {
    pub space: ActionHash,
    pub zome: String,
    pub func: String,
    /// The read's answer, encoded as the read itself returns it.
    pub ok: Option<ExternIO>,
    pub error: Option<String>,
}

#[hdk_extern]
pub fn glance(input: GlanceInput) -> ExternResult<Vec<Glanced>> {
    if input.spaces.len() > MAX_SPACES {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "At most {MAX_SPACES} spaces at a time."
        ))));
    }
    for (zome, func) in &input.reads {
        if !READS.iter().any(|(z, f)| z == zome && f == func) {
            return Err(wasm_error!(WasmErrorInner::Guest(format!(
                "{zome}.{func} isn't a read a glance runs."
            ))));
        }
    }
    // Side by side, all of them: the host runs a list of calls together, where one `call` after
    // another made a glance of three busy projects take up to 30 s on live (2026-12-22).
    let known = unused::answers(&input.spaces, &input.reads);
    let mut calls = Vec::new();
    for (space, known) in input.spaces.iter().zip(&known) {
        let scoped = ExternIO::encode(In {
            space: Some(space.clone()),
            input: (),
        })
        .map_err(|e| wasm_error!(e))?;
        let missing = input.reads.iter().zip(known).filter(|(_, k)| k.is_none());
        calls.extend(missing.map(|((zome, func), _)| {
            Call::new(
                CallTarget::ConductorCell(CallTargetCell::Local),
                ZomeName::from(zome.as_str()),
                func.as_str().into(),
                None,
                scoped.clone(),
            )
        }));
    }
    let mut answers = HDK.with(|h| h.borrow().call(calls))?.into_iter();
    let mut out = Vec::new();
    for (space, known) in input.spaces.iter().zip(known) {
        for ((zome, func), known) in input.reads.iter().zip(known) {
            let (ok, error) = match known.map(ZomeCallResponse::Ok).or_else(|| answers.next()) {
                Some(ZomeCallResponse::Ok(io)) => (Some(io), None),
                other => (None, Some(format!("{other:?}"))),
            };
            out.push(Glanced {
                space: space.clone(),
                zome: zome.clone(),
                func: func.clone(),
                ok,
                error,
            });
        }
    }
    Ok(out)
}
