//! The zomes the first feed needs come compiled with the app (ADR 0208): compiling them took 40 to 60 s,
//! which somebody quick to sign up waited for. They sit in the signed program itself and are never read
//! from a folder. Any that can't be used are compiled on the device, as all of them were before.

use std::sync::{LazyLock, Mutex};

use holo_hash::WasmHash;
use holochain::core::ribosome::real_ribosome::module_cache::{Shipped, SHIPPED};
use ready::Pack;

/// A static, not a const: see `HAPP`.
static BYTES: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/ready.bin"));

static PACK: LazyLock<Option<Pack<'static>>> =
    LazyLock::new(|| Pack::read(BYTES, env!("SP_TARGET")).filter(|_| processor_can()));

/// One is unpacked at a time: each takes about 50 MB of memory meanwhile.
static TURN: Mutex<()> = Mutex::new(());

/// Before the node starts, also when Android starts it without the app's page.
pub fn offer() {
    let _ = SHIPPED.set(Shipped { has, code }); // the second time it is there already
}

fn has(zome: &WasmHash) -> bool {
    PACK.as_ref()
        .is_some_and(|pack| pack.has(zome.get_raw_39()))
}

fn code(zome: &WasmHash) -> Option<bytes::Bytes> {
    let _turn = TURN.lock().ok()?;
    let code = PACK.as_ref()?.code(zome.get_raw_39())?;
    Some(code.into())
}

/// What the code was made for (`ready/make/src/compile.rs`). wasmer checks it again for each zome.
/// Asked here too, so a processor from before 2011 compiles ahead as it always did.
#[cfg(target_arch = "x86_64")]
fn processor_can() -> bool {
    std::is_x86_feature_detected!("sse4.2") && std::is_x86_feature_detected!("popcnt")
}

/// Every 64-bit ARM has what it needs.
#[cfg(not(target_arch = "x86_64"))]
fn processor_can() -> bool {
    true
}

#[cfg(test)]
mod tests {
    use holochain_types::prelude::DnaWasmHashed;

    use super::*;

    /// With a pack in the program (`scripts/build-ready.sh`) the zomes of this very app are in it; one made from
    /// another version of them would never be used, and nobody would notice.
    #[tokio::test]
    async fn the_pack_holds_the_apps_own_zomes() {
        if BYTES.is_empty() {
            return;
        }
        let mut found = 0;
        for zome in crate::compiling::bundled().await.expect("the zomes") {
            let hash = DnaWasmHashed::from_content(zome).await.hash;
            if has(&hash) {
                assert!(code(&hash).is_some_and(|c| c.len() > 1_000_000));
                found += 1;
            }
        }
        assert!(found >= 16, "only {found}");
    }
}
