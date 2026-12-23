//! One person on two devices at once (ADR 0175): each has its own key and chain, and the network
//! reads them as one person with one membership and one vote.

use std::sync::Arc;

use holochain::prelude::*;
use holochain::sweettest::{
    app_bundle_from_dnas, SweetAgents, SweetCell, SweetConductorBatch, SweetDnaFile,
};
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Net};
use pass_proof::{signed_bytes, Joining, Pass, Step};

/// `signer` (on conductor `c`) lets `device` act for `person`.
async fn step(
    conductors: &SweetConductorBatch,
    c: usize,
    signer: &AgentPubKey,
    person: &AgentPubKey,
    device: &AgentPubKey,
) -> Step {
    let signature = conductors[c]
        .keystore()
        .sign(signer.clone(), signed_bytes(person, device).into())
        .await
        .expect("sign");
    Step {
        device: device.clone(),
        signature,
    }
}

fn proof(person: &AgentPubKey, steps: Vec<Step>) -> MembraneProof {
    let joining = Joining {
        sp_joining: 1,
        pass: Some(Pass {
            person: person.clone(),
            steps,
        }),
        admission: None,
    };
    Arc::new(joining.try_into().expect("encode"))
}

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
    let app = format!("sp-{agent}");
    let bundle = app_bundle_from_dnas(dnas, false, None).await;
    let settings = dnas
        .iter()
        .map(|(role, _)| {
            let settings = RoleSettings::Provisioned {
                membrane_proof: proof.clone(),
                modifiers: None,
                init_properties: None,
            };
            (role.clone(), settings)
        })
        .collect();
    let payload = InstallAppPayload {
        source: AppBundleSource::Bytes(bundle.pack().expect("pack")),
        agent_key: Some(agent.clone()),
        installed_app_id: Some(app.clone()),
        network_seed: None,
        roles_settings: Some(settings),
        ignore_genesis_failure: false,
        restore_from_dht: false,
    };
    Box::pin(conductors[c].raw_handle().install_app_bundle(payload))
        .await
        .map_err(|e| format!("{e:?}"))?;
    conductors[c]
        .raw_handle()
        .enable_app(app)
        .await
        .map_err(|e| format!("{e:?}"))?;
    let cell = |i: usize| CellId::new(dnas[i].1.dna_hash().clone(), agent.clone());
    let get = |id| {
        conductors[c]
            .get_sweet_cell(id)
            .map_err(|e| format!("{e:?}"))
    };
    Ok((get(cell(0))?, get(cell(1))?))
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

#[derive(Deserialize, Debug)]
struct ProposalView {
    yes: u32,
    population: u32,
}

#[tokio::test(flavor = "multi_thread")]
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
    let _: ActionHash = net.call(2, "governance", "vote", yes()).await;
    net.settle().await;
    at("voted");
    let again = net
        .try_call::<_, ActionHash>(1, "governance", "vote", yes())
        .await;
    assert!(again.expect_err("one vote").contains("already voted"));
    for i in 0..3 {
        let open: Vec<ProposalView> = net.call(i, "governance", "list_proposals", ()).await;
        assert_eq!((open[0].yes, open[0].population), (2, 2), "agent {i}");
    }
    // What one device made, the other takes back.
    let _: () = net.call(2, "project", "leave", ()).await;
    net.settle().await;
    for i in 0..3 {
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
