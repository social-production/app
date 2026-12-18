//! iPhone pushes through `APNs`. A call is a `VoIP` push, so iOS rings the full call screen
//! (`CallKit`); anything else is an alert the app's notification extension opens and rewords.
use std::sync::Mutex;
use std::time::Duration;

use anyhow::anyhow;
use ring::signature::EcdsaKeyPair;
use serde::Deserialize;

use super::{jwt, Wake};

/// The app's APNs signing key (`.p8`), its id, the team's id and the app's bundle id.
#[derive(Clone, Debug, Deserialize)]
pub struct ApnsKey {
    pub key_pem: String,
    pub key_id: String,
    pub team_id: String,
    pub topic: String,
    /// Development builds push through Apple's sandbox.
    #[serde(default)]
    pub sandbox: bool,
}

pub(super) struct Apns {
    key: ApnsKey,
    signer: Option<EcdsaKeyPair>,
    /// The provider token and when it was made; Apple wants it renewed within the hour.
    token: Mutex<Option<(String, u64)>>,
}

impl Apns {
    pub(super) fn new(key: ApnsKey) -> Apns {
        let signer = jwt::es256_key(&key.key_pem)
            .inspect_err(|e| tracing::warn!(error = %e, "APNs key"))
            .ok();
        Apns {
            key,
            signer,
            token: Mutex::new(None),
        }
    }

    fn provider_token(&self, now: u64) -> anyhow::Result<String> {
        let mut cached = self.token.lock().map_err(|_| anyhow!("lock"))?;
        if let Some((token, made)) = cached.as_ref() {
            if now < made + 45 * 60 {
                return Ok(token.clone());
            }
        }
        let signer = self.signer.as_ref().ok_or_else(|| anyhow!("no APNs key"))?;
        let claims = serde_json::json!({ "iss": self.key.team_id, "iat": now });
        let token = jwt::es256(signer, &self.key.key_id, &claims)?;
        *cached = Some((token.clone(), now));
        Ok(token)
    }

    /// Send one wake-up; `false` when the device token is no longer valid.
    pub(super) async fn send(
        &self,
        http: &reqwest::Client,
        token: &str,
        wake: &Wake,
        now: u64,
    ) -> anyhow::Result<bool> {
        let host = if self.key.sandbox {
            "api.sandbox.push.apple.com"
        } else {
            "api.push.apple.com"
        };
        let (kind, topic, expires) = if wake.call {
            ("voip", format!("{}.voip", self.key.topic), now + 30)
        } else {
            ("alert", self.key.topic.clone(), now + 24 * 3600)
        };
        let response = http
            .post(format!("https://{host}/3/device/{token}"))
            .timeout(Duration::from_secs(15))
            .header(
                "authorization",
                format!("bearer {}", self.provider_token(now)?),
            )
            .header("apns-push-type", kind)
            .header("apns-topic", topic)
            .header("apns-priority", "10")
            .header("apns-expiration", expires.to_string())
            .header("apns-collapse-id", &wake.id)
            .body(payload(wake).to_string())
            .send()
            .await?;
        let status = response.status().as_u16();
        let text = response.text().await.unwrap_or_default();
        match status {
            200..=299 => Ok(true),
            410 => Ok(false),
            400 if text.contains("BadDeviceToken") => Ok(false),
            _ => Err(anyhow!(
                "APNs answered {status}: {}",
                text.chars().take(200).collect::<String>()
            )),
        }
    }
}

/// The alert says only that something is new; the app's extension opens the sealed notice and
/// shows who and what (ADR 0150). The text never passes through Apple readable.
pub(super) fn payload(wake: &Wake) -> serde_json::Value {
    let aps = if wake.call {
        serde_json::json!({})
    } else {
        serde_json::json!({
            "alert": { "title": "Social Production", "body": "Something new" },
            "mutable-content": 1,
            "sound": "default",
        })
    };
    serde_json::json!({ "aps": aps, "sp": wake })
}
