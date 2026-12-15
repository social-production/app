//! Handing a notice to the recipient's push relays (ADR 0150), so a closed phone app or a
//! sleeping browser account still hears it. For each device in the recipient's route the notice
//! is sealed with the sender's own key to the device's key (libsodium `crypto_box`): relays,
//! Apple and Google see only "wake device X", and a relay can't forge who it's from, since the
//! device opens it with the sender's key.

use hdk::prelude::*;

use crate::Notice;

/// The most recipients of one notice whose relays are told (each costs a route read).
pub const RELAY_RECIPIENTS_MAX: usize = 30;

/// A person's route as the `relays` zome returns it (`relays_integrity::Route`).
#[derive(Serialize, Deserialize, Debug)]
pub struct Route {
    pub relays: Vec<AgentPubKey>,
    pub devices: Vec<DeviceKey>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct DeviceKey {
    pub id: String,
    pub key: AgentPubKey,
}

/// One device's sealed copy.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Sealed {
    pub device: String,
    #[serde(with = "serde_bytes")]
    pub nonce: Vec<u8>,
    #[serde(with = "serde_bytes")]
    pub data: Vec<u8>,
}

/// What a relay hears: `{ relay: … }`.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RelayEnvelope {
    pub relay: RelayDrop,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RelayDrop {
    pub to: AgentPubKey,
    /// One id for every copy, so the phone shows it once (collapse id, tag).
    pub id: String,
    /// A call: ring the full call screen.
    pub call: bool,
    pub items: Vec<Sealed>,
}

/// What the device opens: the notice and its id, as JSON.
#[derive(Serialize, Debug)]
struct Payload<'a> {
    id: &'a str,
    notice: &'a Notice,
}

/// Tell each recipient's relays. A missing route or a failed read skips that person only.
pub fn forward(me: &AgentPubKey, to: &[AgentPubKey], notice: &Notice) -> ExternResult<()> {
    let id = notice_id()?;
    let payload = serde_json::to_vec(&Payload { id: &id, notice })
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(e.to_string())))?;
    for agent in to.iter().take(RELAY_RECIPIENTS_MAX) {
        let Ok(Some(route)) = route_of(agent) else {
            continue;
        };
        if route.relays.is_empty() || route.devices.is_empty() {
            continue;
        }
        let mut items = Vec::new();
        for device in &route.devices {
            let sealed = ed_25519_x_salsa20_poly1305_encrypt(
                me.clone(),
                device.key.clone(),
                XSalsa20Poly1305Data::from(payload.clone()),
            )?;
            items.push(Sealed {
                device: device.id.clone(),
                nonce: sealed.as_nonce_ref().as_ref().to_vec(),
                data: sealed.as_encrypted_data_ref().to_vec(),
            });
        }
        let drop = RelayDrop {
            to: agent.clone(),
            id: id.clone(),
            call: notice.kind == "call",
            items,
        };
        send_remote_signal(RelayEnvelope { relay: drop }, route.relays)?;
    }
    Ok(())
}

fn route_of(agent: &AgentPubKey) -> ExternResult<Option<Route>> {
    match call(
        CallTargetCell::Local,
        ZomeName::from("relays"),
        "route_of".into(),
        None,
        agent.clone(),
    )? {
        ZomeCallResponse::Ok(io) => io
            .decode()
            .map_err(|e| wasm_error!(WasmErrorInner::Guest(e.to_string()))),
        _ => Ok(None),
    }
}

/// A short random id for this notice, so a device that hears it twice (two relays, or the open
/// app and a push) shows it once.
fn notice_id() -> ExternResult<String> {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let bytes = random_bytes(12)?;
    Ok(bytes
        .iter()
        .flat_map(|b| [HEX[usize::from(b >> 4)], HEX[usize::from(b & 15)]])
        .map(char::from)
        .collect())
}
