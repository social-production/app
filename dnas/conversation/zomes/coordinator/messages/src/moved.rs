//! Taking a chat to a new network (ADR 0131, 0188). It keeps its seed there and so its people, but
//! an admission names records of the old one: here is the same admission with those in it, and what
//! lets in the devices of people who were invited but have none there yet.

use hdk::prelude::*;
use messages_integrity::{
    is_type, network, Admission, Invite, Leave, Listed, Manager, Network, Papers, UnitEntryTypes,
    GRANTS_MAX,
};
use migrate_proof::{proof_in, MigratedFrom, Start, MAGIC};
use pass_proof::Joining;

use crate::guest;

/// The proof this device joined this chat with, as it can join the same chat after a reset.
#[hdk_extern]
pub fn rejoining(_: ()) -> ExternResult<Option<SerializedBytes>> {
    let filter = ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg);
    let start = hdk::prelude::query(filter)?.pop();
    let Some(ActionData::AgentValidationPkg(start)) = start.map(|r| r.action().data.clone()) else {
        return Err(guest("This chain has no start."));
    };
    let Some(proof) = start.membrane_proof else {
        return Ok(None);
    };
    let proof = SerializedBytes::clone(&proof);
    let Ok(mut joining) = Joining::try_from(proof.clone()) else {
        return Ok(Some(proof));
    };
    if let Some(admission) = joining.admission.take() {
        let admission = SerializedBytes::from(UnsafeBytes::from(admission));
        joining.admission = Some(taken_along(admission)?.bytes().clone());
    }
    let joining = SerializedBytes::try_from(joining).map_err(|e| wasm_error!(e))?;
    Ok(Some(joining))
}

fn taken_along(admission: SerializedBytes) -> ExternResult<SerializedBytes> {
    if let Ok(Listed { listed }) = Listed::try_from(admission.clone()) {
        let papers = grants(listed)?;
        return SerializedBytes::try_from(Papers { papers }).map_err(|e| wasm_error!(e));
    }
    let Ok(mut read) = Admission::try_from(admission.clone()) else {
        return Ok(admission);
    };
    if let (Some((device, _)), None) = (&read.device, &read.pass) {
        let start = acting::start_of(device)?;
        let pass = start.and_then(|s| pass_proof::joined(s.action())?.pass);
        let Some(pass) = pass else {
            return Err(guest("The inviter's device can't be found now."));
        };
        read.pass = Some(pass);
    }
    if let (Some(by), true) = (&read.by, read.grants.is_empty()) {
        read.grants = grants(by.clone())?;
    }
    SerializedBytes::try_from(read).map_err(|e| wasm_error!(e))
}

/// What made somebody a manager (or brought them in) at `by`, and what made its author one, back
/// to the creator, each as it was first signed.
fn grants(by: ActionHash) -> ExternResult<Vec<MigratedFrom>> {
    let mut out = Vec::new();
    let mut next = Some(by);
    while let Some(hash) = next {
        if out.len() > GRANTS_MAX {
            return Err(guest("Too many managers in a row."));
        }
        let Some(record) = get(hash, GetOptions::default())? else {
            return Err(guest("A manager's record can't be found now."));
        };
        next = cited(&record)?;
        out.push(original(&record)?);
    }
    Ok(out)
}

/// How the author of a grant or an invitation managed the chat.
fn cited(record: &Record) -> ExternResult<Option<ActionHash>> {
    let (action, entry) = (record.action(), record.entry());
    let bad = |e: SerializedBytesError| wasm_error!(e);
    Ok(if is_type(action, UnitEntryTypes::Manager)? {
        entry
            .to_app_option::<Manager>()
            .map_err(bad)?
            .and_then(|m| m.by)
    } else if is_type(action, UnitEntryTypes::Leave)? {
        entry
            .to_app_option::<Leave>()
            .map_err(bad)?
            .and_then(|l| l.by)
    } else {
        entry
            .to_app_option::<Invite>()
            .map_err(bad)?
            .and_then(|i| i.by)
    })
}

/// `record` as it was first signed: the proof before it, or one made of it.
fn original(record: &Record) -> ExternResult<MigratedFrom> {
    let before = match record.action().prev_action() {
        Some(prev) => get(prev.clone(), GetOptions::default())?,
        None => None,
    };
    if let Some(proof) = before.as_ref().and_then(proof_in) {
        return Ok(proof);
    }
    let start = acting::start_of(record.action().author())?;
    Ok(MigratedFrom {
        magic: MAGIC.into(),
        action: record.action().clone(),
        signature: record.signature().clone(),
        entry: match record.entry().as_option() {
            Some(Entry::App(bytes)) => Some(bytes.bytes().clone()),
            _ => None,
        },
        start: pass_proof::cited_by(record).and(start).map(|s| Start {
            action: s.action().clone(),
            signature: s.signature().clone(),
        }),
    })
}

/// A person who was invited, and what lets each of their devices in here from now on.
#[derive(Serialize, Deserialize, Debug)]
pub struct Again {
    pub to: AgentPubKey,
    pub seed: String,
    pub proof: SerializedBytes,
}

/// For the invitations by co-managers among `moved`, just written here: a note to send each person's
/// inbox. The admission they have there names the co-manager's grant in the old chat; one by the
/// creator needs nothing but the pass (`inbox::whole`).
#[hdk_extern]
pub fn invited_again(moved: Vec<ActionHash>) -> ExternResult<Vec<Again>> {
    if !matches!(network()?, Network::Chat(..)) {
        return Ok(Vec::new());
    }
    let seed = dna_info()?.modifiers.network_seed;
    let mut out: Vec<Again> = Vec::new();
    for record in migrate_origin::records(moved)?.into_iter().flatten() {
        if !is_type(record.action(), UnitEntryTypes::Invite)? {
            continue;
        }
        let invite: Option<Invite> = record.entry().to_app_option().map_err(|e| wasm_error!(e))?;
        let Some(invite) = invite.filter(|i| i.by.is_some()) else {
            continue;
        };
        let listed = record.action_address().clone();
        out.push(Again {
            to: invite.agent,
            seed: seed.clone(),
            proof: SerializedBytes::try_from(Listed { listed }).map_err(|e| wasm_error!(e))?,
        });
    }
    Ok(out)
}
