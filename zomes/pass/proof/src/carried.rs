//! Finding a person's records on other people's chains.

use hdi::prelude::*;

/// Records of a person's that others moved to this network before they came back (ADR 0188). They
/// are on whoever carried them's chain, so the person's own devices find them through this.
#[hdk_entry_helper]
#[derive(Clone, PartialEq, Eq)]
pub struct Carried {
    pub records: Vec<CarriedRecord>,
}

/// Enough to know whether a question about someone's own chain is about this one.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct CarriedRecord {
    pub hash: ActionHash,
    pub kind: ActionType,
    pub entry_type: Option<EntryType>,
}

/// Most records one `Carried` lists.
pub const CARRIED_MAX: usize = 500;
