/** Help requests (ADR 0067): commons spaces with mode `help-request` and one activity. */

import { locale, t } from '#lib/i18n/index.ts';
import { displayZone, fromWall, wall } from './zone.ts';
import { zoneOf } from './activityTime.ts';
import type { NextActivity } from './nextSession.ts';

export const HELP_MODE = 'help-request';

export const isHelpRequest = (mode: string | undefined): boolean => mode === HELP_MODE;

/** web's RoleDraft: a role's title, details and slots (0 = any number). */
export interface HelpRoleDraft {
  label: string;
  description: string;
  slots: number;
}

/** web's slots as an activity role's counts (sp_help::role_counts). */
export function roleCounts(slots: number): { required: number; maximum: number | null } {
  const n = Math.max(0, Math.floor(slots) || 0);
  return n === 0 ? { required: 1, maximum: null } : { required: n, maximum: n };
}

/** An activity role's slots as web shows them (0 = any number). */
export const slotsOf = (maximum: number | null): number => maximum ?? 0;

/**
 * A help request as a feed card's next-session tile (owner, 15 Dec: "model it off the next
 * activity"): its time, and "1 of 2 going" for the helpers. Nothing once it has ended (or
 * started, with no end), so a past request never offers Join.
 */
export function helpNext(
  id: string,
  title: string,
  help:
    | { neededAt: number | null; endsAt: number | null; signupCount: number; slotsNeeded: number }
    | undefined,
  nowMs = Date.now(),
): NextActivity | null {
  if (!help?.neededAt) return null;
  const endsAt = help.endsAt ?? help.neededAt;
  if (endsAt / 1000 <= nowMs) return null;
  const minimum = Math.max(help.slotsNeeded, 0);
  return {
    id,
    title,
    startsAt: help.neededAt,
    endsAt,
    committed: help.signupCount,
    minimum,
    more: 0,
  };
}

/** A wall-clock Date (built from a typed value) as a `datetime-local` value. */
function wallInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `datetime-local` value for an instant, in the Display timezone (web's `toLocalDateTimeInput`). */
export const toLocalInput = (instant: Date): string => wallInput(wall(instant.getTime()));

/** web's defaultNeededAt (`null`: now, on the hour) and defaultEndsAt: `hours` later. */
export function hoursAfter(value: string | null, hours: number): string {
  const at = value === null ? wall(Date.now()) : new Date(value);
  if (Number.isNaN(at.getTime())) return '';
  if (value === null) at.setMinutes(0, 0, 0);
  at.setHours(at.getHours() + hours);
  return wallInput(at);
}

/** A `datetime-local` value as Holochain microseconds. */
export const inputMicros = (value: string): number => fromWall(new Date(value)).getTime() * 1000;

export const endsAfter = (start: string, end: string): boolean =>
  new Date(end).getTime() > new Date(start).getTime();

/** web's `formatScheduleRange` (create overview): start, and the end's time or date. */
export function scheduleLabel(startValue: string, endValue: string): string {
  const start = startValue ? new Date(startValue) : null;
  const end = endValue ? new Date(endValue) : null;
  if (!start || Number.isNaN(start.getTime())) return t('Time TBD');
  const startLabel = start.toLocaleString(locale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  if (!end || Number.isNaN(end.getTime()) || end <= start) return startLabel;
  if (end.toDateString() === start.toDateString())
    return `${startLabel} – ${end.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' })}`;
  return `${startLabel} – ${end.toLocaleString(locale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

/** web's `formatLocalDateTime` (help-request card and header): "Fri, Nov 6, 2026, 9:00 AM AEDT". */
export function localDateTime(micros: number | null): string {
  if (micros === null) return '';
  const date = new Date(micros / 1000);
  const formatted = date.toLocaleString(locale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: displayZone(),
  });
  return `${formatted} ${zoneOf(date)}`.trim();
}
