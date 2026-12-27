//! Which network a cell is, from its seed.

use hdi::prelude::*;
use sp_core::conversation::{chat_seed, ChatKind};

/// Which network this cell is: one chat (its creator and kind) or the inbox.
#[derive(Debug)]
pub enum Network {
    Chat(AgentPubKey, ChatKind),
    Inbox,
}

pub fn network() -> ExternResult<Network> {
    let seed = dna_info()?.modifiers.network_seed;
    Ok(match chat_seed(&seed) {
        Some((creator, kind)) => match AgentPubKeyB64::from_b64_str(creator) {
            Ok(key) => Network::Chat(key.into(), kind),
            Err(_) => Network::Inbox,
        },
        None => Network::Inbox,
    })
}
