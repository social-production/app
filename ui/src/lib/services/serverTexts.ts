import { msg, t } from '#lib/i18n/index.ts';

/**
 * Sentences the zomes, the seed node and the desktop app answer with a value inside. They
 * arrive filled in ("You can pin at most 3 messages"), so the words can't be looked up as they
 * are: each is found by its pattern, exactly as Rust writes it, and said again in the reader's
 * language. `strings.mjs --check` fails when one is missing here (ADR 0164).
 */
const FILLED: string[] = [
  msg('A chat has at most {MEMBERS_MAX} people.'),
  msg('A reason is at most {REASON_MAX} characters'),
  msg('A request needs a title of at most {TITLE_MAX} characters'),
  msg('A request needs details of at most {BODY_MAX} characters'),
  msg('A value is at most {LABEL_MAX} characters.'),
  msg('Add up to {PHOTOS_MAX} photos.'),
  msg('At most {MAX_SPACES} spaces at a time.'),
  msg('It has already moved: it is in {} now.'),
  msg('Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch.'),
  msg('Only organizers can {what} organizers.'),
  msg('Only {l} left for them.'),
  msg('Passkey not accepted: {e}'),
  msg('Sign-in failed: {e}'),
  msg("Stripe can't be reached: {e}"),
  msg('Stripe refused the key ({}). It needs read access to Checkout Sessions.'),
  msg('There is no privacy switch called {}.'),
  msg('This account moved to the desktop app. {how}'),
  msg('Username must be {USERNAME_MIN}–{USERNAME_MAX} characters'),
  msg('Username must be {HANDLE_MIN}–{HANDLE_MAX} characters'),
  msg('You can attach up to {ATTACHMENTS_MAX} files'),
  msg('You can pin at most {PINS_MAX} messages'),
  // Said inside "Not yet: {e}".
  msg('steady activity needs {STEADY_ACTIVE_DAYS} active days, got {days}'),
];
/** Whole phrases that only ever fill a slot above. */
msg('steady activity needs a chain at least 30 days old');
msg('add');
msg('remove');

const SLOT = /\{\w*\}/g;

const patternOf = (text: string): RegExp =>
  new RegExp(
    `^${text
      .split(SLOT)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('(.+?)')}$`,
  );

/** What a server said, in the reader's language where it is known; else as it came. */
export function said(text: string): string {
  const known = t(text);
  if (known !== text) return known;
  for (const filled of FILLED) {
    const values = patternOf(filled).exec(text)?.slice(1);
    if (!values) continue;
    // A bare `{}` is known by its place, a named one by its name.
    const names = filled.match(SLOT) ?? [];
    const left = names.map((name, i) => ({ name, value: said(values[i] ?? '') }));
    return t(filled).replace(SLOT, (slot) => {
      const at = left.findIndex((v) => v.name === slot);
      return at < 0 ? slot : (left.splice(at, 1)[0]?.value ?? slot);
    });
  }
  return text;
}
