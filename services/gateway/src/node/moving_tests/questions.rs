//! Everything the app asks about the neighbourhood, for each person.

use holochain::prelude::*;
use rmpv::Value;

use super::commons::Things;
use super::fill::{ask, v, within, World};
use super::private::Private;
use super::see::Ask;

pub fn questions(w: &World, t: &Things, p: &Private, messages: &[ActionHash]) -> Vec<Ask> {
    let nil = || Value::Nil;
    let keys: Vec<&AgentPubKey> = w.people.iter().map(|p| &p.key).collect();
    let mut out = Vec::new();
    for f in [
        "list_people",
        "follow_requests",
        "list_feedback",
        "get_board",
        "list_projects",
        "my_blocks",
        "my_bot_review_notices",
        "founders",
        "project_allowance",
    ] {
        out.push(ask("directory", "identity", f, nil()));
    }
    for f in [
        "get_profile",
        "get_standing",
        "follow_view",
        "get_cover",
        "comments_of",
        "get_bot_review",
        "is_moderator",
    ] {
        out.extend(keys.iter().map(|k| ask("directory", "identity", f, *k)));
    }
    out.push(ask("directory", "identity", "get_people", keys.clone()));
    out.push(ask("directory", "identity", "privacy_of", keys));
    out.push(ask(
        "directory",
        "identity",
        "list_feedback_comments",
        &t.bug,
    ));
    out.push(ask("directory", "holding", "list_holding", nil()));
    out.push(ask("directory", "relays", "list_relays", nil()));
    out.push(ask("conversation", "messages", "inbox", nil()));
    out.push(ask("conversation", "messages", "declined_invites", nil()));
    for f in ["my_spaces", "my_signals"] {
        out.push(ask("project", "project", f, nil()));
    }
    out.push(ask("project", "assets", "my_loans", nil()));
    out.push(ask("project", "discussion", "my_chat_spaces", nil()));
    out.extend(of_spaces(t, p));
    let hashes: Vec<&ActionHash> = t.messages.iter().collect();
    for f in ["message_votes", "message_moderation"] {
        out.push(ask(
            "project",
            "discussion",
            f,
            within(&t.project, hashes.clone()),
        ));
    }
    out.extend(of_chats(p, messages));
    out
}

fn of_spaces(t: &Things, p: &Private) -> Vec<Ask> {
    let nil = || Value::Nil;
    let mut out = Vec::new();
    let of_space = [
        ("project", "get_project"),
        ("project", "my_membership"),
        ("project", "my_organizer_role"),
        ("project", "scope_items"),
        ("governance", "list_proposals"),
        ("governance", "list_plans"),
        ("governance", "list_values"),
        ("governance", "asset_decisions"),
        ("activities", "list_activities"),
        ("activities", "list_availability_rules"),
        ("discussion", "list_messages"),
    ];
    for (zome, f) in of_space {
        for space in [&t.project, &t.service] {
            out.push(ask("project", zome, f, within(space, nil())));
        }
        out.push(ask(&p.event, zome, f, v!({ "input": nil() })));
    }
    out
}

fn of_chats(p: &Private, messages: &[ActionHash]) -> Vec<Ask> {
    let nil = || Value::Nil;
    let mut out = Vec::new();
    for chat in [&p.direct, &p.group] {
        for f in [
            "list_messages",
            "summary",
            "pins",
            "peer_read_at",
            "service_requests",
        ] {
            out.push(ask(chat, "messages", f, nil()));
        }
        let all: Vec<&ActionHash> = messages.iter().collect();
        out.push(ask(chat, "messages", "message_moderation", all));
    }
    out
}
