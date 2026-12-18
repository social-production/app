//! Sending one wake-up to one device, by its platform.
use std::time::Duration;

use anyhow::anyhow;

use super::{Registration, Relay, Wake};
use crate::{encrypt, Subscription};

/// `Ok(false)`: the device's token or subscription is gone, so the relay forgets it.
pub(super) async fn one(
    relay: &Relay,
    reg: &Registration,
    wake: &Wake,
    now: u64,
) -> anyhow::Result<bool> {
    match reg.platform.as_str() {
        "android" => {
            let fcm = relay
                .fcm
                .as_ref()
                .ok_or_else(|| anyhow!("this relay has no FCM key"))?;
            fcm.send(&relay.http, &reg.token, wake, now).await
        }
        "ios" => {
            let apns = relay
                .apns
                .as_ref()
                .ok_or_else(|| anyhow!("this relay has no APNs key"))?;
            apns.send(&relay.http, &reg.token, wake, now).await
        }
        "web" | "unifiedpush" => web(relay, &reg.token, wake, now).await,
        other => Err(anyhow!("unknown platform {other}")),
    }
}

/// A browser or a `UnifiedPush` distributor: a Web Push, encrypted to the subscription (RFC 8291)
/// and signed with the relay's VAPID key. Its body is the wake-up, still sealed inside.
async fn web(relay: &Relay, token: &str, wake: &Wake, now: u64) -> anyhow::Result<bool> {
    let subscription: Subscription = serde_json::from_str(token)?;
    let body = encrypt(
        &subscription.keys,
        &serde_json::to_vec(&serde_json::json!({ "relay": wake }))?,
    )?;
    let response = relay
        .http
        .post(&subscription.endpoint)
        .timeout(Duration::from_secs(15))
        .header(
            "Authorization",
            relay.vapid.authorization(&subscription.endpoint, now)?,
        )
        .header("Content-Encoding", "aes128gcm")
        .header("Content-Type", "application/octet-stream")
        .header("TTL", if wake.call { "30" } else { "86400" })
        .header("Urgency", "high")
        .header("Topic", &wake.id)
        .body(body)
        .send()
        .await?;
    match response.status().as_u16() {
        200..=299 => Ok(true),
        404 | 410 => Ok(false),
        status => Err(anyhow!("push service answered {status}")),
    }
}
