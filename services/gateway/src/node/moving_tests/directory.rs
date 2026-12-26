//! What the neighbourhood writes in the directory: who they are, and what they think of each other,
//! of a holding body and of a relay.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{hash, list, v, val, World, NONE, NO_HASH};

pub async fn directory(w: &World) -> (ActionHash, ActionHash) {
    Box::pin(people(w)).await;
    let bug = Box::pin(feedback(w)).await;
    Box::pin(board(w)).await;
    (bug, Box::pin(bodies(w)).await)
}

/// Profiles, vouches, follows, a block and a setting.
async fn people(w: &World) {
    let identity = |f| ("identity", f);
    for (who, bio) in [("ann", "Gardener"), ("bob", "Baker"), ("cara", "Carpenter")] {
        let profile = v!({ "name": who, "bio": bio, "home_area": "Northside",
            "avatar": v!({ "mime": "image/png", "bytes": list((0..40).map(Value::from).collect()) }) });
        let _: ActionHash = w
            .on(who, "directory", identity("set_profile"), profile)
            .await;
    }
    let again = v!({ "name": "ann", "bio": "Gardener and cook", "home_area": "Northside", "avatar": Value::Nil });
    let _: ActionHash = w
        .on("ann", "directory", identity("set_profile"), again)
        .await;
    let (ann, bob, cara) = (w.key("ann"), w.key("bob"), w.key("cara"));
    for (who, whom) in [("ann", bob), ("bob", ann), ("ann", cara)] {
        let _: ActionHash = w.on(who, "directory", identity("vouch"), val(whom)).await;
    }
    let _: bool = w
        .on(
            "cara",
            "directory",
            identity("set_follow_approval"),
            val(true),
        )
        .await;
    for (who, whom) in [("ann", bob), ("bob", cara), ("cara", ann)] {
        let _: Value = w.on(who, "directory", identity("follow"), val(whom)).await;
    }
    let _: ActionHash = w
        .on("cara", "directory", identity("accept_follow"), val(bob))
        .await;
    let () = w.on("cara", "directory", identity("block"), val(bob)).await;
    let _: Value = w
        .on(
            "bob",
            "directory",
            identity("set_privacy"),
            v!({ "name": "hide-posts", "on": true }),
        )
        .await;
    let cover = v!({ "mime": "image/png", "bytes": Value::Binary(vec![7; 300]) });
    let _: Value = w.on("ann", "directory", identity("set_cover"), cover).await;
}

/// A bug, votes on it and a liked comment.
async fn feedback(w: &World) -> ActionHash {
    let identity = |f| ("identity", f);
    let bug = v!({ "kind": "bug", "title": "Links", "description": "They run off the bubble." });
    let bug: Value = w
        .on("ann", "directory", identity("create_feedback"), bug)
        .await;
    let bug = hash(&bug["id"]);
    let vote = v!({ "id": &bug, "direction": "up" });
    let _: Value = w
        .on("bob", "directory", identity("vote_feedback"), vote)
        .await;
    let comment = v!({ "feedback": &bug, "body": "Same on Android.", "reply_to": NO_HASH });
    let comment: Value = w
        .on(
            "bob",
            "directory",
            identity("add_feedback_comment"),
            comment,
        )
        .await;
    let like = v!({ "id": &hash(&comment["id"]), "like": true });
    let _: Value = w
        .on("cara", "directory", identity("like_feedback_comment"), like)
        .await;
    bug
}

/// A candidate for moderator, a vote for them, and a doubt about somebody.
async fn board(w: &World) {
    let identity = |f| ("identity", f);
    let (bob, cara) = (w.key("bob"), w.key("cara"));
    let _: ActionHash = w
        .on("bob", "directory", identity("volunteer_board"), val(true))
        .await;
    let vote = v!({ "account": bob, "vote": "yes" });
    let _: ActionHash = w.on("ann", "directory", identity("vote_board"), vote).await;
    let mark = v!({ "account": cara, "bot": true });
    let _: ActionHash = w
        .on("bob", "directory", identity("set_bot_mark"), mark)
        .await;
}

/// A holding body and a relay, with what people think of them.
async fn bodies(w: &World) -> ActionHash {
    let body = v!({
        "legal_name": "Northside Commons Inc.", "form": "Incorporated association",
        "registration": "A0123456B", "jurisdictions": list(vec![val("AU-VIC")]), "agreement": 1,
        "constitution": NONE, "pay": "https://pay.example.org/northside",
    });
    let body: ActionHash = w
        .on("ann", "directory", ("holding", "apply_holding"), body)
        .await;
    for (who, mark) in [("ann", "support"), ("bob", "support"), ("cara", "oppose")] {
        let mark = v!({ "body": &body, "mark": mark });
        let _: ActionHash = w
            .on(who, "directory", ("holding", "mark_holding"), mark)
            .await;
    }
    let relay = v!({ "name": "Northside relay", "area": "Melbourne" });
    let relay: ActionHash = w
        .on("bob", "directory", ("relays", "apply_relay"), relay)
        .await;
    let mark = v!({ "relay": &relay, "mark": "support" });
    let _: ActionHash = w
        .on("ann", "directory", ("relays", "mark_relay"), mark)
        .await;
    body
}
