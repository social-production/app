//! Push relays (ADR 0150): a person lists the relays that wake their devices; a sender's
//! notice also goes, sealed per device, to those relays, which pass it to their host. A
//! device registers its push token with a relay through its own app, so the relay knows who
//! registered.

use std::time::Duration;

use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetConductorBatch};

mod common;

use common::devices::{install, proof, step};
use common::relays::{
    next, open_sealed, register, registration, relay_ready, route_seen, DeviceKey, DropSignal,
    Notice, RegisterAt, RegisterSignal, Route, SendInput, UnregisterAt,
};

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
    register(&conductors[1], ann, relay.agent_pubkey(), good).await;
    let got: RegisterSignal = next(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay's host hears the registration");
    assert_eq!(&got.relay_register.person, ann.agent_pubkey(), "from Ann");
    assert_eq!(got.relay_register.device, "phone-1");
    assert_eq!(
        got.relay_register.registration.map(|r| r.token),
        Some("fcm-token-for-the-test".into())
    );

    // Notifications turned off, or signing out: the relay's host is told to forget the phone.
    let leave = UnregisterAt {
        relay: relay.agent_pubkey().clone(),
        device: "phone-1".into(),
    };
    let _: () = conductors[1]
        .call(&ann.zome("relays"), "unregister_with", leave)
        .await;
    let gone: RegisterSignal = next(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay's host hears it leave");
    assert_eq!(&gone.relay_register.person, ann.agent_pubkey());
    assert_eq!(gone.relay_register.device, "phone-1");
    assert!(gone.relay_register.registration.is_none());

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
    let seen = route_seen(&conductors[2], ben, ann.agent_pubkey()).await;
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
    let opened = open_sealed(
        &conductors[1],
        ben.agent_pubkey(),
        &phone_key,
        &drop.items[0],
    )
    .await;
    assert_eq!(opened["id"], drop.id.as_str());
    assert_eq!(opened["notice"]["body"], "Incoming call");
    assert_eq!(opened["notice"]["title"], "Ben");
    common::shut_down(conductors).await;
}

/// Since ADR 0175 a person's devices have keys of their own. Notices are for the person, so that is
/// who a relay must know the phone by; and a call shows whose phone is calling (ADR 0181).
#[tokio::test(flavor = "multi_thread")]
#[allow(clippy::too_many_lines)] // one story, told in order
async fn a_phone_with_a_pass_registers_and_calls_as_its_person() {
    let conductors = SweetConductorBatch::standard(2).await;
    let relay_agent = SweetAgents::one(conductors[0].keystore()).await;
    let ann = SweetAgents::one(conductors[1].keystore()).await;
    let phone = SweetAgents::one(conductors[1].keystore()).await;
    let directory = common::directory_with_founders(std::slice::from_ref(&relay_agent)).await;
    let dnas = [("directory".to_string(), directory)];
    let passed = proof(&ann, vec![step(&conductors, 1, &ann, &ann, &phone).await]);
    let relay = install(&conductors, 0, &relay_agent, &dnas, None)
        .await
        .expect("relay")
        .remove(0);
    let phone_cell = install(&conductors, 1, &phone, &dnas, Some(passed))
        .await
        .expect("phone")
        .remove(0);
    conductors.exchange_peer_info().await;
    for (zome, enable) in [("relays", "enable_relay"), ("notices", "enable_notices")] {
        let _: bool = conductors[0].call(&relay.zome(zome), enable, ()).await;
    }
    let mut relay_hears = conductors[0]
        .raw_handle()
        .app_signals(format!("sp-{relay_agent}"));

    let token = registration("phone-1", "android", "token");
    register(&conductors[1], &phone_cell, &relay_agent, token).await;
    let got: RegisterSignal = next(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay's host hears it");
    assert_eq!(got.relay_register.person, ann, "Ann, not her phone's key");

    // Ann's phone calls the relay's own person, who also has a phone.
    let bens_phone = SweetAgents::one(conductors[0].keystore()).await;
    let route = Route {
        relays: vec![relay_agent.clone()],
        devices: vec![DeviceKey {
            id: "phone-2".into(),
            key: bens_phone.clone(),
        }],
    };
    let _: ActionHash = conductors[0]
        .call(&relay.zome("relays"), "set_route", route)
        .await;
    route_seen(&conductors[1], &phone_cell, &relay_agent).await;
    let notice = Notice {
        kind: "call".into(),
        category: "calls".into(),
        title: "Ann is calling you".into(),
        body: String::new(),
        link: "/messages?conversation=x&call=y".into(),
    };
    let to = vec![relay_agent.clone()];
    let _: usize = conductors[1]
        .call(
            &phone_cell.zome("notices"),
            "send_notice",
            SendInput { to, notice },
        )
        .await;
    let drop = next::<DropSignal>(&mut relay_hears, Duration::from_mins(1))
        .await
        .expect("the relay hears the call")
        .relay_drop;
    assert!(drop.call);
    let opened = open_sealed(&conductors[0], &phone, &bens_phone, &drop.items[0]).await;
    let hex = |key: &AgentPubKey| -> String {
        use std::fmt::Write;
        key.get_raw_39().iter().fold(String::new(), |mut out, b| {
            let _ = write!(out, "{b:02x}");
            out
        })
    };
    assert_eq!(opened["pass"]["person"], hex(&ann).as_str());
    assert_eq!(opened["pass"]["steps"][0]["device"], hex(&phone).as_str());
    common::shut_down(conductors).await;
}
