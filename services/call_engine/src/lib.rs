//! Calls for a page whose browser has none: the page asks as it would ask a browser's `RTCPeerConnection`
//! (`ui/src/lib/holo/callEngine.ts`), and this answers. The sound goes from the computer's microphone and
//! to its speaker here, with the engine's own handling of echo and noise; the page never has it.
mod ask;
mod peer;

use std::{
    collections::HashMap,
    sync::{
        atomic::{AtomicU32, Ordering},
        Arc, Mutex, OnceLock, PoisonError,
    },
};

use libwebrtc::peer_connection_factory::PeerConnectionFactory;
use serde_json::{json, Value};

pub use ask::{Ask, Server};
use peer::Peer;

/// A call, and the relays tried out for it (ADR 0209); more means that a page lost count.
const MOST: usize = 8;

/// The engine: started by the first call, and there until the app closes.
fn factory() -> &'static PeerConnectionFactory {
    static FACTORY: OnceLock<PeerConnectionFactory> = OnceLock::new();
    FACTORY.get_or_init(PeerConnectionFactory::default)
}

/// The connections a page has open.
#[derive(Default)]
pub struct Calls {
    open: Mutex<HashMap<u32, Arc<Peer>>>,
    last: AtomicU32,
}

impl Calls {
    /// Do what the page asks of connection `id` (0 for a new one).
    ///
    /// # Errors
    /// What the engine says is wrong, or that there is no such connection.
    pub async fn ask(&self, id: u32, ask: Ask) -> Result<Value, String> {
        if let Ask::Open {
            servers,
            relay_only,
        } = ask
        {
            return self.add(Peer::open(factory(), servers, relay_only)?);
        }
        if matches!(ask, Ask::Close) {
            let gone = self.all().remove(&id);
            return Ok(json!(gone.map(|peer| peer.close()).is_some()));
        }
        let peer = self.all().get(&id).cloned().ok_or("closed")?;
        peer.answer(ask).await
    }

    /// Forget every connection: the page is gone or begins again.
    pub fn clear(&self) {
        for (_, peer) in self.all().drain() {
            peer.close();
        }
    }

    fn add(&self, peer: Peer) -> Result<Value, String> {
        let mut all = self.all();
        if all.len() >= MOST {
            peer.close();
            return Err("too many".into());
        }
        let id = self.last.fetch_add(1, Ordering::Relaxed) + 1;
        all.insert(id, Arc::new(peer));
        Ok(json!(id))
    }

    fn all(&self) -> std::sync::MutexGuard<'_, HashMap<u32, Arc<Peer>>> {
        self.open.lock().unwrap_or_else(PoisonError::into_inner)
    }
}
