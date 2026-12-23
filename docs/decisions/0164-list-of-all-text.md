# 0164: One list of every text in the app, checked by CI

Date: 2026-12-22. Status: accepted. UI, scripts and docs only: no zome change, so no reset.

## Context
- The app is going from two languages to ten. The English text is the key ([0114](0114-russian.md)), so a text that never passes through `t()` can't be translated, and nothing noticed when that happened.
- A first scan of main found 2,445 texts in `t()` and `plural()`, about 1,060 visible pieces outside them, 193 texts with no Russian and 495 Russian entries nothing used any more.
- Many sentences were glued from pieces (`Move to ` + phase), which other languages can't reorder.

## Decision
- **`node scripts/strings.mjs` writes [docs/STRINGS.md](../STRINGS.md)**: each text, its `{slots}`, the files that use it and the languages that have it. It reads `ui/src` with the Svelte and TypeScript parsers. The page is never edited by hand. It holds no totals and no line numbers, so two branches rarely clash in it; the script prints the totals.
- **It also lists text from outside `ui/src`** (zome, seed and app errors, notifications, system prompts, store text), with what we recommend for each.
- **Three ways to mark text:** `t('…')`, `plural(n, '…', '…')`, and the new `msg('…')`, which returns its text unchanged. `msg` is for a label the code also compares or saves; the screen then shows `t(label)`.
- **`check-fast.sh` runs `--check`.** It fails when the list is stale, when visible text isn't marked, or when a translation's slots differ from the English. Missing translations are only reported (`--missing <code>`).
- **Exceptions are written down.** `// i18n-ignore: <why>` for text that isn't words to translate; `// i18n-sent: <why>` for text sent to other people, which stays English because the sender doesn't know the reader's language. Brand names and per-file data are in `scripts/strings/rules.mjs`.
- **What people write is never passed to `t()`**: posts, names, titles, tags, roles.
- **One word per term** in each language is agreed in [docs/GLOSSARY.md](../GLOSSARY.md) before translating.

## Consequences
- New visible text can't reach main without being in the list.
- The scanner judges by place (markup, labels, messages, known property names). A label under an unusual name, or a bare `{value}` that holds a `msg()` label without `t()`, can still slip through. Building with a `t()` that brackets its result and browsing the app shows those; doing that found the last few here.
- Two branches that both add text may need to re-run the script after merging main.
- Five texts in the messages, calls, rail and group services are listed as waiting, not failing, because another session was working in those files. Remove them from `WAITING` in `rules.mjs` once wrapped.

## Amended 23 Dec (owner: "make sure translations are done as well, should be a system for this")

`strings.mjs --check`, and so CI, now fails when any language lacks a text, and names the language and the first one missing. New text is translated in the PR that adds it, with the glossary's words.
