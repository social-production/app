# Languages: where the work stands and how to continue

Updated 23 Dec 2026. Read [GLOSSARY.md](GLOSSARY.md), then ADR 0164 (the text list) and ADR 0166 (loading, right to left, adding a language).

The app has ten languages. English is the source and Russian was translated with the app; Spanish, Mandarin, French, Hindi, Portuguese (Brazil), Indonesian, Bengali and Arabic are machine translations. The owner decided on 23 Dec 2026 that they may be live without a native speaker's check.

## Left to do
1. Texts added since: `node scripts/strings.mjs --missing <code>` (five server texts show for every language; they are chat messages, see `SENT_FILLED` in `scripts/strings/rules.mjs`).
2. Nobody has tried a real phone, Windows or a Mac in the new languages. The iPhone app's permission questions are English.

## Tools
Branch `claude/languages-tools` holds `languages-work/`: the translation sources (`tr/`), the English (`src/`, `keys-all.json`) and the scripts. It is not for merging. Get a copy outside the repo:
```
export W=/path/to/work; git fetch origin claude/languages-tools
mkdir -p $W && git archive origin/claude/languages-tools languages-work | tar -x -C $W --strip-components=1
```
| Script | Does |
| --- | --- |
| `node list.mjs <repo>` | every English text now in the app, one JSON line each; compare with `keys-all.json` to find new ones, and add them at its end (numbers never change) |
| `node check.mjs <code> [part]` | what is missing or wrong in `tr/<code>N.txt`; "LONG" is a hint |
| `node peek.mjs <code> [numbers]` | English beside the translation, by default the 30 that matter most |
| `bash add.sh <code…>` | writes the catalogues into `lang/` (a checkout of the repo with `npm ci`), lists the language, runs `strings.mjs --check` |
| `node review.mjs <repo> es zh fr hi pt id bn ar` | rewrites `docs/TRANSLATION_REVIEW.md` |
| `node shoot2.mjs <url> <out> <codes…>` | signed in on a local seed, photographs every main screen at 390 px (`DARK=1` too, `WHO=1` for the second founder) and prints cut-off or English text |
| `python3 sheets.py <out>/<code> light\|dark <name>` | joins the photographs, seven to a sheet |
| `node ru/check.mjs`, `node ru/conv.mjs` | the same for Russian, whose older parts are kept: writes `ru/part70.ts` onwards |
| `t2/callshots.mjs`, `desk/run.sh` | a call in every language; the real Linux app in every language, on a local network |
| `node live.mjs <out> <codes…>` | the live site, signed out |

`BRIEF.md` is what each translator was given. A line is `number|text`; plurals are `number#form||form` (`other` for zh and id; `one, other` for es, fr, pt, hi, bn; `zero, one, two, few, many, other` for ar).

## Traps
- `shoot2.mjs` needs `t2/`: a copy of `tests/e2e` whose `newContext` in `lib.mjs` gets `viewport, hasTouch: true, isMobile: true`. `check.mjs` and the others find their files beside themselves; `tr/conv.mjs` and `review.mjs` hold an absolute path at the top.
- The seed needs `npm ci` in the clone first, or the dev founders don't exist.
- Don't run a browser test while something else signs people up: sign-up fails with "database is locked".
- In Arabic, Latin text with signs in it (`#platform`, `501(c)(3)`, addresses, `{n} MB`) must sit between U+2066 and U+2069, or its parts swap places. `{slots}` get this by themselves. An arrow drawn along the line needs `class="flip"`.
- A word with two meanings gets a hint: `t('Open [state]')`.
- The live project list stays empty for 4 to 5 minutes after a seed restart. Every merge restarts it.
- Spanish must suit Latin America too: "computadora", no "vosotros".
