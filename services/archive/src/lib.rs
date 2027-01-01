//! The feed index any node holding the commons can build (SEEDLESS phase B, ADR 0031): the
//! archivist's round over every listed space, the people index, and the queries the seed
//! node's `/index/*`, `/map` and `/region` routes answer. The gateway and the desktop
//! app (ADR 0123) both run it, so the feed no longer needs the seed node.

use std::fmt::Debug;
use std::future::Future;

use holochain_types::prelude::CellId;
use serde::de::DeserializeOwned;
use serde::Serialize;

pub mod api;
mod behind;
mod cards;
mod carry;
mod event_time;
mod funds;
mod held;
mod importing;
mod index;
mod introducing;
mod joining;
pub mod kept;
pub mod links;
mod markers;
pub mod migrate;
pub mod network;
mod next;
mod people;
mod posts;
mod region;
pub mod relay;
mod round;
mod spaces;

pub use behind::{left_behind, Left};
pub use carry::{carry_cell, everyone, members_only};
pub use event_time::utc_micros;
pub use funds::FundCard;
pub use held::network_bytes;
pub use importing::{Moving, Unmoved};
pub use index::{ProjectCard, ProjectIndex, Who};
pub use introducing::{closed, introduce, taken_away};
pub use joining::{can_move, deleted_chats, invite_again, joined_with, rejoins_with};
pub use markers::{Marker, MarkerQuery};
pub use migrate::{migrate_cell, CellReport};
pub use network::{network_round, NetworkIndex, NetworkSummary};
pub use people::{newcomers_round, people_round, PeopleIndex, PersonCard};
pub use region::{RegionItem, RegionQuery};
pub use round::{archive_round, Cells};
pub use spaces::{space_of_seed, Scoped};

/// Zome calls as the archivist's own agent: the gateway's embedded conductor now, the
/// desktop's conductor next.
pub trait Calls: Sync {
    fn call<I, O>(
        &self,
        cell: &CellId,
        zome: &str,
        func: &str,
        payload: I,
    ) -> impl Future<Output = anyhow::Result<O>> + Send
    where
        I: Serialize + Debug + Send,
        O: DeserializeOwned + Debug + Send;
}
