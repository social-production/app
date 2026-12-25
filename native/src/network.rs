//! The conductor's network settings (docs/NETWORK.md); which server: `servers.rs`.

use tauri_plugin_hc::NetworkConfig;

use crate::servers::Server;

/// The most a phone asks for in one round of copying (Holochain's own is 100 MB).
const PHONE_ASKS_FOR: u32 = 8 * 1024 * 1024;

/// The conductor's network for `server` (picked by `servers::choose`, ADR 0091).
pub fn config(server: &Server) -> NetworkConfig {
    let mut advanced: serde_json::Value =
        serde_json::from_str(sp_core::network::GOSSIP_TUNING_JSON).unwrap_or_default();
    if server.relay.starts_with("http://") {
        // Local dev, and desktops that help the network on a forwarded port (ADR 0094).
        // iroh's traffic through a relay is end-to-end encrypted either way.
        advanced["irohTransport"] = serde_json::json!({ "relayAllowPlainText": true });
    }
    if cfg!(mobile) {
        // A phone that helps while it charges (ADR 0183) asks for less at once, so little is still
        // on its way when it has to stop.
        advanced["k2Gossip"]["maxGossipOpBytes"] = PHONE_ASKS_FOR.into();
    }
    NetworkConfig {
        bootstrap_url: url2::Url2::parse(&server.bootstrap),
        relay_url: url2::Url2::parse(&server.relay),
        // Everything while the network is small: every computer holds the whole directory, so
        // losing the seed node loses nothing (ADR 0036). Revisit once there are many full nodes.
        // A phone keeps what is its owner's, their private chats and events in full, and what
        // they opened (ADR 0182).
        target_arc_factor: u32::from(cfg!(desktop)),
        advanced: Some(advanced),
        ..NetworkConfig::default()
    }
}

/// How long the app may take to say goodbye as it closes.
pub const GOODBYE: std::time::Duration = std::time::Duration::from_secs(3);

/// Leave the network as the app closes, so others stop asking this device at once instead of for
/// up to 20 minutes (ADR 0182). A phone that is swiped away or loses power never gets here.
pub fn leave(app: &tauri::AppHandle) {
    use tauri_plugin_hc::HolochainExt;
    let Ok(runtime) = app
        .holochain()
        .and_then(tauri_plugin_hc::HolochainPlugin::try_runtime)
    else {
        return;
    };
    tauri::async_runtime::block_on(async move {
        match tokio::time::timeout(GOODBYE, runtime.stop()).await {
            Ok(Ok(())) => log::info!("left the network"),
            Ok(Err(e)) => log::warn!("leaving the network: {e}"),
            Err(_) => log::warn!("leaving the network took too long"),
        }
    });
}

/// With `SP_NET_LOG` set, log this node's transport every 30 s (its relay URLs and peer
/// connections): CI's desktop smoke test reads it to tell "not connected" from "slow".
pub fn log_stats(handle: tauri::AppHandle) {
    use tauri_plugin_hc::HolochainExt;
    if std::env::var_os("SP_NET_LOG").is_none() {
        return;
    }
    tauri::async_runtime::spawn(async move {
        loop {
            if let Ok(runtime) = handle
                .holochain()
                .and_then(tauri_plugin_hc::HolochainPlugin::try_runtime)
            {
                match runtime.dump_network_stats().await {
                    Ok(stats) => {
                        let t = &stats.transport_stats;
                        log::warn!(
                            "network: backend {} urls {:?} connections {}",
                            t.backend,
                            t.peer_urls,
                            serde_json::to_string(&t.connections).unwrap_or_default()
                        );
                    }
                    Err(e) => log::warn!("network stats: {e}"),
                }
            }
            tokio::time::sleep(std::time::Duration::from_secs(30)).await;
        }
    });
}
