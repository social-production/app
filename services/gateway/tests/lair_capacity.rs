//! How many people a node can host must not depend on how many keys fit in one message (ADR 0034,
//! 0175). The conductor used to list every key on each install, which stopped a node at about 450;
//! it now signs with the one key it is about. This holds far more than that and does so.

use std::sync::{Arc, Mutex};

use holochain::prelude::AgentPubKey;

#[tokio::test(flavor = "multi_thread")]
async fn a_key_is_found_among_more_than_one_message_can_list() {
    let dir = std::env::temp_dir().join(format!("sp-lair-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(&dir).expect("temp dir");
    let passphrase = Arc::new(Mutex::new(b"test-passphrase".to_vec().into()));
    let keystore = holochain_keystore::lair_keystore::spawn_lair_keystore_in_proc(
        &dir.join("lair-keystore-config.yaml"),
        passphrase,
    )
    .await
    .expect("keystore");
    let client = keystore.lair_client();
    let mut last = None;
    for i in 0..1200 {
        // Same tag shape as node/hosting.rs: "d-" + 24 hex characters.
        let tag = format!("d-{i:024x}");
        let info = client
            .new_seed(tag.into(), None, false)
            .await
            .expect("new seed");
        last = Some(AgentPubKey::from_raw_32(info.ed25519_pub_key.0.to_vec()));
    }
    let key = last.expect("a key");
    let probe: Arc<[u8]> = b"probe".to_vec().into();
    assert!(keystore.sign(key, probe.clone()).await.is_ok());
    let stranger = AgentPubKey::from_raw_32(vec![7; 32]);
    assert!(keystore.sign(stranger, probe).await.is_err());
    let _ = std::fs::remove_dir_all(&dir);
}
