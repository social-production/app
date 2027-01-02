//! Compiles the zomes the first feed needs, while the app is built (ADR 0208).
//!
//!   `ready_make make <happ> <folder> <target>…`   writes <folder>/<target>.bin for each target
//!   `ready_make check <happ> <folder> <target>`   on a computer of that kind: what its own compiler
//!                                                 makes is the same, byte for byte, and it loads

mod compile;

use std::path::{Path, PathBuf};

use anyhow::{anyhow, bail, ensure, Context};
use holochain_types::prelude::{AppBundle, DnaBundle, DnaModifiersOpt};
use ready::{Pack, HASH};

/// What signing up and the first feed with its rail call, besides every network's rules (seen in a
/// trace of a sign-up). `health` is first: the others are packed against it. The rest is compiled on
/// the device behind the page (`native/src/compiling.rs`): it would make the app 5 MB larger still.
const FIRST_FEED: [&str; 10] = [
    "health",
    "identity",
    "project",
    "discussion",
    "relays",
    "notices",
    "messages",
    "assets",
    "index_relay",
    // The app's own index reads it in its first rounds, which can come before the feed shows.
    "holding",
];

struct Zome {
    name: String,
    hash: [u8; HASH],
    code: Vec<u8>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let [what, happ, folder, targets @ ..] = args.as_slice() else {
        bail!("ready_make make|check <happ> <folder> <target>…");
    };
    let zomes = Box::pin(zomes(Path::new(happ))).await?;
    let file = |target: &str| -> PathBuf { Path::new(folder).join(format!("{target}.bin")) };
    std::fs::create_dir_all(folder)?;
    for target in targets {
        match what.as_str() {
            "make" => std::fs::write(file(target), make(&zomes, target)?)?,
            "check" => check(&zomes, target, &std::fs::read(file(target))?)?,
            _ => bail!("make or check, not {what}"),
        }
    }
    Ok(())
}

fn make(zomes: &[Zome], target: &str) -> anyhow::Result<Vec<u8>> {
    let mut compiled = Vec::new();
    for zome in zomes {
        let code = compile::for_target(&zome.code, target).context(zome.name.clone())?;
        compiled.push((zome.hash, code));
    }
    let packed = ready::pack(target, &compiled)?;
    println!("{target}: {} zomes, {} bytes", zomes.len(), packed.len());
    Ok(packed)
}

fn check(zomes: &[Zome], target: &str, packed: &[u8]) -> anyhow::Result<()> {
    let pack = Pack::read(packed, target).ok_or_else(|| anyhow!("not a pack for {target}"))?;
    for zome in zomes {
        let shipped = pack.code(&zome.hash).context(zome.name.clone())?;
        compile::loads(&shipped).context(zome.name.clone())?;
        let here = compile::on_this_computer(&zome.code, target)?;
        ensure!(
            shipped == here,
            "{} differs from this computer's",
            zome.name
        );
    }
    println!(
        "{target}: {} zomes are what this computer makes",
        zomes.len()
    );
    Ok(())
}

/// The zomes to compile, `health` first, each once.
async fn zomes(happ: &Path) -> anyhow::Result<Vec<Zome>> {
    let bytes = std::fs::read(happ).with_context(|| happ.display().to_string())?;
    let app = AppBundle::unpack(bytes.as_slice()).context("unpack hApp")?;
    let mut found: Vec<Zome> = Vec::new();
    for role in app.manifest().app_roles() {
        let path = role.dna.path.context("a role without a DNA")?;
        let dna = app.get_resource(&path).context("missing DNA")?;
        let dna: DnaBundle = mr_bundle::Bundle::unpack(dna.as_ref())?.into();
        let (file, _) = dna.into_dna_file(DnaModifiersOpt::none()).await?;
        let def = file.dna_def();
        let rules = def.integrity_zomes.iter().map(|(name, _)| (name, true));
        let code = def.coordinator_zomes.iter().map(|(name, _)| (name, false));
        for (name, integrity) in rules.chain(code) {
            let hash = def.get_wasm_zome_hash(name)?;
            let hash: [u8; HASH] = hash.get_raw_39().try_into()?;
            let wanted = integrity || FIRST_FEED.contains(&&*name.0);
            if wanted && !found.iter().any(|z| z.hash == hash) {
                found.push(Zome {
                    name: name.0.to_string(),
                    hash,
                    code: file.get_wasm_for_zome(name)?.code.to_vec(),
                });
            }
        }
    }
    found.sort_by_key(|z| z.name != FIRST_FEED[0]); // stable
    for name in FIRST_FEED {
        ensure!(found.iter().any(|z| z.name == name), "no zome {name}");
    }
    Ok(found)
}
