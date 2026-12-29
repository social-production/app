//! Our copy of Holochain reads only the records a `query` asks for (ADR 0205). Every zome call asks
//! who is calling that way, so it must find exactly what reading the whole chain finds.

use holochain::prelude::*;
use holochain::sweettest::{SweetCell, SweetConductor, SweetConductorBatch};
use serde::Serialize;

mod common;

use common::net::{charter, Scoped};

#[derive(Serialize, Debug)]
struct Post {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Serialize, Debug)]
struct Edit {
    message: ActionHash,
    body: String,
}

#[derive(Serialize, Debug)]
struct Profile {
    name: String,
    bio: String,
    home_area: String,
}

/// Every question that can be asked of `chain`, one kind of condition at a time and together.
fn questions(chain: &[Record]) -> Vec<ChainQueryFilter> {
    let mut one = vec![ChainQueryFilter::new()];
    let mut kinds = Vec::new();
    for record in chain {
        let kind = record.action().action_type();
        if !kinds.contains(&kind) {
            kinds.push(kind);
            one.push(ChainQueryFilter::new().action_type(kind));
        }
        if let Some(entry_type) = record.action().entry_type() {
            let of_type = ChainQueryFilter::new().entry_type(entry_type.clone());
            if !one.contains(&of_type) {
                one.push(of_type);
            }
        }
        if let Some(entry) = record.action().entry_hash() {
            one.push(ChainQueryFilter::new().entry_hashes([entry.clone()].into()));
        }
    }
    let last = u32::try_from(chain.len() - 1).expect("a short chain");
    let (from, to) = (&chain[2], &chain[chain.len() - 2]);
    let ranges = [
        ChainQueryFilterRange::Unbounded,
        ChainQueryFilterRange::ActionSeqRange(3, last / 2),
        ChainQueryFilterRange::ActionHashRange(
            from.action_address().clone(),
            to.action_address().clone(),
        ),
        ChainQueryFilterRange::ActionHashTerminated(to.action_address().clone(), 4),
    ];
    let mut all = Vec::new();
    for asked in &one {
        for kind in [None, Some(ActionType::Create), Some(ActionType::CreateLink)] {
            for range in &ranges {
                let mut asked = asked.clone().sequence_range(range.clone());
                if let Some(kind) = kind {
                    asked = asked.action_type(kind);
                }
                all.push(asked.clone());
                all.push(asked.clone().include_entries(true));
                all.push(asked.include_entries(true).descending());
            }
        }
    }
    all
}

/// Every kind of record: created, changed and deleted, links made and taken away, and a private one.
async fn write(conductor: &SweetConductor, directory: &SweetCell, cell: &SweetCell) {
    for name in ["Ann", "Anna"] {
        let me = Profile {
            name: name.into(),
            bio: String::new(),
            home_area: String::new(),
        };
        let _: ActionHash = conductor
            .call(&directory.zome("identity"), "set_profile", me)
            .await;
    }
    // The only private entry any of our zomes writes: who may call this device.
    let _: bool = conductor
        .call(&directory.zome("notices"), "enable_notices", ())
        .await;
    let project = cell.zome("project");
    let space: ActionHash = conductor
        .call(&project, "create_charter", charter("productive"))
        .await;
    let talk = cell.zome("discussion");
    let mut said = Vec::new();
    for n in 0..4 {
        let post = Scoped {
            space: space.clone(),
            input: Post {
                body: format!("Message {n}"),
                reply_to: None,
            },
        };
        let id: ActionHash = conductor.call(&talk, "post_message", post).await;
        said.push(id);
    }
    let edit = Scoped {
        space: space.clone(),
        input: Edit {
            message: said[0].clone(),
            body: "Changed".into(),
        },
    };
    let _: ActionHash = conductor.call(&talk, "edit_message", edit).await;
    let gone = Scoped {
        space: space.clone(),
        input: said[1].clone(),
    };
    let () = conductor.call(&talk, "delete_message", gone).await;
    let read = Scoped {
        space,
        input: Timestamp::now(),
    };
    let () = conductor.call(&talk, "mark_read", read).await;
}

/// Ask everything of `cell`'s chain both ways; returns the kinds of record that were on it.
async fn compare(cell: &SweetCell, public_only: bool) -> Vec<ActionType> {
    let store = cell.dht_store().as_read();
    let author = cell.agent_pubkey();
    let mut whole = Vec::new();
    for entries in [false, true] {
        // A question that names nothing reads everything, as upstream always does.
        let everything = ChainQueryFilter::new().include_entries(entries);
        let found = store.source_chain_records(author, &everything, public_only);
        whole.push(found.await.expect("the whole chain"));
    }
    let questions = questions(&whole[1]);
    println!(
        "CHAIN | {} records, {} questions",
        whole[0].len(),
        questions.len()
    );
    let mut found_some = 0;
    for asked in questions {
        let part = store.source_chain_records(author, &asked, public_only);
        let mut part = part.await.expect("what was asked for");
        let mut all = whole[usize::from(asked.include_entries)].clone();
        if asked.order_descending {
            part.reverse();
            all.reverse();
        }
        let expected = asked.filter_records(all);
        found_some += usize::from(!expected.is_empty());
        assert_eq!(asked.filter_records(part), expected, "{asked:?}");
    }
    assert!(found_some > 50, "only {found_some} questions found any");
    let kinds = whole[0].iter().map(|r| r.action().action_type());
    kinds.collect()
}

fn private_entries(records: &[Record]) -> usize {
    let private = |r: &&Record| {
        let kind = r.action().entry_type();
        kind.is_some_and(|t| *t.visibility() == EntryVisibility::Private)
    };
    records.iter().filter(private).count()
}

#[tokio::test(flavor = "multi_thread")]
async fn reading_only_what_is_asked_finds_what_the_whole_chain_holds() {
    use ActionType::{Create, CreateLink, Delete, DeleteLink, Update};

    let mut conductors = SweetConductorBatch::standard(1).await;
    let seed = format!("{}chain-reads", common::COMMONS);
    let cells = common::project_with_directory(&mut conductors, 1, &seed).await;
    let (directory, project) = &cells[0];
    write(&conductors[0], directory, project).await;

    let mut kinds = Vec::new();
    for cell in [directory, project] {
        for public_only in [false, true] {
            kinds.extend(compare(cell, public_only).await);
        }
    }
    for kind in [Create, Update, CreateLink] {
        assert!(kinds.contains(&kind), "no {kind:?} among them");
    }
    assert!(kinds.contains(&Delete) || kinds.contains(&DeleteLink));
    let mut private = 0;
    for cell in [directory, project] {
        let all = ChainQueryFilter::new().include_entries(true);
        let store = cell.dht_store().as_read();
        let found = store.source_chain_records(cell.agent_pubkey(), &all, false);
        private += private_entries(&found.await.expect("the chain"));
    }
    assert!(private > 0, "no private entry among them");
    common::shut_down(conductors).await;
}
