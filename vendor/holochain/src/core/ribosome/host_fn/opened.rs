//! Social Production patch (ADR 0183): what the person's own app read, told to the conductor. On a
//! phone that keeps a copy for others this is what stays when the copy goes. What the node reads
//! while it checks other people's data doesn't count, and neither does what it serves to them.

use crate::core::ribosome::{CallContext, HostContext};
use holo_hash::{ActionHash, EntryHash};
use holochain_types::prelude::*;

/// Hashes as the database has them.
#[derive(Default)]
pub(super) struct Opened(Vec<Vec<u8>>);

impl Opened {
    pub(super) fn action(&mut self, hash: &ActionHash) {
        self.0.push(hash.get_raw_36().to_vec());
    }

    pub(super) fn entry(&mut self, hash: &EntryHash) {
        self.0.push(hash.get_raw_36().to_vec());
    }

    pub(super) fn record(&mut self, record: &Record) {
        self.action(record.action_address());
    }

    pub(super) fn details(&mut self, details: &Details) {
        let marks = match details {
            Details::Record(found) => {
                self.record(&found.record);
                [&found.deletes, &found.updates].map(Vec::as_slice).concat()
            }
            Details::Entry(found) => [
                &found.actions,
                &found.rejected_actions,
                &found.deletes,
                &found.updates,
            ]
            .map(Vec::as_slice)
            .concat(),
        };
        for action in &marks {
            self.action(action.as_hash());
        }
    }

    /// Only for what the person's app asked for (a zome call).
    pub(super) fn tell(self, call_context: &CallContext) {
        if let HostContext::ZomeCall(access) = &call_context.host_context {
            if !self.0.is_empty() {
                access.call_zome_handle.opened(self.0);
            }
        }
    }
}
