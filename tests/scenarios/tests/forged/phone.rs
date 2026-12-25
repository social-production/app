//! A phone keeps nothing for others (ADR 0182), so it never judges what it reads: it goes by what
//! the nodes that keep everything tell it, and those say what they refused (ADR 0194).

use std::time::{Duration, Instant};

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch, SweetConductorConfig};

use crate::common::forger::{judged, none_counts, Forgery};
use crate::directory::{
    named, People, Standing, StandingProof, Vouch, AGENT_TO_PROFILE, IDENTITY, VOUCH,
    VOUCHEE_TO_VOUCHES,
};

const FORGER: usize = 2;
const PHONE: usize = 3;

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
    let made = vec![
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
    p.conductors[FORGER].shutdown().await;
    let counts = settled(&p).await;
    let found: Vec<Forgery> = made
        .into_iter()
        .zip(counts)
        .map(|((what, hash), counts)| Forgery { what, hash, counts })
        .collect();
    none_counts("phone", &found);
    crate::common::shut_down(p.conductors).await;
}
