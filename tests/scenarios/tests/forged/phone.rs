//! A phone keeps nothing for others (ADR 0182), so it never judges what it reads: it goes by what
//! the nodes that keep everything tell it, and those say what they refused (ADR 0194).

use std::time::{Duration, Instant};

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch, SweetConductorConfig};
use holochain_keystore::WarrantOpExt;

use crate::common::assets::BodyView;
use crate::common::forger::{judged, none_counts, Forgery};
use crate::directory::{
    body, named, People, Standing, StandingProof, Vouch, AGENT_TO_PROFILE, HOLDING, IDENTITY,
    VOUCH, VOUCHEE_TO_VOUCHES,
};

const FORGER: usize = 2;
const PHONE: usize = 3;
/// `HoldingBody` among `holding_integrity`'s kinds.
const BODY: u8 = 0;

/// Three nodes that keep everything, the third of them the forger's, and a phone.
async fn people() -> People {
    let full = SweetConductorConfig::standard();
    let phone = SweetConductorConfig::standard().tune_network_config(|n| n.target_arc_factor = 0);
    let configs = [full.clone(), full.clone(), full, phone];
    let p = People::new(SweetConductorBatch::from_configs_rendezvous(configs).await).await;
    await_consistency(&p.cells[..PHONE])
        .await
        .expect("consistency");
    p
}

/// What the phone reads: whether Ann's name, Ben's vouches and Ben's profile are wrong. `None` when
/// nobody answered.
async fn reads(p: &People) -> Option<[bool; 3]> {
    let zome = p.cells[PHONE].zome("identity");
    let phone = &p.conductors[PHONE];
    let profile = |i: usize| phone.call_fallible(&zome, "get_profile", p.agent(i));
    let ann: Option<crate::directory::Profile> = profile(0).await.ok()?;
    let ben: Option<crate::directory::Profile> = profile(1).await.ok()?;
    let standing: Standing = phone
        .call_fallible(&zome, "get_standing", p.agent(1))
        .await
        .ok()?;
    Some([
        ann.is_none_or(|a| a.name != "Ann"),
        standing.vouchers.contains(&p.agent(FORGER)),
        ben.is_none_or(|b| b.name != "Ben"),
    ])
}

/// Read until nothing is wrong, at most three minutes; what was wrong at last.
async fn settled(p: &People) -> [bool; 3] {
    let started = Instant::now();
    loop {
        let read = reads(p).await.unwrap_or([true; 3]);
        if read == [false; 3] || started.elapsed() > Duration::from_mins(3) {
            println!("PHONE | {read:?} after {} s", started.elapsed().as_secs());
            return read;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}

/// Whether the phone finds the holding body at `id`, by its address.
async fn finds(p: &People, id: &ActionHash) -> bool {
    let zome = p.cells[PHONE].zome("holding");
    let found: Result<Option<BodyView>, _> = p.conductors[PHONE]
        .call_fallible(&zome, "get_holding", id.clone())
        .await;
    found.is_ok_and(|b| b.is_some())
}

/// A body that signs an agreement there isn't, which validators refuse.
async fn unsigned(p: &People) -> ActionHash {
    let mut body = body();
    body.agreement = 99;
    p.forger(FORGER, HOLDING).await.entry(BODY, body).await
}

#[tokio::test(flavor = "multi_thread")]
async fn a_phone_leaves_out_what_full_nodes_refused() {
    let mut p = people().await;
    assert_eq!(settled(&p).await, [false; 3], "the phone reads everybody");

    let forger = p.forger(FORGER, IDENTITY).await;
    let link = forger
        .made_by(p.agent(1), AGENT_TO_PROFILE, &p.agent(1))
        .await;
    let profile = forger.update(&p.profiles[0], named("Not Ann")).await;
    let vouch = Vouch {
        vouchee: p.agent(1),
        voucher_standing: StandingProof::Founder,
    };
    let vouch = forger.entry(VOUCH, vouch).await;
    forger
        .link(p.agent(1), vouch.clone(), VOUCHEE_TO_VOUCHES, &[])
        .await;
    let gone = forger.unlink(&link).await;
    let (asked, not_asked) = (unsigned(&p).await, unsigned(&p).await);
    let made = vec![
        ("a body the phone asked for early", asked.clone()),
        ("a body", not_asked.clone()),
        ("somebody else's profile", profile),
        ("a vouch", vouch),
        ("a profile's link deleted", gone),
    ];
    let _: ActionHash = p
        .call(FORGER, "identity", "set_profile", named("Cora"))
        .await;
    let judges = [p.forger(0, IDENTITY).await, p.forger(1, IDENTITY).await];
    judged(&[&judges[0], &judges[1]], &made).await;

    // The forger's own node still serves these as fine; whoever answers first is believed.
    println!("PHONE | with the forger online: {:?}", reads(&p).await);
    println!("PHONE | a body asked for: {}", finds(&p, &asked).await);
    p.conductors[FORGER].shutdown().await;
    let [profile, vouch, gone] = settled(&p).await;
    // Known gap (ADR 0194), so only shown: a phone doesn't ask again about a record it has.
    println!("PHONE | asked again: {}", finds(&p, &asked).await);
    let counts = [finds(&p, &not_asked).await, profile, vouch, gone];
    let found: Vec<Forgery> = made
        .into_iter()
        .skip(1)
        .zip(counts)
        .map(|((what, hash), counts)| Forgery { what, hash, counts })
        .collect();
    none_counts("phone", &found);
    crate::common::shut_down(p.conductors).await;
}

/// A node told the phone that an honest record is refused, with a warrant it made up. This is what
/// the phone keeps of such an answer.
async fn told_wrongly(p: &People, id: &ActionHash) {
    let phone = p.forger(PHONE, HOLDING).await.host.dht_store;
    let record = phone.as_read().retrieve_record(id, None).await;
    let record = record.expect("read").expect("the phone has it");
    let (action, signature) = (record.action().clone(), record.signature().clone());
    let kind = ChainOpType::CreateRecord;
    let warrant = Warrant::new(
        WarrantProof::ChainIntegrity(ChainIntegrityWarrant::InvalidChainOp {
            action_author: p.agent(0),
            action: (id.clone(), signature.clone()),
            chain_op_type: kind,
            reason: "made up".into(),
        }),
        p.agent(FORGER),
        Timestamp::now(),
        p.agent(0),
    );
    let keystore = p.conductors[FORGER].raw_handle().keystore().clone();
    let warrant = WarrantOp::sign(&keystore, warrant).await.expect("signed");
    let status = Some(ValidationStatus::Rejected);
    let told = RenderedOps {
        entry: None,
        ops: vec![RenderedOp::new(action, signature, status, kind).expect("an op")],
        warrant: None,
    };
    phone.cache_chain_ops(&told).await.expect("cached");
    let staged = phone.stage_warrants_for_validation(vec![warrant]).await;
    staged.expect("staged");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_phone_told_wrongly_soon_sees_for_itself() {
    let p = people().await;
    assert_eq!(settled(&p).await, [false; 3], "the phone reads everybody");
    let id: ActionHash = p.call(0, "holding", "apply_holding", body()).await;
    let cells = &p.cells[..PHONE];
    await_consistency(cells).await.expect("consistency");
    let started = Instant::now();
    while !finds(&p, &id).await {
        assert!(started.elapsed() < Duration::from_mins(5), "never found");
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    told_wrongly(&p, &id).await;
    let store = p.forger(PHONE, HOLDING).await.host.dht_store;
    let hidden = async || store.as_read().is_refused(&id).await.expect("read");
    assert!(hidden().await, "believed until it has looked");
    // The first read makes the phone look for itself. Its answer isn't what counts here: with or
    // without all this, a phone's read now and then waits a whole minute for the network.
    let started = Instant::now();
    let looked = async {
        while hidden().await {
            assert!(
                started.elapsed() < Duration::from_mins(1),
                "an honest record stays hidden"
            );
            tokio::time::sleep(Duration::from_millis(200)).await;
        }
        started.elapsed()
    };
    let (_, looked) = tokio::join!(finds(&p, &id), looked);
    println!("PHONE | told wrongly, cleared after {looked:?}");
    while !finds(&p, &id).await {
        assert!(started.elapsed() < Duration::from_mins(5), "never found");
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    crate::common::shut_down(p.conductors).await;
}
