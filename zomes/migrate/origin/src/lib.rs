//! Readers' side of ADR 0131 and 0146. A record moved to a new network, by its author or by
//! someone carrying it for them, is written again "now" and possibly by someone else; what
//! people should see is who first wrote it and when. Coordinators call these instead of
//! reading `author`/`timestamp` straight off an action or a link.
//!
//! Each check reads the action before the record (where a proof would be), so reads of
//! records nobody moved cost one extra local lookup. If that lookup fails the record is shown
//! as it is, never hidden.

use hdk::prelude::*;
use migrate_proof::Origin;

/// `get_links`, with each link's author and time its original's.
pub fn get_links(query: LinkQuery, strategy: GetStrategy) -> ExternResult<Vec<Link>> {
    let mut links = hdk::prelude::get_links(query, strategy)?;
    for link in &mut links {
        if let Some(origin) = link_origin(link) {
            link.author = origin.author;
            link.timestamp = origin.time;
        }
    }
    Ok(links)
}

/// A link's original author and time, when it is a moved or carried copy.
fn link_origin(link: &Link) -> Option<Origin> {
    let signed = must_get_action(link.create_link_hash.clone()).ok()?;
    let origin = migrate_proof::action_origin(signed.action()).ok()?;
    (origin.author != link.author || origin.time != link.timestamp).then_some(origin)
}

/// Who first wrote `record` (its author's, unless someone carried it for them).
#[must_use]
pub fn author(record: &Record) -> AgentPubKey {
    origin(record).author
}

/// When `record` was first written.
#[must_use]
pub fn time(record: &Record) -> Timestamp {
    origin(record).time
}

/// Who first wrote `record`, and when.
#[must_use]
pub fn origin(record: &Record) -> Origin {
    migrate_proof::record_origin(record).unwrap_or_else(|_| Origin {
        author: record.action().author().clone(),
        time: record.action().timestamp(),
    })
}

/// A fetched link or delete action's original author and time (`get_links_details` and the
/// like hand these back without their records).
#[must_use]
pub fn action(action: &Action) -> Origin {
    migrate_proof::action_origin(action).unwrap_or_else(|_| Origin {
        author: action.author().clone(),
        time: action.timestamp(),
    })
}
