//! Donate › Pay opens a holding body's own payment page in an app window (ADR 0140), so the
//! donor stays in the app. The page is the body's own (its Stripe or `PayPal` account): the app
//! never sees card details, and the window gets no app permissions (no capability names it).

use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder};

const LABEL: &str = "pay";
/// Only payment providers' pages open here; anything else goes to the browser.
const HOSTS: &[&str] = &[
    "buy.stripe.com",
    "donate.stripe.com",
    "checkout.stripe.com",
    "paypal.me",
    "www.paypal.me",
    "paypal.com",
    "www.paypal.com",
];

fn allowed(url: &Url) -> bool {
    url.scheme() == "https" && url.host_str().is_some_and(|h| HOSTS.contains(&h))
}

/// Open `url` in the payment window, replacing a page it already shows.
#[tauri::command]
pub async fn open_payment(app: AppHandle, url: String, title: String) -> Result<(), String> {
    let url: Url = url.parse().map_err(|e| format!("{e}"))?;
    if !allowed(&url) {
        return Err("only Stripe and PayPal pages open in the app".into());
    }
    if let Some(open) = app.get_webview_window(LABEL) {
        open.close().map_err(|e| e.to_string())?;
    }
    WebviewWindowBuilder::new(&app, LABEL, WebviewUrl::External(url))
        .title(title)
        .inner_size(480.0, 760.0)
        .resizable(true)
        .build()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_provider_pages_open() {
        let ok = |s: &str| s.parse::<Url>().is_ok_and(|u| allowed(&u));
        assert!(ok("https://buy.stripe.com/test_abc?client_reference_id=x"));
        assert!(ok("https://www.paypal.com/donate?hosted_button_id=1"));
        assert!(!ok("http://buy.stripe.com/abc"));
        assert!(!ok("https://evil.example/buy.stripe.com"));
        assert!(!ok("https://buy.stripe.com.evil.example/"));
    }
}
