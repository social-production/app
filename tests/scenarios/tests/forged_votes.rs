//! What somebody with a changed app can't do with votes (ADR 0191). `Forger` writes records past
//! the coordinator, straight onto their chain, as such an app would.

use holochain::prelude::*;
use holochain::test_utils::host_fn_caller::HostFnCaller;
use serde::Serialize;

mod common;

use common::net::Net;
use common::votes::{agreed, propose, seen, vote};

const ALL: [usize; 3] = [0, 1, 2];

/// Mirrors of `project_integrity`'s records and where they stand among its types.
const VOTE: u8 = 2;
const OUTCOME: u8 = 3;
const TO_VOTES: u8 = 4;
const TO_OUTCOMES: u8 = 5;
/// `project_integrity` comes second in `dna.yaml`.
const ZOME: u8 = 1;

#[derive(Serialize, Debug)]
struct Vote {
    proposal: ActionHash,
    membership: Option<ActionHash>,
    choice: String,
    replaces: Option<ActionHash>,
    change: u8,
    pass: Option<ActionHash>,
}

#[derive(Serialize, Debug)]
struct Outcome {
    proposal: ActionHash,
    votes: Vec<ActionHash>,
    passed: bool,
    challenges: Vec<ActionHash>,
    pass: Option<ActionHash>,
}

struct Forger<'n> {
    net: &'n Net,
    i: usize,
    host: HostFnCaller,
    membership: Option<ActionHash>,
}

impl<'n> Forger<'n> {
    async fn new(net: &'n Net, i: usize) -> Self {
        let cell = &net.cells[i].1;
        let handle = net.conductors[i].raw_handle();
        let dna = common::load_dna("project").await;
        let zome = usize::from(ZOME);
        let host = HostFnCaller::create_for_zome(cell.cell_id(), &handle, &dna, zome).await;
        let membership = net.call(i, "project", "my_membership", ()).await;
        Self {
            net,
            i,
            host,
            membership,
        }
    }

    async fn write<T: Serialize + std::fmt::Debug>(&self, kind: u8, entry: T) -> ActionHash {
        let bytes = ExternIO::encode(entry).expect("encode").into_vec();
        let entry = Entry::app(UnsafeBytes::from(bytes).into()).expect("entry");
        let at = EntryDefLocation::app(ZOME, kind);
        self.host
            .commit_entry(entry, at, EntryVisibility::Public)
            .await
    }

    async fn link(&self, proposal: &ActionHash, to: &ActionHash, kind: u8) {
        let (base, target) = (proposal.clone().into(), to.clone().into());
        self.host
            .create_link(base, target, ZOME, kind, LinkTag::new(vec![]))
            .await;
    }

    async fn cast(
        &self,
        proposal: &ActionHash,
        choice: &str,
        replaces: Option<&ActionHash>,
        change: u8,
    ) -> ActionHash {
        let vote = Vote {
            proposal: proposal.clone(),
            membership: self.membership.clone(),
            choice: choice.into(),
            replaces: replaces.cloned(),
            change,
            pass: None,
        };
        self.write(VOTE, vote).await
    }

    async fn close(
        &self,
        proposal: &ActionHash,
        votes: Vec<ActionHash>,
        passed: bool,
    ) -> ActionHash {
        let outcome = Outcome {
            proposal: proposal.clone(),
            votes,
            passed,
            challenges: Vec::new(),
            pass: None,
        };
        let hash = self.write(OUTCOME, outcome).await;
        self.link(proposal, &hash, TO_OUTCOMES).await;
        self.out().await;
        hash
    }

    /// What this node's validators make of the record at `hash`.
    async fn finds(&self, hash: &ActionHash) -> Option<ValidationStatus> {
        let hash = hash.clone().into();
        let found = self.host.get_details(hash, GetOptions::local()).await;
        match found.into_iter().flatten().next() {
            Some(Details::Record(record)) => Some(record.validation_status),
            _ => None,
        }
    }

    /// Get what was written sent out and checked: writing past the conductor starts neither.
    async fn out(&self) {
        let _: () = self
            .net
            .call(self.i, "project", "set_signal", Some("Demand"))
            .await;
        self.net.settle().await;
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn an_outcome_on_votes_that_were_changed_decides_nothing() {
    let net = Net::new(3, 3, "stale").await;
    let forger = Forger::new(&net, 2).await;

    // Everybody said yes at some point, but never all at once.
    let id = propose(&net, 2, "Everything is mine.").await;
    net.settle().await;
    let zero = vote(&net, 0, &id, "Yes").await;
    vote(&net, 0, &id, "Neutral").await;
    net.settle().await;
    let one = vote(&net, 1, &id, "Yes").await;
    net.settle().await;
    let two = forger.cast(&id, "Yes", None, 0).await;
    // The votes are real and give this result, so validators take it. Readers don't.
    let outcome = forger.close(&id, vec![zero, one, two], true).await;
    let judge = Forger::new(&net, 0).await;
    assert_eq!(judge.finds(&outcome).await, Some(ValidationStatus::Valid));
    let end = agreed(&net, &ALL, &id, |s| s.neutral == 1).await;
    assert_eq!(end.is(), (2, 0, "Open"));

    // And it can still be decided, by the votes as they are.
    vote(&net, 1, &id, "No").await;
    net.settle().await;
    vote(&net, 0, &id, "No").await;
    agreed(&net, &ALL, &id, |s| s.is() == (1, 2, "Rejected")).await;
    net.shut_down().await;
}

/// Validators refuse a vote that takes the place of somebody else's, or is one change too many.
#[tokio::test(flavor = "multi_thread")]
async fn a_changed_vote_names_your_own_vote_and_changes_run_out() {
    let net = Net::new(3, 3, "refused").await;
    let judge = Forger::new(&net, 0).await;
    let id = propose(&net, 0, "The beds are dug.").await;
    net.settle().await;
    let first = vote(&net, 1, &id, "No").await;
    net.settle().await;

    let one = Forger::new(&net, 1).await;
    let good = one.cast(&id, "Yes", Some(&first), 1).await;
    one.link(&id, &good, TO_VOTES).await;
    one.out().await;
    agreed(&net, &ALL, &id, |s| s.is() == (2, 0, "Open")).await;
    let taken = Some(ValidationStatus::Valid);
    assert_eq!(judge.finds(&good).await, taken, "as the app writes it");
    let skipped = one.cast(&id, "No", Some(&good), 3).await;
    let two = Forger::new(&net, 2).await;
    let stolen = two.cast(&id, "No", Some(&good), 2).await;
    for (forger, vote) in [(&one, &skipped), (&two, &stolen)] {
        forger.link(&id, vote, TO_VOTES).await;
        let _: () = net
            .call(forger.i, "project", "set_signal", Some("Demand"))
            .await;
    }
    tokio::time::sleep(std::time::Duration::from_secs(15)).await;
    let (skipped, stolen) = (judge.finds(&skipped).await, judge.finds(&stolen).await);
    eprintln!("one change left out: {skipped:?}; somebody else's vote replaced: {stolen:?}");
    assert_ne!(skipped, taken, "changes are counted one by one");
    assert_ne!(stolen, taken, "it replaced somebody else's");
    assert_eq!(seen(&net, 0, &id).await.is(), (2, 0, "Open"));
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_vote_kept_back_until_the_decision_is_made_does_not_undo_it() {
    let net = Net::new(3, 3, "kept-back").await;
    let forger = Forger::new(&net, 2).await;
    let id = propose(&net, 0, "The beds are dug.").await;
    net.settle().await;
    let first = vote(&net, 2, &id, "No").await;
    net.settle().await;
    // Written before the decision, but nobody is told.
    let hidden = forger.cast(&id, "Neutral", Some(&first), 1).await;
    net.settle().await;
    vote(&net, 1, &id, "Yes").await;
    // Everybody but the forger, whose own app knows what it wrote.
    let passed = agreed(&net, &[0, 1], &id, |s| s.is() == (2, 1, "Passed")).await;
    forger.link(&id, &hidden, TO_VOTES).await;
    forger.out().await;
    for i in [0, 1] {
        assert_eq!(seen(&net, i, &id).await, passed, "agent {i}");
    }
    net.shut_down().await;
}
