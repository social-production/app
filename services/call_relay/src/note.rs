//! What a relay says about itself in the directory (health's `announce_relay`, ADR 0209).

use std::net::SocketAddrV4;

use serde::{Deserialize, Serialize};

/// A member's app reads it in `ui/src/lib/domain/relayNotes.ts`.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Note {
    /// It wakes phones now.
    pub wakes: bool,
    /// It passes calls on now.
    pub calls: bool,
    /// Where, for a member's relay: numbers, never a name, so that phones can see that it isn't in
    /// somebody's home network. The seed's has none; phones ask it for a pass over the web.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub at: Option<SocketAddrV4>,
    /// The key phones write their passes to.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
}
