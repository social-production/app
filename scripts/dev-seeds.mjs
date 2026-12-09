// Prints the dev founders' seeds (hex, comma-separated) for SP_DEV_ACCOUNTS: a local seed
// hosts their accounts from the start, so browser tests can log them in (gateway
// dev_accounts.rs). The phrases are test fixtures, public on purpose.
import { readFileSync } from "node:fs";

import { mnemonicToEntropy } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

const founders = JSON.parse(
  readFileSync(
    new URL("../tests/e2e/fixtures/dev-founders.json", import.meta.url),
    "utf8",
  ),
);
const seeds = founders.map((f) =>
  Buffer.from(mnemonicToEntropy(f.phrase, wordlist)).toString("hex"),
);
console.log(seeds.join(","));
