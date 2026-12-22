//! What a zome is told about itself (`zome_info`) is worked out once per loaded DNA (ADR 0167).
//! After its coordinator zomes are swapped in a running cell it must be the new DNA's answer,
//! while calls still running on the old DNA keep the old one's.

use holochain::core::ribosome::Ribosome;
use holochain::prelude::*;
use holochain::sweettest::{SweetCell, SweetConductor};

mod common;

use common::load_dna;

async fn told(ribosome: &Ribosome, name: &ZomeName) -> ZomeInfo {
    let zome = ribosome
        .dna_def()
        .get_zome(name)
        .expect("a zome of this DNA");
    let info = ribosome.zome_info(zome).await.expect("zome info");
    assert_eq!(&info.name, name);
    info
}

/// Swap the running cell's coordinator zomes, as a release does.
async fn swap(
    conductor: &mut SweetConductor,
    cell: &SweetCell,
    dna: &DnaFile,
    zomes: CoordinatorZomes,
) -> Ribosome {
    let mut code = Vec::new();
    for wasm in dna.code().values() {
        code.push(DnaWasmHashed::from_content(wasm.clone()).await);
    }
    conductor
        .update_coordinators(cell.cell_id().clone(), zomes, code)
        .await
        .expect("swap the coordinators");
    conductor
        .raw_handle()
        .get_ribosome(cell.cell_id())
        .expect("the running DNA")
}

#[tokio::test(flavor = "multi_thread")]
async fn a_coordinator_update_changes_what_zomes_are_told() {
    let mut conductor = SweetConductor::standard().await;
    let dna = load_dna("project").await;
    let app = conductor
        .setup_app("sp", std::slice::from_ref(&dna))
        .await
        .expect("the app");
    let cell = app.into_cells().remove(0);
    let old = conductor
        .raw_handle()
        .get_ribosome(cell.cell_id())
        .expect("the running DNA");
    let all = dna.dna_def().coordinator_zomes.clone();
    let integrity = dna.dna_def().integrity_zomes.len();
    let place = |i: usize| ZomeIndex(u8::try_from(integrity + i).expect("few zomes"));

    // Each zome is told about itself, and the same when it asks again.
    for (i, (name, _)) in all.iter().enumerate() {
        let info = told(&old, name).await;
        assert_eq!(info.id, place(i));
        assert!(!info.extern_fns.is_empty());
        assert_eq!(info, told(&old, name).await);
    }

    let before = told(&old, &"project".into()).await;

    // A release changes one zome's code and adds a zome (an update keeps the others in place).
    let governance = ZomeName::from("governance");
    let (project, extra) = (ZomeName::from("project"), ZomeName::from("extra"));
    let code = all
        .iter()
        .find(|(n, _)| n == &governance)
        .expect("the governance zome")
        .1
        .clone();
    let new = swap(
        &mut conductor,
        &cell,
        &dna,
        vec![(project.clone(), code.clone()), (extra.clone(), code)],
    )
    .await;
    let functions = told(&old, &governance).await.extern_fns;
    assert_eq!(told(&new, &project).await.extern_fns, functions);
    let added = told(&new, &extra).await;
    assert_eq!((added.id, added.extern_fns), (place(all.len()), functions));

    // A call still running on the old DNA is told what it was before.
    assert_eq!(told(&old, &project).await, before);
}
