import type { CalItem } from '#lib/domain/myCalendar.ts';

/**
 * The thing a card's or page's date opened the calendar on (ADR 0155), from the address:
 * `?day=…&tap=<id>&title=…&at=<ms>&end=<ms>&where=…&href=…&kicker=…`, so it shows
 * outlined even when it isn't in your calendar yet.
 */
export function tappedFrom(params: { get(name: string): string | null }): CalItem | null {
  const id = params.get('tap');
  const at = Number(params.get('at'));
  if (!id || !Number.isFinite(at) || at <= 0) return null;
  const end = Number(params.get('end'));
  const href = params.get('href') ?? '';
  return {
    id,
    kind: 'project',
    title: params.get('title') ?? '',
    kicker: params.get('kicker') ?? '',
    line: params.get('where') ?? '',
    startsAt: at,
    endsAt: Number.isFinite(end) && end > at ? end : null,
    allDay: false,
    ...(href.startsWith('/') ? { href } : {}),
  };
}
