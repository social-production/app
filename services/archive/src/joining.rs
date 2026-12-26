//! What a device joined a network with (ADR 0175): its pass and, in a chat, its person's
//! admission. The device joins the network after a reset with the same, or it would be somebody
//! else there: a key without a pass is its own person.

use holochain_types::prelude::*;

use crate::migrate::{Export, ExportPage};
use crate::Calls;

/// Every chain starts with its DNA, this proof and its key.
const START: u32 = 3;

/// The membrane proof at the start of `cell`'s own chain (`None`: it joined without one).
pub async fn joined_with(
    calls: &impl Calls,
    cell: &CellId,
) -> anyhow::Result<Option<MembraneProof>> {
    let page = ExportPage {
        from: 0,
        limit: START,
    };
    let start: Export = calls.call(cell, "migrate", "export_own", page).await?;
    start
        .records
        .iter()
        .find_map(|r| match &r.action().data {
            ActionData::AgentValidationPkg(start) => Some(start.membrane_proof.clone()),
            _ => None,
        })
        .ok_or_else(|| anyhow::anyhow!("a chain without a start"))
}

/// Whether `proof` only counts in the network it was made for. A chat's admission names the pass
/// of the device that signed it and, from a manager, their grant (`messages_integrity::Admission`).
/// Those are other records after a reset, and members who can't find them can't let anyone in.
#[must_use]
pub fn names_old_records(proof: &MembraneProof) -> bool {
    let admission = match pass_proof::joining(Some(proof)) {
        Some(joining) => joining.admission,
        None => Some(proof.bytes().clone()),
    };
    admission.is_some_and(|a| !sp_migrate::references(&a).is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;
    use pass_proof::{Joining, Pass, Step};

    /// The messages zome's `Admission`, as it is encoded.
    #[derive(serde::Serialize, Debug)]
    struct Admission {
        inviter: AgentPubKey,
        by: Option<ActionHash>,
        signature: Signature,
        device: Option<(AgentPubKey, ActionHash)>,
    }

    fn key(n: u8) -> AgentPubKey {
        AgentPubKey::from_raw_32(vec![n; 32])
    }

    fn admission(by: Option<ActionHash>, device: Option<(AgentPubKey, ActionHash)>) -> Vec<u8> {
        let admission = Admission {
            inviter: key(1),
            by,
            signature: Signature([7; 64]),
            device,
        };
        ExternIO::encode(admission).expect("encode").0
    }

    fn joining(admission: Option<Vec<u8>>) -> MembraneProof {
        let joining = Joining {
            sp_joining: 1,
            pass: Some(Pass {
                person: key(2),
                steps: vec![Step {
                    device: key(3),
                    signature: Signature([8; 64]),
                }],
            }),
            admission,
            letterbox: None,
        };
        std::sync::Arc::new(joining.try_into().expect("encode"))
    }

    #[test]
    fn an_admission_a_device_signed_only_counts_in_its_own_chat() {
        let there = ActionHash::from_raw_32(vec![9; 32]);
        assert!(!names_old_records(&joining(None)));
        assert!(!names_old_records(&joining(Some(admission(None, None)))));
        let by_device = admission(None, Some((key(4), there.clone())));
        assert!(names_old_records(&joining(Some(by_device.clone()))));
        let by_manager = admission(Some(there), None);
        assert!(names_old_records(&joining(Some(by_manager))));
        // From before devices had passes: the admission is the whole proof.
        let bare = std::sync::Arc::new(SerializedBytes::from(UnsafeBytes::from(by_device)));
        assert!(names_old_records(&bare));
    }
}
