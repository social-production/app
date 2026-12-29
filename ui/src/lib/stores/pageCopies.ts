/**
 * Until ADR 0205 this device kept copies of the project and post pages it had read here. What it
 * was answered is kept instead (holo/keptAnswers.ts), so the old copies go.
 */
const PREFIX = 'project-page:';

export function dropPageCopies(): void {
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // Private mode: there are none.
  }
}
