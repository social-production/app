//! What a page can ask, in the words of a browser's `RTCPeerConnection`.
use libwebrtc::{
    peer_connection_factory::{
        ContinualGatheringPolicy, IceServer, IceTransportsType, RtcConfiguration,
    },
    session_description::{SdpType, SessionDescription},
};
use serde::Deserialize;

/// `RTCIceServer`: its addresses may be one or a list.
#[derive(Debug, Clone, Deserialize)]
pub(crate) struct Server {
    urls: Urls,
    #[serde(default)]
    username: String,
    #[serde(default)]
    credential: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(untagged)]
enum Urls {
    One(String),
    Many(Vec<String>),
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "do", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub(crate) enum Ask {
    /// A new connection; the answer is its number.
    Open {
        servers: Vec<Server>,
        relay_only: bool,
    },
    Configure {
        servers: Vec<Server>,
        relay_only: bool,
    },
    /// Send the computer's microphone, and play what comes back.
    Microphone,
    Mute {
        on: bool,
    },
    /// A connection without sound, to try a relay out.
    Channel,
    Offer {
        restart: bool,
    },
    Answer,
    Local {
        kind: String,
        sdp: String,
    },
    Remote {
        kind: String,
        sdp: String,
    },
    Candidate {
        candidate: String,
        sdp_mid: Option<String>,
        sdp_m_line_index: Option<i32>,
    },
    /// The next thing that happened, as soon as there is one; null when it is closed.
    Next,
    /// How the pairs of addresses do, as in `getStats()`.
    Pairs,
    Close,
}

/// As a browser sets it up: each try looks for its own addresses once.
pub(crate) fn configuration(servers: Vec<Server>, relay_only: bool) -> RtcConfiguration {
    let mut config = RtcConfiguration::default();
    config.continual_gathering_policy = ContinualGatheringPolicy::GatherOnce;
    config.ice_transport_type = if relay_only {
        IceTransportsType::Relay
    } else {
        IceTransportsType::All
    };
    config.ice_servers = servers
        .into_iter()
        .map(|s| IceServer {
            urls: match s.urls {
                Urls::One(url) => vec![url],
                Urls::Many(urls) => urls,
            },
            username: s.username,
            password: s.credential,
        })
        .collect();
    config
}

pub(crate) fn description(kind: &str, sdp: &str) -> Result<SessionDescription, String> {
    let kind = match kind {
        "offer" => SdpType::Offer,
        "answer" => SdpType::Answer,
        _ => return Err(format!("no such description: {kind}")),
    };
    SessionDescription::parse(sdp, kind).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_what_the_page_sends() {
        let open = r#"{"do":"open","relayOnly":true,"servers":[
            {"urls":"stun:a"},{"urls":["turn:b"],"username":"u","credential":"c"}]}"#;
        let Ok(Ask::Open {
            servers,
            relay_only,
        }) = serde_json::from_str(open)
        else {
            panic!("not read")
        };
        let config = configuration(servers, relay_only);
        assert_eq!(config.ice_transport_type, IceTransportsType::Relay);
        assert_eq!(config.ice_servers[0].urls, ["stun:a"]);
        assert_eq!(config.ice_servers[1].password, "c");
        let candidate = r#"{"do":"candidate","candidate":"x","sdpMid":"0","sdpMLineIndex":0}"#;
        assert!(matches!(
            serde_json::from_str(candidate),
            Ok(Ask::Candidate {
                sdp_m_line_index: Some(0),
                ..
            })
        ));
    }
}
