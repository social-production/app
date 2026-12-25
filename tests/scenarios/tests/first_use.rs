//! The first call in a network prepares only the zomes it uses (ADR 0193). Holochain compiled all
//! of them, to see which have an `init`: on a phone with two cores that held up the first project
//! for longer than a call may take.

use std::time::Instant;

mod common;

use common::phones::World;

/// Of a project's zomes, what reading one needs: its own, `health` (the only one with an `init`),
/// their rules, and `governance`, which `project` asks.
const NEEDED: usize = 6;

#[tokio::test(flavor = "multi_thread")]
async fn a_first_project_prepares_only_what_it_uses() {
    let world = World::new("first-use").await;
    let seed = world.seed().await;
    let space = seed.found_project().await.expect("a project");

    let started = Instant::now();
    let phone = world.just_installed().await;
    println!("opened the account in {:.1?}", started.elapsed());
    let started = Instant::now();
    phone.write_profile("Ann").await.expect("a profile");
    println!("wrote the name in {:.1?}", started.elapsed());
    let started = Instant::now();
    phone.reads_project(&space).await.expect("the project");
    println!("read the first project in {:.1?}", started.elapsed());

    let commons = &world.dnas[1].1;
    let mut prepared = Vec::new();
    for (name, _) in commons.dna_def().all_zomes() {
        let code = commons.get_wasm_for_zome(name).expect("its code").clone();
        let had_to = phone.conductors[0].raw_handle().compile_ahead(code).await;
        if !had_to.expect("compile") {
            prepared.push(name.to_string());
        }
    }
    println!("prepared for it: {prepared:?}");
    phone.close().await;
    seed.close_last().await;
    assert!(prepared.len() <= NEEDED, "{prepared:?}");
}
