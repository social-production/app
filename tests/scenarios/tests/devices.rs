//! One person on two devices at once (ADR 0175): each has its own key and chain, and the network
//! reads them as one person with one membership and one vote.

use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetCell, SweetConductorBatch, SweetDnaFile};
use serde::{Deserialize, Serialize};

mod common;

use common::devices::{self, proof, step};
use common::net::{charter, Net};
use pass_proof::removal_bytes;

/// The project (a commons cell) and directory DNAs, `founders` Full.
async fn dnas(founders: &[AgentPubKey], seed: &str) -> [(String, DnaFile); 2] {
    let modifiers = DnaModifiersOpt::<SerializedBytes>::none()
        .with_network_seed(format!("{}{seed}", common::COMMONS));
    let project = SweetDnaFile::from_bundle_with_overrides(&common::dna_path("project"), modifiers)
        .await
        .expect("project dna");
    let directory = common::directory_with_founders(founders).await;
    [
        ("directory".to_string(), directory),
        ("project".to_string(), project),
    ]
}

async fn install(
    conductors: &SweetConductorBatch,
    c: usize,
    agent: &AgentPubKey,
    dnas: &[(String, DnaFile); 2],
    proof: Option<MembraneProof>,
) -> Result<(SweetCell, SweetCell), String> {
    let mut cells = devices::install(conductors, c, agent, dnas, proof).await?;
    let project = cells.pop().expect("project");
    Ok((cells.pop().expect("directory"), project))
}

#[derive(Serialize, Debug)]
struct VoteInput {
    proposal: ActionHash,
    choice: String,
}

#[derive(Serialize, Debug)]
enum ProposalKind {
    Update { body: String },
}

#[derive(Serialize, Debug)]
struct RemoveInput {
    device: AgentPubKey,
    at: Timestamp,
    keep: Vec<AgentPubKey>,
    signature: Signature,
}

#[derive(Serialize, Debug)]
struct ProfileInput {
    name: String,
    bio: String,
    home_area: String,
}

#[derive(Deserialize, Debug)]
struct Profile {
    bio: String,
}

#[derive(Deserialize, Debug)]
struct SignalCounts {
    demand: u32,
}

#[derive(Deserialize, Debug)]
struct ProposalView {
    yes: u32,
    population: u32,
}

#[tokio::test(flavor = "multi_thread")]
#[allow(clippy::too_many_lines)] // one story, told in order
async fn two_devices_are_one_member_with_one_vote() {
    let t0 = std::time::Instant::now();
    let at = |what: &str| eprintln!("{:>6.1}s {what}", t0.elapsed().as_secs_f32());
    let conductors = SweetConductorBatch::standard(3).await;
    let bea = SweetAgents::one(conductors[0].keystore()).await;
    // Ann's words live nowhere on the network: here the first conductor holds the key to sign.
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let phone = SweetAgents::one(conductors[1].keystore()).await;
    let desk = SweetAgents::one(conductors[2].keystore()).await;
    let dnas = dnas(&[bea.clone(), ann.clone()], "devices").await;

    at("dnas");
    // A pass for another device, or one its person didn't sign, lets nobody in.
    let mal = SweetAgents::one(conductors[2].keystore()).await;
    let theirs = step(&conductors, 0, &ann, &ann, &phone).await;
    // The phone adds the desktop; Ann's words aren't needed.
    let on_phone = step(&conductors, 0, &ann, &ann, &phone).await;
    let on_desk = vec![
        on_phone.clone(),
        step(&conductors, 1, &phone, &ann, &desk).await,
    ];
    let (copied, a, b, c) = tokio::join!(
        install(&conductors, 2, &mal, &dnas, Some(proof(&ann, vec![theirs]))),
        install(&conductors, 0, &bea, &dnas, None),
        install(
            &conductors,
            1,
            &phone,
            &dnas,
            Some(proof(&ann, vec![on_phone]))
        ),
        install(&conductors, 2, &desk, &dnas, Some(proof(&ann, on_desk))),
    );
    assert!(copied.expect_err("copied").contains("another device"));
    let cells = vec![a.expect("bea"), b.expect("phone"), c.expect("desktop")];
    at("installed");
    conductors.exchange_peer_info().await;
    let mut net = Net {
        conductors,
        cells,
        space: None,
    };
    let space: ActionHash = net
        .call(0, "project", "create_charter", charter("productive"))
        .await;
    net.space = Some(space);
    net.settle().await;
    at("founded");
    for i in 0..3 {
        net.call::<_, ()>(i, "project", "join", ()).await;
        net.settle().await;
        at("joined");
    }
    let members: Vec<ActionHash> = net.call(0, "project", "member_snapshot", ()).await;
    assert_eq!(members.len(), 2, "Bea, and Ann once");

    let id: ActionHash = net
        .call(
            0,
            "governance",
            "propose",
            ProposalKind::Update {
                body: "Seeds".into(),
            },
        )
        .await;
    net.settle().await;
    at("proposed");
    let yes = || VoteInput {
        proposal: id.clone(),
        choice: "Yes".into(),
    };
    // She joined on the phone and votes on the desktop.
    let voted: ActionHash = net.call(2, "governance", "vote", yes()).await;
    net.settle().await;
    at("voted");
    // Both had to say yes, so that decided it.
    // Saying the same on the phone writes nothing; it is too late to say something else.
    let again: ActionHash = net.call(1, "governance", "vote", yes()).await;
    assert_eq!(again, voted, "one vote");
    let no = VoteInput {
        proposal: id.clone(),
        choice: "No".into(),
    };
    let late = net
        .try_call::<_, ActionHash>(1, "governance", "vote", no)
        .await;
    assert!(late.expect_err("decided").contains("vote has closed"));
    for i in 0..3 {
        let open: Vec<ProposalView> = net.call(i, "governance", "list_proposals", ()).await;
        assert_eq!((open[0].yes, open[0].population), (2, 2), "agent {i}");
    }
    // Her profile: made on one device, changed on the other.
    let (phone_dir, desk_dir) = (&net.cells[1].0, &net.cells[2].0);
    let name = |bio: &str| ProfileInput {
        name: "Ann".into(),
        bio: bio.into(),
        home_area: String::new(),
    };
    let _: ActionHash = net.conductors[1]
        .call(&phone_dir.zome("identity"), "set_profile", name("first"))
        .await;
    net.settle().await;
    let _: ActionHash = net.conductors[2]
        .call(&desk_dir.zome("identity"), "set_profile", name("second"))
        .await;
    net.settle().await;
    for (i, dir) in [(0, &net.cells[0].0), (1, phone_dir)] {
        let seen: Option<Profile> = net.conductors[i]
            .call(&dir.zome("identity"), "get_profile", ann.clone())
            .await;
        let bio = seen.map(|p| p.bio);
        assert_eq!(
            bio.as_deref(),
            Some("second"),
            "Ann's profile, as agent {i} sees it"
        );
    }
    at("profile");
    // The phone is lost. Ann's words sign it off; the desktop, which it had added, stays.
    let when = Timestamp::now();
    let keep = vec![desk.clone()];
    let signature = net.conductors[0]
        .keystore()
        .sign(ann.clone(), removal_bytes(&ann, &phone, when, &keep).into())
        .await
        .expect("sign");
    let forged = RemoveInput {
        device: desk.clone(),
        at: when,
        keep: Vec::new(),
        signature: signature.clone(),
    };
    let health = |i: usize| net.cells[i].1.zome("health");
    let refused: Result<ActionHash, _> = net.conductors[1]
        .call_fallible(&health(1), "remove_device", forged)
        .await;
    assert!(refused.is_err(), "the thief can't remove the desktop");
    let removal = RemoveInput {
        device: phone.clone(),
        at: when,
        keep,
        signature,
    };
    let _: ActionHash = net.conductors[2]
        .call(&health(2), "remove_device", removal)
        .await;
    net.settle().await;
    let _: () = net.call(1, "project", "set_signal", Some("Demand")).await;
    net.settle().await;
    for i in [0, 2] {
        let counts: SignalCounts = net.call(i, "project", "signal_counts", ()).await;
        assert_eq!(
            counts.demand, 0,
            "the lost phone's signal, as agent {i} sees it"
        );
        let open: Vec<ProposalView> = net.call(i, "governance", "list_proposals", ()).await;
        assert_eq!(open[0].yes, 2, "what Ann did before still counts");
    }
    let _: () = net.call(2, "project", "set_signal", Some("Demand")).await;
    net.settle().await;
    let counts: SignalCounts = net.call(0, "project", "signal_counts", ()).await;
    assert_eq!(counts.demand, 1, "the desktop still acts for Ann");
    at("removed");
    // What one device made, the other takes back.
    let _: () = net.call(2, "project", "leave", ()).await;
    net.settle().await;
    for i in [0, 2] {
        let members: Vec<ActionHash> = net.call(i, "project", "member_snapshot", ()).await;
        assert_eq!(members.len(), 1, "only Bea is left, as agent {i} sees it");
    }
    at("left");
    at("read");
    net.shut_down().await;
}

/// What a pass costs: the same joins and leaves by a device with a pass and one without, in the
/// same network, taking turns.
#[tokio::test(flavor = "multi_thread")]
#[ignore = "a measurement, not a check (MANY_DEVICES.md, step 1)"]
async fn what_a_pass_costs() {
    const ROUNDS: usize = 25;
    let conductors = SweetConductorBatch::standard(3).await;
    let bea = SweetAgents::one(conductors[0].keystore()).await;
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let phone = SweetAgents::one(conductors[1].keystore()).await;
    let cat = SweetAgents::one(conductors[2].keystore()).await;
    let dnas = dnas(std::slice::from_ref(&bea), "cost").await;
    let pass = proof(&ann, vec![step(&conductors, 0, &ann, &ann, &phone).await]);
    let (a, b, c) = tokio::join!(
        install(&conductors, 0, &bea, &dnas, None),
        install(&conductors, 1, &phone, &dnas, Some(pass)),
        install(&conductors, 2, &cat, &dnas, None),
    );
    conductors.exchange_peer_info().await;
    let mut net = Net {
        conductors,
        cells: vec![a.expect("bea"), b.expect("phone"), c.expect("cat")],
        space: None,
    };
    let space: ActionHash = net
        .call(0, "project", "create_charter", charter("productive"))
        .await;
    net.space = Some(space);
    net.settle().await;
    for turn in 0..6 {
        let who = 1 + turn % 2;
        let started = std::time::Instant::now();
        for _ in 0..ROUNDS {
            net.call::<_, ()>(who, "project", "join", ()).await;
            net.call::<_, ()>(who, "project", "leave", ()).await;
        }
        let wrote = started.elapsed();
        net.settle().await;
        eprintln!(
            "pass={} wrote={wrote:.2?} everyone={:.2?}",
            who == 1,
            started.elapsed()
        );
    }
    net.shut_down().await;
}
