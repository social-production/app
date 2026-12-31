//! The feed index in a file (ADR 0211): a node that starts again serves what it last knew at
//! once, while its first round reads every space anew. All of it is public already. It is only
//! read by the network version that wrote it: after a reset the old lists are another network's.

use std::hash::{DefaultHasher, Hash, Hasher};
use std::path::Path;

use anyhow::Context;
use serde::{Deserialize, Serialize};

use crate::links::{CardLink, KINDS};
use crate::markers::CardActivity;
use crate::{PeopleIndex, PersonCard, ProjectCard, ProjectIndex};

/// A card with the parts it doesn't send to browsers.
#[derive(Serialize, Deserialize)]
struct KeptCard {
    card: ProjectCard,
    activities: Vec<CardActivity>,
    online: bool,
    links: Vec<KeptLink>,
}

#[derive(Serialize, Deserialize)]
struct KeptLink {
    to: Option<String>,
    to_seed: Option<String>,
    kind: String,
    out: bool,
    active: bool,
    at: i64,
}

#[derive(Serialize, Deserialize)]
struct KeptPerson {
    card: PersonCard,
    paused: bool,
}

#[derive(Serialize, Deserialize)]
struct File {
    version: String,
    cards: Vec<KeptCard>,
    people: Vec<KeptPerson>,
}

impl From<ProjectCard> for KeptCard {
    fn from(mut card: ProjectCard) -> Self {
        let links = std::mem::take(&mut card.links).into_iter();
        Self {
            activities: std::mem::take(&mut card.activities),
            online: card.online,
            links: links
                .map(|l| KeptLink {
                    to: l.to,
                    to_seed: l.to_seed,
                    kind: l.kind.into(),
                    out: l.out,
                    active: l.active,
                    at: l.at,
                })
                .collect(),
            card,
        }
    }
}

impl From<KeptCard> for ProjectCard {
    fn from(kept: KeptCard) -> Self {
        let link = |l: KeptLink| {
            Some(CardLink {
                kind: KINDS.into_iter().find(|k| *k == l.kind)?,
                to: l.to,
                to_seed: l.to_seed,
                out: l.out,
                active: l.active,
                at: l.at,
            })
        };
        Self {
            activities: kept.activities,
            online: kept.online,
            links: kept.links.into_iter().filter_map(link).collect(),
            ..kept.card
        }
    }
}

/// Write both lists to `path`, unless they are what `last` says was written before.
///
/// # Errors
/// When the file can't be written.
pub async fn keep(
    path: &Path,
    version: &str,
    projects: &ProjectIndex,
    people: &PeopleIndex,
    last: &mut Option<u64>,
) -> anyhow::Result<()> {
    let file = File {
        version: version.into(),
        cards: projects
            .by_id()
            .await
            .into_values()
            .map(Into::into)
            .collect(),
        people: people
            .everyone()
            .await
            .into_iter()
            .map(|card| KeptPerson {
                paused: card.paused,
                card,
            })
            .collect(),
    };
    let bytes = serde_json::to_vec(&file)?;
    let mut hasher = DefaultHasher::new();
    bytes.hash(&mut hasher);
    let now = Some(hasher.finish());
    if *last == now {
        return Ok(());
    }
    // In one move, so a node stopped half way leaves the old file whole.
    let half = path.with_extension("half");
    std::fs::write(&half, &bytes).context("write the feed index")?;
    std::fs::rename(&half, path).context("put the feed index in place")?;
    *last = now;
    Ok(())
}

/// Fill both lists from `path`. False when there is nothing this version can use.
pub async fn restore(
    path: &Path,
    version: &str,
    projects: &ProjectIndex,
    people: &PeopleIndex,
) -> bool {
    let Ok(bytes) = std::fs::read(path) else {
        return false;
    };
    let Ok(file) = serde_json::from_slice::<File>(&bytes) else {
        return false; // another build's cards
    };
    if file.version != version || file.cards.is_empty() {
        return false;
    }
    projects
        .replace(file.cards.into_iter().map(Into::into).collect())
        .await;
    let known = file.people.into_iter().map(|p| PersonCard {
        paused: p.paused,
        ..p.card
    });
    people.remember(known.collect()).await;
    true
}

#[cfg(test)]
#[path = "kept_tests.rs"]
mod tests;
