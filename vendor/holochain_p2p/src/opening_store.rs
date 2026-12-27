//! Social Production patch (ADR 0187): a network opens after reading its operations a few times.
//!
//! Before a network opens, kitsune2 sorts what this node holds into 512 sectors and some twenty
//! spans of time, and asks the store about each sector and span, one after another: up to ten
//! thousand questions. No index helps with them, so each looks at every operation held, and the
//! more a phone keeps, the longer its app took to start. The spans are the same for every sector.
//! So here each is read once, for all sectors, and kept until the network is open.

use kitsune2_api::*;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;

/// The operations written in one span of time, by location.
type Span = Arc<Vec<(u32, OpId)>>;

/// What was read so far while the network opens.
#[derive(Debug, Default)]
struct Read {
    spans: HashMap<(i64, i64), Span>,
    earliest: Option<Option<Timestamp>>,
}

/// The [`OpStore`] of a network that is opening. Once [`OpeningStore::opened`], it only passes on.
#[derive(Debug)]
pub struct OpeningStore {
    inner: DynOpStore,
    read: Mutex<Option<Read>>,
}

impl OpeningStore {
    /// `inner`, for a network that is opening.
    pub fn new(inner: DynOpStore) -> Self {
        Self {
            inner,
            read: Mutex::new(Some(Read::default())),
        }
    }

    /// The network is open: what is held changes from now on, so the store itself is asked.
    pub async fn opened(&self) {
        *self.read.lock().await = None;
    }

    /// Everything written from `start` to `end`, or `None` once the network is open.
    async fn span(&self, start: Timestamp, end: Timestamp) -> K2Result<Option<Span>> {
        let mut read = self.read.lock().await;
        let Some(read) = read.as_mut() else {
            return Ok(None);
        };
        let key = (start.as_micros(), end.as_micros());
        if let Some(span) = read.spans.get(&key) {
            return Ok(Some(span.clone()));
        }
        let (ids, _) = self
            .inner
            .retrieve_op_hashes_in_time_slice(DhtArc::FULL, start, end)
            .await?;
        let mut ops: Vec<(u32, OpId)> = ids.into_iter().map(|id| (id.loc(), id)).collect();
        // Stable: within one location they stay in the order the store gave.
        ops.sort_by_key(|(location, _)| *location);
        let span: Span = Arc::new(ops);
        read.spans.insert(key, span.clone());
        Ok(Some(span))
    }
}

impl OpStore for OpeningStore {
    /// While opening, the size is 0: it is only used to share operations out, never then.
    fn retrieve_op_hashes_in_time_slice(
        &self,
        arc: DhtArc,
        start: Timestamp,
        end: Timestamp,
    ) -> BoxFut<'_, K2Result<(Vec<OpId>, u32)>> {
        Box::pin(async move {
            if let DhtArc::Arc(from, to) = arc {
                if from <= to {
                    if let Some(span) = self.span(start, end).await? {
                        let first = span.partition_point(|(location, _)| *location < from);
                        let last = span.partition_point(|(location, _)| *location <= to);
                        let ids = span[first..last].iter().map(|(_, id)| id.clone());
                        return Ok((ids.collect(), 0));
                    }
                }
            }
            self.inner
                .retrieve_op_hashes_in_time_slice(arc, start, end)
                .await
        })
    }

    /// While opening, the earliest of all sectors. It only says from when on there is anything to
    /// read, so an earlier time than the sector's own costs a look at an empty span, nothing more.
    fn earliest_timestamp_in_arc(&self, arc: DhtArc) -> BoxFut<'_, K2Result<Option<Timestamp>>> {
        Box::pin(async move {
            let mut read = self.read.lock().await;
            let Some(read) = read.as_mut() else {
                return self.inner.earliest_timestamp_in_arc(arc).await;
            };
            if let Some(earliest) = read.earliest {
                return Ok(earliest);
            }
            let earliest = self.inner.earliest_timestamp_in_arc(DhtArc::FULL).await?;
            read.earliest = Some(earliest);
            Ok(earliest)
        })
    }

    fn process_incoming_ops(&self, ops: Vec<IncomingOp>) -> BoxFut<'_, K2Result<Vec<OpId>>> {
        self.inner.process_incoming_ops(ops)
    }

    fn retrieve_ops(&self, ids: Vec<OpId>) -> BoxFut<'_, K2Result<Vec<MetaOp>>> {
        self.inner.retrieve_ops(ids)
    }

    fn filter_out_existing_ops(&self, ids: Vec<OpId>) -> BoxFut<'_, K2Result<Vec<OpId>>> {
        self.inner.filter_out_existing_ops(ids)
    }

    fn retrieve_op_ids_bounded(
        &self,
        arc: DhtArc,
        start: Timestamp,
        limit_bytes: u32,
    ) -> BoxFut<'_, K2Result<(Vec<OpId>, u32, Timestamp)>> {
        self.inner.retrieve_op_ids_bounded(arc, start, limit_bytes)
    }

    fn store_slice_hash(
        &self,
        arc: DhtArc,
        slice_index: u64,
        slice_hash: bytes::Bytes,
    ) -> BoxFut<'_, K2Result<()>> {
        self.inner.store_slice_hash(arc, slice_index, slice_hash)
    }

    fn slice_hash_count(&self, arc: DhtArc) -> BoxFut<'_, K2Result<u64>> {
        self.inner.slice_hash_count(arc)
    }

    fn retrieve_slice_hash(
        &self,
        arc: DhtArc,
        slice_index: u64,
    ) -> BoxFut<'_, K2Result<Option<bytes::Bytes>>> {
        self.inner.retrieve_slice_hash(arc, slice_index)
    }

    fn retrieve_slice_hashes(&self, arc: DhtArc) -> BoxFut<'_, K2Result<Vec<(u64, bytes::Bytes)>>> {
        self.inner.retrieve_slice_hashes(arc)
    }

    fn query_total_op_count(&self) -> BoxFut<'_, K2Result<u64>> {
        self.inner.query_total_op_count()
    }
}

/// Makes gossip as `orig` does, over an [`OpeningStore`] while it is being made.
#[derive(Debug)]
pub(crate) struct OpeningGossipFactory(pub(crate) DynGossipFactory);

impl GossipFactory for OpeningGossipFactory {
    fn default_config(&self, config: &mut Config) -> K2Result<()> {
        self.0.default_config(config)
    }

    fn validate_config(&self, config: &Config) -> K2Result<()> {
        self.0.validate_config(config)
    }

    fn create(
        &self,
        builder: Arc<Builder>,
        space: SpaceId,
        peers: DynPeerStore,
        local_agents: DynLocalAgentStore,
        peer_meta: DynPeerMetaStore,
        op_store: DynOpStore,
        transport: DynTransport,
        fetch: DynFetch,
    ) -> BoxFut<'static, K2Result<DynGossip>> {
        let orig = self.0.clone();
        Box::pin(async move {
            let opening = Arc::new(OpeningStore::new(op_store));
            let gossip = orig
                .create(
                    builder,
                    space,
                    peers,
                    local_agents,
                    peer_meta,
                    opening.clone(),
                    transport,
                    fetch,
                )
                .await;
            opening.opened().await;
            gossip
        })
    }
}
