//! Loans wherever they are (ADR 0138): a custodian's (from their agent key) and a space's (from
//! its loan path), each read back from its manager's decisions: passed or not, out, overdue,
//! returned (the manager's vote on a "returned" hand-over) or written off. Readers check each
//! `Loans` link against the request it points at, so nobody can file a loan under someone else.

use hdk::prelude::*;
use project_integrity::{
    Asset, AssetMotion, AssetRequest, BorrowFor, HandOverSide, LinkTypes, Proposal, ProposalKind,
};
use sp_asset::loan::{days_overdue, space_key, state};
use sp_governance::Verdict;

use crate::decisions::{self, Decision};
use crate::handovers::hand_overs;

#[derive(Serialize, Deserialize, Debug)]
pub struct LoanView {
    pub request: ActionHash,
    /// The managing project.
    pub manager: ActionHash,
    pub custodian: AgentPubKey,
    pub asset: ActionHash,
    pub asset_name: String,
    pub count: u32,
    pub use_up: bool,
    pub from: Timestamp,
    pub until: Option<Timestamp>,
    pub for_space: Option<BorrowFor>,
    /// The manager's vote: `open`, `passed` or `rejected`.
    pub status: String,
    /// A passed lend's `booked`, `out`, `overdue`, `returned` or `written_off`.
    pub state: Option<String>,
    pub days_overdue: i64,
}

/// A person's loans as custodian.
pub fn of_agent(agent: AgentPubKey) -> ExternResult<Vec<LoanView>> {
    let me = agent.clone();
    read(agent, |author, _| author == &me)
}

/// The loans made for a space.
pub fn of_space(seed: &str) -> ExternResult<Vec<LoanView>> {
    let base = Path::from(space_key(seed)).path_entry_hash()?;
    read(base, |_, r| {
        r.for_space.as_ref().is_some_and(|f| f.seed == seed)
    })
}

/// Overdue loans only: what flags a new request.
pub fn overdue(loans: Vec<LoanView>) -> Vec<LoanView> {
    loans
        .into_iter()
        .filter(|l| l.state.as_deref() == Some("overdue"))
        .collect()
}

fn read(
    base: impl Into<AnyLinkableHash>,
    names: impl Fn(&AgentPubKey, &AssetRequest) -> bool,
) -> ExternResult<Vec<LoanView>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(base, LinkTypes::Loans)?,
        GetStrategy::Network,
    )?;
    let mut out = Vec::new();
    // One replay per managing project, not one per loan (my_loans took 30 s on live).
    let mut replays = std::collections::BTreeMap::<ActionHash, Vec<Decision>>::new();
    for l in links {
        let Some(hash) = l.target.into_action_hash() else {
            continue;
        };
        if out.iter().any(|v: &LoanView| v.request == hash) {
            continue;
        }
        let Some(record) = get(hash.clone(), GetOptions::network())? else {
            continue;
        };
        let author = migrate_origin::author(&record);
        let Ok(Some(p)) = record.entry().to_app_option::<Proposal>() else {
            continue;
        };
        let ProposalKind::Asset(AssetMotion::Request(r)) = p.kind else {
            continue;
        };
        if !names(&author, &r) {
            continue;
        }
        if !replays.contains_key(&p.space) {
            replays.insert(p.space.clone(), decisions::of(&p.space)?);
        }
        let here = &replays[&p.space];
        out.push(view(hash, p.space, author, r, here)?);
    }
    out.sort_by_key(|v| std::cmp::Reverse(v.from));
    Ok(out)
}

/// Whether the manager confirmed the loan's return, and whether it wrote the loan off.
pub fn ended(id: &ActionHash, here: &[Decision]) -> ExternResult<(bool, bool)> {
    let passed = |f: &dyn Fn(&AssetMotion) -> bool| {
        here.iter()
            .any(|d| d.status == Verdict::Passed && d.motion().is_some_and(f))
    };
    let returns: Vec<ActionHash> = hand_overs(id)?
        .into_iter()
        .filter(|(_, h)| h.side == HandOverSide::Returned)
        .map(|(hash, _)| hash)
        .collect();
    let returned = passed(
        &|m| matches!(m, AssetMotion::HandOver { hand_over } if returns.contains(hand_over)),
    );
    let written_off =
        passed(&|m| matches!(m, AssetMotion::WriteOffLoan { request, .. } if request == id));
    Ok((returned, written_off))
}

/// A request's loan state and days overdue, from this manager's decisions.
pub fn state_of(
    id: &ActionHash,
    r: &AssetRequest,
    status: Verdict,
    here: &[Decision],
) -> ExternResult<(Option<String>, i64)> {
    let (returned, written_off) = ended(id, here)?;
    let now = sys_time()?.as_micros();
    let Some(until) = r.until.map(|t| t.as_micros()) else {
        return Ok((None, 0));
    };
    if status != Verdict::Passed || r.use_up {
        return Ok((None, 0));
    }
    let st = state(r.from.as_micros(), until, returned, written_off, now);
    let late = match st {
        sp_asset::loan::LoanState::Overdue => days_overdue(until, now),
        _ => 0,
    };
    Ok((Some(st.id().to_string()), late))
}

/// How many overdue loans flag a request by `custodian` for `seed` (ADR 0138).
pub fn flag_count(custodian: &AgentPubKey, seed: Option<&str>) -> ExternResult<u32> {
    let input = FlagsInput {
        custodian: custodian.clone(),
        for_space: seed.map(str::to_string),
    };
    Ok(u32::try_from(flags(input)?.len()).unwrap_or(u32::MAX))
}

fn view(
    id: ActionHash,
    manager: ActionHash,
    custodian: AgentPubKey,
    r: AssetRequest,
    here: &[Decision],
) -> ExternResult<LoanView> {
    let status = here
        .iter()
        .find(|d| d.id == id)
        .map_or(Verdict::Open, |d| d.status);
    let (st, late) = state_of(&id, &r, status, here)?;
    let asset_name = asset_name(&r.asset)?;
    Ok(LoanView {
        request: id,
        manager,
        custodian,
        asset: r.asset,
        asset_name,
        count: r.count,
        use_up: r.use_up,
        from: r.from,
        until: r.until,
        for_space: r.for_space,
        status: match status {
            Verdict::Passed => "passed",
            Verdict::Rejected => "rejected",
            Verdict::Open => "open",
        }
        .into(),
        state: st,
        days_overdue: late,
    })
}

/// Your loans, for the private My assets page.
#[hdk_extern]
pub fn my_loans(_: ()) -> ExternResult<Vec<LoanView>> {
    of_agent(agent_info()?.agent_initial_pubkey)
}

/// The loans made for a space (by its seed).
#[hdk_extern]
pub fn space_loans(seed: String) -> ExternResult<Vec<LoanView>> {
    of_space(&seed)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct FlagsInput {
    pub custodian: AgentPubKey,
    /// The space the request is for, if any.
    pub for_space: Option<String>,
}

/// What flags a request (ADR 0138): the custodian's overdue loans and the space's. Shown as a
/// warning before requesting and to the lenders while they vote; it never blocks.
#[hdk_extern]
pub fn loan_flags(input: FlagsInput) -> ExternResult<Vec<LoanView>> {
    flags(input)
}

fn flags(input: FlagsInput) -> ExternResult<Vec<LoanView>> {
    let mut out = overdue(of_agent(input.custodian)?);
    if let Some(seed) = &input.for_space {
        for l in overdue(of_space(seed)?) {
            if !out.iter().any(|o| o.request == l.request) {
                out.push(l);
            }
        }
    }
    Ok(out)
}

/// An asset's name, or empty if it can't be read: the borrower's half has no inventory of its own.
pub fn asset_name(asset: &ActionHash) -> ExternResult<String> {
    Ok(get(asset.clone(), GetOptions::network())?
        .and_then(|rec| rec.entry().to_app_option::<Asset>().ok().flatten())
        .map(|a| a.name)
        .unwrap_or_default())
}
