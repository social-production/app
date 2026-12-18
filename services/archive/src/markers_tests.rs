//! Tests for web's map markers (`markers.rs`).

use super::*;
use crate::cards::HelpCard;

const FITZROY: (f64, f64) = (-37.8, 144.98);

fn card(id: &str, mode: &str, place: Option<(f64, f64)>) -> ProjectCard {
    ProjectCard {
        id: id.into(),
        network_seed: String::new(),
        creator: String::new(),
        creator_name: String::new(),
        title: id.into(),
        summary: String::new(),
        mode: mode.into(),
        subtype: "standard".into(),
        location_label: "Somewhere".into(),
        phase: String::new(),
        tags: Vec::new(),
        members: 1,
        demand: 0,
        opposition: 0,
        created_at: 0,
        last_activity_at: 0,
        latest_update: None,
        comment_count: 0,
        help: None,
        scheduled_at: None,
        usual_at: None,
        moderation: None,
        place: place.map(|(latitude, longitude)| CardPlace {
            latitude,
            longitude,
            precision: "approximate".into(),
        }),
        activities: Vec::new(),
        next_activity: None,
        online: false,
        picture: None,
        cover: None,
        fund: None,
        links: Vec::new(),
    }
}

fn query(filter: &str) -> MarkerQuery<'_> {
    MarkerQuery {
        center: FITZROY,
        radius_km: 25.0,
        filter,
        upcoming_only: true,
        limit: 200,
        now: 1_000,
        span: None,
    }
}

#[test]
fn pins_nearby_physical_places_only() {
    let cards = [
        card("near", "productive", Some((-37.81, 144.96))),
        card("far", "productive", Some((-33.87, 151.21))), // Sydney
        card("online", "productive", None),
        card("thread", "thread", Some(FITZROY)),
    ];
    let ids: Vec<String> = markers(&cards, &query("all"))
        .into_iter()
        .map(|m| m.id)
        .collect();
    assert_eq!(ids, ["near"]);
    let m = &markers(&cards, &query("all"))[0];
    assert_eq!(
        (m.entity_type, m.href.as_str()),
        ("project", "/projects/near")
    );
    assert_eq!(m.subtitle.as_deref(), Some("Proposal"));
    assert!(
        m.distance_km > 1.0 && m.distance_km < 3.0,
        "{}",
        m.distance_km
    );
}

#[test]
fn timed_items_need_a_time_and_upcoming_ones_come_first() {
    let mut later = card("later", "event", Some(FITZROY));
    later.scheduled_at = Some(9_000);
    let mut soon = card("soon", "help-request", Some(FITZROY));
    soon.help = Some(HelpCard {
        needed_at: Some(2_000),
        ends_at: Some(3_000),
        signup_count: 1,
        slots_needed: 2,
    });
    let mut past = card("past", "event", Some(FITZROY));
    past.scheduled_at = Some(500);
    let unscheduled = card("unscheduled", "event", Some(FITZROY));
    let project = card("project", "collective-service", Some(FITZROY));
    let cards = [later, soon, past, unscheduled, project];
    let ids: Vec<String> = markers(&cards, &query("all"))
        .into_iter()
        .map(|m| m.id)
        .collect();
    assert_eq!(ids, ["soon", "later", "project"]);
    let all = MarkerQuery {
        upcoming_only: false,
        ..query("events")
    };
    let ids: Vec<String> = markers(&cards, &all).into_iter().map(|m| m.id).collect();
    assert_eq!(ids, ["past", "later"]);
    let help = &markers(&cards, &query("help_requests"))[0];
    assert_eq!((help.signup_count, help.slots_needed), (Some(1), Some(2)));
    assert_eq!(help.href, "/help-requests/soon");
}

#[test]
fn removed_items_and_online_places_have_no_pin() {
    let mut removed = card("removed", "productive", Some(FITZROY));
    removed.moderation = Some(crate::index::REMOVED.into());
    assert!(markers(&[removed], &query("all")).is_empty());
    let online = PlaceMirror {
        latitude: None,
        longitude: None,
        precision: "approximate".into(),
        online: true,
    };
    assert_eq!(online.physical(), None);
}

fn activity(id: &str, at: i64, place: ActivityPlace, committed: u32) -> CardActivity {
    CardActivity {
        id: id.into(),
        title: id.into(),
        starts_at: at,
        ends_at: at + 100,
        label: "The shed".into(),
        place,
        committed,
        minimum: 2,
    }
}

#[test]
fn activities_pin_at_their_place_or_their_parents() {
    let shed = CardPlace {
        latitude: -37.79,
        longitude: 144.97,
        precision: "approximate".into(),
    };
    let mut garden = card("garden", "productive", Some(FITZROY));
    garden.activities = vec![
        activity("own", 3_000, ActivityPlace::Own(shed.clone()), 0),
        activity("parent", 2_000, ActivityPlace::Parent, 0),
        activity("online", 2_500, ActivityPlace::Elsewhere, 0),
        activity("past", 500, ActivityPlace::Parent, 0),
    ];
    let found = markers(&[garden], &query("projects"));
    let ids: Vec<&str> = found.iter().map(|m| m.id.as_str()).collect();
    assert_eq!(ids, ["parent", "own", "garden"]);
    let own = &found[1];
    assert_eq!(
        (own.latitude, own.display_label.as_str()),
        (-37.79, "The shed")
    );
    assert_eq!(own.href, "/projects/garden?activity=own");
    assert_eq!(
        (own.activity_source, own.committed_count),
        (Some("project"), Some(0))
    );
    assert_eq!(found[0].display_label, "Somewhere", "the parent's label");
    assert!(markers(&[card("x", "event", None)], &query("events")).is_empty());
}

#[test]
fn services_show_open_spots_and_hide_full_activities() {
    let mut kitchen = card("kitchen", "collective-service", Some(FITZROY));
    kitchen.phase = "Activity".into();
    kitchen.activities = vec![
        activity("full", 2_000, ActivityPlace::Parent, 2),
        activity("open", 3_000, ActivityPlace::Parent, 1),
    ];
    let found = markers(&[kitchen.clone()], &query("all"));
    let ids: Vec<&str> = found.iter().map(|m| m.id.as_str()).collect();
    assert_eq!(ids, ["open", "kitchen"]);
    assert_eq!(found[1].subtitle.as_deref(), Some("Open spots"));
    kitchen.activities.pop();
    let found = markers(&[kitchen], &query("all"));
    assert_eq!(found[0].subtitle.as_deref(), Some("Activity"));
}

#[test]
fn a_span_keeps_timed_items_inside_it_and_every_project() {
    let mut garden = card("garden", "productive", Some(FITZROY));
    garden.activities = vec![
        activity("early", 2_000, ActivityPlace::Parent, 0),
        activity("late", 9_000, ActivityPlace::Parent, 0),
    ];
    let mut fair = card("fair", "event", Some(FITZROY));
    fair.scheduled_at = Some(9_500);
    let q = MarkerQuery {
        span: Some((1_500, 5_000)),
        ..query("all")
    };
    let ids: Vec<String> = markers(&[garden, fair], &q)
        .into_iter()
        .map(|m| m.id)
        .collect();
    assert_eq!(ids, ["early", "garden"]);
}

#[test]
fn a_meetup_keeps_its_pin_without_a_date() {
    let mut meetup = card("hoops", "event", Some((-37.79, 144.98)));
    meetup.subtype = "meetup".into();
    let dated = card("swap", "event", Some((-37.80, 144.97)));
    let cards = [meetup, dated];
    let all = markers(&cards, &query("all"));
    assert_eq!(
        all.len(),
        1,
        "an event waits for its date; a meetup doesn't"
    );
    assert_eq!(all[0].entity_type, "meetup");
    assert_eq!(all[0].href, "/events/hoops");
    assert_eq!(markers(&cards, &query("meetups")).len(), 1);
    assert!(markers(&cards, &query("events")).is_empty());
}
