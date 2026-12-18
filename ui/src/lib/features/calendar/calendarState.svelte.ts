/**
 * My calendar's state (ADR 0155): the chosen day, week or month view, "near me", and a
 * thing tapped elsewhere (a card's date) shown outlined among your own plans.
 */
import { addDays, byDay, dayOf, shiftMonth, weekOf, type CalItem } from '#lib/domain/myCalendar.ts';
import { nearMe } from '#lib/services/calendar.ts';
import { activityRail } from '#lib/stores/activityRail.svelte.ts';
import { readDefaultLocation } from '#lib/stores/defaultLocation.svelte.ts';

const NEAR_KEY = 'sp.calendar.near';
/** The map's fallback centre when no home area is set (Melbourne, where the seed pins are). */
const FALLBACK = { latitude: -37.8136, longitude: 144.9631 };

export class CalendarState {
  day = $state(dayOf(Date.now()));
  view = $state<'week' | 'month'>('week');
  month = $state<[number, number]>([2026, 1]);
  near = $state(false);
  nearItems = $state<CalItem[]>([]);
  /** The item a card's date opened the calendar on. */
  tapped = $state<CalItem | null>(null);

  constructor(
    private readonly me: () => string | null,
    start: { day?: string | null; tapped?: CalItem | null },
  ) {
    if (start.day && /^\d{4}-\d{2}-\d{2}$/.test(start.day)) this.day = start.day;
    this.tapped = start.tapped ?? null;
    this.month = [Number(this.day.slice(0, 4)), Number(this.day.slice(5, 7))];
    try {
      this.near = localStorage.getItem(NEAR_KEY) === '1';
    } catch {
      this.near = false;
    }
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
    this.month = shiftMonth(this.month[0], this.month[1], n);
  }

  setMonth(year: number, month: number): void {
    this.month = [year, month];
  }

  async setNear(on: boolean): Promise<void> {
    this.near = on;
    try {
      localStorage.setItem(NEAR_KEY, on ? '1' : '0');
    } catch {
      // the choice lasts this visit
    }
    if (on) await this.loadNear();
  }

  async loadNear(): Promise<void> {
    const home = readDefaultLocation(this.me())?.place;
    const at =
      home?.latitude != null && home.longitude != null
        ? { latitude: home.latitude, longitude: home.longitude }
        : FALLBACK;
    const from = addDays(this.day, -40);
    this.nearItems = await nearMe(at, from, addDays(this.day, 60)).catch(() => []);
  }
}
