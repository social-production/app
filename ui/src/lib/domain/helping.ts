/** Where other people reach a meeting point (ADR 0168). */

/** The address to announce: what the person typed, with `http://` and the port added when they
 * gave a bare internet address or name. Null when it can't be one. */
export function meetingAddress(typed: string, port: number): string | null {
  const text = typed.trim().replace(/\/+$/, '');
  if (!text || /\s/.test(text)) return null;
  const full = /^https?:\/\//i.test(text)
    ? text
    : /:\d+$/.test(text)
      ? `http://${text}`
      : `http://${text}:${port}`;
  try {
    const url = new URL(full);
    return url.hostname.includes('.') || url.hostname.startsWith('[') ? url.origin : null;
  } catch {
    return null;
  }
}

/** What to show in the box for a saved address: a plain one without its scheme and port. */
export function addressTyped(saved: string, port: number): string {
  return saved.replace(/^http:\/\//, '').replace(new RegExp(`:${port}$`), '');
}

export const validPort = (port: number): boolean =>
  Number.isInteger(port) && port > 0 && port < 65536;

/** A server's address without its scheme. */
export const hostOf = (address: string): string => address.replace(/^https?:\/\//, '');
