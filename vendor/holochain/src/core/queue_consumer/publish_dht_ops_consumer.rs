//! The workflow and queue consumer for sys validation

use super::*;
use crate::core::workflow::publish_dht_ops_workflow::publish_dht_ops_workflow;
use holochain_state::dht_store::DhtStore;

/// Spawn the QueueConsumer for Publish workflow
#[cfg_attr(
    feature = "instrument",
    tracing::instrument(skip(dht_store, conductor, network))
)]
pub fn spawn_publish_dht_ops_consumer(
    cell_id: CellId,
    dht_store: DhtStore,
    conductor: ConductorHandle,
    network: DynHolochainP2pDna,
) -> TriggerSender {
    // Create a trigger with an exponential back off starting at 1 minute
    // and maxing out at 5 minutes.
    // The back off is reset any time the trigger is called (when new data is committed)
    let (tx, rx) = {
        #[cfg(feature = "test_utils")]
        {
            let interval = conductor
                .get_config()
                .conductor_tuning_params()
                .publish_trigger_interval;
            let override_interval = interval
                .map(|i| i..i)
                .unwrap_or_else(|| Duration::from_secs(60)..Duration::from_secs(60 * 5));
            TriggerSender::new_with_loop(override_interval, true)
        }
        #[cfg(not(feature = "test_utils"))]
        {
            TriggerSender::new_with_loop(Duration::from_secs(60)..Duration::from_secs(60 * 5), true)
        }
    };
    let sender = tx.clone();
    // Social Production patch (ADR 0182): what was written just before the app was closed may
    // have been announced but never fetched, so the first round after a start skips nothing.
    let first = Arc::new(std::sync::atomic::AtomicBool::new(true));
    super::queue_consumer_cell_bound(
        "publish_dht_ops_consumer",
        cell_id.clone(),
        conductor.task_manager(),
        (tx.clone(), rx),
        move || {
            let conductor = conductor.clone();
            let tx = tx.clone();
            let dht_store = dht_store.clone();
            let agent = cell_id.agent_pubkey().clone();
            let network = network.clone();
            let min_publish_interval = conductor
                .get_config()
                .conductor_tuning_params()
                .min_publish_interval();
            let first = first.clone();
            async move {
                #[cfg(feature = "test_utils")]
                if conductor.get_config().network.disable_publish {
                    return Ok(WorkComplete::Complete);
                }

                // Only where publishing is the one way out: a node that keeps everything also shares
                // by comparing with others, and a seed hosts many people.
                let light = conductor.get_config().network.target_arc_factor == 0;
                let interval = if light && first.load(std::sync::atomic::Ordering::SeqCst) {
                    Duration::ZERO
                } else {
                    min_publish_interval
                };
                let done = publish_dht_ops_workflow(dht_store, network, tx, agent, interval).await;
                if matches!(done, Ok(WorkComplete::Complete)) {
                    first.store(false, std::sync::atomic::Ordering::SeqCst);
                }
                match done {
                    Ok(WorkComplete::Incomplete(Some(_))) if !light => Ok(WorkComplete::Complete),
                    done => done,
                }
            }
        },
    );
    sender
}
