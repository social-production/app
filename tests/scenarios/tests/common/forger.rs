//! Somebody with a changed app (ADR 0191, 0194): records written past the coordinator, straight
//! onto their own chain, without the check a real app does first. And what validators made of them.

use std::time::{Duration, Instant};

use holochain::prelude::*;
use holochain::sweettest::{SweetCell, SweetConductor};
use holochain::test_utils::host_fn_caller::HostFnCaller;
use serde::Serialize;

/// The zome each DNA lists first, second and third (`dna.yaml`), as links and entries name them.
pub type Zome = u8;

#[allow(missing_debug_implementations)]
pub struct Forger {
    pub host: HostFnCaller,
    zome: Zome,
}

/// Every kind of operation a record sends out; one refused is enough to refuse the record.
const KINDS: [ChainOpType; 9] = [
    ChainOpType::CreateRecord,
    ChainOpType::CreateEntry,
    ChainOpType::AgentActivity,
    ChainOpType::UpdateEntry,
    ChainOpType::UpdateRecord,
    ChainOpType::DeleteEntry,
    ChainOpType::DeleteRecord,
    ChainOpType::CreateLink,
    ChainOpType::DeleteLink,
];

impl Forger {
    /// `cell`'s agent, writing as the integrity zome `zome` of the DNA `dna`.
    pub async fn new(who: &SweetConductor, cell: &SweetCell, dna: &str, zome: Zome) -> Self {
        let file = super::load_dna(dna).await;
        let handle = who.raw_handle();
        let at = usize::from(zome);
        let host = HostFnCaller::create_for_zome(cell.cell_id(), &handle, &file, at).await;
        Self { host, zome }
    }

    pub async fn entry<T: Serialize + std::fmt::Debug>(&self, kind: u8, entry: T) -> ActionHash {
        let at = EntryDefLocation::app(self.zome, kind);
        self.host
            .commit_entry(app(entry), at, EntryVisibility::Public)
            .await
    }

    pub async fn update<T: Serialize + std::fmt::Debug>(
        &self,
        original: &ActionHash,
        entry: T,
    ) -> ActionHash {
        self.host.update_entry(app(entry), original.clone()).await
    }

    pub async fn link(
        &self,
        base: impl Into<AnyLinkableHash>,
        target: impl Into<AnyLinkableHash>,
        kind: u8,
        tag: &[u8],
    ) -> ActionHash {
        let tag = LinkTag::new(tag);
        self.host
            .create_link(base.into(), target.into(), self.zome, kind, tag)
            .await
    }

    /// Take `link` away, whoever made it.
    pub async fn unlink(&self, link: &ActionHash) -> ActionHash {
        self.host.delete_link(link.clone()).await
    }

    /// The first link of `kind` on `base`, by `author`.
    #[allow(clippy::default_trait_access)] // the options' type is not re-exported
    pub async fn made_by(
        &self,
        base: impl Into<AnyLinkableHash>,
        kind: u8,
        author: &AgentPubKey,
    ) -> ActionHash {
        let types = LinkTypeFilter::single_type(ZomeIndex(self.zome), LinkType(kind));
        let links = self
            .host
            .get_links(base.into(), types, None, Default::default())
            .await;
        let found = links.into_iter().find(|l| &l.author == author);
        found.expect("the link is there").create_link_hash
    }

    /// Where this node's own agent hangs its links of `kind`.
    pub async fn base_of(&self, kind: u8) -> AnyLinkableHash {
        let (_, _, workspace) = self.host.unpack().await;
        let filter = ChainQueryFilter::new().action_type(ActionType::CreateLink);
        let own = workspace.source_chain().query(filter).await.expect("chain");
        own.iter()
            .find_map(|r| match &r.action().data {
                ActionData::CreateLink(l)
                    if l.link_type == LinkType(kind) && l.zome_index == ZomeIndex(self.zome) =>
                {
                    Some(l.base_address.clone())
                }
                _ => None,
            })
            .expect("a link of this kind")
    }

    /// Whether this node's validators refused the record at `hash`.
    pub async fn refused(&self, hash: &ActionHash) -> bool {
        let store = self.host.dht_store.as_read();
        for kind in KINDS {
            let status = store
                .op_validation_status(hash, kind)
                .await
                .expect("status");
            if status == Some(ValidationStatus::Rejected) {
                return true;
            }
        }
        false
    }
}

fn app<T: Serialize + std::fmt::Debug>(entry: T) -> Entry {
    let bytes = ExternIO::encode(entry).expect("encode").into_vec();
    Entry::app(UnsafeBytes::from(bytes).into()).expect("entry")
}

/// One forgery, and whether readers count it.
#[derive(Debug)]
pub struct Forgery {
    pub what: &'static str,
    pub hash: ActionHash,
    pub counts: bool,
}

/// Wait until every judge refused every one of `hashes`.
pub async fn judged(judges: &[&Forger], hashes: &[(&'static str, ActionHash)]) {
    let started = Instant::now();
    loop {
        let mut waiting = Vec::new();
        for (i, judge) in judges.iter().enumerate() {
            for (what, hash) in hashes {
                if !judge.refused(hash).await {
                    waiting.push((i, *what));
                }
            }
        }
        if waiting.is_empty() {
            return;
        }
        assert!(
            started.elapsed() < Duration::from_mins(2),
            "not refused by (judge, what): {waiting:?}"
        );
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
}

/// Print what counts, then fail if anything does.
pub fn none_counts(at: &str, found: &[Forgery]) {
    for f in found {
        println!("FORGED | {at} | {} | counts: {}", f.what, f.counts);
    }
    let counted: Vec<_> = found.iter().filter(|f| f.counts).map(|f| f.what).collect();
    assert!(
        counted.is_empty(),
        "{at}: refused, but counted: {counted:?}"
    );
}
