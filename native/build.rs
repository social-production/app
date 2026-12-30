//! Besides Tauri's own: the zomes compiled for this computer (`scripts/build-ready.sh`, ADR 0208) go into
//! the program. Without them the app compiles them itself; `SP_READY=1`, as in the builds people
//! download, makes that an error.

use std::path::Path;

fn main() {
    let target = std::env::var("TARGET").unwrap_or_default();
    let happ = Path::new(env!("CARGO_MANIFEST_DIR")).join("../happ");
    let made = happ.join("ready").join(format!("{target}.bin"));
    println!("cargo:rerun-if-changed={}", happ.display());
    println!("cargo:rerun-if-env-changed=SP_READY");
    println!("cargo:rustc-env=SP_TARGET={target}");
    // 32-bit ARM has no compiler to make them with, and an iPhone runs nothing compiled.
    let possible = !target.starts_with("arm") && !target.contains("-ios");
    let zomes = std::fs::read(&made).unwrap_or_default();
    if zomes.is_empty() && possible && std::env::var("SP_READY").is_ok_and(|v| v == "1") {
        println!("cargo:error=no compiled zomes at {}", made.display());
    }
    let out = std::env::var("OUT_DIR").unwrap_or_default();
    if let Err(e) = std::fs::write(Path::new(&out).join("ready.bin"), zomes) {
        println!("cargo:error=ready.bin: {e}");
    }
    tauri_build::build();
}
