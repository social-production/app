import type { Project, RequestSettings } from '#lib/domain/projects.ts';

/** A collective service's Request settings, opened from the detail dock's ⋮ (Owner Notes
 * Mockups §10) or Take part's +. ServiceSettings answers, whatever tab or phase is showing. */
export const serviceMenu = $state<{ open: boolean }>({ open: false });

/** web's collective default: requests are off until the members vote them on. */
export const requestSettingsOf = (project: Project | null | undefined): RequestSettings =>
  project?.requests ?? { enabled: false, mode: 'both', offSchedule: false };
