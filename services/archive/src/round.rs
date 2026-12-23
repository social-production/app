//! One archivist pass (ADR 0031, 0065): every listed public space lives in the archivist's one
//! commons cell, so nothing is joined per project. A space is re-read when it is new to the
//! index or was written to lately (its `recent.<hour>` bucket); every `FULL_EVERY` rounds all
//! are. Any node holding the commons can run it (the seed node now, desktops next).

use std::collections::{BTreeMap, BTreeSet};

use holo_hash::ActionHashB64;
use holochain_types::prelude::*;

use crate::cards::{
    card, card_activity, help_of, moderation_of, ActivityView, ListingView, ModerationView,
    Profile, ProjectView,
};
use crate::event_time::{event_facts, EventFacts, PlanBoard};
use crate::funds::{fund_of, FundView};
use crate::links::{funded, moved, voted, AssetView, RequestView, Sides};
use crate::spaces::{space_of_seed, Scoped};
use crate::{Calls, ProjectCard, ProjectIndex};

/// Every this many rounds (15 s each) every space is re-read: about every 15 minutes.
const FULL_EVERY: u64 = 60;
/// Every this many rounds the recently written spaces are: about once a minute.
const ACTIVE_EVERY: u64 = 4;

/// The archivist's two cells.
#[derive(Clone, Debug)]
pub struct Cells {
    pub directory: CellId,
    pub commons: CellId,
}

/// A post's or thread's edits (`discussion.post_version`); photos are read by the UI.
#[derive(serde::Deserialize, Debug)]
struct Version {
    title: Option<String>,
    text: Option<String>,
}

impl Version {
    fn apply(self, card: &mut ProjectCard) {
        if let Some(title) = self.title {
            card.title = title;
        }
        if let Some(text) = self.text {
            card.summary = if card.mode == "post" {
                super::posts::post_summary(&text)
            } else {
                sp_core::project::summary_of(&text)
            };
        }
    }
}

/// An edited post or thread shows its author's newest words (ADR 0151).
async fn version_of(calls: &impl Calls, commons: &CellId, space: &ActionHash) -> Version {
    let at = Scoped {
        space: space.clone(),
        input: (),
    };
    calls
        .call(commons, "discussion", "post_version", at)
        .await
        .unwrap_or(Version {
            title: None,
            text: None,
        })
}

/// One pass into `index`. Returns the spaces indexed.
pub async fn archive_round(
    calls: &impl Calls,
    cells: &Cells,
    index: &ProjectIndex,
    round: u64,
) -> anyhow::Result<usize> {
    let listings: Vec<ListingView> = calls
        .call(&cells.directory, "identity", "list_projects", ())
        .await?;
    let full = round.is_multiple_of(FULL_EVERY);
    // Spaces written to this hour or the last; a writer marks a space once an hour, so a
    // marked space is re-read (once a minute) until its hour has passed.
    let active: BTreeSet<ActionHash> = if full || !round.is_multiple_of(ACTIVE_EVERY) {
        BTreeSet::new()
    } else {
        let hour = Timestamp::now().as_micros() / 3_600_000_000;
        let found: Vec<ActionHash> = calls
            .call(
                &cells.commons,
                "project",
                "active_spaces",
                vec![hour - 1, hour],
            )
            .await?;
        found.into_iter().collect()
    };
    let managers = managers(calls, &cells.directory).await;
    let before = index.by_id().await;
    let mut cards = Vec::with_capacity(listings.len());
    for view in listings {
        let Some(space) = space_of_seed(&view.listing.network_seed) else {
            continue; // not a commons space (a listing from before ADR 0065)
        };
        let id = ActionHashB64::from(view.id.clone()).to_string();
        if let Some(card) = before
            .get(&id)
            .filter(|_| !full && !active.contains(&space))
        {
            cards.push(card.clone());
            continue;
        }
        cards.push(Box::pin(read_card(calls, cells, view, space, &managers)).await);
    }
    let count = cards.len();
    index.replace(cards).await;
    Ok(count)
}

/// A space's card: its listing, its live counts and its creator's name.
async fn read_card(
    calls: &impl Calls,
    cells: &Cells,
    view: ListingView,
    space: ActionHash,
    managers: &BTreeMap<ActionHash, String>,
) -> ProjectCard {
    let commons = &cells.commons;
    let at = |input| Scoped {
        space: space.clone(),
        input,
    };
    let project: Option<ProjectView> = calls
        .call(commons, "project", "get_project", at(()))
        .await
        .unwrap_or(None);
    // The username comes with the card, so guests see it without a session.
    let profile: Option<Profile> = calls
        .call(
            &cells.directory,
            "identity",
            "get_profile",
            view.creator.clone(),
        )
        .await
        .unwrap_or(None);
    // Only the count is used; each message is skipped, not decoded.
    let messages: Vec<serde::de::IgnoredAny> = calls
        .call(commons, "discussion", "list_messages", at(()))
        .await
        .unwrap_or_default();
    let help = project.as_ref().is_some_and(ProjectView::is_help_request);
    // Every space's, for the map's activity markers (ADR 0083); a help request's card
    // shows its one activity too.
    let activities: Vec<ActivityView> = calls
        .call(commons, "activities", "list_activities", at(()))
        .await
        .unwrap_or_default();
    let moderation: Option<ModerationView> = calls
        .call(commons, "discussion", "moderation", at(()))
        .await
        .ok();
    let funds: Vec<FundView> = calls
        .call(commons, "assets", "funds", at(()))
        .await
        .unwrap_or_default();
    let edits = matches!(view.listing.mode.as_str(), "post" | "thread");
    let mut card = card(view, project);
    if edits {
        version_of(calls, commons, &space).await.apply(&mut card);
    }
    card.fund = fund_of(&funds);
    card.links = Box::pin(links_of(calls, commons, &space, &card.id, &funds, managers)).await;
    card.moderation = moderation_of(moderation);
    card.help = help.then(|| help_of(&activities));
    card.activities = activities.iter().map(card_activity).collect();
    if card.mode == "event" {
        event_of(calls, commons, &space).await.apply(&mut card);
    }
    card.creator_name = profile.map(|p| p.name).unwrap_or_default();
    card.comment_count = u32::try_from(messages.len()).unwrap_or(u32::MAX);
    card
}

/// An event's start and place (web's `scheduledAt`): its leading approved plan's.
async fn event_of(calls: &impl Calls, commons: &CellId, space: &ActionHash) -> EventFacts {
    let at = Scoped {
        space: space.clone(),
        input: (),
    };
    let board: Option<PlanBoard> = calls
        .call(commons, "governance", "list_plans", at)
        .await
        .ok();
    board.as_ref().map(event_facts).unwrap_or_default()
}

/// Holding bodies by id, each with its management project's listing id (ADR 0136).
async fn managers(calls: &impl Calls, directory: &CellId) -> BTreeMap<ActionHash, String> {
    #[derive(serde::Deserialize, Debug)]
    struct Body {
        id: ActionHash,
        project: Option<ActionHash>,
    }
    let bodies: Vec<Body> = calls
        .call(directory, "holding", "list_holding", ())
        .await
        .unwrap_or_default();
    bodies
        .into_iter()
        .filter_map(|b| Some((b.id, ActionHashB64::from(b.project?).to_string())))
        .collect()
}

/// A space's links (ADR 0154): its voted links, what it lent or gave other spaces, and what
/// its funds bought for a management project.
async fn links_of(
    calls: &impl Calls,
    commons: &CellId,
    space: &ActionHash,
    me: &str,
    funds: &[FundView],
    managers: &BTreeMap<ActionHash, String>,
) -> Vec<crate::links::CardLink> {
    let at = |input| Scoped {
        space: space.clone(),
        input,
    };
    let sides: Option<Sides> = calls
        .call(commons, "governance", "link_sides", at(()))
        .await
        .ok();
    let requests: Vec<RequestView> = calls
        .call(commons, "assets", "requests", at(()))
        .await
        .unwrap_or_default();
    let mut out = sides.as_ref().map(voted).unwrap_or_default();
    if requests.iter().any(|r| r.request.source.is_some()) {
        let assets: Vec<AssetView> = calls
            .call(commons, "assets", "inventory", at(()))
            .await
            .unwrap_or_default();
        out.extend(moved(&requests, &assets));
    }
    let bought: Vec<(String, ActionHash, i64)> = funds
        .iter()
        .map(|f| {
            (
                f.stage.clone(),
                f.fund.holder.clone(),
                f.fund.deadline.as_micros(),
            )
        })
        .collect();
    out.extend(funded(&bought, managers, me));
    out
}
