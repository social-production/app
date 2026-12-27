//! A browser account that deactivates (ADR 0088) can never be used again, but the seed still
//! holds its keys, its private chats and its sign-in records. ADR 0133 (owner, 2 Dec): once a
//! grace period has passed the seed forgets them. The account's public work stays on the
//! network, as the Leave page says. Lair keeps the key itself (it never deletes an entry),
//! but with the app and every sign-in record gone nothing can use it.

use std::path::Path;

use archive::Calls;
use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::{AdminRequest, AdminResponse};
use holochain::prelude::{AgentPubKey, Timestamp};

use super::archivist::{provisioned, AsArchivist};
use super::Node;

/// How long after deactivating the seed keeps a browser account's data (the Leave page says
/// so: `ui/src/lib/components/account/LeaveSummary.svelte`).
pub const GRACE_DAYS: i64 = 30;
const GRACE_US: i64 = GRACE_DAYS * 24 * 3600 * 1_000_000;

impl Node {
    /// Hosted accounts of this hApp version that deactivated more than `GRACE_DAYS` ago.
    pub async fn past_grace(&self, happ: &Path) -> anyhow::Result<Vec<AgentPubKey>> {
        let hosted = self.hosted_agents().await?;
        let now = Timestamp::now().as_micros();
        let closed = Box::pin(self.closed_accounts(happ, hosted)).await?;
        Ok(closed
            .into_iter()
            .filter(|(_, since)| now - since.as_micros() > GRACE_US)
            .map(|(agent, _)| agent)
            .collect())
    }

    /// Those of `people` who closed their account, and when.
    pub async fn closed_accounts(
        &self,
        happ: &Path,
        people: Vec<AgentPubKey>,
    ) -> anyhow::Result<Vec<(AgentPubKey, Timestamp)>> {
        let app = self.archivist_app(happ).await?;
        let directory = provisioned(&app, "directory")?;
        let calls = AsArchivist {
            node: self,
            agent: app.agent_pub_key.clone(),
        };
        let mut out = Vec::new();
        for agent in people {
            let since: Option<Timestamp> = calls
                .call(&directory, "identity", "deactivated_since", agent.clone())
                .await?;
            out.extend(since.map(|t| (agent, t)));
        }
        Ok(out)
    }

    /// The agents of this version's hosted `person-<agent>-<version>` apps.
    async fn hosted_agents(&self) -> anyhow::Result<Vec<AgentPubKey>> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(Vec::new());
        };
        let suffix = format!("-{}", self.happ_version);
        Ok(apps
            .iter()
            .filter_map(|a| {
                let middle = a.installed_app_id.strip_prefix("person-")?;
                AgentPubKeyB64::from_b64_str(middle.strip_suffix(&suffix)?).ok()
            })
            .map(AgentPubKey::from)
            .collect())
    }
}
