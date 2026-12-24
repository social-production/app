//! What people say in a project, and what it holds: messages with files, edits, votes and reports,
//! an asset and a fund.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{list, photo, public_seed, soon, v, within, World, NONE, NO_HASH};

pub async fn talk(w: &World, space: &ActionHash) -> Vec<ActionHash> {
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
    react(w, space, &first, &reply).await;
    vec![first, reply]
}

/// A vote, a report, a read mark and a note on Bob's profile.
async fn react(w: &World, space: &ActionHash, first: &ActionHash, reply: &ActionHash) {
    let talk = |f| ("discussion", f);
    let up = v!({ "message": first, "direction": 1 });
    let () = w
        .on("cara", "project", talk("vote_message"), within(space, up))
        .await;
    let spam = v!({ "message": reply, "reason": "spam", "description": "An advert" });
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
    let note = v!({ "space": space, "message": reply, "reply_to": w.key("ann"), "excerpt": "Looks great!" });
    let _: ActionHash = w
        .on("bob", "directory", ("identity", "note_comment"), note)
        .await;
}

pub async fn assets(w: &World, space: &ActionHash, body: &ActionHash, image: &EntryHash) {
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
