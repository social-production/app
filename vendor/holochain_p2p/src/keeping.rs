//! Social Production patch (ADR 0182): who keeps everything in a network.
//!
//! A node that wants to keep everything says so only once it compared what it holds with another
//! one that does. When a seed starts again and only phones are online, which keep their own
//! things, there is nobody to compare with. It never said so, and the phones found nobody to ask
//! or to tell.

use kitsune2_api::*;
use std::sync::Weak;
use std::time::Duration;

/// How often to look, and how long the usual way gets first.
const LOOK_EVERY: Duration = Duration::from_secs(5);
const USUAL_WAY: Duration = Duration::from_secs(20);

/// Keep everything from now on, or stop saying so.
pub(crate) fn set(agent: &DynLocalAgent, keep: bool) {
    let target = if keep { DhtArc::FULL } else { DhtArc::Empty };
    if agent.get_tgt_storage_arc() == target {
        return;
    }
    agent.set_tgt_storage_arc_hint(target);
    if !keep {
        agent.set_cur_storage_arc(DhtArc::Empty);
        agent.invoke_cb();
    }
}

/// Say that `agent` keeps everything once peers are online and none of them does. With nobody
/// online it says nothing, so a computer that starts without a network doesn't take its old copy
/// for all there is.
pub(crate) async fn serve_when_nobody_does(space: Weak<dyn Space>, agent: DynLocalAgent) {
    let started = tokio::time::Instant::now();
    loop {
        tokio::time::sleep(LOOK_EVERY).await;
        let Some(space) = space.upgrade() else {
            return;
        };
        let here = space.local_agent_store().get_all().await;
        if !here.is_ok_and(|all| all.iter().any(|a| a.agent() == agent.agent())) {
            return;
        }
        let waiting = agent.get_tgt_storage_arc() == DhtArc::FULL
            && agent.get_cur_storage_arc() == DhtArc::Empty;
        if !waiting || started.elapsed() < USUAL_WAY {
            continue;
        }
        if matches!(only_light_peers(&space).await, Ok(true)) {
            tracing::info!(agent = ?agent.agent(), "nobody else keeps everything: serving it");
            agent.set_cur_storage_arc(DhtArc::FULL);
            agent.invoke_cb();
        }
    }
}

/// Whether others are online, and none of them keeps everything.
async fn only_light_peers(space: &DynSpace) -> K2Result<bool> {
    let own = space.local_agent_store().get_all().await?;
    let now = Timestamp::now();
    let mut anyone = false;
    for info in space.peer_store().get_all().await? {
        let Some(url) = info.url.clone() else {
            continue;
        };
        let gone = info.is_tombstone || info.expires_at < now;
        if gone || own.iter().any(|agent| agent.agent() == &info.agent) {
            continue;
        }
        if space
            .peer_meta_store()
            .get_unresponsive(url)
            .await?
            .is_some()
        {
            continue;
        }
        if info.storage_arc != DhtArc::Empty {
            return Ok(false);
        }
        anyone = true;
    }
    Ok(anyone)
}
