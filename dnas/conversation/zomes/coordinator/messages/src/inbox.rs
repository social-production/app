//! The inbox (the base cell of the conversation role, ADR 0043): an invitation is a link on the
//! invited person's key whose tag is the chat's seed, encrypted from sender to recipient. Only
//! the recipient can read which chat it is; who invited whom is visible to the network.
//! Invitations to private events (ADR 0061) travel the same way, carrying the event's seed.

use std::collections::BTreeSet;

use acting::{create_link, query, Opener};
use hdk::prelude::*;
use messages_integrity::{network, Admission, LinkTypes, Listed, Network};
use sp_core::conversation::{chat_seed, INBOX_TAG_MAX};

use crate::guest;

#[derive(Serialize, Deserialize, Debug)]
pub struct InviteInput {
    pub to: AgentPubKey,
    /// The chat's (or private event's) clone network seed.
    pub seed: String,
    /// The chat's `admit` for them, which they join with (none for a private event).
    #[serde(default)]
    pub proof: Option<SerializedBytes>,
}

/// A chat someone invited you to (you included: your own chats are in your inbox too).
#[derive(Serialize, Deserialize, Debug)]
pub struct Invitation {
    pub from: AgentPubKey,
    pub seed: String,
    pub at: Timestamp,
    /// The membrane proof to join the chat with, from any invitation that carried one.
    pub proof: Option<SerializedBytes>,
}

/// The kind of note that says an invitation was declined (`acting::keep`).
const DECLINED: &str = "declined";

/// What an invitation seals: the seed and, for a chat, the admission.
type Sealed = (String, Option<SerializedBytes>);

pub fn inbox_only() -> ExternResult<()> {
    match network()? {
        Network::Inbox => Ok(()),
        Network::Chat(..) => Err(guest("Invitations go through the inbox cell.")),
    }
}

/// Tell `to` about a chat. Its seed reaches only them; send one to yourself too, so your
/// other devices and a restored account find the chat.
#[hdk_extern]
pub fn send_invite(input: InviteInput) -> ExternResult<()> {
    inbox_only()?;
    if !is_invitable(&input.seed) {
        return Err(guest("That isn't a chat or a private event."));
    }
    let plain =
        ExternIO::encode::<Sealed>((input.seed, input.proof)).map_err(|e| wasm_error!(e))?;
    let tag = acting::seal(&input.to, plain.0)?;
    if tag.len() > INBOX_TAG_MAX {
        return Err(guest("That chat's name is too long to send."));
    }
    create_link(input.to, acting::me()?, LinkTypes::Inbox, LinkTag(tag))?;
    Ok(())
}

fn open(opener: &Opener, from: &AgentPubKey, tag: &[u8]) -> Option<Sealed> {
    let (seed, proof): Sealed = ExternIO(opener.open(from, tag)?).decode().ok()?;
    is_invitable(&seed).then_some((seed, proof))
}

/// A chat seed, or a private event's (`<creator>.private|organized.<nonce>`).
pub fn is_invitable(seed: &str) -> bool {
    chat_seed(seed).is_some() || sp_event::Audience::of_seed(seed).is_private()
}

/// Every chat you were invited to and haven't deleted, oldest first, each once. Invitations that don't open
/// (not for you, or damaged) are skipped.
#[hdk_extern]
pub fn inbox() -> ExternResult<Vec<Invitation>> {
    inbox_only()?;
    let me = acting::me()?;
    let opener = Opener::new()?;
    let mut found: Vec<(AgentPubKey, Vec<u8>, Timestamp)> = own_links_to(&me)?;
    let links = migrate_origin::get_links(
        LinkQuery::try_new(me.clone(), LinkTypes::Inbox)?,
        GetStrategy::default(),
    )?;
    found.extend(links.into_iter().map(|l| (l.author, l.tag.0, l.timestamp)));
    found.sort_by_key(|(_, _, at)| *at);
    let mut out: Vec<Invitation> = Vec::new();
    for (from, tag, at) in found {
        let Some((seed, proof)) = open(&opener, &from, &tag) else {
            continue;
        };
        match out.iter_mut().find(|i| i.seed == seed) {
            // Your note to yourself may come first; the inviter's carries the admission.
            Some(first) => first.proof = better(first.proof.take(), proof),
            None => out.push(Invitation {
                from,
                seed,
                at,
                proof,
            }),
        }
    }
    // Chats you deleted stay away, on every device (ADR 0197).
    let gone = crate::deleting::deleted_seeds()?;
    out.retain(|i| !gone.contains(&i.seed));
    for i in &mut out {
        // As this device joins with it: the admission, with its own pass.
        let admission = i.proof.take().map(whole).transpose()?;
        i.proof = acting::joining(admission, &i.seed)?;
    }
    Ok(out)
}

/// After a network reset an admission by a manager names their grant in the old chat, and what lets
/// someone's devices in is a note they, or a member who moved the chat, sent since (`moved.rs`).
fn better(
    first: Option<SerializedBytes>,
    other: Option<SerializedBytes>,
) -> Option<SerializedBytes> {
    let listed = |p: &SerializedBytes| Listed::try_from(p.clone()).is_ok();
    if other.as_ref().is_some_and(listed) && !first.as_ref().is_some_and(listed) {
        return other;
    }
    first.or(other)
}

/// An admission with its inviter's pass in it, when what was read here holds that. The chat may
/// have moved to a new network, where the pass it names isn't (ADR 0188).
fn whole(admission: SerializedBytes) -> ExternResult<SerializedBytes> {
    let Ok(mut read) = Admission::try_from(admission.clone()) else {
        return Ok(admission);
    };
    let Some((device, _)) = &read.device else {
        return Ok(admission);
    };
    read.pass = migrate_origin::start_seen(device)
        .and_then(|start| pass_proof::joined(&start)?.pass)
        .filter(|pass| pass.person == read.inviter);
    SerializedBytes::try_from(read).map_err(|e| wasm_error!(e))
}

/// The membrane proof this device starts a chat or a private event of its own with, whose seed is
/// `seed`: its pass, or nothing when its key is the person.
#[hdk_extern]
pub fn joining(seed: String) -> ExternResult<Option<SerializedBytes>> {
    acting::joining(None, &seed)
}

/// Invitations you sent yourself, from your own chain (shown before gossip).
fn own_links_to(me: &AgentPubKey) -> ExternResult<Vec<(AgentPubKey, Vec<u8>, Timestamp)>> {
    let scoped: ScopedLinkType = LinkTypes::Inbox.try_into()?;
    let base = AnyLinkableHash::from(me.clone());
    let creates = query(ChainQueryFilter::new().action_type(ActionType::CreateLink))?;
    Ok(creates
        .iter()
        .filter_map(|r| match &r.action().data {
            ActionData::CreateLink(c)
                if c.zome_index == scoped.zome_index
                    && c.link_type == scoped.zome_type
                    && c.base_address == base =>
            {
                Some((
                    me.clone(),
                    acting::own_tag(&c.tag).to_vec(),
                    migrate_origin::time(r),
                ))
            }
            _ => None,
        })
        .collect())
}

/// Decline an invitation to a private event or community (web's `answerInvite`, ADR 0061):
/// a note only your devices read, so the invite stays hidden on all of them.
#[hdk_extern]
pub fn decline_invite(seed: String) -> ExternResult<()> {
    inbox_only()?;
    if !is_invitable(&seed) {
        return Err(guest("That isn't a chat or a private event."));
    }
    if declined_invites(())?.contains(&seed) {
        return Ok(());
    }
    acting::keep(DECLINED, seed, Some(true))
}

/// The seeds of the invitations you declined.
#[hdk_extern]
pub fn declined_invites() -> ExternResult<Vec<String>> {
    inbox_only()?;
    let kept: Vec<(Timestamp, String, bool)> = acting::kept(DECLINED)?;
    let seeds: BTreeSet<String> = kept.into_iter().map(|(_, seed, _)| seed).collect();
    Ok(seeds.into_iter().collect())
}
