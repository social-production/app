//! A person's keys from their 24 words (ADR 0175). The words make the person key, which is who they
//! are on the network, and the letterbox key, which their devices share. The person key signs a
//! pass for a device's own key and is then forgotten: no device keeps it.

use anyhow::anyhow;
use holo_hash::AgentPubKey;
use holochain_integrity_types::prelude::{MembraneProof, Signature};
use holochain_serialized_bytes::{SerializedBytes, UnsafeBytes};
use pass_proof::{letterbox_bytes, signed_bytes, Joining, Letterbox, Pass, Step};
use sha2::{Digest, Sha256};
use sodoken::sign::{seed_keypair, sign_detached, PUBLICKEYBYTES, SECRETKEYBYTES, SIGNATUREBYTES};

/// The 32 bytes a recovery phrase stands for.
pub type Seed = [u8; 32];

/// The first letterbox; each removed device starts the next.
pub const FIRST_TURN: u32 = 1;

/// The key `seed` makes: the person's, for the words' own seed.
pub fn key_of(seed: &Seed) -> anyhow::Result<AgentPubKey> {
    let mut public = [0_u8; PUBLICKEYBYTES];
    let mut secret = sodoken::SizedLockedArray::<{ SECRETKEYBYTES }>::new()?;
    seed_keypair(&mut public, &mut secret.lock(), seed)?;
    Ok(AgentPubKey::from_raw_32(public.to_vec()))
}

/// Sign `bytes` with the key `seed` makes.
pub fn sign(seed: &Seed, bytes: &[u8]) -> anyhow::Result<Signature> {
    let mut public = [0_u8; PUBLICKEYBYTES];
    let mut secret = sodoken::SizedLockedArray::<{ SECRETKEYBYTES }>::new()?;
    seed_keypair(&mut public, &mut secret.lock(), seed)?;
    let mut signature = [0_u8; SIGNATUREBYTES];
    sign_detached(&mut signature, bytes, &secret.lock())?;
    Ok(Signature(signature))
}

/// The seed of the person's letterbox for `turn`. Each of their devices keeps the key it makes.
#[must_use]
pub fn letterbox_seed(words: &Seed, turn: u32) -> Seed {
    let mut hash = Sha256::new();
    hash.update(b"sp-letterbox-seed/1");
    hash.update(words);
    hash.update(turn.to_be_bytes());
    hash.finalize().into()
}

/// The person's letterbox for `turn`, named by their signature.
pub fn letterbox(words: &Seed, turn: u32) -> anyhow::Result<Letterbox> {
    let person = key_of(words)?;
    let key = key_of(&letterbox_seed(words, turn))?;
    let signature = sign(words, &letterbox_bytes(&person, &key, turn))?;
    Ok(Letterbox {
        key,
        turn,
        signature,
    })
}

/// The membrane proof `device` joins every network with, signed with the person's words.
pub fn joining(words: &Seed, device: &AgentPubKey) -> anyhow::Result<MembraneProof> {
    let person = key_of(words)?;
    let signature = sign(words, &signed_bytes(&person, device))?;
    let joining = Joining {
        sp_joining: 1,
        pass: Some(Pass {
            person,
            steps: vec![Step {
                device: device.clone(),
                signature,
            }],
        }),
        admission: None,
        letterbox: Some(letterbox(words, FIRST_TURN)?),
        network: None,
    };
    let bytes = SerializedBytes::try_from(joining).map_err(|e| anyhow!("pass: {e}"))?;
    Ok(std::sync::Arc::new(bytes))
}

/// The words' signature that `device` no longer acts for the person (`pass_proof::Removal`); `keep`
/// names their other devices, which stay. `at` is in microseconds.
pub fn sign_removal(
    words: &Seed,
    device: &AgentPubKey,
    at: i64,
    keep: &[AgentPubKey],
) -> anyhow::Result<Signature> {
    let at = holochain_integrity_types::prelude::Timestamp::from_micros(at);
    sign(
        words,
        &pass_proof::removal_bytes(&key_of(words)?, device, at, keep),
    )
}

fn signed_by(key: &AgentPubKey, bytes: &[u8], signature: &Signature) -> bool {
    <[u8; PUBLICKEYBYTES]>::try_from(key.get_raw_32())
        .is_ok_and(|public| sodoken::sign::verify_detached(&signature.0, bytes, &public))
}

/// Who a signed-in device lets in, and through which devices.
#[derive(Debug, PartialEq, Eq)]
pub struct LetIn {
    pub person: AgentPubKey,
    /// The devices before it, the one that signed `code` last.
    pub via: Vec<AgentPubKey>,
}

/// Read what a signed-in device made for `device` to join with: every signature must hold, and
/// the last device must have signed `code` too, as the pass itself is public. `None` otherwise.
#[must_use]
pub fn let_in(
    joining: &[u8],
    device: &AgentPubKey,
    code: &str,
    signature: &Signature,
) -> Option<LetIn> {
    let pass = pass_proof::joining(Some(&proof_from(joining)))?.pass?;
    if pass.steps.len() > pass_proof::STEPS_MAX || &pass.steps.last()?.device != device {
        return None;
    }
    let mut signer = &pass.person;
    for step in &pass.steps {
        if !signed_by(
            signer,
            &signed_bytes(&pass.person, &step.device),
            &step.signature,
        ) {
            return None;
        }
        signer = &step.device;
    }
    let via: Vec<AgentPubKey> = pass.steps[..pass.steps.len() - 1]
        .iter()
        .map(|s| s.device.clone())
        .collect();
    signed_by(via.last()?, &pass_proof::link_bytes(code), signature).then_some(LetIn {
        person: pass.person,
        via,
    })
}

/// The person a joining proof is for; nothing in it is checked.
#[must_use]
pub fn person_in(joining: &[u8]) -> Option<AgentPubKey> {
    Some(
        pass_proof::joining(Some(&proof_from(joining)))?
            .pass?
            .person,
    )
}

/// The membrane proof in what a signed-in device made.
#[must_use]
pub fn proof_from(joining: &[u8]) -> MembraneProof {
    std::sync::Arc::new(SerializedBytes::from(UnsafeBytes::from(joining.to_vec())))
}

#[cfg(test)]
mod tests {
    use super::*;

    use super::signed_by as verified;

    #[test]
    fn a_device_lets_in_only_whoever_shows_the_code() -> anyhow::Result<()> {
        let (words, phone, site) = ([7; 32], [8; 32], key_of(&[9; 32])?);
        let (person, phone_key) = (key_of(&words)?, key_of(&phone)?);
        let step = |device: &AgentPubKey, signer: &Seed| {
            anyhow::Ok(Step {
                device: device.clone(),
                signature: sign(signer, &signed_bytes(&person, device))?,
            })
        };
        let made = |steps| {
            let joining = Joining {
                sp_joining: 1,
                pass: Some(Pass {
                    person: person.clone(),
                    steps,
                }),
                admission: None,
                letterbox: None,
                network: None,
            };
            SerializedBytes::try_from(joining)
                .map(|b| b.bytes().clone())
                .map_err(|e| anyhow!("{e}"))
        };
        let good = made(vec![step(&phone_key, &words)?, step(&site, &phone)?])?;
        let now = sign(&phone, &pass_proof::link_bytes("a-b-c"))?;
        let found = let_in(&good, &site, "a-b-c", &now).ok_or_else(|| anyhow!("refused"))?;
        assert_eq!(
            (found.person, found.via),
            (person.clone(), vec![phone_key.clone()])
        );
        // An old approval, another device, and a pass the words made (so no device signs the code).
        assert_eq!(let_in(&good, &site, "d-e-f", &now), None);
        assert_eq!(let_in(&good, &phone_key, "a-b-c", &now), None);
        let by_words = made(vec![step(&site, &words)?])?;
        assert_eq!(let_in(&by_words, &site, "a-b-c", &now), None);
        let forged = made(vec![step(&phone_key, &phone)?, step(&site, &phone)?])?;
        assert_eq!(let_in(&forged, &site, "a-b-c", &now), None);
        Ok(())
    }

    #[test]
    fn a_pass_is_signed_by_the_words_for_one_device() -> anyhow::Result<()> {
        let (words, device) = ([7; 32], key_of(&[8; 32])?);
        let proof = joining(&words, &device)?;
        let read = pass_proof::joining(Some(&proof)).ok_or_else(|| anyhow!("unreadable"))?;
        let pass = read.pass.ok_or_else(|| anyhow!("no pass"))?;
        assert_eq!(pass.person, key_of(&words)?);
        let step = &pass.steps[0];
        assert!(verified(
            &pass.person,
            &signed_bytes(&pass.person, &device),
            &step.signature
        ));
        assert!(!verified(
            &pass.person,
            &signed_bytes(&pass.person, &pass.person),
            &step.signature
        ));
        Ok(())
    }

    #[test]
    fn the_same_words_open_the_same_letterbox_and_each_turn_is_another() -> anyhow::Result<()> {
        let words = [7; 32];
        assert_eq!(letterbox(&words, 1)?.key, letterbox(&words, 1)?.key);
        assert_ne!(letterbox(&words, 1)?.key, letterbox(&words, 2)?.key);
        assert_ne!(letterbox(&words, 1)?.key, key_of(&words)?);
        let named = letterbox(&words, 1)?;
        let person = key_of(&words)?;
        assert!(verified(
            &person,
            &letterbox_bytes(&person, &named.key, 1),
            &named.signature
        ));
        Ok(())
    }
}
