//! Answers one call: an offer and candidates come in on stdin, one JSON object a line, and the answer,
//! candidates and states go out on stdout. The sound is this computer's own microphone and speaker.
use libwebrtc::{
    ice_candidate::IceCandidate,
    peer_connection::AnswerOptions,
    peer_connection_factory::{
        native::PeerConnectionFactoryExt, PeerConnectionFactory, RtcConfiguration,
    },
    session_description::{SdpType, SessionDescription},
};
use serde_json::{json, Value};
use tokio::io::{stdin, AsyncBufReadExt, BufReader};

fn say(what: Value) {
    println!("{what}");
}

#[tokio::main]
async fn main() {
    let factory = PeerConnectionFactory::default();
    let ready = factory.acquire_platform_adm();
    factory.set_adm_recording_enabled(true);
    factory.set_adm_playout_enabled(true);
    let names = |count: i16, name: &dyn Fn(u16) -> String| -> Vec<String> {
        (0..count.max(0) as u16).map(name).collect()
    };
    say(json!({
        "devices": ready,
        "microphones": names(factory.recording_devices(), &|i| factory.recording_device_name(i)),
        "speakers": names(factory.playout_devices(), &|i| factory.playout_device_name(i)),
    }));

    let peer = factory
        .create_peer_connection(RtcConfiguration::default())
        .expect("a connection");
    peer.on_ice_candidate(Some(Box::new(|c| {
        say(json!({ "candidate": c.candidate(), "sdpMid": c.sdp_mid(), "sdpMLineIndex": c.sdp_mline_index() }));
    })));
    peer.on_connection_state_change(Some(Box::new(|s| {
        say(json!({ "state": format!("{s:?}") }))
    })));
    let microphone = factory.create_device_audio_track("microphone");
    peer.add_track(microphone.into(), &["call"])
        .expect("the microphone's track");

    let mut lines = BufReader::new(stdin()).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        let told: Value = serde_json::from_str(&line).expect("JSON");
        if let Some(sdp) = told["offer"].as_str() {
            let offer = SessionDescription::parse(sdp, SdpType::Offer).expect("an offer");
            peer.set_remote_description(offer)
                .await
                .expect("their offer");
            let answer = peer
                .create_answer(AnswerOptions::default())
                .await
                .expect("an answer");
            peer.set_local_description(answer.clone())
                .await
                .expect("our answer");
            say(json!({ "answer": answer.to_string() }));
        } else if let Some(text) = told["candidate"].as_str() {
            let mid = told["sdpMid"].as_str().unwrap_or("0");
            let index = told["sdpMLineIndex"].as_i64().unwrap_or(0) as i32;
            if let Ok(candidate) = IceCandidate::parse(mid, index, text) {
                let _ = peer.add_ice_candidate(candidate).await;
            }
        }
    }
    peer.close();
    factory.release_platform_adm();
}
