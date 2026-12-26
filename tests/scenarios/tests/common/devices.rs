//! Devices with a pass (ADR 0175), as the apps set them up: a person's key signs for a device's.

use std::sync::Arc;

use holochain::prelude::*;
use holochain::sweettest::{app_bundle_from_dnas, SweetCell, SweetConductor, SweetConductorBatch};
use pass_proof::{letterbox_bytes, signed_bytes, Joining, Letterbox, Pass, Step};

/// `signer` (on conductor `c`) lets `device` act for `person`.
pub async fn step(
    conductors: &SweetConductorBatch,
    c: usize,
    signer: &AgentPubKey,
    person: &AgentPubKey,
    device: &AgentPubKey,
) -> Step {
    let signature = conductors[c]
        .keystore()
        .sign(signer.clone(), signed_bytes(person, device).into())
        .await
        .expect("sign");
    Step {
        device: device.clone(),
        signature,
    }
}

pub fn proof(person: &AgentPubKey, steps: Vec<Step>) -> MembraneProof {
    proof_with(person, steps, None)
}

/// [`proof`], with the person's letterbox for the device to make known.
pub fn proof_with(
    person: &AgentPubKey,
    steps: Vec<Step>,
    letterbox: Option<Letterbox>,
) -> MembraneProof {
    let joining = Joining {
        sp_joining: 1,
        pass: Some(Pass {
            person: person.clone(),
            steps,
        }),
        admission: None,
        letterbox,
        network: None,
    };
    Arc::new(joining.try_into().expect("encode"))
}

/// `person` (on conductor `c`) names `key` their letterbox.
pub async fn letterbox(
    conductors: &SweetConductorBatch,
    c: usize,
    person: &AgentPubKey,
    key: &AgentPubKey,
) -> Letterbox {
    let signature = conductors[c]
        .keystore()
        .sign(person.clone(), letterbox_bytes(person, key, 1).into())
        .await
        .expect("sign");
    Letterbox {
        key: key.clone(),
        turn: 1,
        signature,
    }
}

/// Put `seed`'s key in a conductor's keystore, as the apps do with keys made from the words.
pub async fn import_key(conductor: &SweetConductor, seed: [u8; 32]) -> AgentPubKey {
    use sodoken::crypto_box::{
        xsalsa_easy, xsalsa_keypair, XSALSA_MACBYTES, XSALSA_NONCEBYTES, XSALSA_PUBLICKEYBYTES,
    };
    let client = conductor.keystore().lair_client();
    let mut public = [0_u8; XSALSA_PUBLICKEYBYTES];
    let mut secret = sodoken::SizedLockedArray::new().expect("memory");
    xsalsa_keypair(&mut public, &mut secret.lock()).expect("keypair");
    let to = client
        .new_seed(format!("import {}", seed[0]).into(), None, false)
        .await
        .expect("recipient")
        .x25519_pub_key;
    let nonce = [7_u8; XSALSA_NONCEBYTES];
    let mut cipher = vec![0_u8; 32 + XSALSA_MACBYTES];
    xsalsa_easy(&mut cipher, &seed, &nonce, &to, &secret.lock()).expect("seal");
    let info = client
        .import_seed(
            public.into(),
            to,
            None,
            nonce,
            cipher.into(),
            format!("imported {}", seed[0]).into(),
            false,
        )
        .await
        .expect("import");
    AgentPubKey::from_raw_32(info.ed25519_pub_key.0.to_vec())
}

/// Install `dnas` for `agent` on conductor `c`, every role joined with `proof`; the cells in order.
pub async fn install(
    conductors: &SweetConductorBatch,
    c: usize,
    agent: &AgentPubKey,
    dnas: &[(String, DnaFile)],
    proof: Option<MembraneProof>,
) -> Result<Vec<SweetCell>, String> {
    let app = format!("sp-{agent}");
    let bundle = app_bundle_from_dnas(dnas, false, None).await;
    let settings = dnas
        .iter()
        .map(|(role, _)| {
            let settings = RoleSettings::Provisioned {
                membrane_proof: proof.clone(),
                modifiers: None,
                init_properties: None,
            };
            (role.clone(), settings)
        })
        .collect();
    let payload = InstallAppPayload {
        source: AppBundleSource::Bytes(bundle.pack().expect("pack")),
        agent_key: Some(agent.clone()),
        installed_app_id: Some(app.clone()),
        network_seed: None,
        roles_settings: Some(settings),
        ignore_genesis_failure: false,
        restore_from_dht: false,
    };
    Box::pin(conductors[c].raw_handle().install_app_bundle(payload))
        .await
        .map_err(|e| format!("{e:?}"))?;
    conductors[c]
        .raw_handle()
        .enable_app(app)
        .await
        .map_err(|e| format!("{e:?}"))?;
    dnas.iter()
        .map(|(_, dna)| {
            conductors[c]
                .get_sweet_cell(CellId::new(dna.dna_hash().clone(), agent.clone()))
                .map_err(|e| format!("{e:?}"))
        })
        .collect()
}
