/**
 * My calendar's state (ADR 0155): the chosen day, week or month view, "near me", and a
 * thing tapped elsewhere (a card's date) shown outlined among your own plans.
 */
import { addDays, byDay, dayOf, shiftMonth, weekOf, type CalItem } from '#lib/domain/myCalendar.ts';
import { NEAR_DEFAULTS, readNear, type NearSettings } from '#lib/domain/nearSettings.ts';
import { fromMyScopes, nearMe } from '#lib/services/calendar.ts';
import { activityRail } from '#lib/stores/activityRail.svelte.ts';
import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';

const OLD_KEY = 'sp.calendar.near';
const NEAR_KEY = 'sp.calendar.near.v2';
/** The map's fallback centre when no home area is set (Melbourne, where the seed pins are). */
const FALLBACK = { latitude: -37.8136, longitude: 144.9631 };

export class CalendarState {
  day = $state(dayOf(Date.now()));
  /** The month first (owner, 19 Dec: the rail already shows the week); a tapped date opens
   * its week. */
  view = $state<'week' | 'month'>('month');
  month = $state<[number, number]>([2026, 1]);
  settings = $state<NearSettings>({ ...NEAR_DEFAULTS });
  nearItems = $state<CalItem[]>([]);
  /** The item a card's date opened the calendar on. */
  tapped = $state<CalItem | null>(null);

  constructor(
    private readonly me: () => string | null,
    start: { day?: string | null; tapped?: CalItem | null },
  ) {
    if (start.day && /^\d{4}-\d{2}-\d{2}$/.test(start.day)) this.day = start.day;
    this.tapped = start.tapped ?? null;
    if (this.tapped) this.view = 'week';
    this.month = [Number(this.day.slice(0, 4)), Number(this.day.slice(5, 7))];
    try {
      this.settings = readNear(localStorage.getItem(NEAR_KEY), localStorage.getItem(OLD_KEY));
    } catch {
      this.settings = { ...NEAR_DEFAULTS };
    }
  }

  get near(): boolean {
    return this.settings.on;
  }

  get today(): string {
    return dayOf(Date.now());
  }

  get items(): CalItem[] {
    const mine = activityRail.calendar;
    const ids = mine.map((i) => i.id);
    const tapped = this.tapped && !ids.includes(this.tapped.id) ? [this.tapped] : [];
    const near = this.near ? this.nearItems.filter((i) => !ids.includes(i.id)) : [];
    return [...mine, ...tapped, ...near];
  }

  get days(): Map<string, CalItem[]> {
    return byDay(this.items);
  }

  get week(): string[] {
    return weekOf(this.day);
  }

  /** The chosen day and the next six, those with something on. */
  get agenda(): { day: string; items: CalItem[] }[] {
    const days = this.days;
    return Array.from({ length: 7 }, (_, i) => addDays(this.day, i))
      .map((day) => ({ day, items: days.get(day) ?? [] }))
      .filter((d, i) => i === 0 || d.items.length > 0);
  }

  pick(day: string): void {
    this.day = day;
    this.month = [Number(day.slice(0, 4)), Number(day.slice(5, 7))];
  }

  moveWeek(n: number): void {
    this.pick(addDays(this.day, 7 * n));
  }

  moveMonth(n: number): void {
    const [y, m] = shiftMonth(this.month[0], this.month[1], n);
    this.setMonth(y, m);
  }

  /** Another month, its chosen day today if it's this month, else its 1st. */
  setMonth(year: number, month: number): void {
    const first = `${year}-${String(month).padStart(2, '0')}-01`;
    this.month = [year, month];
    this.day = this.today.slice(0, 7) === first.slice(0, 7) ? this.today : first;
  }

  async setNear(change: Partial<NearSettings>): Promise<void> {
    this.settings = { ...this.settings, ...change };
    try {
      localStorage.setItem(NEAR_KEY, JSON.stringify(this.settings));
    } catch {
      // the choice lasts this visit
    }
    if (this.settings.on) await this.loadNear();
  }

  async loadNear(): Promise<void> {
    const s = this.settings;
    const home = readDefaultLocation(this.me())?.place;
    const at =
      home?.latitude != null && home.longitude != null
        ? { latitude: home.latitude, longitude: home.longitude }
        : FALLBACK;
    const from = addDays(this.day, -40);
    const anyKind = s.events || s.activities || s.help;
    const [near, scoped] = await Promise.all([
      anyKind ? nearMe(at, from, addDays(this.day, 60), s).catch(() => []) : [],
      s.scopes ? fromMyScopes().catch(() => []) : [],
    ]);
    const seen = near.map((i) => i.title + i.startsAt);
    this.nearItems = [...near, ...scoped.filter((i) => !seen.includes(i.title + i.startsAt))];
  }
}
