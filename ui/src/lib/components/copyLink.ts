/** Puts `text` on the clipboard; false when the browser refused, so nothing says "Copied" then. */
export async function copyLink(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
