//! A signed-in device lets another in without the words, hands it the letterbox's key, and takes
//! one away again (ADR 0175), in the directory as the apps do it.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetConductor, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::devices::{import_key, install, proof_with, step};
use pass_proof::{letterbox_bytes, removal_bytes, Letterbox};

#[derive(Serialize, Debug)]
struct AddInput {
    device: AgentPubKey,
    code: String,
}

#[derive(Deserialize, Debug)]
struct Parcel {
    joining: Vec<u8>,
    letterbox: Vec<u8>,
    signature: Signature,
}

#[derive(Serialize, Debug)]
struct RemoveInput {
    device: AgentPubKey,
    at: Timestamp,
    keep: Vec<AgentPubKey>,
    signature: Signature,
}

#[derive(Serialize, Debug)]
struct TurnInput {
    letterbox: Letterbox,
    seed: Option<Vec<u8>>,
    keep: Vec<AgentPubKey>,
}

#[derive(Deserialize, Debug)]
struct DeviceView {
    key: AgentPubKey,
    name: String,
    this: bool,
    via: Vec<AgentPubKey>,
}

type Seeds = Vec<(u32, Vec<u8>)>;

#[tokio::test(flavor = "multi_thread")]
#[allow(clippy::too_many_lines)] // one story, told in order
async fn a_device_lets_another_in_and_one_is_taken_away() {
    let conductors = SweetConductorBatch::standard(3).await;
    // The words' key, on the first conductor only so the test can sign with it.
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let phone = SweetAgents::one(conductors[0].keystore()).await;
    let desk = SweetAgents::one(conductors[1].keystore()).await;
    let tab = SweetAgents::one(conductors[2].keystore()).await;
    let directory = common::directory_with_founders(std::slice::from_ref(&ann)).await;
    let dnas = [("directory".to_string(), directory)];
    let sign = |data: Vec<u8>| conductors[0].keystore().sign(ann.clone(), data.into());

    let first = import_key(&conductors[0], [1; 32]).await;
    let letterbox = Letterbox {
        signature: sign(letterbox_bytes(&ann, &first, 1)).await.expect("sign"),
        key: first,
        turn: 1,
    };
    let steps = vec![step(&conductors, 0, &ann, &ann, &phone).await];
    let pass = proof_with(&ann, steps, Some(letterbox));
    let phone_cell = install(&conductors, 0, &phone, &dnas, Some(pass))
        .await
        .expect("phone")
        .remove(0);
    let on_phone = phone_cell.zome("health");
    let _: () = conductors[0]
        .call(&on_phone, "keep_letterbox", (1_u32, vec![1_u8; 32]))
        .await;
    let _: () = conductors[0]
        .call(&on_phone, "note_device", "android")
        .await;

    // The phone lets the desktop in, then the desktop the tablet.
    let mut cells = vec![phone_cell];
    for (c, new) in [(1, &desk), (2, &tab)] {
        let from = cells[c - 1].zome("health");
        let parcel: Parcel = conductors[c - 1]
            .call(
                &from,
                "add_device",
                AddInput {
                    device: new.clone(),
                    code: "fern-otter-lamp".into(),
                },
            )
            .await;
        let (code, signed) = ("fern-otter-lamp", &parcel.signature);
        let checked = account::let_in(&parcel.joining, new, code, signed).expect("signed");
        assert_eq!(checked.person, ann);
        assert_eq!(checked.via.last(), Some(cells[c - 1].agent_pubkey()));
        let joining = SerializedBytes::from(UnsafeBytes::from(parcel.joining));
        let joined = install(
            &conductors,
            c,
            new,
            &dnas,
            Some(std::sync::Arc::new(joining)),
        )
        .await
        .expect("join")
        .remove(0);
        let here = joined.zome("health");
        let seeds: Seeds = conductors[c]
            .call(&here, "open_letterbox", parcel.letterbox)
            .await;
        assert_eq!(seeds, vec![(1, vec![1; 32])]);
        import_key(&conductors[c], [1; 32]).await;
        cells.push(joined);
        while !SweetConductor::exchange_peer_info((0..=c).map(|i| &conductors[i])).await {
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        await_consistency(&cells).await.expect("consistency");
        let _: () = conductors[c].call(&here, "note_device", "linux").await;
        await_consistency(&cells).await.expect("consistency");
    }
    let on_desk = cells[1].zome("health");
    for device in [&phone, &desk, &tab] {
        let who: AgentPubKey = conductors[1]
            .call(&on_desk, "person_of", device.clone())
            .await;
        assert_eq!(who, ann, "a device's signals are its person's");
    }
    let mine: Vec<DeviceView> = conductors[1].call(&on_desk, "my_devices", ()).await;
    assert_eq!(mine.len(), 3);
    assert!(mine[0].this && mine[0].key == desk && mine[0].name == "linux");
    let of = |who: &AgentPubKey| mine.iter().find(|d| &d.key == who).expect("listed");
    assert_eq!(of(&phone).name, "android", "read through the letterbox");
    assert_eq!(of(&tab).via, vec![phone.clone(), desk.clone()]);

    // The phone is gone: the desktop stays, the tablet that came through both goes with it.
    let at = Timestamp::now();
    let keep = vec![desk.clone()];
    let removal = RemoveInput {
        device: phone.clone(),
        at,
        signature: sign(removal_bytes(&ann, &phone, at, &keep))
            .await
            .expect("sign"),
        keep: keep.clone(),
    };
    let _: ActionHash = conductors[1].call(&on_desk, "remove_device", removal).await;
    let second = import_key(&conductors[1], [2; 32]).await;
    let turn = TurnInput {
        letterbox: Letterbox {
            signature: sign(letterbox_bytes(&ann, &second, 2)).await.expect("sign"),
            key: second,
            turn: 2,
        },
        seed: Some(vec![2; 32]),
        keep,
    };
    let _: () = conductors[1].call(&on_desk, "turn_letterbox", turn).await;
    let due: Seeds = conductors[1].call(&on_desk, "letterbox_due", ()).await;
    assert_eq!(due, vec![(2, vec![2; 32])], "the desktop's new key waits");
    let _: () = conductors[1]
        .call(&on_desk, "keep_letterbox", (2_u32, vec![2_u8; 32]))
        .await;
    let due: Seeds = conductors[1].call(&on_desk, "letterbox_due", ()).await;
    assert!(due.is_empty());
    await_consistency(&cells).await.expect("consistency");
    for (c, gone) in [(0, true), (1, false), (2, true)] {
        let zome = cells[c].zome("health");
        let removed: bool = conductors[c].call(&zome, "removed_here", ()).await;
        assert_eq!(removed, gone, "device {c}");
    }
    let mine: Vec<DeviceView> = conductors[1].call(&on_desk, "my_devices", ()).await;
    assert_eq!(mine.len(), 1);
    let due: Seeds = conductors[0].call(&on_phone, "letterbox_due", ()).await;
    assert!(due.is_empty(), "nothing for the lost phone");
    let _: () = conductors[1].call(&on_desk, "note_device", "windows").await;
    await_consistency(&cells).await.expect("consistency");
    let opens: bool = conductors[1].call(&on_desk, "letterbox_opens", ()).await;
    assert!(opens);
    let opens: bool = conductors[0].call(&on_phone, "letterbox_opens", ()).await;
    assert!(!opens, "the lost phone can't read what comes next");
}
