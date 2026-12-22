import { locale, t } from '#lib/i18n/index.ts';
import { signupTone, type Activity } from './activities.ts';
import { localNow } from './activityForm.ts';
import { wall } from './zone.ts';

const w = (micros: number): number => wall(micros / 1000).getTime();

/**
 * web's ProjectActivityCalendarCard month grid: 6 weeks from Monday, each day with its
 * activities as bars on a 24-hour track, overlapping ones side by side. Dates here are wall
 * clocks in the Display timezone (`zone.ts` `wall`); `w` moves an activity's instant there.
 */
export interface DayBar {
  id: string;
  title: string;
  tone: 'red' | 'yellow' | 'green' | 'muted';
  label: string;
  top: number;
  height: number;
  left: number;
  width: number;
}

export interface CalendarDay {
  iso: string;
  day: number;
  inMonth: boolean;
  bars: DayBar[];
}

const MINUTES = 24 * 60;
const TONE = { empty: 'red', partial: 'yellow', met: 'green' } as const;

export function isoOf(date: Date): string {
  return localNow(date).slice(0, 10);
}

const time = (d: Date): string =>
  d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

/** A bar's colour by sign-ups, unless `toneOf` says otherwise (a service's slots, ADR 0077). */
export type ToneOf = (a: Activity) => DayBar['tone'] | null;

function bars(iso: string, activities: Activity[], now: number, toneOf?: ToneOf): DayBar[] {
  const dayStart = new Date(`${iso}T00:00`);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const ranged = activities
    .filter((a) => w(a.startsAt) < dayEnd.getTime() && w(a.endsAt) > dayStart.getTime())
    .map((a) => {
      const from = new Date(Math.max(w(a.startsAt), dayStart.getTime()));
      const to = new Date(Math.min(w(a.endsAt), dayEnd.getTime()));
      const start = (from.getTime() - dayStart.getTime()) / 60_000;
      const end = Math.max((to.getTime() - dayStart.getTime()) / 60_000, start + 30);
      const ended = !a.rolesOpen || a.endsAt / 1000 <= now;
      const tone: DayBar['tone'] = ended ? 'muted' : (toneOf?.(a) ?? TONE[signupTone(a)]);
      return {
        a,
        start,
        end,
        tone,
        label: t('{from} to {to}', { from: time(from), to: time(to) }),
        col: 0,
      };
    })
    .sort((x, y) => x.start - y.start);
  const colEnds: number[] = [];
  for (const item of ranged) {
    const free = colEnds.findIndex((end) => end <= item.start);
    item.col = free === -1 ? colEnds.length : free;
    colEnds[item.col] = item.end;
  }
  return ranged.map((item) => {
    const overlap = Math.max(
      1,
      ranged.filter((o) => item.start < o.end && o.start < item.end).length,
    );
    return {
      id: item.a.id,
      title: item.a.title,
      tone: item.tone,
      label: item.label,
      top: (item.start / MINUTES) * 100,
      height: ((item.end - item.start) / MINUTES) * 100,
      left: (item.col / overlap) * 100,
      width: 100 / overlap,
    };
  });
}

export function monthDays(
  month: Date,
  activities: Activity[],
  now = Date.now(),
  toneOf?: ToneOf,
): CalendarDay[] {
  const start = new Date(month);
  start.setDate(month.getDate() - ((month.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const iso = isoOf(date);
    return {
      iso,
      day: date.getDate(),
      inMonth: date.getMonth() === month.getMonth(),
      bars: bars(iso, activities, now, toneOf),
    };
  });
}

export const monthStart = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

/** web's `defaultVisibleMonthStart`: the picked day's month, else the first plan day's (`day`),
 * else the next upcoming activity's, else the first's. */
export function defaultMonth(activities: Activity[], now = Date.now(), day?: string): Date {
  if (day) return monthStart(new Date(`${day}T12:00`));
  const starts = activities.map((a) => w(a.startsAt)).sort((x, y) => x - y);
  const today = wall(now).getTime();
  const next = starts.find((t) => t >= today) ?? starts[0];
  return monthStart(new Date(next ?? today));
}

/** The week strip's first day (ADR 0102): the picked or first plan day (`day`), else the next
 * upcoming activity's, else today. */
export function defaultDay(activities: Activity[], now = Date.now(), day?: string): Date {
  if (day) return new Date(`${day}T12:00`);
  const next = activities
    .map((a) => w(a.startsAt))
    .sort((x, y) => x - y)
    .find((t) => t >= wall(now).getTime());
  return new Date(next ?? wall(now).getTime());
}

/** The seven days (Monday first) of `days` that hold `iso`. */
export function weekOf(days: CalendarDay[], iso: string): CalendarDay[] {
  const at = Math.max(
    days.findIndex((d) => d.iso === iso),
    0,
  );
  const start = at - (at % 7);
  return days.slice(start, start + 7);
}

/** web's `setDefaultActivityTimes`: a picked day's first activity, else 18:00–19:00 that day
 * (the next hour if that has passed), else the next hour. */
export function defaultTimes(
  iso: string | null,
  activities: Activity[],
  now = wall(Date.now()),
): { scheduledAt: string; endsAt: string } {
  const nextHour = (): { scheduledAt: string; endsAt: string } => {
    const s = new Date(now);
    s.setMinutes(0, 0, 0);
    s.setHours(s.getHours() + 1);
    return { scheduledAt: localNow(s), endsAt: localNow(new Date(s.getTime() + 3_600_000)) };
  };
  if (!iso) return nextHour();
  const first = activities
    .filter((a) => isoOf(new Date(w(a.startsAt))) === iso)
    .sort((x, y) => x.startsAt - y.startsAt)[0];
  if (first) {
    return {
      scheduledAt: localNow(new Date(w(first.startsAt))),
      endsAt: localNow(new Date(w(first.endsAt))),
    };
  }
  if (new Date(`${iso}T18:00`).getTime() < now.getTime()) return nextHour();
  return { scheduledAt: `${iso}T18:00`, endsAt: `${iso}T19:00` };
}

/** The wall-clock day (YYYY-MM-DD) an activity starts on, as the calendar shows it. */
export const dayOfActivity = (a: { startsAt: number }): string => isoOf(new Date(w(a.startsAt)));
