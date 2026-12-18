/** web's utils/mentions.ts: the "@na" being typed before the caret, and choosing a name. */

export function activeMention(value: string, cursor: number) {
  const upto = value.slice(0, Math.max(0, cursor));
  // Words of a name (ADR 0153: spaces and any alphabet), ending in a letter: after "@Ann Tester "
  // the menu closes, so a chosen name doesn't open it again.
  const match = upto.match(
    /(^|[^\p{L}\p{M}\p{N}_])@((?:[\p{L}\p{M}\p{N}_'’.-]+ )*[\p{L}\p{M}\p{N}_'’.-]+)$/u,
  );
  const query = match?.[2];
  if (!query || [...query].length > 32) return null;
  return { query, start: cursor - query.length - 1 };
}

export function insertMention(value: string, start: number, cursor: number, username: string) {
  const next = `${value.slice(0, start)}@${username} ${value.slice(cursor)}`;
  return { value: next, caret: start + username.length + 2 };
}
