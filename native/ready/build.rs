//! What compiled code depends on besides the zome: the compiler's and the runtime's exact versions.
//! App and maker (`make`) take them from the same Cargo.lock, so code from another version is refused.

use std::fmt::Write;

use sha2::{Digest, Sha256};

const MATTERS: [&str; 5] = [
    "wasmer",
    "cranelift",
    "holochain_wasmer",
    "rkyv",
    "target-lexicon",
];

fn main() {
    let lock = concat!(env!("CARGO_MANIFEST_DIR"), "/../../Cargo.lock");
    println!("cargo:rerun-if-changed={lock}");
    println!("cargo:rerun-if-changed=build.rs");
    let all = std::fs::read_to_string(lock).expect("Cargo.lock");
    let mut recipe = Sha256::new();
    for package in all.split("[[package]]") {
        let field = |name: &str| package.lines().find_map(|l| l.strip_prefix(name));
        let name = field("name = \"").unwrap_or_default();
        if MATTERS.iter().any(|m| name.starts_with(m)) {
            recipe.update(name);
            recipe.update(field("version = ").unwrap_or_default());
        }
    }
    let mut hex = String::new();
    for byte in recipe.finalize() {
        let _ = write!(hex, "{byte:02x}"); // writing to a String can't fail
    }
    println!("cargo:rustc-env=RECIPE={hex}");
}
