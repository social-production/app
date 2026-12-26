//! Profiles, vouches, the list of people and holding bodies.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

use crate::common::assets::{BodyView, HoldingBody, MarkInput};
use crate::common::directory_network;
use crate::common::forger::{judged, none_counts, Forger, Forgery};

/// The zomes of `dna.yaml`, and the kinds of `identity_integrity` and `holding_integrity`.
pub const IDENTITY: u8 = 1;
pub const HOLDING: u8 = 2;
pub const VOUCH: u8 = 1;
pub const AGENT_TO_PROFILE: u8 = 0;
pub const VOUCHEE_TO_VOUCHES: u8 = 2;
const PURCHASERS: u8 = 1;
const BODY_PURCHASERS: u8 = 1;
const BODY_MARKS: u8 = 2;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Profile {
    pub name: String,
    pub bio: String,
    pub home_area: String,
    pub avatar: Option<()>,
}

pub fn named(name: &str) -> Profile {
    Profile {
        name: name.into(),
        bio: String::new(),
        home_area: String::new(),
        avatar: None,
    }
}

#[derive(Serialize, Debug)]
pub enum StandingProof {
    Founder,
}

#[derive(Serialize, Debug)]
pub struct Vouch {
    pub vouchee: AgentPubKey,
    pub voucher_standing: StandingProof,
}

#[derive(Deserialize, Debug)]
pub struct Standing {
    pub vouchers: Vec<AgentPubKey>,
}

#[derive(Serialize, Debug)]
enum Change {
    Pay,
}

#[allow(clippy::struct_field_names)] // as in `holding_integrity`
#[derive(Serialize, Debug)]
struct Purchasers {
    body: ActionHash,
    prev: Option<ActionHash>,
    change: Change,
    target: AgentPubKey,
    founder: AgentPubKey,
    purchasers: Vec<AgentPubKey>,
    pay: Option<String>,
}

pub fn body() -> HoldingBody {
    HoldingBody {
        legal_name: "Northside Commons Inc.".into(),
        form: "Incorporated association".into(),
        registration: "A0123456B".into(),
        jurisdictions: vec!["AU-VIC".into()],
        agreement: 1,
        constitution: None,
        pay: Some("https://pay.example.org/northside".into()),
    }
}

/// Three people in the directory, the first two founders; each has a profile.
pub struct People {
    pub conductors: SweetConductorBatch,
    pub cells: Vec<SweetCell>,
    pub profiles: Vec<ActionHash>,
}

impl People {
    pub async fn new(mut conductors: SweetConductorBatch) -> Self {
        let cells = directory_network(&mut conductors, 2).await;
        let mut profiles = Vec::new();
        for (i, name) in ["Ann", "Ben", "Cor", "Dee"][..cells.len()]
            .iter()
            .enumerate()
        {
            let zome = cells[i].zome("identity");
            profiles.push(conductors[i].call(&zome, "set_profile", named(name)).await);
        }
        Self {
            conductors,
            cells,
            profiles,
        }
    }

    pub async fn call<I, O>(&self, i: usize, zome: &str, func: &str, input: I) -> O
    where
        I: Serialize + std::fmt::Debug,
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        self.conductors[i]
            .call(&self.cells[i].zome(zome), func, input)
            .await
    }

    /// The forger writes something ordinary too, and with it all of theirs goes out. If the others
    /// caught them first, their own node already heard so and refuses them, which is right too.
    pub async fn ordinary(&self, forger: usize) {
        let zome = self.cells[forger].zome("identity");
        let wrote: Result<ActionHash, _> = self.conductors[forger]
            .call_fallible(&zome, "set_profile", named("Cora"))
            .await;
        if let Err(e) = wrote {
            assert!(format!("{e:?}").contains("BlockedProvenance"), "{e:?}");
        }
    }

    pub fn agent(&self, i: usize) -> AgentPubKey {
        self.cells[i].agent_pubkey().clone()
    }

    pub async fn forger(&self, i: usize, zome: u8) -> Forger {
        Forger::new(&self.conductors[i], &self.cells[i], "directory", zome).await
    }

    /// The name `i` reads on `whose` profile.
    pub async fn name(&self, i: usize, whose: usize) -> Option<String> {
        let profile: Option<Profile> = self
            .call(i, "identity", "get_profile", self.agent(whose))
            .await;
        profile.map(|p| p.name)
    }

    async fn settle(&self) {
        await_consistency(&self.cells).await.expect("consistency");
    }

    async fn body(&self, i: usize, id: &ActionHash) -> BodyView {
        let view: Option<BodyView> = self.call(i, "holding", "get_holding", id.clone()).await;
        view.expect("the body is listed")
    }

    /// A body two people support, so it is approved.
    async fn approved(&self) -> ActionHash {
        let id: ActionHash = self.call(0, "holding", "apply_holding", body()).await;
        self.settle().await;
        for i in [0, 1] {
            let mark = MarkInput {
                body: id.clone(),
                mark: "support".into(),
            };
            let _: ActionHash = self.call(i, "holding", "mark_holding", mark).await;
        }
        self.settle().await;
        id
    }
}

type Made = Vec<(&'static str, ActionHash)>;

/// The third person writes as nobody may: someone's profile, a vouch without the standing for it,
/// a profile's link gone, a supporter's mark gone and a body's payment details.
async fn forge(p: &People, held: &ActionHash) -> Made {
    let (identity, holding) = (p.forger(2, IDENTITY).await, p.forger(2, HOLDING).await);
    let me = p.agent(2);
    let link = identity
        .made_by(p.agent(1), AGENT_TO_PROFILE, &p.agent(1))
        .await;
    let mark = holding.made_by(held.clone(), BODY_MARKS, &p.agent(1)).await;

    let profile = identity.update(&p.profiles[0], named("Not Ann")).await;
    let vouch = Vouch {
        vouchee: p.agent(1),
        voucher_standing: StandingProof::Founder,
    };
    let vouch = identity.entry(VOUCH, vouch).await;
    identity
        .link(p.agent(1), vouch.clone(), VOUCHEE_TO_VOUCHES, &[])
        .await;
    let change = Purchasers {
        body: held.clone(),
        prev: None,
        change: Change::Pay,
        target: me.clone(),
        founder: me.clone(),
        purchasers: vec![me],
        pay: Some("https://pay.example.org/elsewhere".into()),
    };
    let pay = holding.entry(PURCHASERS, change).await;
    holding
        .link(held.clone(), pay.clone(), BODY_PURCHASERS, &[])
        .await;
    vec![
        ("somebody else's profile", profile),
        ("a vouch", vouch),
        ("payment details", pay),
        ("a profile's link deleted", identity.unlink(&link).await),
        ("a holding body's mark deleted", holding.unlink(&mark).await),
    ]
}

#[tokio::test(flavor = "multi_thread")]
async fn refused_directory_records_count_for_nobody() {
    let p = People::new(SweetConductorBatch::standard(3).await).await;
    p.settle().await;
    let held = p.approved().await;
    let made = forge(&p, &held).await;
    // Writing past the conductor doesn't send anything out; an ordinary write does.
    p.ordinary(2).await;
    let judges = [p.forger(0, IDENTITY).await, p.forger(1, IDENTITY).await];
    judged(&[&judges[0], &judges[1]], &made).await;

    let standing: Standing = p.call(0, "identity", "get_standing", p.agent(1)).await;
    let body = p.body(0, &held).await;
    let counts = [
        p.name(1, 0).await.as_deref() != Some("Ann"),
        standing.vouchers.contains(&p.agent(2)),
        body.purchasers != vec![p.agent(0)],
        p.name(0, 1).await.as_deref() != Some("Ben"),
        body.support != 2,
    ];
    let found: Vec<Forgery> = made
        .into_iter()
        .zip(counts)
        .map(|((what, hash), counts)| Forgery { what, hash, counts })
        .collect();
    none_counts("directory", &found);
    crate::common::shut_down(p.conductors).await;
}
