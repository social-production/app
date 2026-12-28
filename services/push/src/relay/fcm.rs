//! Android pushes through Firebase Cloud Messaging (HTTP v1). The relay holds a service
//! account of the app's Firebase project (ADR 0150: one per approved relay, so a removed relay's
//! account can be deleted without touching the others).
use std::sync::Mutex;
use std::time::Duration;

use anyhow::anyhow;
use ring::signature::RsaKeyPair;
use serde::Deserialize;

use super::{jwt, Wake};

/// The fields of a Firebase service-account JSON file that a relay needs.
#[derive(Clone, Debug, Deserialize)]
pub struct FcmAccount {
    pub project_id: String,
    pub client_email: String,
    pub private_key: String,
}

pub(super) struct Fcm {
    account: FcmAccount,
    key: Option<RsaKeyPair>,
    /// The OAuth token and when it expires (seconds).
    token: Mutex<Option<(String, u64)>>,
}

#[derive(Deserialize)]
struct Granted {
    access_token: String,
    expires_in: u64,
}

const SCOPE: &str = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL: &str = "https://oauth2.googleapis.com/token";

impl Fcm {
    pub(super) fn new(account: FcmAccount) -> Fcm {
        let key = jwt::rs256_key(&account.private_key)
            .inspect_err(|e| tracing::warn!(error = %e, "FCM key"))
            .ok();
        Fcm {
            account,
            key,
            token: Mutex::new(None),
        }
    }

    async fn access_token(&self, http: &reqwest::Client, now: u64) -> anyhow::Result<String> {
        if let Some((token, until)) = self.token.lock().map_err(|_| anyhow!("lock"))?.clone() {
            if now + 300 < until {
                return Ok(token);
            }
        }
        let key = self.key.as_ref().ok_or_else(|| anyhow!("no FCM key"))?;
        let claims = serde_json::json!({
            "iss": self.account.client_email, "scope": SCOPE, "aud": TOKEN_URL,
            "iat": now, "exp": now + 3600,
        });
        let assertion = jwt::rs256(key, &claims)?;
        let body = format!(
            "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion={assertion}"
        );
        let response = http
            .post(TOKEN_URL)
            .timeout(Duration::from_secs(15))
            .header("Content-Type", "application/x-www-form-urlencoded")
            .body(body)
            .send()
            .await?;
        let granted: Granted = serde_json::from_slice(&response.bytes().await?)?;
        let until = now + granted.expires_in;
        *self.token.lock().map_err(|_| anyhow!("lock"))? =
            Some((granted.access_token.clone(), until));
        Ok(granted.access_token)
    }

    /// Send one wake-up; `false` when the token is no longer registered.
    pub(super) async fn send(
        &self,
        http: &reqwest::Client,
        token: &str,
        wake: &Wake,
        now: u64,
    ) -> anyhow::Result<bool> {
        let access = self.access_token(http, now).await?;
        let url = format!(
            "https://fcm.googleapis.com/v1/projects/{}/messages:send",
            self.account.project_id
        );
        let response = http
            .post(url)
            .timeout(Duration::from_secs(15))
            .bearer_auth(access)
            .header("Content-Type", "application/json")
            .body(message(token, wake).to_string())
            .send()
            .await?;
        let status = response.status().as_u16();
        let text = response.text().await.unwrap_or_default();
        match status {
            200..=299 => Ok(true),
            404 => Ok(false),
            _ if text.contains("UNREGISTERED") => Ok(false),
            _ => Err(anyhow!(
                "FCM answered {status}: {}",
                text.chars().take(200).collect::<String>()
            )),
        }
    }
}

/// A data-only, high-priority message: the app wakes and opens the sealed notice itself.
/// A call lives 30 seconds (a late ring is worse than none); anything else a day.
/// Google keeps some names for itself and refuses the whole message over them: `from`,
/// `message_type`, and any that start with `google.` or `gcm.`. So the sender is `sender`.
pub(super) fn message(token: &str, wake: &Wake) -> serde_json::Value {
    serde_json::json!({ "message": {
        "token": token,
        "data": {
            "sender": wake.from, "id": wake.id, "call": if wake.call { "1" } else { "0" },
            "nonce": wake.nonce, "data": wake.data,
        },
        "android": {
            "priority": "HIGH",
            "ttl": if wake.call { "30s" } else { "86400s" },
            "collapse_key": wake.id,
        },
    }})
}
