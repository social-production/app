//! Push relays as the tests see them (ADR 0150): what goes in, and what a relay's host hears.

use std::time::Duration;

use holochain::prelude::*;
use holochain::sweettest::{SweetCell, SweetConductor, SweetConductorBatch};
use lair_keystore_api::prelude::Ed25519PubKey;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct DeviceKey {
    pub id: String,
    pub key: AgentPubKey,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Route {
    pub relays: Vec<AgentPubKey>,
    pub devices: Vec<DeviceKey>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Registration {
    pub device: String,
    pub platform: String,
    pub token: String,
}

#[derive(Serialize, Debug)]
pub struct RegisterAt {
    pub relay: AgentPubKey,
    pub registration: Registration,
}

#[derive(Serialize, Debug)]
pub struct UnregisterAt {
    pub relay: AgentPubKey,
    pub device: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Notice {
    pub kind: String,
    pub category: String,
    pub title: String,
    pub body: String,
    pub link: String,
}

#[derive(Serialize, Debug)]
pub struct SendInput {
    pub to: Vec<AgentPubKey>,
    pub notice: Notice,
}

#[derive(Deserialize, Debug)]
pub struct Sealed {
    pub device: String,
    #[serde(with = "serde_bytes")]
    pub nonce: Vec<u8>,
    #[serde(with = "serde_bytes")]
    pub data: Vec<u8>,
}

#[derive(Deserialize, Debug)]
pub struct Drop {
    pub to: AgentPubKey,
    pub id: String,
    pub call: bool,
    pub items: Vec<Sealed>,
}

#[derive(Deserialize, Debug)]
pub struct DropSignal {
    pub relay_drop: Drop,
}

#[derive(Deserialize, Debug)]
pub struct Registered {
    pub person: AgentPubKey,
    pub device: String,
    pub registration: Option<Registration>,
}

#[derive(Deserialize, Debug)]
pub struct RegisterSignal {
    pub relay_register: Registered,
}

/// The first app signal on `signals` within `wait` that decodes as `T`.
pub async fn next<T: serde::de::DeserializeOwned + std::fmt::Debug>(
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
pub async fn open_sealed(
    conductor: &SweetConductor,
    sender: &AgentPubKey,
    device: &AgentPubKey,
    sealed: &Sealed,
) -> serde_json::Value {
    let ed = |k: &AgentPubKey| {
        let raw: [u8; 32] = k.get_raw_32().try_into().expect("32 bytes");
        Ed25519PubKey::from(raw)
    };
    let nonce: [u8; 24] = sealed.nonce.clone().try_into().expect("a 24-byte nonce");
    let plain = conductor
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
pub async fn relay_ready(
    conductors: &SweetConductorBatch,
    relay: &SweetCell,
) -> tokio::sync::broadcast::Receiver<Signal> {
    for (zome, enable) in [("relays", "enable_relay"), ("notices", "enable_notices")] {
        let fresh: bool = conductors[0].call(&relay.zome(zome), enable, ()).await;
        assert!(fresh, "{zome}: the relay's grant is made once");
    }
    conductors[0].raw_handle().app_signals("sp".into())
}

pub fn registration(device: &str, platform: &str, token: &str) -> Registration {
    Registration {
        device: device.into(),
        platform: platform.into(),
        token: token.into(),
    }
}

/// Register a device from its own cell, again until the relay has seen whose device it is, as the
/// app does.
pub async fn register(
    conductor: &SweetConductor,
    device: &SweetCell,
    relay: &AgentPubKey,
    registration: Registration,
) {
    for _ in 0..60 {
        let at = RegisterAt {
            relay: relay.clone(),
            registration: registration.clone(),
        };
        let tried: Result<(), _> = conductor
            .call_fallible(&device.zome("relays"), "register_with", at)
            .await;
        if tried.is_ok() {
            return;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    panic!("the relay never took the registration");
}

/// `person`'s route once `cell` sees it.
pub async fn route_seen(
    conductor: &SweetConductor,
    cell: &SweetCell,
    person: &AgentPubKey,
) -> Route {
    for _ in 0..60 {
        let seen: Option<Route> = conductor
            .call(&cell.zome("relays"), "route_of", person.clone())
            .await;
        if let Some(route) = seen {
            return route;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    panic!("the route never arrived");
}
