//! Social Production patch (ADR 0216): what an op needs and isn't here is looked for beside the
//! workflow. Upstream the workflow itself asks the network for it, up to a minute for each op and
//! again in every round, and meanwhile nobody's news is judged. What is missing may never come:
//! the record of a delete passes sys validation without what it deletes, and its author may have
//! closed the app before sending that.

use super::*;
use std::sync::atomic::AtomicBool;

/// How long until ops that wait are looked at again, and until the network is asked again.
const AGAIN: Duration = Duration::from_secs(3);
const ASK_AGAIN: Duration = Duration::from_secs(10);
/// So many things are looked for at a time.
const AT_A_TIME: usize = 20;

#[derive(Default)]
pub(super) struct Beside {
    looking_for: Mutex<HashSet<AnyDhtHash>>,
    again: AtomicBool,
}

/// What `op` can't be judged without and isn't here: what it deletes, or an update's new entry.
pub(super) async fn missing_for(
    op: &ChainOp,
    here: &CascadeImpl,
) -> AppValidationResult<Option<AnyDhtHash>> {
    // An activity op is judged by itself.
    if matches!(op, ChainOp::AgentActivity(_)) {
        return Ok(None);
    }
    let options = NetworkRequestOptions::default;
    let missing = match &op.signed_action().data().data {
        ActionData::Delete(DeleteData {
            deletes_address: of,
            ..
        })
        | ActionData::DeleteLink(DeleteLinkData {
            link_add_address: of,
            ..
        }) => {
            let found = here.retrieve_action(of.clone(), options()).await?;
            found.is_none().then(|| of.clone().into())
        }
        ActionData::Update(update) => {
            let left_out = matches!(
                op,
                ChainOp::UpdateEntry(_, OpEntry::Hidden | OpEntry::ActionOnly)
                    | ChainOp::UpdateRecord(_, OpEntry::Hidden | OpEntry::ActionOnly)
            );
            if !left_out || *update.entry_type.visibility() != EntryVisibility::Public {
                return Ok(None);
            }
            let found = here
                .retrieve_entry(update.entry_hash.clone(), options())
                .await?;
            found.is_none().then(|| update.entry_hash.clone().into())
        }
        _ => None,
    };
    Ok(missing)
}

impl AppValidationWorkspace {
    /// Ask the network for `hash`, unless that is being done; run the workflow when it came.
    pub(super) fn look_for(
        self: &Arc<Self>,
        hash: AnyDhtHash,
        network: DynHolochainP2pDna,
        trigger_self: TriggerSender,
    ) {
        {
            let mut looking = self.beside.looking_for.lock();
            if looking.len() >= AT_A_TIME || !looking.insert(hash.clone()) {
                return;
            }
        }
        let cascade = self.full_cascade(network);
        let workspace = Arc::downgrade(self);
        tokio::spawn(async move {
            let asked = cascade.fetch_record(hash.clone(), NetworkRequestOptions::default());
            match asked.await {
                Ok(()) => trigger_self.trigger(&"app_validation_workflow"),
                Err(e) => debug!("could not ask for {hash:?}: {e}"),
            }
            // The network may be closed before it is time to ask again.
            drop(cascade);
            tokio::time::sleep(ASK_AGAIN).await;
            if let Some(workspace) = workspace.upgrade() {
                workspace.beside.looking_for.lock().remove(&hash);
            }
        });
    }

    /// Run the workflow again in a while, for ops that wait.
    pub(super) fn look_again(self: &Arc<Self>, trigger_self: TriggerSender) {
        if self.beside.again.swap(true, Ordering::SeqCst) {
            return;
        }
        let workspace = Arc::downgrade(self);
        tokio::spawn(async move {
            tokio::time::sleep(AGAIN).await;
            if let Some(workspace) = workspace.upgrade() {
                workspace.beside.again.store(false, Ordering::SeqCst);
                trigger_self.trigger(&"app_validation_workflow");
            }
        });
    }
}
