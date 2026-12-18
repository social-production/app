# 0153: Usernames can be real names, in any alphabet

Status: accepted (owner, 18 Dec 2026). Rides on the launch reset.

## Context
Usernames followed web's handle rule: 3–32 ASCII letters, numbers, `-` and `_`, no spaces. The
owner: "people should be able to have their real name if they so choose", and other alphabets
and languages must work. The directory DNA validates every profile's name, so changing the rule
changes every DNA's hash (it lives in `sp_core`): a network reset. The launch already resets,
so the change goes on `claude/launch-dna`, not main.

## Decision
- **A person's name** (`sp_core::handle::check_username`, mirrored by `ui/src/lib/domain/
  handle.ts`): 2–32 characters (2, so two-character names such as 李明 fit); letters, marks and
  numbers in any script (Unicode general categories L, M, N via `unicode-properties`); words
  joined by one space or by one of `- _ ' ’ .`, and a mark may be followed by a space ("J.
  Smith"); it starts with a letter or number and ends with a letter, mark or number. Spaces at
  either end are dropped when saving (the coordinator trims; the app also normalises to NFC, so
  an accented letter typed two ways is one name). Invisible and direction-changing characters,
  emoji and other symbols are refused, so a name can't hide or reorder text.
- **Channel and community names keep web's rule** (`check_handle`): they become links and tags.
- **@mentions** take up to five words after "@" and choose the longest run that is someone's
  name ("@Ann Tester said" mentions Ann Tester if there is one, otherwise Ann). Suggestions keep
  showing while you type a name with spaces, and close after a chosen name's trailing space.

## Consequences
- People can be "María José Núñez", "Анна Иванова", "محمد علي" or "O'Brien".
- Names still aren't unique; the key tag tells people apart. Look-alike letters across
  alphabets could imitate someone's name; the key tag and profile are the guard, as for two
  people who share a name today.
- Any existing account on the test network is left behind by the launch reset anyway.
