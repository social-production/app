//! What the neighbourhood keeps to itself: a direct chat, a group and a private event.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{clone_seed, list, photo, v, val, World};

/// A direct chat, a group whose co-manager brings someone in, and a private event.
pub struct Private {
    pub direct: String,
    pub group: String,
    pub event: String,
}

pub async fn private(w: &World) -> (Private, Vec<ActionHash>) {
    let ann = w.key("ann").clone();
    let all = Private {
        direct: clone_seed(&ann, "direct"),
        group: clone_seed(&ann, "group"),
        event: clone_seed(&ann, "private"),
    };
    let mut messages = Vec::new();
    for (seed, title) in [(&all.direct, None), (&all.group, Some("Seeds"))] {
        Box::pin(w.join("ann", "conversation", seed)).await;
        let start = v!({ "members": vec![w.key("bob")], "title": title });
        let () = w.on("ann", seed, ("messages", "start_chat"), start).await;
        Box::pin(invite(w, "ann", "bob", seed)).await;
        Box::pin(w.join("bob", "conversation", seed)).await;
        messages.extend(Box::pin(chat(w, seed, title.is_some())).await);
    }
    let manager = v!({ "agent": w.key("bob"), "on": true });
    let () = w
        .on("ann", &all.group, ("messages", "set_manager"), manager)
        .await;
    let () = w
        .on(
            "bob",
            &all.group,
            ("messages", "add_member"),
            val(w.key("cara")),
        )
        .await;
    Box::pin(invite(w, "bob", "cara", &all.group)).await;
    Box::pin(w.join("cara", "conversation", &all.group)).await;
    let hello =
        v!({ "body": "Hello all", "reply_to": None::<&ActionHash>, "attachments": list(vec![]) });
    messages.push(
        w.on("cara", &all.group, ("messages", "post_message"), hello)
            .await,
    );

    Box::pin(event(w, &all.event)).await;
    (all, messages)
}

/// Ann's birthday, which Bob comes to; and an invitation Cara declines.
async fn event(w: &World, seed: &str) {
    Box::pin(w.join("ann", "project", seed)).await;
    let party = v!({
        "title": "Ann's birthday", "description": "Cake.", "mode": "event", "subtype": "standard",
        "location_label": "Ann's", "phase": "Proposal", "tags": list(vec![]),
    });
    let _: ActionHash = w
        .on("ann", seed, ("project", "create_charter"), party)
        .await;
    let to = v!({ "to": w.key("bob"), "seed": seed, "proof": Value::Nil });
    let () = w
        .on("ann", "conversation", ("messages", "send_invite"), to)
        .await;
    Box::pin(w.join("bob", "project", seed)).await;
    let _: Value = w
        .on(
            "bob",
            seed,
            ("project", "join"),
            v!({ "input": Value::Nil }),
        )
        .await;
    let post = v!({ "body": "I'll bring candles", "reply_to": None::<&ActionHash>, "attachments": list(vec![]) });
    let post = v!({ "input": post });
    let _: ActionHash = w
        .on("bob", seed, ("discussion", "post_message"), post)
        .await;
    let declined = clone_seed(w.key("bob"), "private");
    let () = w
        .on(
            "cara",
            "conversation",
            ("messages", "decline_invite"),
            val(declined),
        )
        .await;
}

/// What the app does to bring somebody in: an admission, sealed to their inbox.
pub async fn invite(w: &World, who: &str, whom: &str, seed: &str) {
    let whom = val(w.key(whom));
    let proof: Value = w.on(who, seed, ("messages", "admit"), whom.clone()).await;
    let to = v!({ "to": whom, "seed": seed, "proof": proof });
    let () = w
        .on(who, "conversation", ("messages", "send_invite"), to)
        .await;
}

/// `seed`'s chat, which `ann` started: talk, files, edits, pins, a call, read marks, settings.
pub async fn chat(w: &World, seed: &str, group: bool) -> Vec<ActionHash> {
    let m = |f| ("messages", f);
    let post = |body: &str, to: Option<&ActionHash>, files: Vec<Value>| v!({ "body": body, "reply_to": to, "attachments": list(files) });
    let part: ActionHash = w
        .on("ann", seed, m("upload_chunk"), Value::Binary(photo(4)))
        .await;
    let file = v!({ "kind": "image", "name": "apples.jpg", "mime": "image/jpeg", "size": 5_000, "chunks": vec![&part] });
    let first: ActionHash = w
        .on(
            "ann",
            seed,
            m("post_message"),
            post("Apples on Saturday?", None, vec![file]),
        )
        .await;
    let reply: ActionHash = w
        .on(
            "bob",
            seed,
            m("post_message"),
            post("Yes, 10 am", Some(&first), vec![]),
        )
        .await;
    let gone: ActionHash = w
        .on("bob", seed, m("post_message"), post("Oops", None, vec![]))
        .await;
    let () = w.on("bob", seed, m("delete_message"), val(&gone)).await;
    let edit = v!({ "id": &reply, "body": "Yes, 11 am" });
    let () = w.on("bob", seed, m("edit_message"), edit).await;
    let pin = v!({ "id": &first, "pinned": true });
    let () = w.on("ann", seed, m("pin_message"), pin).await;
    if !group {
        let call = v!({ "call_id": "call-1", "outcome": "completed", "seconds": 252 });
        let () = w.on("bob", seed, m("log_call"), call).await;
    }
    let () = w.on("bob", seed, m("mark_read"), Value::Nil).await;
    let prefs = v!({ "pinned": true, "muted": true, "hidden": Value::Nil });
    let () = w.on("bob", seed, m("set_prefs"), prefs).await;
    vec![first, reply]
}
