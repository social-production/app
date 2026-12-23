//! Hand-overs of a request (ADR 0136, 0138): each side signs against its own half, and a
//! mirrored half's signatures are linked from the requesting half too, so both sides read the
//! whole story: sent, received, returned, by whom and when, with notes and photos.

use acting::create_link;
use hdk::prelude::*;
use project_integrity::{AssetMotion, HandOver, HandOverSide, LinkTypes, Proposal, ProposalKind};

/// One signed hand-over, for the hand-over timeline.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StepView {
    pub id: ActionHash,
    pub side: HandOverSide,
    pub signer: AgentPubKey,
    pub at: Timestamp,
    pub note: String,
    pub photos: Vec<EntryHash>,
}

/// The requesting half a request half mirrors, if it is one.
pub(crate) fn source_of(half: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let Some(record) = get(half.clone(), GetOptions::network())? else {
        return Ok(None);
    };
    Ok(match record.entry().to_app_option::<Proposal>() {
        Ok(Some(p)) => match p.kind {
            ProposalKind::Asset(AssetMotion::Request(r)) => r.source,
            _ => None,
        },
        _ => None,
    })
}

/// Link a new hand-over from its request half and, for a mirrored half, from the requesting
/// half too (anyone may read either side's story).
pub(crate) fn link(h: &HandOver, hash: &ActionHash) -> ExternResult<()> {
    create_link(h.request.clone(), hash.clone(), LinkTypes::AssetHistory, ())?;
    if let Some(source) = source_of(&h.request)? {
        create_link(source, hash.clone(), LinkTypes::AssetHistory, ())?;
    }
    Ok(())
}

/// The hand-overs signed for `request`: against it, or against a half that mirrors it.
pub(crate) fn steps(request: &ActionHash) -> ExternResult<Vec<(StepView, HandOver)>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(request.clone(), LinkTypes::AssetHistory)?,
        GetStrategy::Network,
    )?;
    let mut out: Vec<(StepView, HandOver)> = Vec::new();
    for l in links {
        let Some(hash) = l.target.into_action_hash() else {
            continue;
        };
        if out.iter().any(|(s, _)| s.id == hash) {
            continue;
        }
        let Some(record) = get(hash.clone(), GetOptions::network())? else {
            continue;
        };
        let Ok(Some(h)) = record.entry().to_app_option::<HandOver>() else {
            continue;
        };
        if &h.request != request && source_of(&h.request)?.as_ref() != Some(request) {
            continue;
        }
        let origin = migrate_origin::origin(&record);
        out.push((
            StepView {
                id: hash,
                side: h.side,
                signer: origin.author,
                at: origin.time,
                note: h.note.clone(),
                photos: h.photos.clone(),
            },
            h,
        ));
    }
    out.sort_by_key(|(s, _)| s.at);
    Ok(out)
}

/// Just the hashes and entries, as the loan readers want them.
pub(crate) fn hand_overs(request: &ActionHash) -> ExternResult<Vec<(ActionHash, HandOver)>> {
    Ok(steps(request)?
        .into_iter()
        .map(|(s, h)| (s.id, h))
        .collect())
}
