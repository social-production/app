//! `/index/map-markers` and `/index/region`: web-backend's `/feeds/map-markers` and
//! `/feeds/region` (`app/routers/feeds.py`) over this node's index, with web's parameters,
//! checks and answer shapes (M6 phase 4a and 4c, ADR 0082, 0084). Public: the index holds
//! public spaces only.

use serde::{Deserialize, Serialize};
use sp_index::{window_bounds, Sort, Window};

use super::{now_micros, Refusal};
use crate::{utc_micros, Marker, MarkerQuery, ProjectIndex, RegionItem, RegionQuery};

const DAY: i64 = 86_400_000_000;
/// web's `DEFAULT_RADIUS_KM` and `MAX_RADIUS_KM`.
const RADIUS_DEFAULT: u32 = 25;
const RADIUS_MAX: u32 = 20_000;
/// web's region `limit` bound (`le=100`).
const REGION_PAGE_MAX: usize = 100;

#[derive(Debug, Deserialize)]
pub struct MarkerParams {
    lat: f64,
    lon: f64,
    radius_km: Option<u32>,
    filter: Option<String>,
    upcoming_only: Option<bool>,
    limit: Option<usize>,
    /// `today`, `week`, `month` or `all`, in the viewer's day (the feed's `tzOffset`, minutes
    /// east of UTC, in place of web's zone name).
    window: Option<String>,
    #[serde(default, rename = "tzOffset")]
    tz_offset: i32,
    date_from: Option<String>,
    date_to: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct Center {
    pub latitude: f64,
    pub longitude: f64,
}

/// web's `MapMarkersResponse`.
#[derive(Debug, Serialize)]
pub struct MarkerPage {
    pub total: usize,
    pub radius_km: u32,
    pub center: Center,
    pub window: String,
    pub filter: String,
    pub items: Vec<Marker>,
}

/// web's `validate_region_center` and `normalize_radius_km`: the radius, if both are sound.
fn checked_area(lat: f64, lon: f64, radius_km: Option<u32>) -> Result<u32, Refusal> {
    if !(-90.0..=90.0).contains(&lat) || !(-180.0..=180.0).contains(&lon) {
        return Err(Refusal::invalid("region_coordinates_out_of_range"));
    }
    let radius_km = radius_km.unwrap_or(RADIUS_DEFAULT);
    if !(1..=RADIUS_MAX).contains(&radius_km) {
        return Err(Refusal::invalid("invalid_region_radius"));
    }
    Ok(radius_km)
}

/// web's `_within_window` bounds: the calendar window, narrowed by `date_from`/`date_to`
/// (whole UTC days, `YYYY-MM-DD`; web's `invalid_date_filter` otherwise).
fn span(window: Window, p: &MarkerParams, now: i64) -> Result<Option<(i64, i64)>, Refusal> {
    let day = |d: &Option<String>| -> Result<Option<i64>, Refusal> {
        d.as_deref()
            .map(|d| utc_micros(d, "00:00").ok_or_else(|| Refusal::invalid("invalid_date_filter")))
            .transpose()
    };
    let calendar = window_bounds(window, now, p.tz_offset.clamp(-14 * 60, 14 * 60));
    let (from, to) = (day(&p.date_from)?, day(&p.date_to)?.map(|t| t + DAY));
    if calendar.is_none() && from.is_none() && to.is_none() {
        return Ok(None);
    }
    let (mut lo, mut hi) = calendar.unwrap_or((i64::MIN, i64::MAX));
    lo = lo.max(from.unwrap_or(i64::MIN));
    hi = hi.min(to.unwrap_or(i64::MAX));
    Ok(Some((lo, hi)))
}

fn window_name(window: Window) -> &'static str {
    match window {
        Window::Today => "today",
        Window::Week => "week",
        Window::Month => "month",
        Window::All => "all",
    }
}

/// `GET /index/map-markers`.
pub async fn map_markers(index: &ProjectIndex, p: &MarkerParams) -> Result<MarkerPage, Refusal> {
    let radius_km = checked_area(p.lat, p.lon, p.radius_km)?;
    let filter = match p.filter.as_deref() {
        Some(f @ ("projects" | "events" | "meetups" | "help_requests")) => f.to_owned(),
        _ => "all".to_owned(),
    };
    let window = Window::parse(p.window.as_deref().unwrap_or("all"));
    let now = now_micros();
    let query = MarkerQuery {
        center: (p.lat, p.lon),
        radius_km: f64::from(radius_km),
        filter: &filter,
        upcoming_only: p.upcoming_only.unwrap_or(true),
        limit: p.limit.unwrap_or(200).clamp(1, 500),
        now,
        span: span(window, p, now)?,
    };
    let items = index.markers(&query).await;
    Ok(MarkerPage {
        total: items.len(),
        radius_km,
        center: Center {
            latitude: p.lat,
            longitude: p.lon,
        },
        window: window_name(window).into(),
        filter,
        items,
    })
}

#[derive(Debug, Deserialize)]
pub struct RegionParams {
    lat: f64,
    lon: f64,
    radius_km: Option<u32>,
    #[serde(default)]
    sort: String,
    #[serde(default)]
    window: String,
    #[serde(default)]
    filter: String,
    #[serde(default)]
    include_online: bool,
    /// `soonest`: by when things happen; anything else: nearest first (owner, 2026-11-23).
    #[serde(default)]
    order: String,
    /// Minutes east of UTC, in place of web's zone name (as `/index/projects`).
    #[serde(default, rename = "tzOffset")]
    tz_offset: i32,
    limit: Option<usize>,
    #[serde(default)]
    offset: usize,
}

/// web's region `FeedResponse`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegionPage {
    pub items: Vec<RegionItem>,
    pub total: usize,
    pub sort: &'static str,
    pub window: &'static str,
    pub filter: String,
    pub limit: usize,
    pub offset: usize,
    pub radius_km: u32,
    pub center: Center,
    pub include_online: bool,
}

/// `GET /index/region`: items are the feed's camelCase cards (plus `distanceKm`,
/// `isOnline`) and web's project-activity items.
pub async fn region(index: &ProjectIndex, p: &RegionParams) -> Result<RegionPage, Refusal> {
    let radius_km = checked_area(p.lat, p.lon, p.radius_km)?;
    // web's `normalize_filter`.
    let filter = match p.filter.trim().to_lowercase().as_str() {
        f @ ("projects" | "events" | "meetups" | "help_requests" | "threads") => f.to_owned(),
        _ => "all".to_owned(),
    };
    let (sort, window) = (Sort::parse(&p.sort), Window::parse(&p.window));
    let limit = p.limit.unwrap_or(20).clamp(1, REGION_PAGE_MAX);
    let query = RegionQuery {
        center: (p.lat, p.lon),
        radius_km: f64::from(radius_km),
        sort,
        window,
        filter: &filter,
        include_online: p.include_online,
        soonest: p.order == "soonest",
        utc_offset_minutes: p.tz_offset.clamp(-14 * 60, 14 * 60),
        limit,
        offset: p.offset,
        now: now_micros(),
    };
    let (items, total) = index.region(&query).await;
    Ok(RegionPage {
        items,
        total,
        sort: match sort {
            Sort::Trending => "trending",
            Sort::Recent => "recent",
            Sort::Top => "top",
            Sort::Oldest => "oldest",
        },
        window: window_name(window),
        filter,
        limit,
        offset: p.offset,
        radius_km,
        center: Center {
            latitude: p.lat,
            longitude: p.lon,
        },
        include_online: p.include_online,
    })
}
