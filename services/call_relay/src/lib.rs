//! A relay for the sound of calls (ADR 0201): a small TURN server (RFC 8656), the kind every browser
//! already knows how to use.
//!
//! It is not a general one. **It never opens a socket for anybody.** The address it gives a phone exists
//! only in its own table, and what is sent there goes to the other phone of the same call or
//! nowhere. So nobody can use it as a way into the computer's network or out to the internet.
//! The sound is encrypted between the two phones; the relay sees sizes and times.

mod address;
mod keys;
mod note;
mod pass;
mod relay;
mod server;
mod stun;
mod table;

pub use address::is_public_v4;
pub use keys::Keys;
pub use note::Note;
pub use pass::{Pass, Passes};
pub use relay::{Limits, Relay};
pub use server::serve;
