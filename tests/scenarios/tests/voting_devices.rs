//! One person voting on two devices (ADR 0175, 0191): one vote, and the later one counts.

use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetConductorBatch, SweetDnaFile};

mod common;

use common::devices::{self, proof, step};
use common::net::{charter, Net};
use common::votes::{agreed, my_vote, propose, try_vote, vote};

const ALL: [usize; 4] = [0, 1, 2, 3];
const PHONE: usize = 2;
const DESK: usize = 3;

/// Bea, Cat, and Ann's phone and desktop, all in one project.
async fn neighbours() -> Net {
    let conductors = SweetConductorBatch::standard(4).await;
    let bea = SweetAgents::one(conductors[0].keystore()).await;
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let cat = SweetAgents::one(conductors[1].keystore()).await;
    let phone = SweetAgents::one(conductors[PHONE].keystore()).await;
    let desk = SweetAgents::one(conductors[DESK].keystore()).await;
    let seed = DnaModifiersOpt::<SerializedBytes>::none()
        .with_network_seed(format!("{}voting-devices", common::COMMONS));
    let project = SweetDnaFile::from_bundle_with_overrides(&common::dna_path("project"), seed)
        .await
        .expect("project dna");
    let founders = [bea.clone(), ann.clone(), cat.clone()];
    let directory = common::directory_with_founders(&founders).await;
    let dnas = [
        ("directory".to_string(), directory),
        ("project".to_string(), project),
    ];
    let mut cells = Vec::new();
    for (c, agent) in [bea, cat, phone, desk].iter().enumerate() {
        let pass = if c < PHONE {
            None
        } else {
            let signed = step(&conductors, 0, &ann, &ann, agent).await;
            Some(proof(&ann, vec![signed]))
        };
        let mut both = devices::install(&conductors, c, agent, &dnas, pass)
            .await
            .expect("install");
        let project = both.pop().expect("project");
        cells.push((both.pop().expect("directory"), project));
    }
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
    for i in [1, PHONE] {
        let _: () = net.call(i, "project", "join", ()).await;
        net.settle().await;
    }
    net
}

#[tokio::test(flavor = "multi_thread")]
async fn two_devices_voting_at_once_are_one_vote_that_can_be_changed_on_either() {
    let net = neighbours().await;
    for turn in 0..2 {
        let id = propose(&net, 0, &format!("News {turn}")).await;
        net.settle().await;
        let (phone, desk) = tokio::join!(
            try_vote(&net, PHONE, &id, "Yes"),
            try_vote(&net, DESK, &id, "No"),
        );
        phone.expect("the phone votes");
        desk.expect("the desktop votes");
        net.settle().await;
        // Bea's yes and one vote of Ann's, the same one everywhere and on both her devices.
        let open = agreed(&net, &ALL, &id, |s| s.yes + s.no == 2).await;
        assert_eq!(open.status, "Open");
        let hers = if open.no == 1 { "No" } else { "Yes" };
        for device in [PHONE, DESK] {
            assert_eq!(my_vote(&net, device, &id).await.as_deref(), Some(hers));
        }
        // Whichever counted, the phone can say the other, and the desktop change it back.
        let other = if hers == "No" { "Yes" } else { "No" };
        vote(&net, PHONE, &id, other).await;
        net.settle().await;
        let no = u32::from(other == "No");
        agreed(&net, &ALL, &id, |s| s.is() == (2 - no, no, "Open")).await;
        vote(&net, DESK, &id, "No").await;
        net.settle().await;
        agreed(&net, &ALL, &id, |s| s.is() == (1, 1, "Open")).await;
        vote(&net, 1, &id, "Yes").await;
        net.settle().await;
        agreed(&net, &ALL, &id, |s| s.is() == (2, 1, "Passed")).await;
    }
    net.shut_down().await;
}
