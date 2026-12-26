//! Coming across a reset with nothing but who you are (ADR 0198). What was written before ADR 0188 can't
//! move, so of an account in such a network only the person, the device's pass and the profile come
//! along. The rest stays in the old network, which the app keeps for 30 days.

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

use crate::Calls;

/// The identity zome's `Profile`, as `set_profile` takes it.
#[derive(Serialize, Deserialize, Debug)]
struct Profile {
    name: String,
    bio: String,
    home_area: String,
    avatar: Option<Avatar>,
}

#[derive(Serialize, Deserialize, Debug)]
struct Avatar {
    mime: String,
    #[serde(with = "serde_bytes")]
    bytes: Vec<u8>,
}

/// Whether `person` closed their account in the network of `directory`. It stays closed.
pub async fn closed(
    calls: &impl Calls,
    directory: &CellId,
    person: &AgentPubKey,
) -> anyhow::Result<bool> {
    let since: Option<Timestamp> = calls
        .call(directory, "identity", "deactivated_since", person.clone())
        .await?;
    Ok(since.is_some())
}

/// Whether `device` was taken away from `person` there: it isn't theirs any more.
pub async fn taken_away(
    calls: &impl Calls,
    directory: &CellId,
    person: &AgentPubKey,
    device: &AgentPubKey,
) -> anyhow::Result<bool> {
    let gone: Vec<AgentPubKey> = calls
        .call(directory, "health", "gone_of", person.clone())
        .await?;
    Ok(gone.contains(device))
}

/// Write the profile `person` had in `old` in `new`, unless they have one there. Whether it did.
pub async fn introduce(
    from: &impl Calls,
    old: &CellId,
    to: &impl Calls,
    new: &CellId,
    person: &AgentPubKey,
) -> anyhow::Result<bool> {
    let there: Option<Profile> = to
        .call(new, "identity", "get_profile", person.clone())
        .await?;
    let was: Option<Profile> = from
        .call(old, "identity", "get_profile", person.clone())
        .await?;
    let (None, Some(profile)) = (there, was) else {
        return Ok(false);
    };
    let _: ActionHash = to.call(new, "identity", "set_profile", profile).await?;
    Ok(true)
}
