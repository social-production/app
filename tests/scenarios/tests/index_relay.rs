//! A phone gets the feed from a desktop, with no gateway (ADR 0124, SEEDLESS B3). Agent 1 is
//! the "desktop": it builds the feed index over its own conductor (`archive`, ADR 0123),
//! enables the directory's `index_relay` zome and announces itself as an index node. Agent 0
//! is the "phone": it finds the desktop in `list_index_nodes`, asks it with a remote signal and
//! reads the answer the desktop sends back, as `native/src/{relay,ask}.rs` do.

use std::time::Duration;

use archive::relay::{reading, respond, Answer, AnswerInput, Ask, AskInput, Heard, Limiter, Relay};
use archive::{Calls, Cells, PeopleIndex, ProjectIndex};
use holochain::conductor::ConductorHandle;
use holochain::prelude::*;
use serde::Serialize;
use tokio::sync::broadcast::Receiver;

mod common;

use common::net::Net;

/// Mirrors the identity zome's `ListingInput`.
#[derive(Serialize, Debug)]
struct ListingInput {
    network_seed: String,
    title: String,
    summary: String,
    mode: String,
    subtype: String,
    location_label: String,
    phase: String,
    tags: Vec<String>,
}

/// The space's charter title (`common::net::charter`); its listing says the same, as the app's do.
const TITLE: &str = "Garden";
const WAIT: Duration = Duration::from_mins(1);

/// Zome calls as the desktop's agent, as the gateway's `AsArchivist` makes them.
struct OnConductor {
    handle: ConductorHandle,
    agent: AgentPubKey,
}

impl Calls for OnConductor {
    async fn call<I, O>(
        &self,
        cell: &CellId,
        zome: &str,
        func: &str,
        payload: I,
    ) -> anyhow::Result<O>
    where
        I: serde::Serialize + std::fmt::Debug + Send,
        O: serde::de::DeserializeOwned + std::fmt::Debug + Send,
    {
        self.handle
            .easy_call_zome(&self.agent, None, cell.clone(), zome, func, payload)
            .await
            .map_err(|e| anyhow::anyhow!("{zome}/{func}: {e:?}"))
    }
}

async fn relay_call<I, O>(net: &Net, i: usize, func: &str, payload: I) -> O
where
    I: Serialize + std::fmt::Debug,
    O: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let zome = net.cells[i].0.zome("index_relay");
    net.conductors[i].call(&zome, func, payload).await
}

/// The next relay message `signals` hears within `WAIT` that `pick` keeps.
async fn heard<T>(signals: &mut Receiver<Signal>, pick: impl Fn(Heard) -> Option<T>) -> T {
    let deadline = tokio::time::Instant::now() + WAIT;
    loop {
        let left = deadline
            .checked_duration_since(tokio::time::Instant::now())
            .expect("a relay message in time");
        let Ok(Ok(signal)) = tokio::time::timeout(left, signals.recv()).await else {
            panic!("no relay message in time");
        };
        if let Signal::App { signal, .. } = signal {
            if let Some(found) = signal.into_inner().decode::<Heard>().ok().and_then(&pick) {
                return found;
            }
        }
    }
}

/// Agent 0 lists the commons space, so the archivist's round reads it.
async fn list_space(net: &Net) {
    let me = holo_hash::AgentPubKeyB64::from(net.cells[0].0.agent_pubkey().clone());
    let space = holo_hash::ActionHashB64::from(net.space.clone().expect("a commons space"));
    let input = ListingInput {
        network_seed: format!("{me}.space.{space}"),
        title: TITLE.into(),
        summary: "Growing food together.".into(),
        mode: "productive".into(),
        subtype: "standard".into(),
        location_label: String::new(),
        phase: "Proposal".into(),
        tags: Vec::new(),
    };
    let zome = net.cells[0].0.zome("identity");
    let _: ActionHash = Box::pin(net.conductors[0].call(&zome, "create_listing", input)).await;
    net.settle().await;
}

/// The desktop's index, once its round has read the space.
async fn desktop_index(net: &Net) -> ProjectIndex {
    let calls = OnConductor {
        handle: net.conductors[1].raw_handle(),
        agent: net.cells[1].0.agent_pubkey().clone(),
    };
    let cells = Cells {
        directory: net.cells[1].0.cell_id().clone(),
        commons: net.cells[1].1.cell_id().clone(),
    };
    let index = ProjectIndex::default();
    for round in 0..20 {
        // Round 0 re-reads every space (a full round).
        if let Err(e) = archive::archive_round(&calls, &cells, &index, 0).await {
            eprintln!("round {round}: {e:#}");
        }
        if index.by_id().await.values().any(|c| c.title == TITLE) {
            return index;
        }
        eprintln!("round {round}: the space isn't indexed yet");
        net.settle().await;
    }
    panic!("the desktop never indexed the space");
}

/// The phone asks the desktop; the desktop answers from its index; the phone's answer.
async fn ask_and_answer(
    net: &Net,
    signals: (&mut Receiver<Signal>, &mut Receiver<Signal>),
    index: &ProjectIndex,
    ask: Ask,
) -> Answer {
    let (phone_hears, desktop_hears) = signals;
    let id = ask.id;
    let to = vec![net.cells[1].0.agent_pubkey().clone()];
    let asked: usize = relay_call(net, 0, "ask", AskInput { to, ask }).await;
    assert_eq!(asked, 1);
    let (from, ask) = heard(desktop_hears, |h| match h.relay {
        Relay::Ask(ask) => Some((h.from, ask)),
        Relay::Answer(_) => None,
    })
    .await;
    assert_eq!(
        &from,
        net.cells[0].0.agent_pubkey(),
        "the sender is the phone"
    );
    let answer = respond(
        index,
        &PeopleIndex::default(),
        &Limiter::default(),
        &from,
        &ask,
    )
    .await;
    let sent: usize = relay_call(net, 1, "answer", AnswerInput { to: from, answer }).await;
    assert_eq!(sent, 1);
    heard(phone_hears, |h| match h.relay {
        Relay::Answer(a) if a.id == id => Some(a),
        _ => None,
    })
    .await
}

/// The desktop enables the relay (once) and announces itself; the phone enables the relay and
/// finds the desktop in `list_index_nodes`.
async fn meet(net: &Net) {
    let first: bool = relay_call(net, 1, "enable_relay", ()).await;
    let again: bool = relay_call(net, 1, "enable_relay", ()).await;
    assert!(first && !again, "the grant is made once");
    let health = net.cells[1].0.zome("health");
    let _: ActionHash = net.conductors[1].call(&health, "announce_index", ()).await;
    let _: bool = relay_call(net, 0, "enable_relay", ()).await;
    net.settle().await;

    let desktop = net.cells[1].0.agent_pubkey().clone();
    let health = net.cells[0].0.zome("health");
    let mut listed = false;
    for _ in 0..10 {
        let nodes: Vec<AgentPubKey> = net.conductors[0]
            .call(&health, "list_index_nodes", ())
            .await;
        if nodes.contains(&desktop) {
            listed = true;
            break;
        }
        net.settle().await;
    }
    assert!(listed, "the phone finds the desktop");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_phone_reads_the_feed_from_a_desktop() {
    let net = Net::new(2, 2, "relay").await;
    Box::pin(list_space(&net)).await;
    let index = desktop_index(&net).await;

    Box::pin(meet(&net)).await;
    let desktop = net.cells[1].0.agent_pubkey().clone();

    let mut phone_hears = net.conductors[0].raw_handle().app_signals("sp".into());
    let mut desktop_hears = net.conductors[1].raw_handle().app_signals("sp".into());
    let feed = Ask {
        id: 1,
        route: "projects".into(),
        query: String::new(),
    };
    let answer = Box::pin(ask_and_answer(
        &net,
        (&mut phone_hears, &mut desktop_hears),
        &index,
        feed,
    ))
    .await;
    let page = reading(&answer).expect("the desktop's feed");
    assert!(
        page.to_string().contains(TITLE),
        "the feed has the space: {page}"
    );

    let bad = Ask {
        id: 2,
        route: "region".into(),
        query: "lat=91&lon=0".into(),
    };
    let answer = Box::pin(ask_and_answer(
        &net,
        (&mut phone_hears, &mut desktop_hears),
        &index,
        bad,
    ))
    .await;
    let refused = reading(&answer).expect_err("a refusal");
    assert_eq!(
        (refused.status, refused.error.as_str()),
        (422, "region_coordinates_out_of_range")
    );

    // A route the relay doesn't carry is refused before it leaves the phone.
    let to = vec![desktop];
    let unknown = Ask {
        id: 3,
        route: "accounts".into(),
        query: String::new(),
    };
    let zome = net.cells[0].0.zome("index_relay");
    let refused: Result<usize, _> = net.conductors[0]
        .call_fallible(&zome, "ask", AskInput { to, ask: unknown })
        .await;
    assert!(refused.is_err(), "unknown routes aren't sent");
    net.shut_down().await;
}
