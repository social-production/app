/** The create flow's choices: what kind of project, and how a service takes requests. */
import { t } from '#lib/i18n/index.ts';
import type { ProjectMode, RequestMode } from './projects.ts';

export interface ProjectTypeOption {
  value: ProjectMode;
  label: string;
  summary: string;
}

/** The create flow's type choices, worded as on web (features/projects/projectMode.ts). */
export const PROJECT_TYPES: ProjectTypeOption[] = [
  {
    value: 'productive',
    label: t('Project'),
    summary: t(
      'Build or produce something new — e.g. construction, materials, tools, or software from scratch.',
    ),
  },
  {
    value: 'collective-service',
    label: t('Service'),
    summary: t(
      'Maintain, update, or operate something already in use — e.g. keep software running, dinner service, shared care.',
    ),
  },
  {
    value: 'personal-service',
    label: t('Personal service'),
    summary: t('One person offering time or skill through calendar slots and/or written requests.'),
  },
];

/** web's `serviceRequestModeOptions` (the create flow's "Service request mode"). */
export const REQUEST_MODES: { value: RequestMode; label: string; summary: string }[] = [
  {
    value: 'calendar',
    label: t('Calendar booking'),
    summary: t('Show availability on the calendar and let people request a slot.'),
  },
  {
    value: 'direct',
    label: t('Direct requests'),
    summary: t('Let people send written requests without calendar booking.'),
  },
  {
    value: 'both',
    label: t('Calendar + direct'),
    summary: t('Keep slot booking and allow standalone written requests.'),
  },
];
