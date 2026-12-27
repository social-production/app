//! `import_own`: write exported records again on this network, oldest first.
//!
//! Each record's hashes are swapped (`plan.rs`): own records moved earlier in this batch or given
//! in `known`, then other people's through `proof::moved_to`. A record that still points at a hash
//! nobody has moved waits for a later start. Records with nothing to carry over (genesis,
//! capability grants, the migration's own links, deletes of anything not moved) are dropped.
//!
//! Each record written is preceded by a `MigratedFrom` proof (its old signed action and entry, and
//! the start of its device's chain), so validators judge it at its original time, as its original
//! person's (ADR 0131, 0188). A record that already came from an earlier network carries that first
//! proof on, with a `Moves` entry before it that names the record in the network it comes from
//! now: its old chain holds these right before the record, and the driver never splits them
//! between batches.
//!
//! The pass a record cites is swapped for this device's own here if this device wrote it. In
//! anybody else's it is as it was at first: the proof says who they are.

use hdk::prelude::*;
use migrate_proof::{moves_in, proof_in, MigratedFrom, Moves, Start, Stop, MAGIC, MOVES_MAGIC};

use crate::plan::{app_bytes, app_entry, plan, Swapping, Write, Zomes};
use crate::{proof, ImportBatch, ImportReport};

enum Step {
    Moved(ActionHash),
    Wait,
    Drop,
}

/// The chain the records are from.
struct From<'z> {
    zomes: Zomes<'z>,
    start: Option<Start>,
    /// The pass its records cite.
    pass: Option<ActionHash>,
    /// It is this device's own.
    mine: bool,
}

/// A record's proof from an earlier network, as it stands before it on the old chain.
pub struct Earlier {
    seq: u32,
    pub proof: Record,
    pub stops: Vec<Stop>,
}

pub fn run(batch: ImportBatch) -> ExternResult<ImportReport> {
    let zome_names = dna_info()?.zome_names;
    let this = agent_info()?.agent_initial_pubkey;
    let pass = batch.start.as_ref().map(|s| hash_action(s.action.clone()));
    let from = From {
        zomes: Zomes {
            old: &batch.zomes,
            here: zome_names.iter().map(|z| z.0.to_string()).collect(),
        },
        pass: pass.transpose()?,
        mine: batch
            .start
            .as_ref()
            .is_some_and(|s| s.action.author() == &this),
        start: batch.start,
    };
    let mut swapping = Swapping::new(&batch.known, batch.unmoved);
    let mut report = ImportReport::default();
    let mut stops: Option<(u32, Vec<Stop>)> = None;
    let mut earlier: Option<Earlier> = None;
    for record in &batch.records {
        let seq = record.action().action_seq();
        let next = |at: u32| at + 1 == seq;
        if let Some(moves) = moves_in(record) {
            stops = Some((seq, moves.stops));
            report.dropped += 1;
            continue;
        }
        if proof_in(record).is_some() {
            let stops = stops.take().filter(|(at, _)| next(*at));
            earlier = Some(Earlier {
                seq,
                proof: record.clone(),
                stops: stops.map(|(_, s)| s).unwrap_or_default(),
            });
            report.dropped += 1;
            continue;
        }
        let before = earlier.take().filter(|e| next(e.seq));
        match step(record, &from, &mut swapping, before.as_ref())? {
            Step::Moved(new) => {
                let old = record.action_address().clone();
                swapping.insert(&old, &new);
                proof::link(&record.signed_action, &new)?;
                if let Some(before) = &before {
                    proof::link_earlier(record, before, &new)?;
                }
                report.moved.push((old, new));
            }
            Step::Wait => report.waiting.push(record.action_address().clone()),
            Step::Drop => report.dropped += 1,
        }
    }
    Ok(report)
}

fn step(
    record: &Record,
    from: &From<'_>,
    swapping: &mut Swapping,
    earlier: Option<&Earlier>,
) -> ExternResult<Step> {
    if let Some(cited) = pass_proof::cited_by(record) {
        let own = from.pass.as_ref() == Some(&cited);
        if earlier.is_none() && !own {
            // Without its chain's start nobody can tell whose it is; a pass that isn't its writer's
            // own never said anything.
            return Ok(if from.pass.is_none() {
                Step::Wait
            } else {
                Step::Drop
            });
        }
        let first = earlier.and_then(|e| proof_in(&e.proof));
        match (
            acting::pass()?,
            first.as_ref().and_then(MigratedFrom::cited),
        ) {
            (Some(pass), _) if own && from.mine => swapping.insert(&cited, &pass),
            // As its first proof has it: the one it cites now is another network's too.
            (_, Some(first)) => swapping.insert(&cited, &first),
            _ => swapping.insert(&cited, &cited),
        }
    }
    let write = match plan(record, &from.zomes, swapping)? {
        None => return Ok(Step::Drop),
        Some(Err(_)) => return Ok(Step::Wait),
        Some(Ok(write)) => write,
    };
    // Right before the record, so it is the record's previous action.
    prove(record, from, earlier)?;
    write_again(write).map(Step::Moved)
}

fn prove(record: &Record, from: &From<'_>, earlier: Option<&Earlier>) -> ExternResult<()> {
    let Some(earlier) = earlier else {
        // A delete can't cite the pass, so its proof always says whose device it was.
        let says_who = pass_proof::cited_by(record).is_some()
            || matches!(
                record.action().data,
                ActionData::Delete(_) | ActionData::DeleteLink(_)
            );
        let proof = MigratedFrom {
            magic: MAGIC.into(),
            action: record.action().clone(),
            signature: record.signature().clone(),
            entry: app_bytes(record),
            start: from
                .start
                .clone()
                .filter(|s| says_who && pass_of(s).is_some()),
        };
        create_entry(health_integrity::EntryTypes::MigratedFrom(proof))?;
        return Ok(());
    };
    let mut stops = earlier.stops.clone();
    stops.push(Stop {
        record: record.action().clone(),
        proof: earlier.proof.action().clone(),
    });
    let magic = MOVES_MAGIC.into();
    create_entry(health_integrity::EntryTypes::Moves(Moves { magic, stops }))?;
    // The very same bytes: `Moves` tells by their hash that it is the same proof.
    let Some(bytes) = app_bytes(&earlier.proof) else {
        return Ok(());
    };
    create(CreateInput::new(
        EntryDefLocation::App(AppEntryDefLocation {
            zome_index: ZomeIndex(0),
            entry_def_index: EntryDefIndex(migrate_proof::ENTRY_INDEX),
        }),
        EntryVisibility::Public,
        app_entry(bytes),
        ChainTopOrdering::Strict,
    ))?;
    Ok(())
}

fn pass_of(start: &Start) -> Option<pass_proof::Pass> {
    pass_proof::joined(&start.action)?.pass
}

fn write_again(write: Write) -> ExternResult<ActionHash> {
    match write {
        Write::Create(input) => create(input),
        Write::Update(original, entry) => update(UpdateInput {
            original_action_address: original,
            entry,
            chain_top_ordering: ChainTopOrdering::Strict,
        }),
        Write::Delete(target) => delete(target),
        Write::Link(input) => HDK.with(|h| h.borrow().create_link(input)),
        Write::Unlink(link) => delete_link(link, GetOptions::default()),
    }
}
