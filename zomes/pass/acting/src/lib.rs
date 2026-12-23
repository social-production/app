//! The caller as a person (ADR 0175). Use `me` for who someone is; keep `agent_info` for what
//! belongs to this device: its own chain, encryption, signals.

use std::cell::RefCell;
use std::collections::BTreeMap;

use hdk::prelude::*;
use pass_proof::{Cites, Joining, Letterbox, Pass};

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
    let mut all: Vec<AgentPubKey> = health("devices_of", me()?)?
        .decode()
        .map_err(|e| wasm_error!(e))?;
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
    out.extend(wrote(device, filter, GetOptions::network()));
    out
}

/// The start of `device`'s chain, which holds its pass. It never changes, so this node's own copy
/// is enough when there is one.
pub fn start_of(device: &AgentPubKey) -> ExternResult<Option<Record>> {
    let filter = ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg);
    let mut found = held(device, &filter);
    if found.is_empty() {
        found = wrote(device, &filter, GetOptions::network());
    }
    match found.into_values().next() {
        Some(hash) => get(hash, GetOptions::default()),
        None => Ok(None),
    }
}

fn held(device: &AgentPubKey, filter: &ChainQueryFilter) -> BTreeMap<u32, ActionHash> {
    wrote(device, filter, GetOptions::local())
}

fn wrote(
    device: &AgentPubKey,
    filter: &ChainQueryFilter,
    options: GetOptions,
) -> BTreeMap<u32, ActionHash> {
    let full = ActivityRequest::Full;
    get_agent_activity(device.clone(), filter.clone(), full, options)
        .map(|a| a.valid_activity.into_iter().collect())
        .unwrap_or_default()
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

/// Something only one person can read, on any of their devices.
#[derive(Serialize, Deserialize, Debug)]
struct Sealed {
    /// The device that sealed it, which opening needs.
    by: AgentPubKey,
    data: XSalsa20Poly1305EncryptedData,
}

fn letterboxes(person: &AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut keys: Vec<AgentPubKey> = health("letterboxes_of", person.clone())?
        .decode()
        .map_err(|e| wasm_error!(e))?;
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

/// As the health zome's `Note`.
#[derive(Serialize, Deserialize, Debug)]
struct Note {
    kind: String,
    scope: Vec<u8>,
    value: Vec<u8>,
}

#[derive(Serialize, Debug)]
struct KeepInput {
    kind: String,
    scope: Vec<u8>,
    value: Option<Vec<u8>>,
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
    let input = KeepInput {
        kind: kind.into(),
        scope: encode(scope)?,
        value: value.map(encode).transpose()?,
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
    let found: Vec<(Timestamp, Note)> =
        health("kept", kind)?.decode().map_err(|e| wasm_error!(e))?;
    Ok(found
        .into_iter()
        .filter_map(|(at, note)| {
            let scope = ExternIO(note.scope).decode().ok()?;
            Some((at, scope, ExternIO(note.value).decode().ok()?))
        })
        .collect())
}

/// The keys `people`'s apps answer to, for signals: all of each person's devices.
pub fn reach(people: &[AgentPubKey]) -> ExternResult<Vec<AgentPubKey>> {
    let mut out: Vec<AgentPubKey> = Vec::new();
    for person in people {
        let devices: Vec<AgentPubKey> = health("reach_of", person.clone())?
            .decode()
            .map_err(|e| wasm_error!(e))?;
        out.extend(devices);
    }
    Ok(out)
}
