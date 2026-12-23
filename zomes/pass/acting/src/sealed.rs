//! What only one person can read, on any of their devices (ADR 0175): sealed to the letterbox their
//! devices share, and the private notes kept that way.

use hdk::prelude::*;

use crate::{health, me};

/// Something only one person can read, on any of their devices.
#[derive(Serialize, Deserialize, Debug)]
struct Sealed {
    /// The device that sealed it, which opening needs.
    by: AgentPubKey,
    data: XSalsa20Poly1305EncryptedData,
}

fn letterboxes(person: &AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let mut keys: Vec<AgentPubKey> = health("letterboxes_of", person.clone())?
        .decode()
        .map_err(|e| wasm_error!(e))?;
    // A cell says who it is when it is first used, which a new person's inbox may not have been;
    // their directory was, for the profile.
    if keys.is_empty() {
        keys = directory_letterboxes(person).unwrap_or_default();
    }
    // Someone without a letterbox is their own key.
    if keys.is_empty() {
        keys.push(person.clone());
    }
    Ok(keys)
}

fn directory_letterboxes(person: &AgentPubKey) -> Option<Vec<AgentPubKey>> {
    let answer = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("health"),
        "letterboxes_of".into(),
        None,
        person.clone(),
    );
    match answer {
        Ok(ZomeCallResponse::Ok(out)) => out.decode().ok(),
        _ => None,
    }
}

/// Seal `plain` to `person`'s letterbox. The sender's name is sealed in, so nobody can pass it
/// on as their own.
pub fn seal(person: &AgentPubKey, plain: Vec<u8>) -> ExternResult<Vec<u8>> {
    let by = agent_info()?.agent_initial_pubkey;
    let to = letterboxes(person)?.swap_remove(0);
    let named = ExternIO::encode((me()?, ExternIO(plain))).map_err(|e| wasm_error!(e))?;
    let data = ed_25519_x_salsa20_poly1305_encrypt(by.clone(), to, named.0.into())?;
    Ok(ExternIO::encode(Sealed { by, data })
        .map_err(|e| wasm_error!(e))?
        .0)
}

/// Opens what [`seal`] made for the caller. Keep one for many: the keys are looked up once.
#[derive(Debug)]
pub struct Opener {
    keys: Vec<AgentPubKey>,
}

impl Opener {
    pub fn new() -> ExternResult<Self> {
        Ok(Self {
            keys: letterboxes(&me()?)?,
        })
    }

    /// What `from` sealed for the caller; `None` when it isn't for them, isn't from `from`, or is
    /// damaged.
    #[must_use]
    pub fn open(&self, from: &AgentPubKey, sealed: &[u8]) -> Option<Vec<u8>> {
        let sealed: Sealed = ExternIO(sealed.to_vec()).decode().ok()?;
        for key in &self.keys {
            let Ok(data) = ed_25519_x_salsa20_poly1305_decrypt(
                key.clone(),
                sealed.by.clone(),
                sealed.data.clone(),
            ) else {
                continue;
            };
            let (sender, plain): (AgentPubKey, ExternIO) =
                ExternIO(data.as_ref().to_vec()).decode().ok()?;
            return (&sender == from).then_some(plain.0);
        }
        None
    }
}

/// As the health zome's `Note`.
#[derive(Serialize, Deserialize, Debug)]
struct Note {
    kind: String,
    scope: Vec<u8>,
    value: Vec<u8>,
}

#[derive(Serialize, Debug)]
struct KeepInput {
    kind: String,
    scope: Vec<u8>,
    value: Option<Vec<u8>>,
}

fn encode<T: Serialize + std::fmt::Debug>(value: T) -> ExternResult<Vec<u8>> {
    Ok(ExternIO::encode(value).map_err(|e| wasm_error!(e))?.0)
}

/// Keep something private that every device of the caller's sees and nobody else can read: one
/// value for each `kind` and `scope`; `None` takes it back.
pub fn keep<S, V>(kind: &str, scope: S, value: Option<V>) -> ExternResult<()>
where
    S: Serialize + std::fmt::Debug,
    V: Serialize + std::fmt::Debug,
{
    let input = KeepInput {
        kind: kind.into(),
        scope: encode(scope)?,
        value: value.map(encode).transpose()?,
    };
    health("keep", input)?;
    Ok(())
}

/// Everything of `kind` the caller keeps, oldest first: when, its scope and its value.
pub fn kept<S, V>(kind: &str) -> ExternResult<Vec<(Timestamp, S, V)>>
where
    S: serde::de::DeserializeOwned + std::fmt::Debug,
    V: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let found: Vec<(Timestamp, Note)> =
        health("kept", kind)?.decode().map_err(|e| wasm_error!(e))?;
    Ok(found
        .into_iter()
        .filter_map(|(at, note)| {
            let scope = ExternIO(note.scope).decode().ok()?;
            Some((at, scope, ExternIO(note.value).decode().ok()?))
        })
        .collect())
}
