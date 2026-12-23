# 0166: Ten languages without a bigger download, and right to left

Date: 2026-12-22. Status: accepted. UI, build helpers and docs only: no zome change, so no reset.

## Context
- The Russian words (about 260 kB, 75 kB zipped) were part of the app everyone downloads. Ten languages that way would add over 2 MB.
- Loading a language after the app starts would show English first. Loading it with a top-level `await` can break in Safari when two modules wait on the same one, and SvelteKit starts the app that way.
- Arabic reads right to left. The styles say `left` and `right` in several hundred places, many of them ported from web by script.

## Decision
- **Words load before the app.** A short script in `app.html` picks the language (chosen in Settings, else the device's main one), sets `lang` and `dir`, and adds that language's file as an ordinary script tag, which the browser finishes before it starts the app. English adds nothing. If the file doesn't arrive, the app shows English.
- **`ui/words.js` (a Vite plugin) makes one file per language** at `_app/immutable/words/<code>.js`, from the catalogues in `lib/i18n`. The build's version is in the address, so browsers keep it until the next release.
- **`ui/right-to-left.js` (a PostCSS step) turns `left` and `right` into start and end at build time**, as `--text-scale` is already applied. Styles are written as before. In English and Russian the result looks the same. `/* physical */` before a declaration keeps it as written.
- **What styles can't do:** `class="flip"` turns an arrow drawn along the line; `rightToLeft` from `i18n` reverses swipes, arrow keys and the map's buttons. `‹` and `›` turn by themselves.
- **People's own words** keep their own direction in Arabic but line up on the right. Values put into a sentence are isolated, so a Latin name can't scramble it.
- **Numbers and dates:** `locale()` everywhere, never `undefined` or `[]`. Always the everyday calendar and the digits 0–9, because some Arabic regions and Bengali would otherwise mix two kinds of digits in one sentence.
- **Fonts:** Roboto for Latin and Cyrillic, the device's own font for Chinese, Hindi, Bengali and Arabic. Phones and desktops all have one, and a Chinese font would be a download of several megabytes.
- **A word with two meanings** carries a hint in square brackets, `t('Open [state]')` beside `t('Open')`: its own entry for translators, and the hint is dropped where it shows.
- **The app's own place words** ("Online", "To be decided", "A private event") are saved in English and translated where they show (`placeWords`).

- **Server sentences with a value inside** arrive filled in, so `serverTexts.ts` finds them by pattern and says them again; `strings.mjs --check` keeps its list complete.
- **Outside the page** (Android's notifications, the service worker) there is no way to read the chosen language, so the device's is used.

## To add a language
1. Its words in `ui/src/lib/i18n/<code>/`, joined in `<code>.ts` and exported under the code.
2. A line in `languages.ts`, with its own name for itself and `rtl: true` if it needs it.
3. Its code in `words` in `app.html` (and in `rightToLeft`). `node scripts/strings.mjs --check` fails if the two lists differ.

## Consequences
- The translations after Russian are made by machine. [TRANSLATION_REVIEW.md](../TRANSLATION_REVIEW.md) lists the 30 strings per language that matter most. The owner decided on 23 Dec 2026 that a language may go live once its screens are checked, without waiting for a native speaker; corrections are welcome.
- A person downloads one language, or none for English.
- A style's `left` now means "start". Use `/* physical */` for the rare rule about the real left.
- A small Linux desktop without Asian fonts may show boxes until its fonts are installed.
- Traditional Chinese devices get Simplified, and European Portuguese devices get Brazilian, until someone translates those.
