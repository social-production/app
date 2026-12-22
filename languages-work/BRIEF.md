# Translate the Social Production app into one language

Social Production is an app for people who organise projects, events and shared things ("the commons") together, with no company behind it. You translate its interface texts from English. Readers are ordinary people on a phone. No native speaker will check this before it goes live, so your care is the only check.

Files (work folder /tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work):
- src/1.txt … src/8.txt: the texts, `number|text`; plurals `number#one form||many form`. An `@` line names the component the next texts are from (use it to work out the meaning). The last lines of src/8.txt come from newer screens.
- tr/es*.txt and tr/zh*.txt: finished Spanish and Mandarin, same numbers, for how an unclear text was understood.
- docs/GLOSSARY.md in /tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work/lang: agreed words and tone. Follow it exactly. To see where a text is used, search /tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work/lang/ui/src (read only).

Write tr/<code>1.txt … tr/<code>8.txt, one per src file, same numbers, every number:
- `number|translation`; plurals `number#form||form…` with the forms named in your task. No @ lines, no comments. One line per text.
- Keep every `{slot}` exactly, untranslated; move it where the grammar needs. Slots may hold names, titles, numbers or dates, so build the sentence to work with any value.
- A plural form that covers more than one number needs {n} (in French, Portuguese, Hindi and Bengali "one" also covers 0).
- `Open [state]`: the bracket is a hint about the meaning. Translate the word in that sense and drop the bracket.
- Never translate: Social Production, Holochain, Stripe, product names, URLs, code-like values (rk_live_…).
- Buttons, tabs and labels are on a 390 px phone: keep them about as short as the English. Tabs especially. Prefer the word common apps use.
- Translate the meaning, plainly and warmly. Whole sentences must read as if written in the language. Keep the glossary's words the same everywhere. Use the language's own quotation marks and punctuation. Digits 0-9.
- Texts about recovery words, money, votes and privacy must say exactly what the English says, no more and no less.
- Nothing may imply a holding body or its members own things or decide how they are used, unless the English says it.

Write the translations yourself (Write tool, or a heredoc with a quoted delimiter), not with a script or an online service. After each file run `node /tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work/check.mjs <code> <part>` and fix what it reports. "LONG" lines are only a hint: shorten if you can. When all eight are done, run it without a part: it must say every text is done. Then reread your files once for wrong meanings, inconsistent terms and leftover English, and fix them.

Write only tr/<code>*.txt. Don't touch the repository, git or other files, start no other agents. Don't run heavy commands: tests are running on this machine.

Report in under 150 words: the final check line, terms you were unsure of, and English texts that were ambiguous.
