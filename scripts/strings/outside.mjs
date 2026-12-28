/**
 * Text that reaches the screen from outside ui/src: what the zomes, the seed node and the
 * desktop and phone apps answer (ADR 0164). Rust has no parser here, so this reads string
 * literals that are handed to an error or a notice; `{slots}` are Rust's format arguments.
 */
import fs from 'node:fs';
import path from 'node:path';

const PLACES = [
  ['dnas', 'zome'],
  ['zomes', 'zome'],
  ['crates', 'zome'],
  ['services', 'seed node'],
  ['native/src', 'native app'],
];
/** Calls whose text is for logs, tests or programmers. */
const QUIET =
  /(?:expect|assert\w*!|unreachable!|panic!|debug!|info!|warn!|trace!|println!|eprintln!|context|cfg|doc|reason|include_str!|concat!|env!|query\w*|execute\w*|prepare\w*)\s*\(\s*(?:&?format!\s*\()?$/;
/** Files whose short labels are shown too: the names of a project's stages. */
const LABELS = ['crates/sp_governance/src/phases.rs'];
const LITERAL = /"((?:[^"\\]|\\[\s\S])*)"/g;

function sentences(source, labels) {
  const code = source.split(/#\[cfg\(test\)\]/)[0].replace(/^\s*\/\/.*$/gm, '');
  const out = [];
  for (const m of code.matchAll(LITERAL)) {
    const text = m[1]
      .replace(/\\\n\s*/g, '')
      .replace(/\\"/g, '"')
      .replace(/\\u\{(\w+)\}/g, (_, c) => String.fromCodePoint(parseInt(c, 16)));
    if (labels && /^[A-Z][a-z]+( [A-Z][a-z]+)?$/.test(text)) {
      out.push(text);
      continue;
    }
    if (
      !/^[A-Z{][\w'’]* ?[\w{'’,]+.* /.test(text) ||
      /SELECT|INSERT|CREATE|UPDATE|DELETE|PRAGMA|^HTTP\/|\\0|^\{\w*[:.}]|answered \{|github\.com| key$/.test(
        text,
      )
    )
      continue;
    if (QUIET.test(code.slice(Math.max(0, m.index - 60), m.index))) continue;
    out.push(text);
  }
  return out;
}

export function outsideTexts(root) {
  const found = new Map();
  for (const [dir, kind] of PLACES) {
    const base = path.join(root, dir);
    // `call_relay` (ADR 0201) answers browsers' own calling code, never a person.
    for (const f of fs.readdirSync(base, { recursive: true }).sort()) {
      if (
        !f.endsWith('.rs') ||
        /(^|\/)(tests?|\w+_tests|target|build|bin|dev_accounts|config|archivist|call_relay)(\/|\.rs)|_tests\.rs$/.test(f)
      )
        continue;
      const file = `${dir}/${f}`;
      for (const text of sentences(
        fs.readFileSync(path.join(base, f), 'utf8'),
        LABELS.includes(file),
      )) {
        const entry = found.get(text) ?? { text, kind, files: new Set() };
        entry.files.add(file);
        found.set(text, entry);
      }
    }
  }
  return [...found.values()].sort((a, b) => (a.text < b.text ? -1 : 1));
}
