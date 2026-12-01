//! This desktop answers index asks from light devices (ADR 0124, SEEDLESS B3). Its archivist
//! enables the directory's `index_relay` zome, announces itself as an index node on start and
//! daily (health's `announce_index`), and answers each ask the zome passes on from its own
//! index (`archive::relay::respond`), at most 60 a minute per asker.

use std::sync::atomic::Ordering;
use std::time::Duration;

use archive::api::Refusal;
use archive::relay::{refusal, respond, AnswerInput, Heard, Limiter, Relay};
use archive::Calls;
use holochain::prelude::{ActionHash, CellId, Signal};
use tokio::sync::broadcast::error::RecvError;

use crate::archivist::OnDevice;
use crate::feed::Indexes;

/// Index nodes are listed for two days after their last announcement.
const ANNOUNCE_EVERY: Duration = Duration::from_hours(24);

/// Answer asks for as long as the app runs.
pub fn serve(calls: OnDevice, directory: CellId, indexes: &'static Indexes) {
    tauri::async_runtime::spawn(async move {
        if let Err(e) = Box::pin(answer_asks(calls, directory, indexes)).await {
            log::warn!("index relay stopped: {e:#}");
        }
    });
}

async fn answer_asks(
    calls: OnDevice,
    directory: CellId,
    indexes: &'static Indexes,
) -> anyhow::Result<()> {
    let runtime = calls.runtime.clone();
    let mut signals = runtime
        .subscribe_to_app_signals(calls.app_id.clone())
        .await?;
    let _: bool = calls
        .call(&directory, "index_relay", "enable_relay", ())
        .await?;
    log::info!("index relay: answering asks as {}", calls.agent);
    announce(calls.clone(), directory.clone());
    let limiter = Limiter::default();
    loop {
        let signal = match signals.recv().await {
            Ok(signal) => signal,
            Err(RecvError::Lagged(missed)) => {
                log::warn!("index relay missed {missed} signals");
                continue;
            }
            Err(RecvError::Closed) => return Ok(()),
        };
        let Signal::App { signal, .. } = signal else {
            continue;
        };
        let Ok(Heard {
            from,
            relay: Relay::Ask(ask),
        }) = signal.into_inner().decode::<Heard>()
        else {
            continue;
        };
        let answer = if indexes.ready.load(Ordering::Relaxed) {
            respond(&indexes.projects, &indexes.people, &limiter, &from, &ask).await
        } else {
            refusal(
                ask.id,
                &Refusal::new(Refusal::UNAVAILABLE, "index_not_ready"),
            )
        };
        let input = AnswerInput { to: from, answer };
        let sent: anyhow::Result<usize> =
            calls.call(&directory, "index_relay", "answer", input).await;
        if let Err(e) = sent {
            log::warn!("index relay answer: {e:#}");
        }
    }
}

/// Announce this archivist as an index node now and every day.
fn announce(calls: OnDevice, directory: CellId) {
    tauri::async_runtime::spawn(async move {
        loop {
            let made: anyhow::Result<ActionHash> =
                calls.call(&directory, "health", "announce_index", ()).await;
            if let Err(e) = made {
                log::warn!("index node announcement: {e:#}");
            }
            tokio::time::sleep(ANNOUNCE_EVERY).await;
        }
    });
}
