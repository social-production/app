//! Zomes that come compiled with the app (ADR 0208), so the first feed after signing up waits for
//! no compiler. `make` packs them while the app is built, one pack for each kind of computer; the
//! app holds its own inside its signed program and never reads one from a folder.
//!
//! A pack: `MAGIC`, the recipe, the target, and for each zome its hash and packed code. Zomes share
//! much of their code, so each is packed against the first one: 16 MB for sixteen instead of 37.

use std::io::{self, Read, Write};

const MAGIC: &[u8; 8] = b"SPREADY1";
/// The versions the code was made with (`build.rs`).
const RECIPE: &str = env!("RECIPE");
/// A zome's hash as Holochain writes it.
pub const HASH: usize = 39;
/// How far back packed code may point (2^26 is 64 MB): the first zome and the one being read.
const WINDOW: u32 = 26;
const LEVEL: i32 = 19;
/// No zome is near this; a damaged pack can't fill the memory.
const MOST: u64 = 200_000_000;

/// The zomes in a pack. The first is what the others are packed against.
#[derive(Debug)]
pub struct Pack<'a> {
    zomes: Vec<([u8; HASH], &'a [u8])>,
}

impl<'a> Pack<'a> {
    /// `None` unless `bytes` is a whole pack made for `target` with this app's versions.
    #[must_use]
    pub fn read(mut bytes: &'a [u8], target: &str) -> Option<Self> {
        for expected in [MAGIC.as_slice(), RECIPE.as_bytes()] {
            bytes = bytes.strip_prefix(expected)?;
        }
        if part(&mut bytes)? != target.as_bytes() {
            return None;
        }
        let mut zomes = Vec::new();
        while !bytes.is_empty() {
            let (hash, rest) = bytes.split_first_chunk::<HASH>()?;
            bytes = rest;
            zomes.push((*hash, part(&mut bytes)?));
        }
        Some(Self { zomes })
    }

    #[must_use]
    pub fn has(&self, hash: &[u8]) -> bool {
        self.zomes.iter().any(|(h, _)| h == hash)
    }

    /// The compiled code of the zome with this hash, if it is here and undamaged.
    #[must_use]
    pub fn code(&self, hash: &[u8]) -> Option<Vec<u8>> {
        let at = self.zomes.iter().position(|(h, _)| h == hash)?;
        let first = unpacked(self.zomes.first()?.1, &[]).ok()?;
        if at == 0 {
            return Some(first);
        }
        unpacked(self.zomes[at].1, &first).ok()
    }
}

/// The next part of `bytes`, which its length comes before.
fn part<'a>(bytes: &mut &'a [u8]) -> Option<&'a [u8]> {
    let (length, rest) = bytes.split_first_chunk::<4>()?;
    let (part, rest) = rest.split_at_checked(u32::from_le_bytes(*length) as usize)?;
    *bytes = rest;
    Some(part)
}

fn unpacked(packed: &[u8], first: &[u8]) -> io::Result<Vec<u8>> {
    let mut reading = zstd::stream::read::Decoder::with_ref_prefix(packed, first)?;
    reading.window_log_max(WINDOW)?;
    let mut code = Vec::new();
    reading.take(MOST).read_to_end(&mut code)?;
    Ok(code)
}

/// A pack of `zomes` (hash and compiled code) for `target`.
///
/// # Errors
/// When the compression fails or a zome is larger than 4 GB.
pub fn pack(target: &str, zomes: &[([u8; HASH], Vec<u8>)]) -> io::Result<Vec<u8>> {
    let mut out = [MAGIC.as_slice(), RECIPE.as_bytes()].concat();
    let add = |out: &mut Vec<u8>, part: &[u8]| -> io::Result<()> {
        let length = u32::try_from(part.len()).map_err(io::Error::other)?;
        out.extend(length.to_le_bytes());
        out.extend(part);
        Ok(())
    };
    add(&mut out, target.as_bytes())?;
    let first = zomes.first().map_or(&[][..], |(_, code)| code);
    for (at, (hash, code)) in zomes.iter().enumerate() {
        let against = if at == 0 { &[][..] } else { first };
        let mut packing = zstd::stream::Encoder::with_ref_prefix(Vec::new(), LEVEL, against)?;
        packing.window_log(WINDOW)?;
        packing.long_distance_matching(true)?;
        packing.include_checksum(true)?; // notices damage; the app's signature is what is trusted
        packing.write_all(code)?;
        out.extend(hash);
        add(&mut out, &packing.finish()?)?;
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    const HERE: &str = "x86_64-unknown-linux-gnu";

    fn zomes() -> Vec<([u8; HASH], Vec<u8>)> {
        let code = |seed: u32| -> Vec<u8> {
            let numbers = (0..50_000_u32).map(|n| n.wrapping_mul(2_654_435_761) ^ seed);
            numbers.flat_map(u32::to_le_bytes).collect()
        };
        vec![
            ([1; HASH], code(0)),
            ([2; HASH], [code(0), code(7)].concat()),
        ]
    }

    #[test]
    fn every_zome_comes_out_as_it_went_in_and_shares_what_is_the_same() {
        let zomes = zomes();
        let packed = pack(HERE, &zomes).expect("a pack");
        assert!(packed.len() < 450_000, "{} bytes", packed.len());
        let read = Pack::read(&packed, HERE).expect("its pack");
        for (hash, code) in &zomes {
            assert!(read.has(hash));
            assert_eq!(read.code(hash).as_ref(), Some(code));
        }
        assert!(!read.has(&[3; HASH]));
        assert_eq!(read.code(&[3; HASH]), None);
    }

    #[test]
    fn a_pack_for_another_computer_or_version_is_refused() {
        let packed = pack(HERE, &zomes()).expect("a pack");
        assert!(Pack::read(&packed, "aarch64-linux-android").is_none());
        let mut other = packed;
        other[MAGIC.len()] ^= 1; // the recipe
        assert!(Pack::read(&other, HERE).is_none());
        assert!(Pack::read(&[], HERE).is_none());
    }

    #[test]
    fn a_damaged_pack_gives_no_code() {
        let zomes = zomes();
        let packed = pack(HERE, &zomes).expect("a pack");
        assert!(
            Pack::read(&packed[..packed.len() - 9], HERE).is_none(),
            "cut off"
        );
        let end = packed.len();
        for at in [end - 1, end - 2_000] {
            let mut damaged = packed.clone();
            damaged[at] ^= 0x10;
            let read = Pack::read(&damaged, HERE).expect("its lengths are fine");
            assert_eq!(read.code(&zomes[1].0), None, "damage at {at}");
            assert_eq!(read.code(&zomes[0].0).as_ref(), Some(&zomes[0].1));
        }
    }
}
