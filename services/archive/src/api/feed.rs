//! `/index/projects`, `people`, `paused` and `scopes`: the project feed with web's sorts and
//! windows, plus search (docs/plans/M2-projects.md). Public, read-only, from this node's index.

use serde::{Deserialize, Serialize};
use sp_index::{FeedQuery, Sort, Window};

use super::{now_micros, Refusal};
use crate::{PeopleIndex, PersonCard, ProjectCard, ProjectIndex, Who};

const PAGE_MAX: usize = 50;
/// The most people one answer lists.
const ALL_MAX: usize = 2_000;
/// The most creators one feed request may filter by (a Home feed of everyone someone follows).
const CREATORS_MAX: usize = 500;
/// Joined channels and communities Home asks for at once.
const TAGS_MAX: usize = 500;

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FeedParams {
    #[serde(default)]
    sort: String,
    #[serde(default)]
    window: String,
    #[serde(default)]
    q: String,
    #[serde(default)]
    offset: usize,
    limit: Option<usize>,
    /// The viewer's UTC offset in minutes east (JS: `-new Date().getTimezoneOffset()`).
    #[serde(default)]
    tz_offset: i32,
    /// Only these people's projects, by agent key, comma-separated: one for a profile's feed,
    /// the people someone follows for web's Home feed.
    #[serde(default)]
    creator: String,
    /// Only items tagged with one of these channels or communities, comma-separated (`#food`,
    /// `@brunswick`, ADR 0068): one for a scope's page, your joined ones for web's Home scope.
    #[serde(default)]
    tag: String,
    /// Posts too (web's Search lists them; feeds keep them to personal pages, ADR 0070).
    #[serde(default)]
    posts: bool,
    /// web's personal feed for this agent: `creator` is who they follow, and their own posts
    /// join it (and with `popular`, everyone else's posts and threads: "Following + popular").
    #[serde(default)]
    me: String,
    #[serde(default)]
    popular: bool,
}

#[derive(Debug, Serialize)]
pub struct FeedPage {
    pub items: Vec<ProjectCard>,
    pub total: usize,
}

fn list(joined: &str, max: usize) -> Vec<&str> {
    joined
        .split(',')
        .filter(|c| !c.is_empty())
        .take(max)
        .collect()
}

/// `GET /index/projects`.
pub async fn projects(index: &ProjectIndex, p: &FeedParams) -> FeedPage {
    let query = FeedQuery {
        sort: Sort::parse(&p.sort),
        window: Window::parse(&p.window),
        search: &p.q,
        now: now_micros(),
        utc_offset_minutes: p.tz_offset.clamp(-14 * 60, 14 * 60),
    };
    let limit = p.limit.unwrap_or(20).min(PAGE_MAX);
    let creators = list(&p.creator, CREATORS_MAX);
    let tags = list(&p.tag, TAGS_MAX);
    let who = if !p.me.is_empty() {
        Who::Personal {
            following: &creators,
            me: &p.me,
            popular: p.popular,
        }
    } else if !creators.is_empty() {
        Who::Creators(&creators)
    } else {
        Who::Anyone {
            with_posts: p.posts,
        }
    };
    let (items, total) = index.page(&query, &who, &tags, p.offset, limit).await;
    FeedPage { items, total }
}

#[derive(Debug, Default, Deserialize)]
pub struct SearchParams {
    #[serde(default)]
    q: String,
    limit: Option<usize>,
    /// People only: everybody, for New message's list.
    #[serde(default)]
    all: bool,
}

/// `GET /index/people?q=`: people whose name or bio matches, for web's Search page; `?all=true`:
/// everybody, by name.
///
/// # Errors
/// 503 `people_not_ready` for everybody, until they have been read once.
pub async fn people(people: &PeopleIndex, p: &SearchParams) -> Result<Vec<PersonCard>, Refusal> {
    if p.all {
        let not_yet = || Refusal::new(Refusal::UNAVAILABLE, "people_not_ready");
        return people.by_name(ALL_MAX).await.ok_or_else(not_yet);
    }
    let limit = p.limit.unwrap_or(20).min(PAGE_MAX);
    Ok(people.search(&p.q, limit).await)
}

/// `GET /index/paused`: agents a bot review paused (web's `bootstrap.pausedUsernames`).
pub async fn paused(people: &PeopleIndex) -> Vec<String> {
    people.paused().await
}

/// `GET /index/scopes?q=`: channels and communities for Discover and tag search (ADR 0068).
pub async fn scopes(index: &ProjectIndex, p: &SearchParams) -> Vec<ProjectCard> {
    index
        .scopes(&p.q, p.limit.unwrap_or(20).min(PAGE_MAX))
        .await
}
