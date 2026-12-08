//! A purchaser's desktop asks the holding body's Stripe account which donations were paid
//! (ADR 0140), with the body's read-only restricted key that the holding zome sealed to them.
//! Only the desktop does this: the key never goes to a gateway. The app then records each paid
//! session against the fund its reference names, once (the zome refuses a reference twice).

use serde::{Deserialize, Serialize};

const SESSIONS: &str = "https://api.stripe.com/v1/checkout/sessions";
/// At most this many pages of 100 sessions per check.
const PAGES: usize = 10;

/// A Checkout Session the donor finished paying.
#[derive(Serialize, Debug, PartialEq, Eq)]
pub struct Paid {
    /// Stripe's session id: the payment's reference.
    pub id: String,
    /// In the currency's smallest unit (cents).
    pub amount: u64,
    /// Lower-case ISO code ("aud").
    pub currency: String,
    /// What the Donate link carried: `<fund id>_<code>`.
    pub reference: String,
    /// Unix seconds.
    pub created: i64,
}

#[derive(Deserialize)]
struct Page {
    data: Vec<Session>,
    has_more: bool,
}

#[derive(Deserialize)]
struct Session {
    id: String,
    amount_total: Option<u64>,
    currency: Option<String>,
    client_reference_id: Option<String>,
    payment_status: String,
    created: i64,
}

/// The paid sessions in one page; sessions without our reference aren't ours to record.
fn paid(page: Vec<Session>) -> Vec<Paid> {
    page.into_iter()
        .filter(|s| s.payment_status == "paid")
        .filter_map(|s| {
            Some(Paid {
                amount: s.amount_total?,
                currency: s.currency?,
                reference: s.client_reference_id?,
                id: s.id,
                created: s.created,
            })
        })
        .collect()
}

/// A restricted key only: it can read sessions and can't move money.
fn restricted(key: &str) -> bool {
    key.starts_with("rk_live_") || key.starts_with("rk_test_")
}

fn fetch(key: &str, since: i64) -> Result<Vec<Paid>, String> {
    let client = reqwest::blocking::Client::new();
    let mut out = Vec::new();
    let mut after: Option<String> = None;
    for _ in 0..PAGES {
        let mut query = vec![
            ("limit", "100".to_string()),
            ("status", "complete".to_string()),
            ("created[gte]", since.to_string()),
        ];
        if let Some(a) = &after {
            query.push(("starting_after", a.clone()));
        }
        let response = client
            .get(SESSIONS)
            .bearer_auth(key)
            .query(&query)
            .send()
            .map_err(|e| format!("Stripe can't be reached: {e}"))?;
        if !response.status().is_success() {
            return Err(format!(
                "Stripe refused the key ({}). It needs read access to Checkout Sessions.",
                response.status()
            ));
        }
        let page: Page = response.json().map_err(|e| format!("{e}"))?;
        after = page.data.last().map(|s| s.id.clone());
        let more = page.has_more;
        out.extend(paid(page.data));
        if !more || after.is_none() {
            break;
        }
    }
    Ok(out)
}

/// The body's paid Checkout Sessions created since `since` (Unix seconds).
#[tauri::command]
pub async fn stripe_paid(key: String, since: i64) -> Result<Vec<Paid>, String> {
    if !restricted(&key) {
        return Err("only a read-only restricted key (rk_…) is used".into());
    }
    tauri::async_runtime::spawn_blocking(move || fetch(&key, since))
        .await
        .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_only_paid_sessions_with_a_reference() {
        let page: Page = serde_json::from_str(
            r#"{"has_more": false, "data": [
              {"id": "cs_1", "amount_total": 2500, "currency": "aud",
               "client_reference_id": "uhCEkFund_ABC234", "payment_status": "paid", "created": 10},
              {"id": "cs_2", "amount_total": 900, "currency": "aud",
               "client_reference_id": null, "payment_status": "paid", "created": 11},
              {"id": "cs_3", "amount_total": 900, "currency": "aud",
               "client_reference_id": "uhCEkFund_XYZ234", "payment_status": "unpaid", "created": 12}
            ]}"#,
        )
        .expect("page");
        assert_eq!(
            paid(page.data),
            vec![Paid {
                id: "cs_1".into(),
                amount: 2500,
                currency: "aud".into(),
                reference: "uhCEkFund_ABC234".into(),
                created: 10,
            }]
        );
    }

    #[test]
    fn only_restricted_keys() {
        assert!(restricted("rk_live_abc"));
        assert!(restricted("rk_test_abc"));
        assert!(!restricted("sk_live_abc"));
        assert!(!restricted("pk_live_abc"));
    }
}
