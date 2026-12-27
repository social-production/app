//! Social Production patch (ADR 0193): which functions a zome offers, read from its code without
//! compiling it. Upstream compiles a zome to find out that it has no `init`, which takes a phone
//! seconds for each.

use std::collections::HashSet;

const HEADER: &[u8] = b"\0asm\x01\0\0\0";
const EXPORT_SECTION: u8 = 7;
const FUNCTION: u8 = 0;

/// The names of the functions `wasm` exports; `None` when it can't be read as a WASM module.
pub(super) fn functions(wasm: &[u8]) -> Option<HashSet<String>> {
    let mut rest = Reader(wasm.strip_prefix(HEADER)?);
    while !rest.0.is_empty() {
        let id = rest.byte()?;
        let size = rest.number()?;
        let mut section = Reader(rest.take(size)?);
        if id != EXPORT_SECTION {
            continue;
        }
        let mut names = HashSet::new();
        for _ in 0..section.number()? {
            let length = section.number()?;
            let name = std::str::from_utf8(section.take(length)?).ok()?;
            let kind = section.byte()?;
            section.number()?; // its place among the functions
            if kind == FUNCTION {
                names.insert(name.to_string());
            }
        }
        return Some(names);
    }
    Some(HashSet::new())
}

struct Reader<'a>(&'a [u8]);

impl<'a> Reader<'a> {
    fn byte(&mut self) -> Option<u8> {
        let (first, rest) = self.0.split_first()?;
        self.0 = rest;
        Some(*first)
    }

    fn take(&mut self, n: usize) -> Option<&'a [u8]> {
        if n > self.0.len() {
            return None;
        }
        let (taken, rest) = self.0.split_at(n);
        self.0 = rest;
        Some(taken)
    }

    /// A LEB128 `u32`.
    fn number(&mut self) -> Option<usize> {
        let mut value = 0_u64;
        for shift in [0, 7, 14, 21, 28] {
            let byte = self.byte()?;
            value |= u64::from(byte & 0x7f) << shift;
            if byte & 0x80 == 0 {
                return usize::try_from(value).ok();
            }
        }
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A custom section, then exports: function "init", memory "memory", function "a".
    fn module() -> Vec<u8> {
        let mut wasm = HEADER.to_vec();
        wasm.extend([0, 3, 1, b'x', 9]);
        let mut exports = vec![3, 4];
        exports.extend(b"init");
        exports.extend([0, 0x80, 0x01, 6]);
        exports.extend(b"memory");
        exports.extend([2, 0, 1, b'a', 0, 1]);
        wasm.push(EXPORT_SECTION);
        wasm.push(u8::try_from(exports.len()).unwrap());
        wasm.extend(exports);
        wasm
    }

    #[test]
    fn functions_are_found_and_other_exports_left_out() {
        let found = functions(&module()).unwrap();
        assert_eq!(found, HashSet::from(["init".into(), "a".into()]));
    }

    #[test]
    fn a_module_without_exports_has_none() {
        assert_eq!(functions(HEADER), Some(HashSet::new()));
    }

    #[test]
    fn what_cannot_be_read_is_not_an_answer() {
        assert_eq!(functions(b"no wasm"), None);
        let whole = module();
        assert_eq!(functions(&whole[..whole.len() - 1]), None);
    }
}
