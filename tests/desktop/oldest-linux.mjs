// Usage: node tests/desktop/oldest-linux.mjs <the unpacked AppImage>
// Every program and library in it has to run with the C library of Ubuntu 24.04 (2.39), which Debian 13,
// Mint 22 and Fedora 40 have too. Built on a newer one it doesn't start there at all, and no other test
// notices, because they run where it was built.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const OLDEST = 39;

const files = readdirSync(process.argv[2], {
  recursive: true,
  withFileTypes: true,
})
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name))
  .filter((f) =>
    readFileSync(f).subarray(0, 4).equals(Buffer.from("\x7fELF", "latin1")),
  );
const needs = (file) => {
  const symbols = execFileSync("objdump", ["-T", file], {
    encoding: "utf8",
    maxBuffer: 1 << 30,
    stdio: ["ignore", "pipe", "ignore"],
  });
  return Math.max(
    0,
    ...[...symbols.matchAll(/GLIBC_2\.(\d+)/g)].map((m) => Number(m[1])),
  );
};
const all = files.map((file) => [file, needs(file)]);
assert.ok(
  all.some(([f, v]) => f.endsWith("usr/bin/social-production") && v > 0),
  "the app itself was not looked at",
);
const tooNew = all.filter(([, v]) => v > OLDEST);
for (const [file, v] of tooNew) console.log(`needs 2.${v}: ${file}`);
assert.equal(
  tooNew.length,
  0,
  `${tooNew.length} files need a C library newer than 2.${OLDEST}`,
);
console.log(
  `${all.length} programs and libraries, none needs more than 2.${Math.max(...all.map(([, v]) => v))}`,
);
