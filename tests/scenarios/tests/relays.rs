//! Push relays (ADR 0150): a person lists the relays that wake their devices; a sender's
//! notice also goes, sealed per device, to those relays, which pass it to their host. A
//! device registers its push token with a relay through its own app, so the relay knows who
//! registered.

use std::time::Duration;

use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetConductorBatch};
use lair_keystore_api::prelude::Ed25519PubKey;
use serde::{Deserialize, Serialize};

mod common;

#[derive(Serialize, Deserialize, Debug, Clone)]
struct DeviceKey {
    id: String,
    key: AgentPubKey,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Route {
    relays: Vec<AgentPubKey>,
    devices: Vec<DeviceKey>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Registration {
    device: String,
    platform: String,
    token: String,
}

#[derive(Serialize, Debug)]
struct RegisterAt {
    relay: AgentPubKey,
    registration: Registration,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Notice {
    kind: String,
    category: String,
    title: String,
    body: String,
    link: String,
}

#[derive(Serialize, Debug)]
struct SendInput {
    to: Vec<AgentPubKey>,
    notice: Notice,
}

#[derive(Deserialize, Debug)]
struct Sealed {
    device: String,
    #[serde(with = "serde_bytes")]
    nonce: Vec<u8>,
    #[serde(with = "serde_bytes")]
    data: Vec<u8>,
}

#[derive(Deserialize, Debug)]
struct Drop {
    to: AgentPubKey,
    id: String,
    call: bool,
    items: Vec<Sealed>,
}

#[derive(Deserialize, Debug)]
struct DropSignal {
    relay_drop: Drop,
}

#[derive(Deserialize, Debug)]
struct Registered {
    person: AgentPubKey,
    device: String,
    registration: Option<Registration>,
}

#[derive(Deserialize, Debug)]
struct RegisterSignal {
    relay_register: Registered,
}

/// The first app signal on `signals` within `wait` that decodes as `T`.
async fn next<T: serde::de::DeserializeOwned + std::fmt::Debug>(
    signals: &mut tokio::sync::broadcast::Receiver<Signal>,
    wait: Duration,
) -> Option<T> {
    let deadline = tokio::time::Instant::now() + wait;
    loop {
        let left = deadline.checked_duration_since(tokio::time::Instant::now())?;
        let Ok(Ok(signal)) = tokio::time::timeout(left, signals.recv()).await else {
            return None;
        };
        if let Signal::App { signal, .. } = signal {
            if let Ok(found) = signal.into_inner().decode::<T>() {
                return Some(found);
            }
        }
    }
}

/// Open a sealed copy as the device holding `device`'s key would (libsodium's crypto box with
/// both ed25519 keys converted, as lair does).
async fn open_sealed(
    conductors: &SweetConductorBatch,
    sender: &AgentPubKey,
    device: &AgentPubKey,
    sealed: &Sealed,
) -> serde_json::Value {
    let ed = |k: &AgentPubKey| {
        let raw: [u8; 32] = k.get_raw_32().try_into().expect("32 bytes");
        Ed25519PubKey::from(raw)
    };
    let nonce: [u8; 24] = sealed.nonce.clone().try_into().expect("a 24-byte nonce");
    let plain = conductors[1]
        .keystore()
        .lair_client()
        .crypto_box_xsalsa_open_by_sign_pub_key(
            ed(sender),
            ed(device),
            None,
            nonce,
            sealed.data.clone().into(),
        )
        .await
        .expect("the device opens it");
    serde_json::from_slice(&plain).expect("a JSON notice")
}

/// A relay node with its grants made, and a receiver for what its host hears.
async fn relay_ready(
    conductors: &SweetConductorBatch,
    relay: &holochain::sweettest::SweetCell,
) -> tokio::sync::broadcast::Receiver<Signal> {
    for (zome, enable) in [("relays", "enable_relay"), ("notices", "enable_notices")] {
        let fresh: bool = conductors[0].call(&relay.zome(zome), enable, ()).await;
        assert!(fresh, "{zome}: the relay's grant is made once");
    }
    conductors[0].raw_handle().app_signals("sp".into())
}

fn registration(device: &str, platform: &str, token: &str) -> Registration {
    Registration {
        device: device.into(),
        platform: platform.into(),
        token: token.into(),
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_device_registers_with_a_relay_as_its_person() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let cells = common::directory_network(&mut conductors, 2).await;
    let (relay, ann) = (&cells[0], &cells[1]);
    let mut relay_hears = relay_ready(&conductors, relay).await;
    let at = |registration| RegisterAt {
        relay: relay.agent_pubkey().clone(),
        registration,
    };

    let good = registration("phone-1", "android", "fcm-token-for-the-test");
    let () = conductors[1]
        .call(&ann.zome("relays"), "register_with", at(good))
        .await;
    let got: RegisterSignal = next(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay's host hears the registration");
    assert_eq!(&got.relay_register.person, ann.agent_pubkey(), "from Ann");
    assert_eq!(got.relay_register.device, "phone-1");
    assert_eq!(
        got.relay_register.registration.map(|r| r.token),
        Some("fcm-token-for-the-test".into())
    );

    let bad: Result<(), _> = conductors[1]
        .call_fallible(
            &ann.zome("relays"),
            "register_with",
            at(registration("phone 1", "pager", "")),
        )
        .await;
    assert!(bad.is_err(), "device ids and platforms are checked");
    common::shut_down(conductors).await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_notice_reaches_the_relays_of_whoever_it_is_for() {
    let mut conductors = SweetConductorBatch::standard(3).await;
    let cells = common::directory_network(&mut conductors, 3).await;
    let (relay, ann, ben) = (&cells[0], &cells[1], &cells[2]);
    let mut relay_hears = relay_ready(&conductors, relay).await;

    // Ann lists the relay and her phone's notice key.
    let phone_key = SweetAgents::one(conductors[1].keystore()).await;
    let phone = DeviceKey {
        id: "phone-1".into(),
        key: phone_key.clone(),
    };
    let route = Route {
        relays: vec![relay.agent_pubkey().clone()],
        devices: vec![phone],
    };
    let _: ActionHash = conductors[1]
        .call(&ann.zome("relays"), "set_route", route)
        .await;
    let mut seen = None;
    for _ in 0..60 {
        seen = conductors[2]
            .call(&ben.zome("relays"), "route_of", ann.agent_pubkey().clone())
            .await;
        if seen.is_some() {
            break;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    let seen: Route = seen.expect("Ben sees Ann's route");
    assert_eq!(&seen.relays, &[relay.agent_pubkey().clone()]);

    // Ben calls Ann: her relay gets one sealed copy for her phone, marked as a call.
    let call = Notice {
        kind: "call".into(),
        category: "messages".into(),
        title: "Ben".into(),
        body: "Incoming call".into(),
        link: "/messages".into(),
    };
    let to = vec![ann.agent_pubkey().clone()];
    let _: usize = conductors[2]
        .call(
            &ben.zome("notices"),
            "send_notice",
            SendInput { to, notice: call },
        )
        .await;
    let drop = next::<DropSignal>(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay hears the drop")
        .relay_drop;
    assert_eq!(&drop.to, ann.agent_pubkey());
    assert!(drop.call, "a call rings the call screen");
    assert_eq!(drop.id.len(), 24, "one short id for every copy");
    assert_eq!(drop.items.len(), 1);
    assert_eq!(drop.items[0].device, "phone-1");
    let text = String::from_utf8_lossy(&drop.items[0].data);
    assert!(!text.contains("Incoming call"), "the relay can't read it");

    // The phone opens it with its own key and the sender's public key.
    let opened = open_sealed(&conductors, ben.agent_pubkey(), &phone_key, &drop.items[0]).await;
    assert_eq!(opened["id"], drop.id.as_str());
    assert_eq!(opened["notice"]["body"], "Incoming call");
    assert_eq!(opened["notice"]["title"], "Ben");
    common::shut_down(conductors).await;
}
