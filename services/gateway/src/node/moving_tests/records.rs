//! What the neighbourhood writes: one of every kind of record a person can make.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{list, soon, v, val, within, World, NONE};

const NO_HASH: Option<&ActionHash> = None;

/// The spaces and things later calls and questions are about.
pub struct Things {
    pub project: ActionHash,
    pub service: ActionHash,
    pub bug: ActionHash,
    pub messages: Vec<ActionHash>,
}

fn charter(title: &str, mode: &str, picture: Option<&EntryHash>) -> Value {
    v!({
        "title": title, "description": "Growing food together.", "mode": mode,
        "subtype": if mode == "channel" { "open" } else { "standard" }, "location_label": "Melbourne", "phase": "Proposal",
        "tags": list(vec![]), "picture": picture, "cover": Value::Nil,
    })
}

pub fn public_seed(creator: &AgentPubKey, space: &ActionHash) -> String {
    let creator = holo_hash::AgentPubKeyB64::from(creator.clone());
    format!(
        "{creator}.space.{}",
        holo_hash::ActionHashB64::from(space.clone())
    )
}

/// Profiles, vouches, follows, blocks, feedback, covers, votes on people, holding body, relay.
pub async fn directory(w: &World) -> (ActionHash, ActionHash) {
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
    let _: ActionHash = w
        .on("bob", "directory", identity("volunteer_board"), val(true))
        .await;
    let vote = v!({ "account": bob, "vote": "yes" });
    let _: ActionHash = w.on("ann", "directory", identity("vote_board"), vote).await;
    let mark = v!({ "account": cara, "bot": true });
    let _: ActionHash = w
        .on("bob", "directory", identity("set_bot_mark"), mark)
        .await;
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
    (bug, body)
}

pub fn hash(v: &Value) -> ActionHash {
    ActionHash::from_raw_39(v.as_slice().expect("a hash").to_vec())
}

/// A public project with votes, values, plans, activities, talk and reports, and a service.
pub async fn projects(w: &World, bug: ActionHash, body: &ActionHash) -> Things {
    let image = v!({ "mime": "image/png", "bytes": list((0..90).map(Value::from).collect()) });
    let image: EntryHash = w
        .on("ann", "directory", ("identity", "put_scope_image"), image)
        .await;
    let channel = charter("Food", "channel", Some(&image));
    let _: ActionHash = w
        .on("ann", "project", ("project", "create_charter"), channel)
        .await;
    let garden = charter("Garden", "productive", None);
    let project: ActionHash = w
        .on("ann", "project", ("project", "create_charter"), garden)
        .await;
    let listing = v!({
        "network_seed": public_seed(w.key("ann"), &project), "title": "Garden",
        "summary": "Growing food together.", "mode": "productive", "subtype": "standard",
        "location_label": "Melbourne", "phase": "Proposal", "tags": list(vec![val("food")]),
        "picture": Value::Nil, "cover": Value::Nil,
    });
    let _: ActionHash = w
        .on("ann", "directory", ("identity", "create_listing"), listing)
        .await;
    for who in ["bob", "cara"] {
        let _: Value = w
            .on(
                who,
                "project",
                ("project", "join"),
                within(&project, Value::Nil),
            )
            .await;
    }
    let () = w
        .on(
            "bob",
            "project",
            ("project", "set_signal"),
            within(&project, "Demand"),
        )
        .await;
    decide(w, &project).await;
    let messages = talk(w, &project).await;
    assets(w, &project, body, &image).await;
    let help = charter("Bike repairs", "personal-service", None);
    let service: ActionHash = w
        .on("cara", "project", ("project", "create_charter"), help)
        .await;
    act(w, &service).await;
    let hours = v!({ "weekday": 2, "start": 540, "end": 720, "zone": "Australia/Melbourne", "note": "Ring first" });
    let _: ActionHash = w
        .on(
            "cara",
            "project",
            ("activities", "add_availability_rule"),
            within(&service, hours),
        )
        .await;
    Things {
        project,
        service,
        bug,
        messages,
    }
}

/// Something `ann` proposes and everybody agrees to.
async fn agree(w: &World, space: &ActionHash, what: Value) {
    let governance = |f| ("governance", f);
    let it: ActionHash = w
        .on("ann", "project", governance("propose"), within(space, what))
        .await;
    for person in &w.people {
        let cell = w.cell(person, "project").await.expect("the commons");
        let vote = within(space, v!({ "proposal": &it, "choice": "Yes" }));
        // The last vote may come after the count is settled.
        let _: anyhow::Result<ActionHash> = w
            .node
            .call(&person.agent, cell, "governance", "vote", vote)
            .await;
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    }
    let close = governance("close_proposal");
    let _: Value = w.on("ann", "project", close, within(space, &it)).await;
}

async fn decide(w: &World, space: &ActionHash) {
    let governance = |f| ("governance", f);
    let edit =
        v!({ "Edit": v!({ "title": "Community garden", "description": NONE, "location": NONE }) });
    agree(w, space, edit).await;
    // One that stays open, with votes both ways.
    let news = v!({ "Update": v!({ "body": "The beds are dug." }) });
    let news: ActionHash = w
        .on("bob", "project", governance("propose"), within(space, news))
        .await;
    let no = v!({ "proposal": &news, "choice": "No" });
    let _: ActionHash = w
        .on("cara", "project", governance("vote"), within(space, no))
        .await;
    let value: ActionHash = w
        .on(
            "ann",
            "project",
            governance("add_value"),
            within(space, "Open to all"),
        )
        .await;
    let weight = v!({ "value": &value, "importance": 4 });
    let _: ActionHash = w
        .on(
            "bob",
            "project",
            governance("rate_value"),
            within(space, weight),
        )
        .await;
    let phase = v!({ "to": "phase-2", "plan": NO_HASH, "reason": "Enough people want it." });
    agree(w, space, v!({ "Phase": phase })).await;
    let plan = v!({ "Plan": v!({
        "kind": "Production", "title": "Spring beds", "description": "Six beds by the gate.",
        "demand_note": "Covers everyone who asked.", "subtype": "standard", "repository_url": NONE,
        "location": "Allotment 4", "recipients": NONE, "requests": NONE,
        "stages": list(vec![v!({ "title": "Dig", "details": "With forks.", "start_date": NONE, "end_date": NONE })]),
    }) });
    let plan: ActionHash = w
        .on("ann", "project", governance("propose"), within(space, plan))
        .await;
    let vote = v!({ "proposal": &plan, "choice": "Yes" });
    let _: ActionHash = w
        .on("bob", "project", governance("vote"), within(space, vote))
        .await;
}

async fn act(w: &World, space: &ActionHash) {
    let activities = |f| ("activities", f);
    let role = |label: &str| v!({ "label": label, "required": 1, "maximum": NONE, "suggest": w.key("ann") });
    for who in ["ann", "bob"] {
        let nil = within(space, Value::Nil);
        let _: Value = w.on(who, "project", ("project", "join"), nil).await;
    }
    let day = v!({
        "title": "Planting day", "starts_at": soon(1_440), "ends_at": soon(1_560), "online": false,
        "place": "Allotment 4 gate", "meeting_url": NONE, "note": "Bring a bag.",
        "plan_stage": NONE, "roles": list(vec![role("Dig"), role("Cook")]),
    });
    let day: ActionHash = w
        .on(
            "cara",
            "project",
            activities("create_activity"),
            within(space, day),
        )
        .await;
    let dig = v!({ "activity": &day, "role": 0, "ticked": false });
    let _: ActionHash = w
        .on(
            "bob",
            "project",
            activities("take_role"),
            within(space, dig),
        )
        .await;
    // Taken and left again: a link and its delete.
    let cook = v!({ "activity": &day, "role": 1, "ticked": false });
    let _: ActionHash = w
        .on(
            "ann",
            "project",
            activities("take_role"),
            within(space, cook),
        )
        .await;
    let () = w
        .on(
            "ann",
            "project",
            activities("leave_role"),
            within(space, &day),
        )
        .await;
}

async fn talk(w: &World, space: &ActionHash) -> Vec<ActionHash> {
    let talk = |f| ("discussion", f);
    let part: ActionHash = w
        .on(
            "ann",
            "project",
            talk("upload_chunk"),
            Value::Binary(photo(5)),
        )
        .await;
    let file = v!({ "kind": "image", "name": "beds.jpg", "mime": "image/jpeg", "size": 5_000, "chunks": vec![&part] });
    let post = |body: &str, to: Option<&ActionHash>, files: Vec<Value>| {
        within(
            space,
            v!({ "body": body, "reply_to": to, "attachments": list(files) }),
        )
    };
    let first = post("The beds are ready", None, vec![file]);
    let first: ActionHash = w.on("ann", "project", talk("post_message"), first).await;
    let link = format!(
        "Looks great! See /projects/{}",
        public_seed(w.key("ann"), space)
    );
    let reply: ActionHash = w
        .on(
            "bob",
            "project",
            talk("post_message"),
            post(&link, Some(&first), vec![]),
        )
        .await;
    let gone: ActionHash = w
        .on(
            "bob",
            "project",
            talk("post_message"),
            post("Oops", None, vec![]),
        )
        .await;
    let () = w
        .on(
            "bob",
            "project",
            talk("delete_message"),
            within(space, &gone),
        )
        .await;
    let edit = v!({ "message": &reply, "body": format!("{link}!"), "attachments": list(vec![]) });
    let _: ActionHash = w
        .on("bob", "project", talk("edit_message"), within(space, edit))
        .await;
    let up = v!({ "message": &first, "direction": 1 });
    let () = w
        .on("cara", "project", talk("vote_message"), within(space, up))
        .await;
    let spam = v!({ "message": &reply, "reason": "spam", "description": "An advert" });
    let report: Value = w
        .on(
            "cara",
            "project",
            talk("report_message"),
            within(space, spam),
        )
        .await;
    println!("report {report}");
    let () = w
        .on("cara", "project", talk("mark_read"), within(space, soon(0)))
        .await;
    let note = v!({ "space": space, "message": &reply, "reply_to": w.key("ann"), "excerpt": "Looks great!" });
    let _: ActionHash = w
        .on("bob", "directory", ("identity", "note_comment"), note)
        .await;
    vec![first, reply]
}

/// Bytes with a hash's three-byte prefix in them now and then, as any photo has.
pub fn photo(prefixes: usize) -> Vec<u8> {
    let mut out: Vec<u8> = (0..5_000_u32)
        .map(|n| u8::try_from(n * 7 % 251).unwrap_or(0))
        .collect();
    for n in 0..prefixes {
        out[n * 700..n * 700 + 3].copy_from_slice(&[0x84, 0x29, 0x24]);
    }
    out
}

async fn assets(w: &World, space: &ActionHash, body: &ActionHash, image: &EntryHash) {
    let mine: ActionHash = w
        .on(
            "ann",
            "project",
            ("project", "my_membership"),
            within(space, Value::Nil),
        )
        .await;
    let asset = v!({
        "manager": space, "membership": &mine, "holder": body, "name": "Wheelbarrow",
        "category": "tools", "counting": "each", "count": 1, "unit": NONE, "description": "Red",
        "place": NONE, "photos": vec![image], "source": "Donated",
    });
    let asset: ActionHash = w
        .on(
            "ann",
            "project",
            ("assets", "record_asset"),
            within(space, asset),
        )
        .await;
    let accept = v!({ "Asset": v!({ "Accept": v!({ "asset": &asset }) }) });
    let _: ActionHash = w
        .on(
            "ann",
            "project",
            ("governance", "propose"),
            within(space, accept),
        )
        .await;
    let fund = v!({
        "space": space, "membership": &mine, "manager": space, "holder": body,
        "title": "Seedlings", "description": "For planting day.",
        "price_link": "https://example.org/seedlings", "total": 40_000, "currency": "AUD",
        "use_up": true, "deadline": soon(40_000),
    });
    let fund: ActionHash = w
        .on(
            "ann",
            "project",
            ("assets", "start_fund"),
            within(space, fund),
        )
        .await;
    let gift = v!({ "fund": &fund, "amount": 5_000, "donor": v!({ "Named": w.key("bob") }),
        "reference": "pi_1", "refund_of": NO_HASH });
    let _: ActionHash = w
        .on(
            "ann",
            "project",
            ("assets", "record_payment"),
            within(space, gift),
        )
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
