//! Child abuse reports go to the moderators who may act on them (ADR 0184): a copy for each,
//! sealed to their letterbox, so it opens on all their devices and waits if they are offline.
//! There is no public list of such reports, which would lead people to the material. Volunteers
//! nobody voted for aren't told either, for the same reason.

use acting::create_link;
use hdk::prelude::*;
use identity_integrity::{LinkTypes, URGENT_MAX};

use crate::board::Ledger;
use crate::guest_error;
use crate::records::links;

/// Where the reported item is. Never its words, its pictures or what the reporter wrote.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct Urgent {
    pub space: ActionHash,
    /// The space's seed (`<creator>.space.<id>`), which the app opens it by.
    pub seed: String,
    pub item: ActionHash,
    pub kind: String,
    pub report: ActionHash,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TellInput {
    pub urgent: Urgent,
    /// The item's author, who isn't told that it was reported.
    pub author: AgentPubKey,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct UrgentView {
    pub from: AgentPubKey,
    pub at: Timestamp,
    pub urgent: Urgent,
}

/// The most urgent reports a read opens, newest first.
const READ_MAX: usize = 100;

/// Seal the report to every moderator who may act on it. Returns whom, for the notice.
pub fn tell(input: TellInput) -> ExternResult<Vec<AgentPubKey>> {
    let me = acting::me()?;
    let now = sys_time()?.as_micros();
    let plain = ExternIO::encode(&input.urgent).map_err(|e| wasm_error!(e))?.0;
    let mut told = Vec::new();
    for moderator in Ledger::load(now)?.removers(now) {
        if moderator == input.author {
            continue;
        }
        let sealed = acting::seal(&moderator, plain.clone())?;
        if sealed.len() > URGENT_MAX {
            return Err(guest_error("This report is too long to send."));
        }
        create_link(
            moderator.clone(),
            me.clone(),
            LinkTypes::UrgentReports,
            LinkTag(sealed),
        )?;
        told.push(moderator);
    }
    Ok(told)
}

/// The reports sealed to the caller, newest first, one for each report.
pub fn mine() -> ExternResult<Vec<UrgentView>> {
    let mut found = links(acting::me()?, LinkTypes::UrgentReports)?;
    if found.is_empty() {
        return Ok(Vec::new());
    }
    found.sort_by_key(|l| std::cmp::Reverse(l.timestamp));
    let opener = acting::Opener::new()?;
    let mut out: Vec<UrgentView> = Vec::new();
    for l in found.into_iter().take(READ_MAX) {
        let Some(urgent) = opener
            .open(&l.author, &l.tag.0)
            .and_then(|plain| ExternIO(plain).decode::<Urgent>().ok())
        else {
            continue;
        };
        if out.iter().any(|u| u.urgent.report == urgent.report) {
            continue;
        }
        out.push(UrgentView {
            from: l.author,
            at: l.timestamp,
            urgent,
        });
    }
    Ok(out)
}
