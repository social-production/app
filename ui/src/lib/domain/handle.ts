import { t } from '#lib/i18n/index.ts';
/**
 * Usernames (ADR 0153): a real name if people like, in any alphabet, with single spaces and
 * - _ ' . between words. The directory DNA enforces the same rule (sp_core::handle::
 * check_username). Names aren't unique on a P2P network: the key tag tells people apart.
 * Channel and community names keep web's stricter rule (domain/scopes.ts).
 */
export const USERNAME_MIN = 2;
export const USERNAME_MAX = 32;

/** Letters, marks and numbers in any script, words joined by one space or one of - _ ' ’ .
 * (a mark may be followed by a space: "J. Smith"); a letter or number first, no mark last. */
const PATTERN = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:(?:[-_'’.] ?| )[\p{L}\p{M}\p{N}]+)*$/u;
const RULE = t(
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.",
);

/** How a name is stored: one form for accented letters (so "é" typed two ways is one name),
 * without the spaces around it. */
export function cleanUsername(value: string): string {
  return value.normalize('NFC').trim();
}

/** `null` when the username is fine, otherwise a sentence saying what is wrong. Spaces at
 * either end don't count: they're dropped when the name is saved. */
export function usernameProblem(value: string): string | null {
  const name = cleanUsername(value);
  if (!name) return t('Username is required');
  const length = [...name].length;
  if (length < USERNAME_MIN || length > USERNAME_MAX) {
    return t('Username must be {min}–{max} characters', { min: USERNAME_MIN, max: USERNAME_MAX });
  }
  return PATTERN.test(name) ? null : t(RULE);
}
