# Handoff: the language work (23 Dec 2026, 1:15 am Melbourne)

For the cloud agent taking over. Read `CLAUDE.md`, `STATUS.md`, [GLOSSARY.md](GLOSSARY.md), then ADR 0164 (the text list) and ADR 0166 (loading, right-to-left, how to add a language).

## Goal (the owner's)
1. One always-current list of every visible text; new text can't be added without appearing in it. **Done, live (#576).**
2. The app ready for many languages. **Built, not merged (#580).**
3. The app in 10 languages: English, Russian, then Spanish, Mandarin (Simplified), French, Hindi, Portuguese (Brazil), Indonesian, Bengali, Arabic, in that order. Arabic is last because of its layout.

## Branches
| Branch | Holds | State |
| --- | --- | --- |
| `claude/pensive-rubin-5zkyih` | Part 1, PR #576 | Merged 12:45 am, 23 Dec (`fdaf6f54`), live, checked signed out |
| `claude/languages-ready` | Part 2, PR #580, base main | main merged in; CI was still running at handoff |
| `claude/spanish` | Spanish, on top of #580 | Complete. Phone screenshots reviewed and fixed. No PR yet |
| `claude/mandarin` | Mandarin, on top of `claude/spanish` | Translated; svelte-check, lint and `strings.mjs --check` pass. **No screenshots taken.** No PR yet |
| `claude/languages-tools` | `languages-work/`: my scripts and the translation sources | Not for merging |

There is no separate collecting branch. Each language is stacked on the one before, so the newest one holds them all and can go to main in one merge. French, Hindi, Portuguese, Indonesian, Bengali and Arabic are not started.

## What the owner approved
- Asked on 22 Dec: "Are you happy with the glossary, and can I start translating once Part 2 is done?" and "Should the app address people informally in Spanish (tú) and Indonesian (kamu), but politely in French (vous)?" Answer, word for word: "1 yes all good" and "yes i take your word on it". The glossary, those tones and starting to translate are approved.
- They have not seen the Spanish or Mandarin translations themselves.
- The original request: one PR per language, merge when CI is green, check live, update STATUS and CHANGELOG. Stacking and merging together came later, from the PC session's wish for fewer seed restarts; I told the owner and they didn't object.
- On 22 Dec the owner asked for no merges to main until the PC session or the "#569 rollback test" session gives a turn.
- At 1:04 am the PC session wrote that #580 can go without a slot from it once the lag fix (ADR 0167) is on main, main's latest merge is over 30 minutes old and CI is green.

## Left to do, in order
1. Settle the `activities.mjs` failure (below).
2. Merge #580 when the conditions above are met. Before that: merge main in, run `node scripts/strings.mjs` and `python3 scripts/ux-map.py`, wait for CI. After: a light live check, STATUS, CHANGELOG.
3. Screenshot Mandarin and fix it.
4. French, Hindi, Portuguese, Indonesian, Bengali, then Arabic, each with screenshots.
5. Signed-in right-to-left screens, the map's swapped buttons in Arabic, and Hindi, Bengali and Chinese rendering have never been looked at.
6. Translate text added to main since. Russian lacks 695 texts (`node scripts/strings.mjs --missing ru`).

## The `activities.mjs` failure
Two runs against builds of `claude/languages-ready`, on a local seed, failed at different waits:
- first: `timed out waiting for a "took the "Helper" role in Saturday repairs …" notification`;
- second (later build): 60 s timeout waiting for the `.agenda-row` "Saturday repairs …" to show.

Known: it passed on main's build and on #576's build, on the same seed, earlier. `projects.mjs` and `chat.mjs` passed on the first of those two builds; no other browser test has run on the later one. Main and #576 were not rerun afterwards. The machine was also building and taking screenshots during both failing runs, and the seed was hours old and full of test data; the second run logged "first log-in timed out on a cold seed". So load is possible but **not shown**, and nothing in #580 has been ruled out. Next: a fresh seed, nothing else running, this branch, then main.

## How to translate a language
Get the tools, in a work folder outside the repo:
```
export W=/path/to/work; git fetch origin claude/languages-tools
mkdir -p $W && git archive origin/claude/languages-tools languages-work | tar -x -C $W --strip-components=1
grep -rl /tmp/claude-0/s/913259675012/scratchpad $W | xargs sed -i "s#/tmp/claude-0/s/913259675012/scratchpad#$W#g"
```
1. `$W/keys-all.txt` has every text as `number|text`, plurals as `number#text`; `@` lines name the component. It is a snapshot: texts added since need new numbers at the end of both `keys-all.json` and `keys-all.txt`.
2. Write `$W/tr/<code>1.txt`, `<code>2.txt`… with `number|translation`, plurals `number#form||form`. Keep `{slots}` exactly. Leave out the server texts that have Rust slots; `es` and `zh` show which (the converter lists them as missing).
3. `node $W/tr/conv.mjs <code> <repo> <plural forms>` writes the catalogue. Forms: `other` for zh and id; `one,other` for es, hi, bn (fr and pt have also a `many` form in the browser's rules; it falls back to `other`); `zero,one,two,few,many,other` for ar.
4. Add the line in `languages.ts` and the code in `app.html` (ADR 0166 has the steps). Arabic needs `rtl: true`; its code is already in `rightToLeft`.
5. `npx prettier --config ui/.prettierrc --write "ui/src/lib/i18n/<code>*" "ui/src/lib/i18n/<code>/*"`
6. `node $W/review.mjs <repo> es zh <code>` rewrites `docs/TRANSLATION_REVIEW.md` (30 strings per language for a native speaker). List every finished language each time.
7. `node scripts/strings.mjs`, then `--check`; `npm run check -w ui`; `npm run lint -w ui`; `bash scripts/check-sizes.sh`; `bash scripts/check-boundaries.sh`.

A word with two meanings gets a hint: `t('Open [state]')`. The last five numbers are these.

## How to check it on a phone screen
1. `bash scripts/cloud-seed.sh` in the background (the gateway on :8080). It was stopped by its time limit, so start it again.
2. Tools setup: check the language's branch out at `$W/lang` with `npm ci`; `cp -r tests/e2e $W/e2e`; `ln -s <repo>/node_modules $W/node_modules`; in `$W/e2e/lib.mjs`, `newContext` gets `viewport, hasTouch: true, isMobile: true`.
3. `bash $W/shoot.sh <code> 4176` builds, signs in as a dev founder and photographs the main screens at 390 px into `$W/shots-<code>/`, with contact sheets `sheetN.png`. It prints `OUT`/`CLIP` for text that leaves the screen and `ENGLISH` for text still in English (names and posts people wrote show up there too; ignore those). `ROUTES=/profile,/calendar` limits it.
4. Never run two browser test runs on the same port at once.

## Traps
- The live project list stays empty for 4 to 5 minutes after a seed restart, though `/readyz` says ready.
- Pushing again cancels the CI run in progress.
- `min(80%, 1200px)` and `noopener noreferrer` are in the key file but are not text; skip them.
- Spanish must suit Latin America too: no "vosotros".
- Another session works in `ui/src/lib/holo` and the bell, chat and rail services; the owner asked to avoid those files. Five unwrapped texts wait there (`WAITING` in `scripts/strings/rules.mjs`).
