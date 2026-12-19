//! `/index/links` (ADR 0154): every link between listed spaces, for the map's links overlay
//! and a Links tab's "Show links on the map". Voted links count once both spaces' approved
//! halves name each other (ADR 0042); automatic links come from the space things moved from.

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::links::CardLink;
use crate::{ProjectCard, ProjectIndex};

#[derive(Debug, Default, Deserialize)]
pub struct LinksParams {
    /// Also send links that ended (severed, loans returned): the map's "Show past links".
    #[serde(default)]
    pub past: bool,
}

/// A space at one end of a link: where its pin is, or none (online, no place).
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkNode {
    pub id: String,
    pub title: String,
    pub mode: String,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkEdge {
    /// Voted links: the two spaces, smaller id first. Automatic: from `a` to `b`.
    pub a: String,
    pub b: String,
    /// `voted`, `lent`, `used`, `produce` or `fund`.
    pub kind: String,
    pub active: bool,
    /// Milliseconds.
    pub at: i64,
}

#[derive(Debug, Serialize)]
pub struct LinksPage {
    pub nodes: Vec<LinkNode>,
    pub edges: Vec<LinkEdge>,
}

/// Where `link` points: its listing id, or the listed space with its seed.
fn target(link: &CardLink, seeds: &BTreeMap<&str, &str>) -> Option<String> {
    link.to.clone().or_else(|| {
        seeds
            .get(link.to_seed.as_deref()?)
            .map(|id| (*id).to_string())
    })
}

/// The links among `cards`.
#[must_use]
pub fn edges(cards: &BTreeMap<String, ProjectCard>, past: bool) -> Vec<LinkEdge> {
    let seeds: BTreeMap<&str, &str> = cards
        .values()
        .map(|c| (c.network_seed.as_str(), c.id.as_str()))
        .collect();
    // Voted: each space's half, keyed by (from, to).
    let mut halves: BTreeMap<(String, String), (bool, i64)> = BTreeMap::new();
    let mut moved: BTreeMap<(String, String, &'static str), (bool, i64)> = BTreeMap::new();
    for card in cards.values() {
        for link in &card.links {
            let Some(to) = target(link, &seeds).filter(|t| cards.contains_key(t) && *t != card.id)
            else {
                continue;
            };
            if link.kind == "voted" {
                halves.insert((card.id.clone(), to), (link.active, link.at));
            } else {
                let entry = moved
                    .entry((card.id.clone(), to, link.kind))
                    .or_insert((false, link.at));
                entry.0 |= link.active;
                entry.1 = entry.1.max(link.at);
            }
        }
    }
    let mut out = Vec::new();
    let mut seen = BTreeSet::new();
    for ((from, to), (active, at)) in &halves {
        let Some((theirs, their_at)) = halves.get(&(to.clone(), from.clone())) else {
            continue; // the other space hasn't approved its half
        };
        let (a, b) = if from < to { (from, to) } else { (to, from) };
        if seen.insert((a.clone(), b.clone())) {
            out.push(LinkEdge {
                a: a.clone(),
                b: b.clone(),
                kind: "voted".into(),
                active: *active && *theirs,
                at: (*at).max(*their_at) / 1000,
            });
        }
    }
    for ((from, to, kind), (active, at)) in moved {
        out.push(LinkEdge {
            a: from,
            b: to,
            kind: kind.into(),
            active,
            at: at / 1000,
        });
    }
    out.retain(|e| past || e.active);
    out
}

/// The page: its links and the spaces at their ends.
pub async fn links(index: &ProjectIndex, p: &LinksParams) -> LinksPage {
    let mut cards = index.by_id().await;
    cards.retain(|_, c| c.moderation.is_none());
    let edges = edges(&cards, p.past);
    let ends: BTreeSet<&String> = edges.iter().flat_map(|e| [&e.a, &e.b]).collect();
    let nodes = ends
        .into_iter()
        .filter_map(|id| cards.get(id))
        .map(|c| {
            let at = place_of(c);
            LinkNode {
                id: c.id.clone(),
                title: c.title.clone(),
                mode: c.mode.clone(),
                latitude: at.map(|p| p.latitude),
                longitude: at.map(|p| p.longitude),
            }
        })
        .collect();
    LinksPage { nodes, edges }
}

/// Where a space's lines end: its own place, else its first session that has one (an event
/// still being planned has no place yet, but its sessions may; owner, 19 Dec: links to it
/// should show).
fn place_of(c: &ProjectCard) -> Option<&crate::markers::CardPlace> {
    c.place.as_ref().or_else(|| {
        c.activities.iter().find_map(|a| match &a.place {
            crate::markers::ActivityPlace::Own(p) => Some(p),
            _ => None,
        })
    })
}
