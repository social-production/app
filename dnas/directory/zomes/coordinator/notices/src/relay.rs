//! Handing a notice to the recipient's push relays (ADR 0150), so a closed phone app or a
//! sleeping browser account still hears it. For each device in the recipient's route the notice
//! is sealed with the sender's own key to the device's key (libsodium `crypto_box`): relays,
//! Apple and Google see only "wake device X", and a relay can't forge who it's from, since the
//! device opens it with the sender's key.

use hdk::prelude::*;
use pass_proof::Pass;

use crate::Notice;

/// The most recipients of one notice whose relays are told (each costs a route read).
pub const RELAY_RECIPIENTS_MAX: usize = 30;
/// A private chat's message wakes everyone in it (`sp_core::conversation::MEMBERS_MAX`).
const CHAT_RECIPIENTS_MAX: usize = 50;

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

/// The most a sealed notice holds, so that it still fits in a push (Google takes 4,096 bytes, and
/// sealing and base64 add a third). A notice this long goes without the pass.
const PAYLOAD_MAX: usize = 2_800;

/// What the device opens: the notice and its id, as JSON, and the sender's pass. A sleeping
/// phone can't ask the network whose device is calling, so the sender shows it (ADR 0181): the
/// phone checks the signatures, then whether that person may ring it.
#[derive(Serialize, Debug)]
struct Payload<'a> {
    id: &'a str,
    notice: &'a Notice,
    #[serde(skip_serializing_if = "Option::is_none")]
    pass: Option<ShownPass>,
}

/// A pass in hex: `pass_proof::Pass` as JSON would spell out every byte.
#[derive(Serialize, Debug)]
struct ShownPass {
    person: String,
    steps: Vec<ShownStep>,
}

#[derive(Serialize, Debug)]
struct ShownStep {
    device: String,
    signature: String,
}

impl From<Pass> for ShownPass {
    fn from(pass: Pass) -> Self {
        ShownPass {
            person: hex(pass.person.get_raw_39()),
            steps: pass
                .steps
                .iter()
                .map(|step| ShownStep {
                    device: hex(step.device.get_raw_39()),
                    signature: hex(&step.signature.0),
                })
                .collect(),
        }
    }
}

fn payload(id: &str, notice: &Notice, pass: Option<Pass>) -> ExternResult<Vec<u8>> {
    let json = |pass: Option<ShownPass>| {
        serde_json::to_vec(&Payload { id, notice, pass })
            .map_err(|e| wasm_error!(WasmErrorInner::Guest(e.to_string())))
    };
    let whole = json(pass.map(ShownPass::from))?;
    if whole.len() <= PAYLOAD_MAX {
        return Ok(whole);
    }
    json(None)
}

/// Tell each recipient's relays. A missing route or a failed read skips that person only.
pub fn forward(me: &AgentPubKey, to: &[AgentPubKey], notice: &Notice) -> ExternResult<()> {
    let id = notice_id()?;
    let payload = payload(&id, notice, acting::own_pass()?)?;
    let most = if notice.kind == "message" {
        CHAT_RECIPIENTS_MAX
    } else {
        RELAY_RECIPIENTS_MAX
    };
    for agent in to.iter().take(most) {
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
    Ok(hex(&random_bytes(12)?))
}

fn hex(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    bytes
        .iter()
        .flat_map(|b| [HEX[usize::from(b >> 4)], HEX[usize::from(b & 15)]])
        .map(char::from)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use pass_proof::Step;

    fn key(byte: u8) -> AgentPubKey {
        AgentPubKey::from_raw_36(vec![byte; 36])
    }

    fn call(body: &str) -> Notice {
        Notice {
            kind: "call".into(),
            category: "calls".into(),
            title: "Ann is calling you".into(),
            body: body.into(),
            link: "/messages?conversation=x&call=y".into(),
        }
    }

    fn pass(steps: u8) -> Pass {
        Pass {
            person: key(1),
            steps: (0..steps)
                .map(|n| Step {
                    device: key(n + 2),
                    signature: Signature([n; 64]),
                })
                .collect(),
        }
    }

    #[test]
    fn a_call_shows_whose_device_is_calling() {
        let bytes = payload("id", &call(""), Some(pass(1))).expect("payload");
        let json: serde_json::Value = serde_json::from_slice(&bytes).expect("json");
        assert_eq!(json["notice"]["kind"], "call");
        assert_eq!(json["pass"]["person"], hex(key(1).get_raw_39()));
        assert_eq!(json["pass"]["steps"][0]["device"], hex(key(2).get_raw_39()));
        assert_eq!(json["pass"]["steps"][0]["signature"], "00".repeat(64));
    }

    #[test]
    fn a_key_without_a_pass_shows_none() {
        let bytes = payload("id", &call(""), None).expect("payload");
        let json: serde_json::Value = serde_json::from_slice(&bytes).expect("json");
        assert!(json.get("pass").is_none());
    }

    #[test]
    fn the_longest_pass_fits_a_call_but_not_a_long_notice() {
        let longest = || Some(pass(u8::try_from(pass_proof::STEPS_MAX).expect("small")));
        let ring = payload("id", &call(""), longest()).expect("payload");
        assert!(String::from_utf8_lossy(&ring).contains("\"pass\""));
        let long = payload("id", &call(&"я".repeat(500)), longest()).expect("payload");
        assert!(!String::from_utf8_lossy(&long).contains("\"pass\""));
    }
}
