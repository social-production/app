//! Social Production patch (ADR 0194): what validators refused is left out of every read, and
//! nothing else is. How to run these: the ADR.

use super::*;
use crate::query::link::GetLinksFilter;
use holochain_keystore::WarrantOpExt;
use holochain_types::warrant::WarrantOp;
use holochain_zome_types::prelude::{LinkTypeFilter, SignedAction};
use holochain_zome_types::warrant::{ChainIntegrityWarrant, SignedWarrant, Warrant, WarrantProof};

type Store = DhtStore<DbWrite<Dht>>;

async fn store() -> Store {
    DhtStore::new_test(dht_id()).await.unwrap()
}

fn base() -> AnyLinkableHash {
    AnyLinkableHash::from_raw_36_and_type(vec![9u8; 36], holo_hash::hash_type::AnyLinkable::Entry)
}

fn action_of(op: &DhtOpHashed) -> ActionHash {
    ActionHash::with_data_sync(chain_op_action(op.as_content()))
}

/// The links a reader gets on `base()`, by `get_links`; `get_links_details` must list the same ones
/// as not deleted.
async fn read(store: &Store) -> Vec<ActionHash> {
    let any = LinkTypeFilter::Dependencies(vec![0.into()]);
    let read = store.as_read();
    let links = read
        .get_links(&base(), &any, None, &GetLinksFilter::default())
        .await
        .unwrap();
    let mut links: Vec<_> = links.into_iter().map(|l| l.create_link_hash).collect();
    links.sort();
    let details = read.get_link_details(&base(), &any, None).await.unwrap();
    let mut live: Vec<_> = details
        .into_iter()
        .filter(|(_, deletes)| deletes.is_empty())
        .map(|(create, _)| create.as_hash().clone())
        .collect();
    live.sort();
    assert_eq!(links, live);
    links
}

async fn warrant(store: &Store, author: &AgentPubKey, action: &ActionHash) {
    let warrant = vec![build_invalid_chain_op_warrant(author, action, 77)];
    let now = Timestamp::from_micros(9);
    store
        .record_locally_validated_warrants(warrant)
        .await
        .unwrap();
    store.integrate_ready_ops(now).await.unwrap();
}

/// Keep `op`'s action as a node that keeps nothing for others does: as another node served it.
async fn fetched(store: &Store, op: &DhtOpHashed, kind: ChainOpType) {
    let signed = signed_action(op);
    let (action, signature) = (signed.data().clone(), signed.signature().clone());
    let status = Some(ValidationStatus::Valid);
    let ops = RenderedOps {
        entry: None,
        ops: vec![RenderedOp::new(action, signature, status, kind).unwrap()],
        warrant: None,
    };
    store.cache_chain_ops(&ops).await.unwrap();
}

fn signed_action(op: &DhtOpHashed) -> SignedAction {
    match op.as_content() {
        DhtOp::ChainOp(op) => op.signed_action().clone(),
        DhtOp::WarrantOp(_) => panic!("expected a ChainOp"),
    }
}

/// Somebody's word, signed, that the op of `kind` of `op`'s action was refused.
async fn word(op: &DhtOpHashed, kind: ChainOpType) -> WarrantOp {
    let signed = signed_action(op);
    let action_author = signed.data().author().clone();
    let proof = ChainIntegrityWarrant::InvalidChainOp {
        action_author: action_author.clone(),
        action: (action_of(op), signed.signature().clone()),
        chain_op_type: kind,
        reason: "told".into(),
    };
    by_somebody(proof, action_author).await
}

async fn by_somebody(proof: ChainIntegrityWarrant, about: AgentPubKey) -> WarrantOp {
    let keystore = holochain_keystore::test_keystore();
    let somebody = keystore.new_sign_keypair_random().await.unwrap();
    let now = Timestamp::from_micros(5);
    let warrant = Warrant::new(WarrantProof::ChainIntegrity(proof), somebody, now, about);
    WarrantOp::sign(&keystore, warrant).await.unwrap()
}

async fn told(store: &Store, word: WarrantOp) {
    store
        .stage_warrants_for_validation(vec![word])
        .await
        .unwrap();
}

#[tokio::test]
async fn a_refused_link_is_left_out_and_told_only_with_its_warrant() {
    let store = store().await;
    let good = make_create_link_op(&base(), 1);
    let bad = make_create_link_op(&base(), 2);
    let (good_hash, bad_hash) = (action_of(&good), action_of(&bad));
    integrate_link_op(&store, good, AppOutcome::Accepted, 1).await;
    integrate_link_op(&store, bad, AppOutcome::Rejected, 2).await;
    assert_eq!(read(&store).await, vec![good_hash.clone()]);
    assert!(store.as_read().is_refused(&bad_hash).await.unwrap());
    assert!(!store.as_read().is_refused(&good_hash).await.unwrap());

    // An answer with a refusal nobody can prove is dropped whole by the node that asked.
    let told = || async {
        let rows = store.as_read().get_authority_link_creates(&base()).await;
        rows.unwrap()
            .into_iter()
            .map(|(a, s)| (a.as_hash().clone(), s))
            .collect::<HashMap<_, _>>()
    };
    let only = HashMap::from([(good_hash.clone(), ValidationStatus::Valid)]);
    assert_eq!(told().await, only);
    warrant(&store, &agent(2), &bad_hash).await;
    let mut both = only;
    both.insert(bad_hash, ValidationStatus::Rejected);
    assert_eq!(told().await, both);
}

#[tokio::test]
async fn a_refused_delete_takes_nothing_away() {
    let store = store().await;
    let link = make_create_link_op(&base(), 1);
    let made = action_of(&link);
    integrate_link_op(&store, link, AppOutcome::Accepted, 1).await;
    let refused = make_delete_link_op(&base(), &made, 2);
    integrate_link_op(&store, refused, AppOutcome::Rejected, 2).await;
    assert_eq!(read(&store).await, vec![made.clone()]);

    let real = make_delete_link_op(&base(), &made, 1);
    integrate_link_op(&store, real, AppOutcome::Accepted, 3).await;
    assert!(read(&store).await.is_empty());
}

/// The op that stores the whole record of `op`'s action.
fn record_op(op: &DhtOpHashed) -> DhtOpHashed {
    let kind = ChainOpType::CreateRecord;
    let op = ChainOp::from_type(kind, signed_action(op), OpEntry::ActionOnly);
    DhtOpHashed::from_content_sync(DhtOp::ChainOp(Box::new(op)))
}

/// Validators judge a record's operations one by one. A refused delete of a link can come with a
/// record of it that they took: the record counts as refused, whichever came first.
#[tokio::test]
async fn one_refused_operation_refuses_the_record() {
    let store = store().await;
    let link = make_create_link_op(&base(), 1);
    let made = action_of(&link);
    integrate_link_op(&store, link, AppOutcome::Accepted, 1).await;
    let delete = make_delete_link_op(&base(), &made, 2);
    let hash = action_of(&delete);
    let record = record_op(&delete);
    integrate_link_op(&store, delete, AppOutcome::Rejected, 2).await;
    integrate_link_op(&store, record, AppOutcome::Accepted, 3).await;
    assert!(store.as_read().is_refused(&hash).await.unwrap());
    assert_eq!(read(&store).await, vec![made]);
}

/// Judge `op`, and integrate everything that has a verdict by now.
async fn judge(store: &Store, op: &DhtOpHashed, app: AppOutcome) {
    let hash = op.as_hash().clone();
    let sys = vec![(hash.clone(), SysOutcome::Accepted)];
    store
        .record_chain_op_sys_validation_outcomes(sys)
        .await
        .unwrap();
    store
        .record_app_validation_outcomes(vec![(hash, app)])
        .await
        .unwrap();
    let now = Timestamp::from_micros(4);
    store.integrate_ready_ops(now).await.unwrap();
}

/// The op that refuses a delete can be judged after another of the same delete. Until then the delete
/// isn't refused, but it takes nothing away either: what it is about may be honest.
#[tokio::test]
async fn a_delete_takes_effect_only_once_it_is_judged() {
    for verdict in [AppOutcome::Rejected, AppOutcome::Accepted] {
        let store = store().await;
        let link = make_create_link_op(&base(), 1);
        let made = action_of(&link);
        integrate_link_op(&store, link, AppOutcome::Accepted, 1).await;
        let delete = make_delete_link_op(&base(), &made, 2);
        let record = record_op(&delete);
        let ops = vec![(delete.clone(), false), (record.clone(), false)];
        store.record_incoming_ops(ops).await.unwrap();

        judge(&store, &record, AppOutcome::Accepted).await;
        assert_eq!(read(&store).await, vec![made.clone()], "waiting");
        judge(&store, &delete, verdict).await;
        let left = match verdict {
            AppOutcome::Rejected => vec![made],
            _ => Vec::new(),
        };
        assert_eq!(read(&store).await, left);
    }
}

/// A node that keeps nothing hears "fine" from one node and "refused" from another.
#[tokio::test(flavor = "multi_thread")]
async fn what_a_node_is_told_is_refused_stays_out_until_its_own_check_clears_it() {
    let store = store().await;
    let link = make_create_link_op(&base(), 1);
    let made = action_of(&link);
    let kind = ChainOpType::CreateLink;
    fetched(&store, &link, kind).await;
    assert_eq!(read(&store).await, vec![made.clone()], "not known: shown");
    assert!(!store.take_must_check());
    told(&store, word(&link, kind).await).await;
    assert!(read(&store).await.is_empty());
    assert!(store.take_must_check(), "and looked into at once");
    assert!(!store.take_must_check());
    fetched(&store, &link, kind).await;
    assert!(read(&store).await.is_empty(), "being told it's fine again");

    // The warrant turns out wrong: this node checks the record and takes it.
    integrate_link_op(&store, link.clone(), AppOutcome::Accepted, 1).await;
    assert_eq!(read(&store).await, vec![made.clone()]);
    told(&store, word(&link, kind).await).await;
    assert_eq!(read(&store).await, vec![made], "its own word counts");
}

/// Only what this node can check for itself hides a record, or it could stay hidden for ever: the
/// author's own signature on the warrant, about an op the record's author sends.
#[tokio::test(flavor = "multi_thread")]
async fn a_word_that_cant_be_checked_hides_nothing() {
    let store = store().await;
    let link = make_create_link_op(&base(), 1);
    let made = action_of(&link);
    fetched(&store, &link, ChainOpType::CreateLink).await;

    let author = signed_action(&link).data().author().clone();
    let other = (
        action_of(&make_create_link_op(&base(), 2)),
        Signature([7; 64]),
    );
    let fork = ChainIntegrityWarrant::ChainFork {
        chain_author: author.clone(),
        action_pair: (other.clone(), other),
        seq: 1,
    };
    told(&store, by_somebody(fork, author).await).await;
    told(&store, word(&link, ChainOpType::UpdateRecord).await).await;
    let signed = word(&link, ChainOpType::CreateLink).await;
    let unsigned = SignedWarrant::new(signed.warrant().clone(), Signature([7; 64]));
    told(&store, WarrantOp::from(unsigned)).await;
    assert_eq!(read(&store).await, vec![made]);
    assert!(!store.take_must_check());
}

#[tokio::test]
async fn a_record_nobody_judged_yet_is_still_found() {
    let store = store().await;
    let (op, _) = build_test_store_record_op_hashed(1);
    let hash = action_of(&op);
    let waiting = vec![(op.clone(), false)];
    store.record_incoming_ops(waiting).await.unwrap();
    let get = || async { store.as_read().get_live_record(&hash, None).await.unwrap() };
    assert!(get().await.is_some(), "waiting for its check");
    integrate_link_op(&store, op, AppOutcome::Rejected, 1).await;
    assert!(get().await.is_none(), "refused");
}

/// Somebody logs in on a node that refused a record of theirs: writing their chain back as their own
/// doesn't make it fine for the others there.
#[tokio::test]
async fn restoring_an_account_does_not_clear_what_was_refused() {
    let store = store().await;
    let (op, _) = build_test_store_record_op_hashed(1);
    let hash = action_of(&op);
    integrate_link_op(&store, op.clone(), AppOutcome::Rejected, 1).await;
    let DhtOp::ChainOp(op) = op.as_content() else {
        panic!("expected a ChainOp");
    };
    let signed = op.signed_action();
    let action = holo_hash::HoloHashed::from_content_sync(signed.data().clone());
    let action = SignedActionHashed::with_presigned(action, signed.signature().clone());
    let entry = holochain_zome_types::prelude::RecordEntry::NotStored;
    let record = holochain_zome_types::prelude::Record::new(action, entry);
    store
        .write_restored_chain(&agent(1), vec![record])
        .await
        .unwrap();
    assert!(store.as_read().is_refused(&hash).await.unwrap());
    let read = store.as_read().get_live_record(&hash, None).await.unwrap();
    assert!(read.is_none());
}
