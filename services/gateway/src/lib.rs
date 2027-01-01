//! Seed-node gateway (docs/IDENTITY.md): an embedded Holochain conductor plus the HTTP API
//! that lets browsers sign up, sign in and talk to their hosted agent. `main.rs` runs it.

mod auth;
mod config;
mod dev_accounts;
mod hex;
pub mod log_filter;
mod node;
mod notices;
mod routes;
mod store;
mod watchdog;
mod wipe;

use std::future::Future;
use std::net::SocketAddr;
use std::sync::Arc;

pub use config::{keystore_passphrase, Config};

/// Boot the node and serve until `shutdown` resolves. `on_bound` gets the bound address.
pub async fn serve(
    config: Config,
    passphrase: Vec<u8>,
    on_bound: impl FnOnce(SocketAddr),
    shutdown: impl Future<Output = ()> + Send + 'static,
) -> anyhow::Result<()> {
    // Only the Railway volume: local and test data dirs are never cleared (wipe.rs).
    if config.data_dir == std::path::Path::new("/data") {
        wipe::fresh_start_once(&config.data_dir)?;
    }
    let node = Box::pin(node::Node::start(&config, passphrase)).await?;
    let store = store::Store::open(&config.data_dir).await?;
    let happ = config.happ_path.clone();
    tokio::spawn(background(node.clone(), store.clone(), happ));
    Box::pin(dev_accounts::create(&node, &store, &config.happ_path)).await?;
    // The UI's origin names this gateway to the push services (ADR 0108).
    let pusher = Arc::new(push::Pusher::open(store.pool().clone(), &config.rp_origin).await?);
    let listeners = notices::Listeners::default();
    listeners.start_all(&node, &pusher).await;
    let relay = push_relay(&node, &store, &config).await?;
    // Before the relay for calls takes its port: on 28 Dec 2026 Railway gave both the same one, the
    // relay was first, and the site stayed down.
    let listener = tokio::net::TcpListener::bind(config.bind_addr).await?;
    let state = routes::AppState {
        store,
        pusher,
        listeners,
        passkeys: Arc::new(auth::passkeys::Passkeys::new(
            &config.rp_id,
            &config.rp_origin,
        )?),
        pow: Arc::new(auth::pow::Pow::new(config.pow_bits)),
        signup_limit: Arc::new(auth::ratelimit::SignupLimit::new(
            config.signups_per_ip_per_day,
        )),
        // Phrase sign-ins: generous, just enough to stop hammering.
        signin_limit: Arc::new(auth::ratelimit::SignupLimit::new(200)),
        // A guest's project page polls its chat every few seconds: an hour is ~1,500 reads.
        read_limit: Arc::new(auth::ratelimit::SignupLimit::new(20_000)),
        reach_limit: Arc::new(auth::ratelimit::SignupLimit::new(50)),
        call_relay: call_relay_told(&config, &node).await,
        call_relay_limit: Arc::new(auth::ratelimit::SignupLimit::new(1000)),
        links: Arc::new(auth::linkcodes::LinkCodes::default()),
        started: std::time::Instant::now(),
        geo: Arc::new(geo::Geo::new(geo::Settings::from_env())?),
        config: Arc::new(config),
        node,
    };
    tokio::spawn(forget_leavers(
        state.node.clone(),
        state.store.clone(),
        relay,
        state.config.happ_path.clone(),
    ));
    tokio::spawn(watchdog::watch());
    tokio::spawn(sleep_idle(
        state.node.clone(),
        state.store.clone(),
        state.config.sleep_after_minutes,
    ));
    let bound = listener.local_addr()?;
    tracing::info!(addr = %bound, "gateway listening");
    on_bound(bound);
    axum::serve(listener, routes::router(state))
        .with_graceful_shutdown(shutdown)
        .await?;
    Ok(())
}

/// The relay for calls, if there is one; the network's list of relays hears either way (ADR 0209).
async fn call_relay_told(config: &Config, node: &node::Node) -> Option<Arc<::call_relay::Relay>> {
    let relay = call_relay(config).await;
    let happ = config.happ_path.clone();
    tokio::spawn(node::tell_jobs(node.clone(), happ, relay.is_some()));
    relay
}

/// Passes the sound of calls on (ADR 0201), if phones can reach this node for it. A port that is taken
/// costs only the relay, not the node.
async fn call_relay(config: &Config) -> Option<Arc<::call_relay::Relay>> {
    config.call_relay.as_ref()?;
    let address = (std::net::Ipv4Addr::UNSPECIFIED, config.call_relay_port);
    let listener = match tokio::net::TcpListener::bind(address).await {
        Ok(listener) => listener,
        Err(e) => {
            tracing::warn!(error = %e, "call relay: not started");
            return None;
        }
    };
    tracing::info!(port = config.call_relay_port, "call relay");
    let relay = Arc::new(::call_relay::Relay::default());
    tokio::spawn(::call_relay::serve(relay.clone(), listener));
    Some(relay)
}

/// The seed is the network's first push relay (ADR 0150).
async fn push_relay(
    node: &node::Node,
    store: &store::Store,
    config: &Config,
) -> anyhow::Result<Arc<push::relay::Relay>> {
    let (fcm, apns) = node::relay_keys();
    let pool = store.pool().clone();
    let relay = Arc::new(push::relay::Relay::open(pool, &config.rp_origin, fcm, apns).await?);
    tracing::info!(platforms = ?relay.platforms(), "push relay");
    let relaying = node::relay_loop(node.clone(), config.happ_path.clone(), relay.clone());
    tokio::spawn(relaying);
    Ok(relay)
}

/// After start: compile the zomes, swap in new coordinators, move hosted accounts after an
/// integrity change, then keep the archivist
/// joining new projects and refreshing the feed index.
async fn background(node: node::Node, store: store::Store, happ: std::path::PathBuf) {
    let started = std::time::Instant::now();
    match Box::pin(node.warm_up(&happ)).await {
        Ok(()) => tracing::info!(
            secs = started.elapsed().as_secs(),
            "zomes compiled (warm-up)"
        ),
        Err(e) => tracing::warn!(error = %e, "warm-up failed; first signup will be slower"),
    }
    match node.update_coordinators().await {
        Ok(cells) => tracing::info!(cells, "coordinators up to date"),
        Err(e) => tracing::warn!(error = %e, "coordinator update failed"),
    }
    // After an integrity change: hosted accounts move to the new network (ADR 0131).
    match Box::pin(node.migrate_hosted(&store, &happ)).await {
        Ok(m) if m.accounts > 0 => tracing::info!(
            accounts = m.accounts,
            finished = m.finished,
            moved = m.cells.moved,
            waiting = m.cells.waiting,
            refused = m.cells.refused,
            carried = m.carried.moved,
            "hosted accounts migrated"
        ),
        Ok(_) => {}
        Err(e) => tracing::warn!(error = %e, "migration of hosted accounts failed"),
    }
    // And everything public, carried by the archivist for people who never come back (ADR 0146).
    match Box::pin(node.carry_public(&happ)).await {
        Ok(c) if c.moved > 0 || c.waiting > 0 || c.already > 0 => tracing::info!(
            carried = c.moved,
            already = c.already,
            waiting = c.waiting,
            refused = c.refused,
            "public records carried"
        ),
        Ok(_) => {}
        Err(e) => tracing::warn!(error = %e, "carrying public records failed"),
    }
    let (mut last, mut kept) = (usize::MAX, None);
    for round in 0_u64.. {
        match Box::pin(node.archive_round(&happ, round)).await {
            Ok(count) if count != last => {
                tracing::info!(projects = count, "project index refreshed");
                last = count;
            }
            Ok(_) => {}
            Err(e) => tracing::warn!(error = %e, "archivist round failed"),
        }
        // Right after the index dropped them (ADR 0184).
        erase_removed(&node, &happ).await;
        // People change less often than project counts: everybody every fourth round (a minute),
        // in between only who is new.
        if let Err(e) = Box::pin(node.people_round(&happ, round % 4 == 0)).await {
            tracing::warn!(error = %e, "people index round failed");
        }
        if round % 4 == 0 {
            // The Network page's numbers; the seed says what it is once an hour (ADR 0132).
            if let Err(e) = Box::pin(node.network_round(&happ, round % 240 == 0)).await {
                tracing::warn!(error = %e, "network round failed");
            }
        }
        keep_index(&node, last != usize::MAX, &mut kept).await;
        tokio::time::sleep(ARCHIVE_EVERY).await;
    }
}

/// Keep the feed for the next start (ADR 0211), once a round has read it.
async fn keep_index(node: &node::Node, read: bool, kept: &mut Option<u64>) {
    if !read {
        return;
    }
    if let Err(e) = node.keep_index(kept).await {
        tracing::warn!(error = %e, "keeping the feed index failed");
    }
}

/// Take what moderators removed out of use (ADR 0184).
async fn erase_removed(node: &node::Node, happ: &std::path::Path) {
    match Box::pin(node.erase_round(happ)).await {
        Ok(0) => {}
        Ok(entries) => tracing::info!(entries, "removed content taken out of use"),
        Err(e) => tracing::warn!(error = %e, "taking out removed content failed"),
    }
}

const ARCHIVE_EVERY: std::time::Duration = std::time::Duration::from_secs(15);

/// Hourly: forget hosted browser accounts that deactivated more than 30 days ago (ADR 0133):
/// their app (keys in use, private chats) and every sign-in record. Their public work stays.
async fn forget_leavers(
    node: node::Node,
    store: store::Store,
    relay: Arc<push::relay::Relay>,
    happ: std::path::PathBuf,
) {
    loop {
        tokio::time::sleep(std::time::Duration::from_hours(1)).await;
        if let Err(e) = Box::pin(forget_closed_phones(&node, &relay, &happ)).await {
            tracing::warn!(error = %e, "closed accounts' push addresses");
        }
        let agents = match Box::pin(node.past_grace(&happ)).await {
            Ok(agents) => agents,
            Err(e) => {
                tracing::warn!(error = %e, "deactivated-account sweep failed");
                continue;
            }
        };
        for agent in agents {
            let b64 = holo_hash::AgentPubKeyB64::from(agent.clone()).to_string();
            let removed = Box::pin(node.forget_hosted(&agent)).await;
            let forgot = store.forget_person(&b64).await;
            tracing::info!(
                agent = %b64,
                removed = ?removed.as_ref().ok(),
                forgot = forgot.is_ok(),
                "forgot a deactivated browser account past its grace period"
            );
        }
    }
}

/// The push addresses of closed accounts go at once, hosted here or not (ADR 0186): the phone or
/// browser the account was closed on asks for this itself, the person's other devices may not.
async fn forget_closed_phones(
    node: &node::Node,
    relay: &push::relay::Relay,
    happ: &std::path::Path,
) -> anyhow::Result<()> {
    let people = relay.people().await?;
    let keys = people
        .iter()
        .filter_map(|p| holo_hash::AgentPubKeyB64::from_b64_str(&format!("u{p}")).ok())
        .map(holo_hash::AgentPubKey::from)
        .collect();
    for (agent, _) in Box::pin(node.closed_accounts(happ, keys)).await? {
        let b64 = holo_hash::AgentPubKeyB64::from(agent).to_string();
        let devices = relay.forget_person(&b64[1..]).await?;
        tracing::info!(devices, "forgot a closed account's push addresses");
    }
    Ok(())
}

/// Every minute: browser accounts with no open page for a while sleep (ADR 0149).
async fn sleep_idle(node: node::Node, store: store::Store, minutes: u32) {
    if minutes == 0 {
        return;
    }
    loop {
        tokio::time::sleep(std::time::Duration::from_mins(1)).await;
        match Box::pin(node.sleep_idle(&store, minutes)).await {
            Ok(0) => {}
            Ok(slept) => tracing::info!(slept, minutes, "idle browser accounts put to sleep"),
            Err(e) => tracing::warn!(error = %e, "idle-account sweep failed"),
        }
    }
}
