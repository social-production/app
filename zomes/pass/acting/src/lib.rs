//! The caller as a person (ADR 0175). Use `me` for who someone is; keep `agent_info` for what
//! belongs to this device: its own chain, encryption, signals.

use std::cell::RefCell;

use hdk::prelude::*;
use pass_proof::Cites;

#[derive(Clone)]
struct Caller {
    person: AgentPubKey,
    pass: Option<ActionHash>,
}

thread_local! {
    /// Read once per zome call (each call has its own instance).
    static CALLER: RefCell<Option<Caller>> = const { RefCell::new(None) };
    /// The caller's other devices, once asked for.
    static OTHERS: RefCell<Option<Vec<AgentPubKey>>> = const { RefCell::new(None) };
}

fn caller() -> ExternResult<Caller> {
    if let Some(known) = CALLER.with(|c| c.borrow().clone()) {
        return Ok(known);
    }
    let device = agent_info()?.agent_initial_pubkey;
    // Not this crate's `query`, which asks who the caller is.
    let start =
        hdk::prelude::query(ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg))?;
    let passed = start.first().and_then(|r| {
        let person = pass_proof::person_in(r.action(), &device)?;
        Some((person, r.action_address().clone()))
    });
    let caller = match passed {
        Some((person, pass)) => Caller {
            person,
            pass: Some(pass),
        },
        None => Caller {
            person: device,
            pass: None,
        },
    };
    CALLER.with(|c| *c.borrow_mut() = Some(caller.clone()));
    Ok(caller)
}

/// The person calling: the same on all their devices.
pub fn me() -> ExternResult<AgentPubKey> {
    Ok(caller()?.person)
}

/// What this device's records cite; `None` when its key is the person.
pub fn pass() -> ExternResult<Option<ActionHash>> {
    Ok(caller()?.pass)
}

/// A link tag that cites the caller's pass.
pub fn tag(own: impl Into<Vec<u8>>) -> ExternResult<LinkTag> {
    Ok(pass_proof::tag_citing(own.into(), pass()?.as_ref()))
}

pub use pass_proof::own_tag;

/// `hdk`'s `create_link`, citing the caller's pass.
pub fn create_link<T, E>(
    base: impl Into<AnyLinkableHash>,
    target: impl Into<AnyLinkableHash>,
    link_type: T,
    own: impl Into<LinkTag>,
) -> ExternResult<ActionHash>
where
    ScopedLinkType: TryFrom<T, Error = E>,
    WasmError: From<E>,
{
    hdk::prelude::create_link(base, target, link_type, tag(own.into().0)?)
}

/// `hdk`'s `delete_link`, for a link any of the caller's devices made.
pub fn delete_link(link: ActionHash, options: GetOptions) -> ExternResult<ActionHash> {
    say_who(&link)?;
    hdk::prelude::delete_link(link, options)
}

/// `hdk`'s `delete_entry`, for an entry any of the caller's devices made.
pub fn delete_entry(entry: ActionHash) -> ExternResult<ActionHash> {
    say_who(&entry)?;
    hdk::prelude::delete_entry(entry)
}

/// A delete has nowhere to cite a pass, so one of another device's records is preceded by an
/// `Acting` entry (the health zome holds it, as every DNA has that zome).
fn say_who(removed: &ActionHash) -> ExternResult<()> {
    let Some(pass) = pass()? else {
        return Ok(());
    };
    let device = agent_info()?.agent_initial_pubkey;
    let same = get(removed.clone(), GetOptions::default())?
        .is_some_and(|r| r.action().author() == &device);
    if same {
        return Ok(());
    }
    health("say_who", pass)?;
    Ok(())
}

/// Call this cell's health zome, which every DNA has.
fn health<I: Serialize + std::fmt::Debug>(func: &str, input: I) -> ExternResult<ExternIO> {
    let response = call(
        CallTargetCell::Local,
        ZomeName::from("health"),
        func.into(),
        None,
        input,
    )?;
    match response {
        ZomeCallResponse::Ok(out) => Ok(out),
        other => Err(wasm_error!(WasmErrorInner::Guest(format!(
            "health/{func}: {other:?}"
        )))),
    }
}

/// The caller's other devices in this network; none when their key is the person.
fn other_devices() -> ExternResult<Vec<AgentPubKey>> {
    if pass()?.is_none() {
        return Ok(Vec::new());
    }
    if let Some(known) = OTHERS.with(|o| o.borrow().clone()) {
        return Ok(known);
    }
    let device = agent_info()?.agent_initial_pubkey;
    let mut all: Vec<AgentPubKey> = health("devices_of", me()?)?
        .decode()
        .map_err(|e| wasm_error!(e))?;
    all.retain(|d| d != &device);
    all.sort();
    all.dedup();
    OTHERS.with(|o| *o.borrow_mut() = Some(all.clone()));
    Ok(all)
}

/// `hdk`'s `query` over everything the caller wrote here, on any of their devices, oldest
/// first. This device's own writes are always there; another's show once they arrive, and
/// private entries stay on the device that wrote them. For what belongs to this device's chain
/// alone, use `hdk::prelude::query`.
pub fn query(filter: ChainQueryFilter) -> ExternResult<Vec<Record>> {
    let mut records = hdk::prelude::query(filter.clone())?;
    let others = other_devices()?;
    if others.is_empty() {
        return Ok(records);
    }
    let mut inputs = Vec::new();
    for device in others {
        // A device that can't be reached now leaves its part out, as any late write is.
        let Ok(activity) = get_agent_activity(
            device,
            filter.clone(),
            ActivityRequest::Full,
            GetOptions::default(),
        ) else {
            continue;
        };
        inputs.extend(
            activity
                .valid_activity
                .into_iter()
                .map(|(_, hash)| GetInput::new(hash.into(), GetOptions::default())),
        );
    }
    if !inputs.is_empty() {
        let found = HDK.with(|h| h.borrow().get(inputs))?;
        records.extend(found.into_iter().flatten());
        records.sort_by_key(|r| r.action().timestamp());
    }
    Ok(records)
}

/// `hdk`'s `create_entry`, citing the caller's pass whatever the entry said before.
pub fn create_entry<I, E, E2>(mut entry: I) -> ExternResult<ActionHash>
where
    I: Cites,
    ScopedEntryDefIndex: for<'a> TryFrom<&'a I, Error = E2>,
    EntryVisibility: for<'a> From<&'a I>,
    Entry: TryFrom<I, Error = E>,
    WasmError: From<E> + From<E2>,
{
    entry.cite(pass()?);
    hdk::prelude::create_entry(entry)
}

/// `hdk`'s `update_entry`, citing the caller's pass.
pub fn update_entry<I, E>(original: ActionHash, mut entry: I) -> ExternResult<ActionHash>
where
    I: Cites,
    Entry: TryFrom<I, Error = E>,
    WasmError: From<E>,
{
    entry.cite(pass()?);
    hdk::prelude::update_entry(original, entry)
}
