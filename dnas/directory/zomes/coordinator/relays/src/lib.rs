//! Push relays (ADR 0150). A relay's own node applies and the network marks it Support/Oppose
//! like a holding body; the seed's founding key is the first relay and counts as approved. Each
//! person publishes a route (their relays and device notice keys); their devices register their
//! push tokens with those relays by a call to the relay's node, which hands them to its host
//! (the seed or an always-on desktop) to keep off the network.

mod standing;

use hdk::prelude::*;
use relays_integrity::{LinkTypes, PushRelay, Route, NEUTRAL, OPPOSE, RELAYS_PATH, SUPPORT};

pub use standing::RelayView;

/// The grant's tag, so `enable_relay` finds the one it made before.
const TAG: &str = "push-relay";
/// Longest push token or endpoint a device registers (APNs, FCM, a `UnifiedPush` URL, or a Web
/// Push subscription as JSON).
const TOKEN_MAX: usize = 4096;
/// The kinds of device a relay can push to.
const PLATFORMS: [&str; 4] = ["android", "ios", "web", "unifiedpush"];

pub(crate) fn guest_error(message: impl Into<String>) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

/// Apply as a push relay: the caller (the relay node's agent) is the relay.
#[hdk_extern]
pub fn apply_relay(relay: PushRelay) -> ExternResult<ActionHash> {
    let hash = create_entry(relays_integrity::EntryTypes::PushRelay(relay))?;
    let path = Path::from(RELAYS_PATH).path_entry_hash()?;
    create_link(path, hash.clone(), LinkTypes::Relays, ())?;
    Ok(hash)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct MarkInput {
    pub relay: ActionHash,
    /// "support", "oppose" or "neutral".
    pub mark: String,
}

#[hdk_extern]
pub fn mark_relay(input: MarkInput) -> ExternResult<ActionHash> {
    let tag = match input.mark.as_str() {
        "support" => SUPPORT,
        "oppose" => OPPOSE,
        "neutral" => NEUTRAL,
        _ => return Err(guest_error("a mark is support, oppose or neutral")),
    };
    let me = acting::me()?;
    acting::create_link(input.relay, me, LinkTypes::RelayMarks, LinkTag::new([tag]))
}

/// Every relay with its standing, newest first.
#[hdk_extern]
pub fn list_relays(_: ()) -> ExternResult<Vec<RelayView>> {
    standing::all()
}

/// Publish this person's route: the relays that wake their devices and each device's key.
#[hdk_extern]
pub fn set_route(route: Route) -> ExternResult<ActionHash> {
    if let Some(reason) = route.problem() {
        return Err(guest_error(reason));
    }
    let me = acting::me()?;
    let bytes = SerializedBytes::try_from(route).map_err(|e| guest_error(e.to_string()))?;
    acting::create_link(
        me.clone(),
        me,
        LinkTypes::Routes,
        LinkTag::new(bytes.bytes().clone()),
    )
}

/// A person's route now: their newest route link (none if they never set one).
#[hdk_extern]
pub fn route_of(agent: AgentPubKey) -> ExternResult<Option<Route>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(agent.clone(), LinkTypes::Routes)?,
        GetStrategy::Network,
    )?;
    Ok(links
        .into_iter()
        .filter(|l| l.author == agent)
        .max_by_key(|l| l.timestamp)
        .and_then(|l| Route::from_tag(&l.tag.0)))
}

/// Let anyone's device register with this node as a relay: an unrestricted grant for
/// `register_device` and `unregister_device` only. The relay's host calls it as it starts.
#[hdk_extern]
pub fn enable_relay(_: ()) -> ExternResult<bool> {
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::CapGrant)
        .include_entries(true);
    let has = query(filter)?.iter().any(
        |record| matches!(record.entry().as_option(), Some(Entry::CapGrant(g)) if g.tag == TAG),
    );
    if has {
        return Ok(false);
    }
    let zome = zome_info()?.name;
    let mut functions = HashSet::new();
    functions.insert((zome.clone(), "register_device".into()));
    functions.insert((zome, "unregister_device".into()));
    create_cap_grant(CapGrant::new_zome_call_grant(
        TAG.into(),
        GrantConstraint::Unrestricted,
        GrantedFunctions::Listed(functions),
    ))?;
    Ok(true)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Registration {
    /// The device's id in the person's route.
    pub device: String,
    /// "android", "ios", "web" or "unifiedpush".
    pub platform: String,
    /// Its push token, endpoint or Web Push subscription.
    pub token: String,
}

/// What the relay's host hears: who registered (whoever the calling device acts for, so nobody
/// registers for someone else) and the device.
#[derive(Serialize, Deserialize, Debug)]
pub struct RegisterSignal {
    pub relay_register: Registered,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Registered {
    pub person: AgentPubKey,
    /// `None`: the device unregistered.
    pub registration: Option<Registration>,
    pub device: String,
}

/// Notices are addressed to a person, and since ADR 0175 the caller is one of their devices: a
/// token kept under the device's key would never be found. The app tries again later if this node
/// doesn't have the device's pass yet.
fn calling_person() -> ExternResult<AgentPubKey> {
    acting::person_of(&call_info()?.provenance)?
        .ok_or_else(|| guest_error("this relay doesn't know that device yet"))
}

/// Called on the relay's node by a person's device: pass the registration to the host.
#[hdk_extern]
pub fn register_device(r: Registration) -> ExternResult<()> {
    let id_ok = !r.device.is_empty()
        && r.device.len() <= relays_integrity::DEVICE_ID_MAX
        && r.device
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-');
    if !id_ok || !PLATFORMS.contains(&r.platform.as_str()) || r.token.len() > TOKEN_MAX {
        return Err(guest_error(
            "a registration is a device id, a platform and a token",
        ));
    }
    let person = calling_person()?;
    emit_signal(RegisterSignal {
        relay_register: Registered {
            person,
            device: r.device.clone(),
            registration: Some(r),
        },
    })
}

#[hdk_extern]
pub fn unregister_device(device: String) -> ExternResult<()> {
    let person = calling_person()?;
    emit_signal(RegisterSignal {
        relay_register: Registered {
            person,
            device,
            registration: None,
        },
    })
}

#[derive(Serialize, Deserialize, Debug)]
pub struct RegisterAt {
    pub relay: AgentPubKey,
    pub registration: Registration,
}

/// From a person's own app: register this device with one of their relays. The relay hears it
/// as coming from the person (the caller's pass), so nobody registers for someone else.
#[hdk_extern]
pub fn register_with(input: RegisterAt) -> ExternResult<()> {
    let zome = zome_info()?.name;
    match call_remote(
        input.relay,
        zome,
        "register_device".into(),
        None,
        input.registration,
    )? {
        ZomeCallResponse::Ok(_) => Ok(()),
        other => Err(guest_error(format!("the relay didn't answer: {other:?}"))),
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct UnregisterAt {
    pub relay: AgentPubKey,
    /// The device's id in the person's route.
    pub device: String,
}

/// The other way round (ADR 0186): have one of the person's relays forget this device's token.
/// It writes nothing here, so it also works once the account is closed.
#[hdk_extern]
pub fn unregister_with(input: UnregisterAt) -> ExternResult<()> {
    let zome = zome_info()?.name;
    let forget = "unregister_device".into();
    match call_remote(input.relay, zome, forget, None, input.device)? {
        ZomeCallResponse::Ok(_) => Ok(()),
        other => Err(guest_error(format!("the relay didn't answer: {other:?}"))),
    }
}
