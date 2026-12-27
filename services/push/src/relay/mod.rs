//! A push relay (ADR 0150). Approved always-on nodes (the seed, and desktops the group voted
//! for) hold the app's push keys and wake people's closed apps and sleeping browser accounts.
//!
//! Two things reach a relay's host as signals from its directory cell:
//! - a **registration**: a person's device gives its push token (FCM, APNs, a Web Push
//!   subscription, or a `UnifiedPush` endpoint). It comes from the person's own app, so the
//!   relay knows whose device it is. Tokens stay in the relay's database, never on the network.
//! - a **drop**: a sender's app passes on a notice for one of the relay's people, already sealed
//!   to each of their devices. The relay can't read or change it; it only forwards each sealed
//!   copy to that device's push service, and the device opens it with the sender's key.
mod apns;
mod deliver;
mod devices;
mod fcm;
mod jwt;

pub use apns::ApnsKey;
pub use fcm::FcmAccount;

use serde::{Deserialize, Serialize};
use sqlx::sqlite::SqlitePool;

use crate::{b64, store, Vapid};

/// A device's push registration, as its app sends it.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Registration {
    pub device: String,
    /// "android" (FCM), "ios" (APNs), "web" or "unifiedpush" (Web Push).
    pub platform: String,
    /// The FCM or APNs token, or the Web Push subscription as JSON.
    pub token: String,
}

/// One device's sealed copy of a notice.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Sealed {
    pub device: String,
    #[serde(with = "serde_bytes")]
    pub nonce: Vec<u8>,
    #[serde(with = "serde_bytes")]
    pub data: Vec<u8>,
}

/// A notice for one person, sealed per device.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Drop {
    #[serde(with = "serde_bytes")]
    pub to: Vec<u8>,
    pub id: String,
    pub call: bool,
    pub items: Vec<Sealed>,
}

/// What a relay's directory cell signals to its host.
#[derive(Debug, Deserialize)]
#[serde(untagged)]
pub enum Heard {
    Registered {
        relay_register: Registered,
    },
    Dropped {
        relay_drop: Drop,
        #[serde(with = "serde_bytes")]
        from: Vec<u8>,
    },
}

#[derive(Debug, Deserialize)]
pub struct Registered {
    #[serde(with = "serde_bytes")]
    pub person: Vec<u8>,
    pub device: String,
    /// `None`: the device unregistered.
    pub registration: Option<Registration>,
}

/// What a device's push carries: the sender's key and the sealed notice, which only the
/// device can open. The same for every platform.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct Wake {
    pub from: String,
    pub id: String,
    pub call: bool,
    pub nonce: String,
    pub data: String,
}

/// The relay: its database, the Web Push key, and the FCM and APNs keys when this node was
/// given them (a relay without them still wakes browsers and `UnifiedPush` phones).
#[allow(missing_debug_implementations)]
pub struct Relay {
    pool: SqlitePool,
    vapid: Vapid,
    http: reqwest::Client,
    fcm: Option<fcm::Fcm>,
    apns: Option<apns::Apns>,
}

impl Relay {
    pub async fn open(
        pool: SqlitePool,
        contact: &str,
        fcm: Option<FcmAccount>,
        apns: Option<ApnsKey>,
    ) -> anyhow::Result<Relay> {
        store::migrate(&pool).await?;
        devices::migrate(&pool).await?;
        let vapid = store::vapid(&pool, contact).await?;
        Ok(Relay {
            pool,
            vapid,
            http: reqwest::Client::new(),
            fcm: fcm.map(fcm::Fcm::new),
            apns: apns.map(apns::Apns::new),
        })
    }

    /// Which platforms this relay can wake.
    #[must_use]
    pub fn platforms(&self) -> Vec<&'static str> {
        let mut all = vec!["web", "unifiedpush"];
        if self.fcm.is_some() {
            all.push("android");
        }
        if self.apns.is_some() {
            all.push("ios");
        }
        all
    }

    /// Act on one signal: save or forget a registration, or forward a drop. Returns how many
    /// pushes went out.
    pub async fn hear(&self, heard: Heard, now_secs: u64) -> anyhow::Result<usize> {
        match heard {
            Heard::Registered { relay_register: r } => {
                let person = b64(&r.person);
                match r.registration {
                    Some(reg) if reg.device == r.device => {
                        devices::save(&self.pool, &person, &reg, now_secs).await?;
                    }
                    Some(_) => anyhow::bail!("a registration names one device"),
                    None => devices::forget(&self.pool, &person, &r.device).await?,
                }
                Ok(0)
            }
            Heard::Dropped { relay_drop, from } => {
                Box::pin(self.forward(&relay_drop, &from, now_secs)).await
            }
        }
    }

    /// Everyone (base64 keys) with a device this relay can wake.
    pub async fn people(&self) -> anyhow::Result<Vec<String>> {
        devices::people(&self.pool).await
    }

    /// Forget every device of a person whose account is closed: how many there were.
    pub async fn forget_person(&self, person: &str) -> anyhow::Result<u64> {
        devices::forget_all(&self.pool, person).await
    }

    async fn forward(&self, drop: &Drop, from: &[u8], now_secs: u64) -> anyhow::Result<usize> {
        let person = b64(&drop.to);
        let mut sent = 0;
        for item in &drop.items {
            let Some(reg) = devices::find(&self.pool, &person, &item.device).await? else {
                continue;
            };
            let wake = Wake {
                from: b64(from),
                id: drop.id.clone(),
                call: drop.call,
                nonce: b64(&item.nonce),
                data: b64(&item.data),
            };
            match deliver::one(self, &reg, &wake, now_secs).await {
                Ok(true) => sent += 1,
                Ok(false) => devices::forget(&self.pool, &person, &item.device).await?,
                Err(e) => tracing::warn!(platform = %reg.platform, error = %e, "relay push"),
            }
        }
        Ok(sent)
    }
}

#[cfg(test)]
mod tests;
