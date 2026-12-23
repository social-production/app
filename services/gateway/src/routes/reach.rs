//! `POST /reach`: can the outside world reach a desktop that wants to be a meeting point?
//! (ADR 0168.) The desktop opens its port and answers with a secret word; this node asks the
//! public address for it and says only whether the word came back.
//!
//! A stranger could name any address, so this gives nothing away and harms nobody: only public
//! addresses, one short GET of `/`, no redirects, and the same "no" whatever went wrong.

use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::time::Duration;

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use serde::{Deserialize, Serialize};

use super::{client_ip, ApiError, ApiResult, AppState};

const WAIT: Duration = Duration::from_secs(8);
/// The word is 32 characters; anything longer isn't it.
const MOST_BYTES: usize = 64;

#[derive(Deserialize, Debug)]
pub struct Ask {
    /// `http(s)://host[:port]`.
    address: String,
    word: String,
}

#[derive(Serialize, Debug)]
pub struct Answer {
    reached: bool,
}

pub async fn reach(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(ask): Json<Ask>,
) -> ApiResult<Answer> {
    if !state.reach_limit.allow(&client_ip(&headers)) {
        return Err(ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "Too many tests from this address today.".into(),
        ));
    }
    if ask.word.len() != 32 || !ask.word.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err(ApiError::bad_request("the word is 32 hex characters"));
    }
    let (url, host, port) = target(&ask.address)
        .ok_or_else(|| ApiError::bad_request("the address is http(s)://host[:port]"))?;
    let reached = match public_addresses(&host, port).await {
        Some(found) => says(&url, &host, &found, &ask.word).await,
        None => false,
    };
    Ok(Json(Answer { reached }))
}

/// The origin to ask, its host and its port.
fn target(address: &str) -> Option<(String, String, u16)> {
    let url = url2::Url2::try_parse(address).ok()?;
    let plain = matches!(url.path(), "" | "/")
        && url.query().is_none()
        && url.username().is_empty()
        && url.password().is_none();
    if !plain || !matches!(url.scheme(), "http" | "https") {
        return None;
    }
    let host = url.host_str()?.to_string();
    let port = url.port_or_known_default()?;
    Some((url.as_str().to_string(), host, port))
}

/// Where `host` leads, if every address is a public one.
async fn public_addresses(host: &str, port: u16) -> Option<Vec<SocketAddr>> {
    let name = host.trim_start_matches('[').trim_end_matches(']');
    let found: Vec<SocketAddr> = tokio::net::lookup_host((name, port)).await.ok()?.collect();
    let fine = !found.is_empty() && found.iter().all(|a| is_public(a.ip()));
    fine.then_some(found)
}

/// An address on the open internet: not this machine, its private network or a reserved range.
fn is_public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => is_public_v4(v4),
        IpAddr::V6(v6) => match v6.to_ipv4() {
            // ::ffff:10.0.0.1 and ::1 are the IPv4 address (or this machine) underneath.
            Some(v4) => is_public_v4(v4),
            // Only 2000::/3 is handed out; 2002::/16 and 64:ff9b::/96 wrap IPv4 addresses.
            None => v6.segments()[0] & 0xe000 == 0x2000 && v6.segments()[0] != 0x2002,
        },
    }
}

fn is_public_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    let reserved = a == 0
        || a >= 224
        || (a == 100 && (64..128).contains(&b))
        || (a == 192 && b == 0 && (c == 0 || c == 2))
        || (a == 198 && (b == 18 || b == 19 || (b == 51 && c == 100)))
        || (a == 203 && b == 0 && c == 113);
    !(reserved || ip.is_private() || ip.is_loopback() || ip.is_link_local())
}

/// Whether `url` answers with `word`, asked at the addresses already checked.
async fn says(url: &str, host: &str, at: &[SocketAddr], word: &str) -> bool {
    let client = reqwest::Client::builder()
        .timeout(WAIT)
        .redirect(reqwest::redirect::Policy::none())
        .no_proxy()
        .resolve_to_addrs(host, at)
        .build();
    let Ok(client) = client else { return false };
    let Ok(mut answer) = client.get(url).send().await else {
        return false;
    };
    let mut body = Vec::new();
    while let Ok(Some(chunk)) = answer.chunk().await {
        body.extend_from_slice(&chunk);
        if body.len() > MOST_BYTES {
            return false;
        }
    }
    body == word.as_bytes()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_public_addresses_are_tried() {
        for ip in ["8.8.8.8", "101.180.1.2", "2606:4700::1111"] {
            assert!(is_public(ip.parse().expect("ip")), "{ip} is public");
        }
        for ip in [
            "127.0.0.1",
            "10.0.0.1",
            "172.16.4.1",
            "192.168.1.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "224.0.0.1",
            "203.0.113.5",
            "::1",
            "::ffff:10.0.0.1",
            "fd12::1",
            "fe80::1",
            "2002:0a00:0001::1",
        ] {
            assert!(!is_public(ip.parse().expect("ip")), "{ip} is not public");
        }
    }

    #[test]
    fn an_address_is_an_origin() {
        let (url, host, port) = target("http://8.8.8.8:8787").expect("fine");
        assert_eq!(
            (url.as_str(), host.as_str(), port),
            ("http://8.8.8.8:8787/", "8.8.8.8", 8787)
        );
        assert_eq!(target("https://boot.example.org").expect("fine").2, 443);
        for bad in [
            "8.8.8.8:8787",
            "ftp://a.org",
            "http://a.org/x",
            "http://u:p@a.org",
        ] {
            assert!(target(bad).is_none(), "{bad} should be refused");
        }
    }

    #[tokio::test]
    async fn only_the_word_counts() {
        let word = "0123456789abcdef0123456789abcdef";
        let app = axum::Router::new().route("/", axum::routing::get(move || async move { word }));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0")
            .await
            .expect("bind");
        let at = listener.local_addr().expect("bound");
        tokio::spawn(async move { axum::serve(listener, app).await });
        let url = format!("http://boot.test:{}/", at.port());
        assert!(says(&url, "boot.test", &[at], word).await);
        assert!(!says(&url, "boot.test", &[at], &word.replace('0', "9")).await);
    }
}
