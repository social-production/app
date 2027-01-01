//! One connection.
use std::sync::{Mutex, PoisonError};

use libwebrtc::{
    audio_track::RtcAudioTrack,
    data_channel::{DataChannel, DataChannelInit},
    ice_candidate::IceCandidate,
    peer_connection::{
        AnswerOptions, IceConnectionState, OfferOptions, PeerConnection, PeerConnectionState,
    },
    peer_connection_factory::{native::PeerConnectionFactoryExt, PeerConnectionFactory},
    stats::{IceCandidatePairState, RtcStats},
};
use serde_json::{json, Value};
use tokio::sync::{mpsc, Mutex as Waiting};

use crate::ask::{configuration, description, Ask, Server};

type Events = mpsc::UnboundedSender<Value>;

pub(crate) struct Peer {
    connection: PeerConnection,
    factory: &'static PeerConnectionFactory,
    microphone: Mutex<Option<RtcAudioTrack>>,
    channel: Mutex<Option<DataChannel>>,
    events: Waiting<mpsc::UnboundedReceiver<Value>>,
    over: Events,
}

fn say<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

impl Peer {
    pub(crate) fn open(
        factory: &'static PeerConnectionFactory,
        servers: Vec<Server>,
        relay_only: bool,
    ) -> Result<Self, String> {
        let connection = factory
            .create_peer_connection(configuration(servers, relay_only))
            .map_err(|e| format!("{e:?}"))?;
        let (tell, events) = mpsc::unbounded_channel();
        listen(&connection, &tell);
        Ok(Self {
            connection,
            factory,
            microphone: Mutex::default(),
            channel: Mutex::default(),
            events: Waiting::new(events),
            over: tell,
        })
    }

    pub(crate) async fn answer(&self, ask: Ask) -> Result<Value, String> {
        let peer = &self.connection;
        match ask {
            Ask::Configure {
                servers,
                relay_only,
            } => peer
                .set_configuration(configuration(servers, relay_only))
                .map_err(|e| format!("{e:?}"))?,
            Ask::Microphone => self.microphone()?,
            Ask::Mute { on } => {
                if let Some(track) = &*lock(&self.microphone) {
                    track.set_enabled(!on);
                }
            }
            Ask::Channel => {
                let channel = peer
                    .create_data_channel("", DataChannelInit::default())
                    .map_err(|e| format!("{e:?}"))?;
                *lock(&self.channel) = Some(channel);
            }
            Ask::Offer { restart } => {
                let options = OfferOptions {
                    ice_restart: restart,
                    offer_to_receive_audio: None,
                    offer_to_receive_video: None,
                };
                let offer = peer.create_offer(options).await;
                return Ok(json!(offer.map_err(|e| format!("{e:?}"))?.to_string()));
            }
            Ask::Answer => {
                let answer = peer.create_answer(AnswerOptions::default()).await;
                return Ok(json!(answer.map_err(|e| format!("{e:?}"))?.to_string()));
            }
            Ask::Local { kind, sdp } => peer
                .set_local_description(description(&kind, &sdp)?)
                .await
                .map_err(|e| format!("{e:?}"))?,
            Ask::Remote { kind, sdp } => peer
                .set_remote_description(description(&kind, &sdp)?)
                .await
                .map_err(|e| format!("{e:?}"))?,
            Ask::Candidate {
                candidate,
                sdp_mid,
                sdp_m_line_index,
            } => {
                let mid = sdp_mid.unwrap_or_default();
                let line = sdp_m_line_index.unwrap_or(0);
                let candidate = IceCandidate::parse(&mid, line, &candidate).map_err(say)?;
                peer.add_ice_candidate(candidate)
                    .await
                    .map_err(|e| format!("{e:?}"))?;
            }
            Ask::Next => return Ok(self.events.lock().await.recv().await.unwrap_or(Value::Null)),
            Ask::Pairs => return self.pairs().await,
            Ask::Open { .. } | Ask::Close => return Err("not here".into()),
        }
        Ok(Value::Null)
    }

    /// The computer's own microphone and speaker, for as long as this connection lasts.
    fn microphone(&self) -> Result<(), String> {
        let mut microphone = lock(&self.microphone);
        if microphone.is_some() {
            return Ok(());
        }
        if !self.factory.acquire_platform_adm() {
            return Err("no sound system".into());
        }
        if self.factory.recording_devices() <= 0 {
            self.factory.release_platform_adm();
            return Err("no microphone".into());
        }
        self.factory.set_adm_recording_enabled(true);
        self.factory.set_adm_playout_enabled(true);
        let track = self.factory.create_device_audio_track("microphone");
        if let Err(e) = self.connection.add_track(track.clone().into(), &["call"]) {
            self.factory.release_platform_adm();
            return Err(format!("{e:?}"));
        }
        *microphone = Some(track);
        Ok(())
    }

    async fn pairs(&self) -> Result<Value, String> {
        let all = self
            .connection
            .get_stats()
            .await
            .map_err(|e| format!("{e:?}"))?;
        let pairs = all.into_iter().filter_map(|stat| {
            let RtcStats::CandidatePair(pair) = stat else {
                return None;
            };
            let pair = pair.candidate_pair;
            Some(json!({
                "type": "candidate-pair",
                "state": pair.state.map_or("", state_name),
                "nominated": pair.nominated,
                "requestsSent": pair.requests_sent,
                "responsesReceived": pair.responses_received,
                "requestsReceived": pair.requests_received,
            }))
        });
        Ok(pairs.collect())
    }

    pub(crate) fn close(&self) {
        self.connection.close();
        if lock(&self.microphone).take().is_some() {
            self.factory.release_platform_adm();
        }
        // Whoever waits for the next event hears that there is none.
        let _ = self.over.send(Value::Null);
    }
}

fn lock<T>(what: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    what.lock().unwrap_or_else(PoisonError::into_inner)
}

fn listen(peer: &PeerConnection, tell: &Events) {
    let found = tell.clone();
    peer.on_ice_candidate(Some(Box::new(move |c| {
        let _ = found.send(json!({ "candidate": {
            "candidate": c.candidate(),
            "sdpMid": c.sdp_mid(),
            "sdpMLineIndex": c.sdp_mline_index(),
        }}));
    })));
    let ice = tell.clone();
    peer.on_ice_connection_state_change(Some(Box::new(move |s| {
        let _ = ice.send(json!({ "ice": ice_name(s) }));
    })));
    let whole = tell.clone();
    peer.on_connection_state_change(Some(Box::new(move |s| {
        let _ = whole.send(json!({ "connection": connection_name(s) }));
    })));
}

const fn ice_name(state: IceConnectionState) -> &'static str {
    match state {
        IceConnectionState::New => "new",
        IceConnectionState::Checking => "checking",
        IceConnectionState::Connected => "connected",
        IceConnectionState::Completed => "completed",
        IceConnectionState::Failed => "failed",
        IceConnectionState::Disconnected => "disconnected",
        IceConnectionState::Closed | IceConnectionState::Max => "closed",
    }
}

const fn connection_name(state: PeerConnectionState) -> &'static str {
    match state {
        PeerConnectionState::New => "new",
        PeerConnectionState::Connecting => "connecting",
        PeerConnectionState::Connected => "connected",
        PeerConnectionState::Disconnected => "disconnected",
        PeerConnectionState::Failed => "failed",
        PeerConnectionState::Closed => "closed",
    }
}

const fn state_name(state: IceCandidatePairState) -> &'static str {
    match state {
        IceCandidatePairState::Frozen => "frozen",
        IceCandidatePairState::Waiting => "waiting",
        IceCandidatePairState::InProgress => "in-progress",
        IceCandidatePairState::Failed => "failed",
        IceCandidatePairState::Succeeded => "succeeded",
    }
}
