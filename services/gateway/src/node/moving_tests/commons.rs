//! What the neighbourhood writes in the commons: a project and a service, their decisions, activities,
//! talk and assets.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{list, public_seed, soon, v, val, within, World, NONE, NO_HASH};
use super::talk::{assets, talk};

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
    let project = Box::pin(garden(w)).await;
    Box::pin(decide(w, &project)).await;
    let messages = Box::pin(talk(w, &project)).await;
    Box::pin(assets(w, &project, body, &image)).await;
    let help = charter("Bike repairs", "personal-service", None);
    let service: ActionHash = w
        .on("cara", "project", ("project", "create_charter"), help)
        .await;
    Box::pin(act(w, &service)).await;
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
    // One that stays open, with votes both ways and one of them changed (ADR 0191).
    let news = v!({ "Update": v!({ "body": "The beds are dug." }) });
    let news: ActionHash = w
        .on("bob", "project", governance("propose"), within(space, news))
        .await;
    for choice in ["No", "Yes", "No"] {
        let vote = v!({ "proposal": &news, "choice": choice });
        let _: ActionHash = w
            .on("cara", "project", governance("vote"), within(space, vote))
            .await;
    }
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

/// Ann's project, listed, which the others join.
async fn garden(w: &World) -> ActionHash {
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
    project
}
