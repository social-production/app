//! Social Production patch (ADR 0215): a peer that speaks is there.
//!
//! When a connection breaks, Kitsune notes the peer as unresponsive. Until the note goes, nothing is
//! sent to it, and what it publishes is not fetched: the request is dropped without a word, and never
//! made again. Upstream the note goes once the peer has signed a newer card, and a device that stays
//! open signs one only every several minutes. So its next message could stay unseen for as long,
//! though both were connected again after a second.

use kitsune2_api::*;

/// Forget that `peer` didn't answer: it just did.
pub(crate) async fn is_there(space: &DynSpace, peer: &Url) {
    let notes = space.peer_meta_store();
    match notes.get_unresponsive(peer.clone()).await {
        Ok(None) => return,
        Ok(Some(_)) => {}
        Err(err) => {
            tracing::warn!(?err, "could not read whether a peer was unresponsive");
            return;
        }
    }
    let note = format!("{KEY_PREFIX_ROOT}:{META_KEY_UNRESPONSIVE}");
    if let Err(err) = notes.delete(peer.clone(), note).await {
        tracing::warn!(?err, "could not forget that a peer was unresponsive");
    }
}
