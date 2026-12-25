//! Social Production patch (ADR 0194): what validators refused is left out of every read, and
//! nothing else is. How to run these: `vendor/README.md`.

use super::*;
use crate::query::link::GetLinksFilter;
use holochain_zome_types::prelude::LinkTypeFilter;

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
    let warrant = build_invalid_chain_op_warrant(author, action, 77);
    store
        .record_locally_validated_warrants(vec![warrant])
        .await
        .unwrap();
    store
        .integrate_ready_ops(Timestamp::from_micros(9))
        .await
        .unwrap();
}

/// `op`'s action, as another node serves it.
fn served(op: &DhtOpHashed, kind: ChainOpType, status: ValidationStatus) -> RenderedOps {
    let DhtOp::ChainOp(op) = op.as_content() else {
        panic!("expected a ChainOp");
    };
    let signed = op.signed_action();
    let (action, signature) = (signed.data().clone(), signed.signature().clone());
    RenderedOps {
        entry: None,
        ops: vec![RenderedOp::new(action, signature, Some(status), kind).unwrap()],
        warrant: None,
    }
}

#[tokio::test]
async fn a_refused_link_is_left_out_and_told_only_with_its_warrant() {
    let store = store().await;
    let (good, bad) = (
        make_create_link_op(&base(), 1),
        make_create_link_op(&base(), 2),
    );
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
    let both = HashMap::from([
        (good_hash, ValidationStatus::Valid),
        (bad_hash, ValidationStatus::Rejected),
    ]);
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
    let record = DhtOpHashed::from_content_sync(DhtOp::ChainOp(Box::new(ChainOp::from_type(
        ChainOpType::CreateRecord,
        match delete.as_content() {
            DhtOp::ChainOp(op) => op.signed_action().clone(),
            DhtOp::WarrantOp(_) => unreachable!(),
        },
        OpEntry::ActionOnly,
    ))));
    integrate_link_op(&store, delete, AppOutcome::Rejected, 2).await;
    integrate_link_op(&store, record, AppOutcome::Accepted, 3).await;
    assert!(store.as_read().is_refused(&hash).await.unwrap());
    assert_eq!(read(&store).await, vec![made]);
}

/// A node that keeps nothing hears "fine" from one node and "refused" from another.
#[tokio::test]
async fn what_a_node_is_told_is_refused_stays_out_until_its_own_check_clears_it() {
    let store = store().await;
    let link = make_create_link_op(&base(), 1);
    let made = action_of(&link);
    let fine = served(&link, ChainOpType::CreateLink, ValidationStatus::Valid);
    let refused = served(&link, ChainOpType::CreateLink, ValidationStatus::Rejected);
    store.cache_chain_ops(&fine).await.unwrap();
    assert_eq!(read(&store).await, vec![made.clone()], "not known: shown");
    store.cache_chain_ops(&refused).await.unwrap();
    assert!(read(&store).await.is_empty());
    store.cache_chain_ops(&fine).await.unwrap();
    assert!(
        read(&store).await.is_empty(),
        "saying so again helps nobody"
    );

    // The warrant that came with it turns out wrong: this node checks the record and takes it.
    integrate_link_op(&store, link, AppOutcome::Accepted, 1).await;
    assert_eq!(read(&store).await, vec![made.clone()]);
    store.cache_chain_ops(&refused).await.unwrap();
    assert_eq!(read(&store).await, vec![made], "its own word counts");
}

#[tokio::test]
async fn a_record_nobody_judged_yet_is_still_found() {
    let store = store().await;
    let (op, _) = build_test_store_record_op_hashed(1);
    let hash = action_of(&op);
    store
        .record_incoming_ops(vec![(op.clone(), false)])
        .await
        .unwrap();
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
