//! Project listings: the directory's index of projects (each project lives in its own clone).

use acting::{create_entry, create_link, delete_link, query, update_entry};
use hdk::prelude::*;
use identity_integrity::{EntryTypes, LinkTypes, ProjectListing, UnitEntryTypes};
use sp_governance::projects::{
    check_new_member_project_cap, NEW_PROJECT_CAP, NEW_PROJECT_WINDOW_US,
};

use crate::guest_error;
use crate::records::{action_targets, decode, latest, links};
use crate::standing::{own_entry_times, own_proof};
use crate::takedown;

const ALL_PROJECTS: &str = "all_projects";

/// The listing fields the UI sends; the zome adds the creator's standing proof.
#[derive(Serialize, Deserialize, Debug)]
pub struct ListingInput {
    pub network_seed: String,
    pub title: String,
    pub summary: String,
    pub mode: String,
    pub subtype: String,
    pub location_label: String,
    pub phase: String,
    pub tags: Vec<String>,
    /// A scope's picture and cover (`ScopeImage` hashes, ADR 0109).
    #[serde(default)]
    pub picture: Option<EntryHash>,
    #[serde(default)]
    pub cover: Option<EntryHash>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ListingView {
    /// The original listing action: the project's stable id in the directory.
    pub id: ActionHash,
    pub creator: AgentPubKey,
    pub created_at: Timestamp,
    pub listing: ProjectListing,
}

/// How many more projects the caller may start this week (`None`: no limit).
#[derive(Serialize, Deserialize, Debug)]
pub struct Allowance {
    pub remaining: Option<u32>,
}

pub fn create(input: ListingInput) -> ExternResult<ActionHash> {
    let creator_standing = own_proof()?;
    if creator_standing.is_none() {
        let earlier = own_entry_times(UnitEntryTypes::ProjectListing)?;
        check_new_member_project_cap(&earlier, sys_time()?.as_micros()).map_err(guest_error)?;
    }
    let hash = create_entry(EntryTypes::ProjectListing(to_listing(
        input,
        creator_standing,
    )))?;
    let me = acting::me()?;
    create_link(
        Path::from(ALL_PROJECTS).path_entry_hash()?,
        hash.clone(),
        LinkTypes::AllProjects,
        (),
    )?;
    create_link(me, hash.clone(), LinkTypes::AgentToListings, ())?;
    Ok(hash)
}

pub fn update(id: ActionHash, input: ListingInput) -> ExternResult<ActionHash> {
    let Some(record) = latest(id.clone())? else {
        return Err(guest_error("That project isn't listed."));
    };
    let standing = decode::<ProjectListing>(&record)?.and_then(|l| l.creator_standing);
    update_entry(id, EntryTypes::ProjectListing(to_listing(input, standing)))
}

/// The phase a deleted post's or thread's listing carries (ADR 0151).
pub const DELETED: &str = "Deleted";

/// Delete your own post or thread (ADR 0151): its listing says so (pages that still hold its
/// id show it as deleted) and leaves the directory's lists, so feeds, profiles and the index
/// drop it. Its records stay in its network, as every record does.
#[hdk_extern]
pub fn delete_listing(id: ActionHash) -> ExternResult<()> {
    let Some(record) = latest(id.clone())? else {
        return Err(guest_error("That isn't listed."));
    };
    let me = acting::me()?;
    let Some(original) = get_original(&id)? else {
        return Err(guest_error("That isn't listed."));
    };
    if migrate_origin::author(&original) != me {
        return Err(guest_error("Only its author can delete it."));
    }
    if let Some(mut listing) = decode::<ProjectListing>(&record)? {
        if listing.mode != "post" && listing.mode != "thread" {
            return Err(guest_error("Only posts and threads can be deleted."));
        }
        listing.phase = DELETED.into();
        update_entry(id.clone(), EntryTypes::ProjectListing(listing))?;
    }
    let target = AnyLinkableHash::from(id);
    let all = links(
        Path::from(ALL_PROJECTS).path_entry_hash()?,
        LinkTypes::AllProjects,
    )?;
    let mine = links(me.clone(), LinkTypes::AgentToListings)?;
    for link in all.into_iter().chain(mine) {
        if link.target == target && link.author == me {
            delete_link(link.create_link_hash, GetOptions::default())?;
        }
    }
    Ok(())
}

/// The caller's own posts and threads that aren't deleted, from any of their devices, for taking
/// them all down before the account closes (ADR 0088).
#[hdk_extern]
pub fn my_posts(_: ()) -> ExternResult<Vec<ActionHash>> {
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::App(UnitEntryTypes::ProjectListing.try_into()?))
        .action_type(ActionType::Create)
        .include_entries(true);
    let mut out = Vec::new();
    for record in query(filter)? {
        let post = decode::<ProjectListing>(&record)?
            .is_some_and(|l| l.mode == "post" || l.mode == "thread");
        if !post {
            continue;
        }
        let id = record.action_address().clone();
        let now = latest(id.clone())?.map(|r| decode::<ProjectListing>(&r));
        if let Some(listing) = now.transpose()?.flatten() {
            if listing.phase != DELETED {
                out.push(id);
            }
        }
    }
    Ok(out)
}

/// Every listed project, newest first, each at its latest version.
pub fn list() -> ExternResult<Vec<ListingView>> {
    let mut found = links(
        Path::from(ALL_PROJECTS).path_entry_hash()?,
        LinkTypes::AllProjects,
    )?;
    found.sort_by_key(|l| std::cmp::Reverse(l.timestamp));
    // What a moderator removed is on no list, so indexes drop it at their next look (ADR 0184).
    let gone = takedown::gone_listings()?;
    let mut out = Vec::new();
    for id in action_targets(found) {
        if gone.contains(&id) || out.iter().any(|v: &ListingView| v.id == id) {
            continue;
        }
        if let Some(view) = view(id)? {
            out.push(view);
        }
    }
    Ok(out)
}

/// The phase a listing shows once a moderator removed its space (ADR 0184).
pub const REMOVED: &str = "Removed";

/// One listing. A removed space's says only that: a page that has its link still finds the
/// space, and with it the note that stands in its place, but not its title or words.
pub fn get(id: ActionHash) -> ExternResult<Option<ListingView>> {
    match takedown::gone(vec![id.clone()])?.pop() {
        Some(t) if t.listing.as_ref() == Some(&id) => stub(id, &t.space).map(Some),
        _ => view(id),
    }
}

fn stub(id: ActionHash, space: &ActionHash) -> ExternResult<ListingView> {
    let (author, created_at) = acting::writer_of(&id)?;
    let creator = AgentPubKeyB64::from(author.clone());
    Ok(ListingView {
        id,
        created_at,
        creator: author,
        listing: ProjectListing {
            network_seed: format!("{creator}.space.{}", ActionHashB64::from(space.clone())),
            title: String::new(),
            summary: String::new(),
            mode: "post".into(),
            subtype: String::new(),
            location_label: String::new(),
            phase: REMOVED.into(),
            tags: Vec::new(),
            creator_standing: None,
            picture: None,
            cover: None,
            pass: None,
        },
    })
}

/// The listing of the project whose network seed this is. Seeds name their creator
/// (`<creator key>.<nonce>`), so only that person's listings are looked at.
pub fn by_seed(network_seed: String) -> ExternResult<Option<ListingView>> {
    let Some(creator) = network_seed
        .split_once('.')
        .and_then(|(key, _)| AgentPubKeyB64::from_b64_str(key).ok())
    else {
        return Ok(None);
    };
    let found = links(AgentPubKey::from(creator), LinkTypes::AgentToListings)?;
    for id in action_targets(found) {
        if let Some(view) = get(id)? {
            if view.listing.network_seed == network_seed {
                return Ok(Some(view));
            }
        }
    }
    Ok(None)
}

pub fn allowance() -> ExternResult<Allowance> {
    if own_proof()?.is_some() {
        return Ok(Allowance { remaining: None });
    }
    let now = sys_time()?.as_micros();
    let recent = own_entry_times(UnitEntryTypes::ProjectListing)?
        .into_iter()
        .filter(|t| *t > now - NEW_PROJECT_WINDOW_US)
        .count();
    let left = NEW_PROJECT_CAP.saturating_sub(recent);
    Ok(Allowance {
        remaining: Some(u32::try_from(left).unwrap_or(0)),
    })
}

fn view(id: ActionHash) -> ExternResult<Option<ListingView>> {
    let Some(original) = get_original(&id)? else {
        return Ok(None);
    };
    let Some(record) = latest(id.clone())? else {
        return Ok(None);
    };
    Ok(
        decode::<ProjectListing>(&record)?.map(|listing| ListingView {
            id,
            creator: migrate_origin::author(&original),
            created_at: migrate_origin::time(&original),
            listing,
        }),
    )
}

fn get_original(id: &ActionHash) -> ExternResult<Option<Record>> {
    hdk::prelude::get(id.clone(), GetOptions::default())
}

fn to_listing(
    input: ListingInput,
    creator_standing: Option<identity_integrity::StandingProof>,
) -> ProjectListing {
    ProjectListing {
        pass: None,
        network_seed: input.network_seed,
        title: input.title,
        summary: input.summary,
        mode: input.mode,
        subtype: input.subtype,
        location_label: input.location_label,
        phase: input.phase,
        tags: input.tags,
        creator_standing,
        picture: input.picture,
        cover: input.cover,
    }
}
