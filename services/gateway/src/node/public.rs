//! Guest reads (ADR 0052): signed-out people open project pages, as on web. The
//! archivist answers a short list of read-only calls on the directory and on the public
//! spaces in its commons cell (ADR 0065). Chats (the conversation DNA) and anything about devices are never served.

use anyhow::anyhow;
use serde::Deserialize;

use super::archivist::provisioned;
use super::read_cache::{cacheable, Hit};
use super::Node;
use archive::{space_of_seed, Scoped};

/// Read-only calls a guest may make, by zome. Every one is public to any member of the
/// network anyway: listings, profiles, standing, follows and feedback in the directory; a project's page,
/// proposals, plans, values, links and chat in its own network.
const DIRECTORY: &[(&str, &[&str])] = &[
    (
        "identity",
        &[
            "get_profile",
            "get_standing",
            "get_people",
            "get_bot_review",
            "get_listing",
            "find_listing",
            "follow_view",
            "privacy_of",
            "list_feedback",
            "get_feedback",
            // A channel's or community's picture and cover (ADR 0109).
            "scope_image",
            // A profile's cover and comments (ADR 0107): comments in unlisted (private) spaces
            // are dropped by the reader, which needs `get_listing` for each one.
            "get_cover",
            "comments_of",
            // The Platform's moderator board and its weekly active count (ADR 0095).
            "get_board",
            // What moderators removed and why, for anyone; never the content (ADR 0184).
            "takedowns",
        ],
    ),
    // The commons page (ADR 0136, 0156): holding bodies are public records.
    ("holding", &["list_holding", "get_holding"]),
];
const PROJECT: &[(&str, &[&str])] = &[
    ("project", &["get_project"]),
    (
        "governance",
        &[
            "list_proposals",
            "list_plans",
            "list_values",
            "link_sides",
            "list_links",
            // A software space's repository and pull requests: #platform's Source code link
            // and the Network software's page (ADR 0126).
            "software",
            // Votes on requests and funds, and on what was made (ADR 0136, 0141): without them the
            // History tab told a guest that nothing had been decided.
            "asset_decisions",
            "batch_decisions",
        ],
    ),
    ("activities", &["list_activities"]),
    // An asset management project's inventory, funds and requests, and a fund's payments:
    // public by design (ADR 0136), read by the commons page and the Assets tab (ADR 0156).
    (
        "assets",
        &["inventory", "funds", "fund_payments", "requests"],
    ),
    (
        "discussion",
        &[
            "list_messages",
            // Further back in the same chat (ADR 0171).
            "older_messages",
            "get_chunk",
            // Photos and the newest words of posts, threads and requests, and a comment's
            // photos (ADR 0101, 0151): read from the same public chat as `list_messages`.
            "post_media",
            "post_version",
            "message_photos",
            "message_votes",
            "moderation",
            "message_moderation",
        ],
    ),
];

/// Calls not about one space (file parts are found by their own hash).
const UNSCOPED: &[&str] = &["get_chunk"];

/// One guest call: `seed` names the project (none means the directory).
#[derive(Debug, Deserialize)]
pub struct PublicRead {
    pub seed: Option<String>,
    pub zome: String,
    #[serde(rename = "fn")]
    pub func: String,
    /// The call's msgpack payload, as `@holochain/client` would send it.
    #[serde(default)]
    pub payload: Vec<u8>,
}

/// Why a guest read was refused (the route turns these into 403 / 404).
#[derive(Debug)]
pub enum Refused {
    NotAllowed,
    NotHere,
}

impl Node {
    /// Answer a guest's read as the archivist; the result is msgpack, like a zome call's.
    /// The commons' reads come from a short cache (ADR 0157).
    pub async fn public_read(&self, read: PublicRead) -> anyhow::Result<Result<Vec<u8>, Refused>> {
        let space = read.seed.as_deref().and_then(space_of_seed);
        if space.is_some_and(|s| self.erasing.removed(&s)) && !left_of_removed(&read.func) {
            return Ok(Err(Refused::NotHere));
        }
        if !cacheable(&read.zome) {
            return Box::pin(self.read_now(&read)).await;
        }
        let key = format!(
            "{}|{}|{}|{}",
            read.seed.as_deref().unwrap_or(""),
            read.zome,
            read.func,
            hex(&read.payload)
        );
        match self.read_cache.get(&key) {
            Hit::Fresh(bytes) => Ok(Ok(bytes)),
            Hit::Stale { bytes, refresh } => {
                if refresh {
                    let node = self.clone();
                    tokio::spawn(async move {
                        match Box::pin(node.read_now(&read)).await {
                            Ok(Ok(fresh)) => node.read_cache.put(key, fresh),
                            _ => node.read_cache.release(&key),
                        }
                    });
                }
                Ok(Ok(bytes))
            }
            Hit::Miss => {
                let out = Box::pin(self.read_now(&read)).await?;
                if let Ok(bytes) = &out {
                    self.read_cache.put(key, bytes.clone());
                }
                Ok(out)
            }
        }
    }

    async fn read_now(&self, read: &PublicRead) -> anyhow::Result<Result<Vec<u8>, Refused>> {
        let table = if read.seed.is_some() {
            PROJECT
        } else {
            DIRECTORY
        };
        if !allowed(table, &read.zome, &read.func) {
            return Ok(Err(Refused::NotAllowed));
        }
        let id = format!("archivist-{}", self.happ_version);
        let Some(app) = self.find_app(&id).await? else {
            return Ok(Err(Refused::NotHere));
        };
        let space = match &read.seed {
            None => None,
            // Private spaces are never served; only listed public ones.
            Some(seed) => match space_of_seed(seed) {
                Some(space) => Some(space),
                None => return Ok(Err(Refused::NotHere)),
            },
        };
        let payload: rmpv::Value = if read.payload.is_empty() {
            rmpv::Value::Nil
        } else {
            rmpv::decode::read_value(&mut read.payload.as_slice())
                .map_err(|e| anyhow!("payload: {e}"))?
        };
        let agent = app.agent_pub_key.clone();
        let out: rmpv::Value = match space {
            None => {
                let directory = provisioned(&app, "directory")?;
                self.call(&agent, directory, &read.zome, &read.func, payload)
                    .await?
            }
            Some(space) => {
                let commons = provisioned(&app, "project")?;
                if UNSCOPED.contains(&read.func.as_str()) {
                    self.call(&agent, commons, &read.zome, &read.func, payload)
                        .await?
                } else {
                    let input = Scoped {
                        space,
                        input: payload,
                    };
                    self.call(&agent, commons, &read.zome, &read.func, input)
                        .await?
                }
            }
        };
        let mut bytes = Vec::new();
        rmpv::encode::write_value(&mut bytes, &out).map_err(|e| anyhow!("result: {e}"))?;
        Ok(Ok(bytes))
    }
}

/// The reads that say what is left of a removed space: that it was, by whom and why (ADR 0184).
fn left_of_removed(func: &str) -> bool {
    matches!(func, "get_project" | "moderation")
}

/// A payload as hex, for the cache key.
fn hex(bytes: &[u8]) -> String {
    use std::fmt::Write;
    bytes.iter().fold(String::new(), |mut out, b| {
        let _ = write!(out, "{b:02x}");
        out
    })
}

fn allowed(table: &[(&str, &[&str])], zome: &str, func: &str) -> bool {
    table
        .iter()
        .any(|(z, fns)| *z == zome && fns.contains(&func))
}

#[cfg(test)]
mod tests {
    use super::{allowed, DIRECTORY, PROJECT};

    #[test]
    fn only_listed_reads() {
        assert!(allowed(PROJECT, "project", "get_project"));
        assert!(allowed(PROJECT, "discussion", "list_messages"));
        assert!(allowed(PROJECT, "discussion", "older_messages"));
        assert!(allowed(PROJECT, "discussion", "post_media"));
        assert!(allowed(PROJECT, "discussion", "message_photos"));
        assert!(!allowed(PROJECT, "discussion", "edit_post"));
        assert!(allowed(PROJECT, "activities", "list_activities"));
        assert!(!allowed(PROJECT, "activities", "take_role"));
        assert!(allowed(DIRECTORY, "identity", "get_profile"));
        assert!(allowed(DIRECTORY, "identity", "get_people"));
        assert!(allowed(DIRECTORY, "identity", "comments_of"));
        assert!(allowed(DIRECTORY, "identity", "get_board"));
        assert!(allowed(DIRECTORY, "identity", "privacy_of"));
        assert!(allowed(DIRECTORY, "identity", "takedowns"));
        assert!(!allowed(DIRECTORY, "identity", "urgent_reports"));
        assert!(!allowed(PROJECT, "discussion", "remove_item"));
        assert!(!allowed(PROJECT, "discussion", "behind_removed"));
        assert!(!allowed(DIRECTORY, "identity", "set_privacy"));
        assert!(!allowed(PROJECT, "project", "join"));
        assert!(!allowed(PROJECT, "identity", "get_profile"));
        assert!(!allowed(DIRECTORY, "messages", "list_messages"));
        assert!(allowed(DIRECTORY, "holding", "list_holding"));
        assert!(!allowed(DIRECTORY, "holding", "open_payment_key"));
        assert!(allowed(PROJECT, "assets", "funds"));
        assert!(allowed(PROJECT, "governance", "asset_decisions"));
        assert!(allowed(PROJECT, "governance", "batch_decisions"));
        assert!(!allowed(PROJECT, "governance", "vote"));
        assert!(!allowed(PROJECT, "assets", "my_loans"));
        assert!(!allowed(PROJECT, "assets", "record_payment"));
    }
}
