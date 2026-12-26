//! The caller as a person (ADR 0175). Use `me` for who someone is; keep `agent_info` for what
//! belongs to this device: its own chain, encryption, signals.

use std::cell::RefCell;
use std::collections::BTreeMap;

use hdk::prelude::*;
use pass_proof::{Cites, Joining, Letterbox, Pass};

mod sealed;
pub use sealed::{keep, kept, opened, seal, Note, Opener};

#[derive(Clone)]
struct Caller {
    person: AgentPubKey,
    pass: Option<ActionHash>,
    joined_with: Option<Joining>,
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
        let ActionData::AgentValidationPkg(start) = &r.action().data else {
            return None;
        };
        let joining = pass_proof::joining(start.membrane_proof.as_ref());
        Some((person, r.action_address().clone(), joining))
    });
    let caller = match passed {
        Some((person, pass, joined_with)) => Caller {
            person,
            pass: Some(pass),
            joined_with,
        },
        None => Caller {
            person: device,
            pass: None,
            joined_with: None,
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
    let mut all = migrate_origin::devices_known(&me()?)?;
    all.retain(|d| d != &device);
    all.sort();
    all.dedup();
    OTHERS.with(|o| *o.borrow_mut() = Some(all.clone()));
    Ok(all)
}

/// What `device` wrote, by its place in that chain: as this node holds it and as the network does.
/// The network's answer leaves out this node's own copy, which on a website's server with no
/// other computers around is the only one.
#[must_use]
pub fn activity(device: &AgentPubKey, filter: &ChainQueryFilter) -> BTreeMap<u32, ActionHash> {
    let mut out = held(device, filter);
    // A device that can't be asked now leaves its part out, as any late write is.
    let soon = GetOptions::network().with_timeout_ms(3_000);
    out.extend(wrote(device, filter, soon).unwrap_or_default());
    out
}

/// The start of `device`'s chain, which holds its pass. It never changes, so this node's own copy
/// is enough when there is one.
pub fn start_of(device: &AgentPubKey) -> ExternResult<Option<Record>> {
    let filter = ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg);
    let mut found = held(device, &filter);
    if found.is_empty() {
        found = wrote(
            device,
            &filter,
            GetOptions::network().with_timeout_ms(10_000),
        )?;
    }
    match found.into_values().next() {
        Some(hash) => get(hash, GetOptions::default()),
        None => Ok(None),
    }
}

/// Who wrote the action at `hash` and when, without its entry, which may be erased (ADR 0184):
/// the pass it cites went with it, so the person comes from the start of the device's chain.
pub fn writer_of(hash: &ActionHash) -> ExternResult<(AgentPubKey, Timestamp)> {
    let origin = migrate_origin::action(must_get_action(hash.clone())?.action());
    let person = start_of(&origin.author)?
        .and_then(|start| pass_proof::person_in(start.action(), &origin.author));
    Ok((person.unwrap_or(origin.author), origin.time))
}

fn held(device: &AgentPubKey, filter: &ChainQueryFilter) -> BTreeMap<u32, ActionHash> {
    wrote(device, filter, GetOptions::local()).unwrap_or_default()
}

fn wrote(
    device: &AgentPubKey,
    filter: &ChainQueryFilter,
    options: GetOptions,
) -> ExternResult<BTreeMap<u32, ActionHash>> {
    let full = ActivityRequest::Full;
    get_agent_activity(device.clone(), filter.clone(), full, options)
        .map(|a| a.valid_activity.into_iter().collect())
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
        inputs.extend(activity(&device, &filter).into_values());
    }
    if !inputs.is_empty() {
        let found = migrate_origin::records(inputs)?;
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

/// The letterbox this device was given when it joined, if any.
pub fn letterbox() -> ExternResult<Option<Letterbox>> {
    Ok(caller()?.joined_with.and_then(|j| j.letterbox))
}

/// This device's pass itself, to join another network with.
fn own_pass() -> ExternResult<Option<Pass>> {
    Ok(caller()?.joined_with.and_then(|j| j.pass))
}

/// The membrane proof this device joins another network with: `admission` (a chat's) as it is
/// when its key is the person, else wrapped with its pass.
pub fn joining(admission: Option<SerializedBytes>) -> ExternResult<Option<SerializedBytes>> {
    let Some(pass) = own_pass()? else {
        return Ok(admission);
    };
    let joining = Joining {
        sp_joining: 1,
        pass: Some(pass),
        admission: admission.map(|a| a.bytes().clone()),
        letterbox: letterbox()?,
    };
    SerializedBytes::try_from(joining)
        .map(Some)
        .map_err(|e| wasm_error!(e))
}

/// The keys `people`'s apps answer to, for signals: each device that listed itself and wasn't
/// removed, or their own key when they have none.
pub fn reach(people: &[AgentPubKey]) -> ExternResult<Vec<AgentPubKey>> {
    let mut out: Vec<AgentPubKey> = Vec::new();
    let cuts = migrate_origin::cuts_of(people.to_vec())?;
    for (person, removed) in people.iter().zip(cuts) {
        let mut devices = migrate_origin::devices_of(person.clone())?;
        devices.retain(|d| !removed.iter().any(|cut| &cut.device == d));
        if devices.is_empty() {
            devices.push(person.clone());
        }
        out.extend(devices);
    }
    Ok(out)
}
