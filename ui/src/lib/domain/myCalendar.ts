/**
 * Your calendar (ADR 0155; mockups approved 18 Dec 2026): what you signed up for, the other
 * sessions in your projects, loans you have (pick up and return), fund deadlines, and, when
 * asked, public things near you. Days are wall-clock days in the Display timezone (`zone.ts`).
 * Times here are milliseconds.
 */
import { t } from '#lib/i18n/index.ts';
import { placeWords } from './shortPlace.ts';
import type { Activity } from './activities.ts';
import type { LoanItem } from './loans.ts';
import { wall } from './zone.ts';

/** `going`: you signed up; `project`: in your project, not signed up; `commons`: a loan or a
 * fund; `request`: a help request you are in; `near`: public, near you. */
export type CalKind = 'going' | 'project' | 'commons' | 'request' | 'near';

export interface CalItem {
  id: string;
  kind: CalKind;
  title: string;
  /** "Repair Café Sunshine · Activity", "Commons · return by". */
  kicker: string;
  /** Where, or a count line. */
  line: string;
  startsAt: number;
  endsAt: number | null;
  allDay: boolean;
  /** Opens its page: a seed (looked up when opened, with its space's mode) or a path. */
  seed?: string;
  mode?: string;
  href?: string;
  query?: string;
}

/** One space's activities for the calendar (the rail's `RailProject` carries these). */
export interface CalSpace {
  seed: string;
  title: string;
  mode: string;
  amMember: boolean;
  activities: Activity[];
}

const ms = (micros: number): number => Math.round(micros / 1000);

/** Sessions in your spaces: yours to go to, or others in your projects. */
export function sessionItems(spaces: CalSpace[]): CalItem[] {
  return spaces.flatMap((s) =>
    s.activities
      .filter((a) => s.amMember || a.myRole != null)
      .map((a) => {
        const going = a.myRole != null;
        const help = s.mode === 'help-request';
        return {
          id: a.id,
          kind: help ? 'request' : going ? 'going' : 'project',
          title: a.title,
          kicker: going ? s.title : `${s.title} · ${t('not signed up')}`,
          line: placeWords(a.place.trim()) || (a.online ? t('Online') : ''),
          startsAt: ms(a.startsAt),
          endsAt: ms(a.endsAt),
          allDay: false,
          seed: s.seed,
          mode: s.mode,
          query: `?tab=participation&activity=${encodeURIComponent(a.id)}`,
        } satisfies CalItem;
      }),
  );
}

/** A loan's pick-up and its return date (ADR 0138). */
export function loanItems(loans: LoanItem[]): CalItem[] {
  return loans
    .filter((l) => l.status === 'passed' && l.state !== 'returned' && l.state !== 'written_off')
    .flatMap((l) => {
      const where = l.forSpace ? t('for {name}', { name: t(l.forSpace) }) : t('for you');
      const pick: CalItem = {
        id: `${l.request}:from`,
        kind: 'commons',
        title: l.useUp
          ? t('Collect {name}', { name: l.assetName })
          : t('Pick up {name}', { name: l.assetName }),
        kicker: t('Commons · pick up'),
        line: where,
        startsAt: ms(l.from),
        endsAt: null,
        allDay: false,
        href: `/projects/${l.manager}?tab=assets`,
      };
      if (l.useUp || l.until == null) return [pick];
      return [
        pick,
        {
          ...pick,
          id: `${l.request}:until`,
          title: t('Return {name}', { name: l.assetName }),
          kicker: l.state === 'overdue' ? t('Commons · overdue') : t('Commons · return by'),
          startsAt: ms(l.until),
        },
      ];
    });
}

/** `YYYY-MM-DD` of an instant, on the Display timezone's wall clock. */
export function dayOf(at: number): string {
  const d = wall(at);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** The ISO day `n` days after `iso`. */
export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week holding `iso`. */
export function weekStart(iso: string): string {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((day + 6) % 7));
}

/** The seven days of the week holding `iso`. */
export function weekOf(iso: string): string[] {
  const monday = weekStart(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Six weeks from the Monday on or before the 1st of `year`-`month` (1–12). */
export function monthGrid(year: number, month: number): { iso: string; inMonth: boolean }[] {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => {
    const iso = addDays(start, i);
    return { iso, inMonth: iso.slice(0, 7) === first.slice(0, 7) };
  });
}

/** A month moved by `n` (any number, across years). */
export function shiftMonth(year: number, month: number, n: number): [number, number] {
  const index = year * 12 + (month - 1) + n;
  return [Math.floor(index / 12), (index % 12) + 1];
}

/** The day chosen on moving to a month: today if it's this month, else its 1st. */
export function firstPick(year: number, month: number, today: string): string {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  return today.slice(0, 7) === first.slice(0, 7) ? today : first;
}

/** Items by day, each day's soonest first. */
export function byDay(items: CalItem[]): Map<string, CalItem[]> {
  const days = new Map<string, CalItem[]>();
  for (const item of [...items].sort((a, b) => a.startsAt - b.startsAt)) {
    const key = dayOf(item.startsAt);
    days.set(key, [...(days.get(key) ?? []), item]);
  }
  return days;
}

/** The kinds on a day, for its dots (at most three). */
export function dotsOf(items: CalItem[] | undefined): CalKind[] {
  const order: CalKind[] = ['going', 'request', 'commons', 'project', 'near'];
  const kinds = new Set((items ?? []).map((i) => i.kind));
  return order.filter((k) => kinds.has(k)).slice(0, 3);
}

const icsTime = (at: number): string =>
  new Date(at)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const icsText = (s: string): string => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** An `.ics` file for one item ("Add to phone calendar"): nothing leaves the device. */
export function icsOf(item: CalItem, url: string, now = Date.now()): string {
  const end = item.endsAt ?? item.startsAt + 60 * 60 * 1000;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Social Production//Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${item.id}@socialproduction`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(item.startsAt)}`,
    `DTEND:${icsTime(end)}`,
    `SUMMARY:${icsText(item.title)}`,
    `DESCRIPTION:${icsText(`${item.kicker}\n${url}`)}`,
    ...(item.line ? [`LOCATION:${icsText(item.line)}`] : []),
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** The calendar's address for a thing with a date. */
export function calendarHref(item: {
  id: string;
  title: string;
  at: number;
  end?: number | null;
  where?: string;
  href: string;
  kicker?: string;
}): string {
  const day = dayOf(item.at);
  const q = new URLSearchParams({
    day,
    tap: item.id,
    title: item.title,
    at: String(Math.round(item.at)),
    href: item.href,
  });
  if (item.end) q.set('end', String(Math.round(item.end)));
  if (item.where) q.set('where', item.where);
  if (item.kicker) q.set('kicker', item.kicker);
  return `/calendar?${q}`;
}

/** A feed card's date link: `at` is in microseconds, as cards carry it. */
export function cardCalendarHref(
  card: { id: string; title: string; locationLabel?: string },
  atMicros: number | null | undefined,
  href: string,
  kicker: string,
): string {
  if (!atMicros) return '';
  return calendarHref({
    id: card.id,
    title: card.title,
    at: atMicros / 1000,
    href,
    kicker,
    ...(card.locationLabel ? { where: card.locationLabel } : {}),
  });
}

/** Whether a thing is over or under way at `now` (a thing with no end is over an hour after it
 * starts; an all-day thing at the end of its day). Null while it's still to come. */
export function timing(
  item: Pick<CalItem, 'startsAt' | 'endsAt' | 'allDay'>,
  now: number,
): 'finished' | 'live' | null {
  if (now < item.startsAt) return null;
  const end = item.endsAt ?? item.startsAt + (item.allDay ? 24 : 1) * 3_600_000;
  return now >= end ? 'finished' : 'live';
}
