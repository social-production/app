use base64::Engine;
use ring::rand::SystemRandom;
use ring::signature::{
    EcdsaKeyPair, KeyPair, UnparsedPublicKey, ECDSA_P256_SHA256_FIXED,
    ECDSA_P256_SHA256_FIXED_SIGNING,
};
use sqlx::sqlite::SqlitePoolOptions;

use super::*;

async fn relay() -> Relay {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .expect("db");
    Relay::open(pool, "https://example.org", None, None)
        .await
        .expect("relay")
}

fn registered(person: u8, device: &str, registration: Option<Registration>) -> Heard {
    Heard::Registered {
        relay_register: Registered {
            person: vec![person; 39],
            device: device.into(),
            registration,
        },
    }
}

fn android(device: &str) -> Registration {
    Registration {
        device: device.into(),
        platform: "android".into(),
        token: "t".into(),
    }
}

fn wake(call: bool) -> Wake {
    Wake {
        from: "ZnJvbQ".into(),
        id: "0123456789abcdef01234567".into(),
        call,
        nonce: "bm9uY2U".into(),
        data: "c2VhbGVk".into(),
    }
}

#[tokio::test]
async fn a_closed_account_leaves_no_device_behind() {
    let relay = relay().await;
    for (person, device) in [(1, "phone"), (1, "web-1"), (2, "phone")] {
        relay
            .hear(registered(person, device, Some(android(device))), 10)
            .await
            .expect("save");
    }
    let (gone, stays) = (b64(&[1; 39]), b64(&[2; 39]));
    let mut people = relay.people().await.expect("people");
    people.sort();
    assert_eq!(people, [gone.clone(), stays.clone()]);
    assert_eq!(relay.forget_person(&gone).await.expect("forget"), 2);
    assert_eq!(relay.people().await.expect("people"), [stays]);
}

#[tokio::test]
async fn a_registration_is_saved_replaced_and_forgotten() {
    let relay = relay().await;
    let person = b64(&[1; 39]);
    relay
        .hear(registered(1, "phone", Some(android("phone"))), 10)
        .await
        .expect("save");
    let found = devices::find(&relay.pool, &person, "phone")
        .await
        .expect("find");
    assert_eq!(found, Some(android("phone")));

    let newer = Registration {
        token: "t2".into(),
        ..android("phone")
    };
    relay
        .hear(registered(1, "phone", Some(newer.clone())), 11)
        .await
        .expect("replace");
    assert_eq!(
        devices::find(&relay.pool, &person, "phone")
            .await
            .expect("find"),
        Some(newer)
    );

    relay
        .hear(registered(1, "phone", None), 12)
        .await
        .expect("forget");
    assert_eq!(
        devices::find(&relay.pool, &person, "phone")
            .await
            .expect("find"),
        None
    );
}

#[tokio::test]
async fn a_registration_for_another_device_is_refused() {
    let relay = relay().await;
    let mismatched = registered(1, "phone", Some(android("laptop")));
    assert!(relay.hear(mismatched, 10).await.is_err());
}

#[tokio::test]
async fn a_drop_for_unknown_devices_sends_nothing() {
    let relay = relay().await;
    let drop = Heard::Dropped {
        relay_drop: Drop {
            to: vec![2; 39],
            id: "x".into(),
            call: false,
            items: vec![Sealed {
                device: "phone".into(),
                nonce: vec![0; 24],
                data: vec![1],
            }],
        },
        from: vec![3; 39],
    };
    assert_eq!(relay.hear(drop, 10).await.expect("drop"), 0);
}

#[tokio::test]
async fn a_relay_without_phone_keys_wakes_browsers_and_unifiedpush_only() {
    assert_eq!(relay().await.platforms(), vec!["web", "unifiedpush"]);
}

#[test]
fn a_drop_signal_decodes() {
    let json = serde_json::json!({
        "relay_drop": { "to": [1, 2], "id": "abc", "call": true,
            "items": [{ "device": "phone", "nonce": [0], "data": [9] }] },
        "from": [7],
    });
    let Heard::Dropped { relay_drop, from } = serde_json::from_value(json).expect("decode") else {
        panic!("not a drop");
    };
    assert!(relay_drop.call);
    assert_eq!(from, vec![7]);
    assert_eq!(relay_drop.items[0].data, vec![9]);
}

#[test]
fn fcm_wakes_android_with_a_data_message_only() {
    let message = fcm::message("tok", &wake(true));
    let m = &message["message"];
    assert_eq!(m["token"], "tok");
    assert!(
        m.get("notification").is_none(),
        "the app shows the notice itself"
    );
    assert_eq!(m["data"]["call"], "1");
    assert_eq!(m["android"]["priority"], "HIGH");
    assert_eq!(m["android"]["ttl"], "30s", "a late ring is worse than none");
    assert_eq!(m["android"]["collapse_key"], wake(true).id);
}

/// Every push to Android was refused with "Invalid data payload key: from" (27 Dec 2026).
#[test]
fn fcm_data_uses_no_name_google_keeps_and_the_app_reads_the_same_ones() {
    let message = fcm::message("tok", &wake(true));
    let data = message["message"]["data"].as_object().expect("data");
    let app = include_str!(
        "../../../../native/gen/android/app/src/main/java/org/socialproduction/app/push/FcmService.kt"
    );
    for (name, value) in data {
        assert!(value.is_string(), "{name}: Google takes only text");
        assert!(!["from", "message_type"].contains(&name.as_str()), "{name}");
        assert!(
            !name.starts_with("google") && !name.starts_with("gcm"),
            "{name}"
        );
        assert!(
            app.contains(&format!("d[\"{name}\"]")),
            "the app reads {name}"
        );
    }
    assert_eq!(data["sender"], wake(true).from);
}

#[test]
fn apns_alerts_say_nothing_readable_and_calls_ring() {
    let alert = apns::payload(&wake(false));
    assert_eq!(alert["aps"]["mutable-content"], 1);
    assert_eq!(alert["aps"]["alert"]["body"], "Something new");
    assert_eq!(alert["sp"]["data"], "c2VhbGVk");
    let call = apns::payload(&wake(true));
    assert!(call["aps"].get("alert").is_none());
    assert_eq!(call["sp"]["call"], true);
}

#[test]
fn an_apple_token_is_signed_with_the_key() {
    let pkcs8 =
        EcdsaKeyPair::generate_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, &SystemRandom::new())
            .expect("key");
    let key = EcdsaKeyPair::from_pkcs8(
        &ECDSA_P256_SHA256_FIXED_SIGNING,
        pkcs8.as_ref(),
        &SystemRandom::new(),
    )
    .expect("key");
    let token =
        jwt::es256(&key, "KID", &serde_json::json!({ "iss": "TEAM", "iat": 1 })).expect("jwt");
    let parts: Vec<&str> = token.split('.').collect();
    assert_eq!(parts.len(), 3);
    let engine = base64::engine::general_purpose::URL_SAFE_NO_PAD;
    let header: serde_json::Value =
        serde_json::from_slice(&engine.decode(parts[0]).expect("b64")).expect("json");
    assert_eq!(header["kid"], "KID");
    let sig = engine.decode(parts[2]).expect("b64");
    let public = UnparsedPublicKey::new(&ECDSA_P256_SHA256_FIXED, key.public_key().as_ref());
    let input = format!("{}.{}", parts[0], parts[1]);
    public
        .verify(input.as_bytes(), &sig)
        .expect("signature verifies");
}

#[test]
fn a_pem_key_reads_back() {
    let der = vec![1, 2, 3, 250];
    let body = base64::engine::general_purpose::STANDARD.encode(&der);
    let pem = format!("-----BEGIN PRIVATE KEY-----\n{body}\n-----END PRIVATE KEY-----\n");
    assert_eq!(jwt::pem_der(&pem).expect("der"), der);
}
