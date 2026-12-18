import type { CalItem } from '#lib/domain/myCalendar.ts';
import { getMapMarkers } from './map.ts';

/** Public events and sessions near `at` from `from` to `to` (ISO days), for "Show what's on
 * near me" (ADR 0155): the map's index, so nothing new is asked of anyone. */
export async function nearMe(
  at: { latitude: number; longitude: number },
  from: string,
  to: string,
): Promise<CalItem[]> {
  const markers = await getMapMarkers({
    lat: at.latitude,
    lon: at.longitude,
    radiusKm: 25,
    window: 'custom',
    dateFrom: from,
    dateTo: to,
    upcomingOnly: false,
  });
  return markers.flatMap((m): CalItem[] => {
    if (!m.scheduledAt) return [];
    const km = m.distanceKm < 10 ? m.distanceKm.toFixed(1) : String(Math.round(m.distanceKm));
    return [
      {
        id: `near:${m.id}`,
        kind: 'near',
        title: m.title,
        kicker: `Near you · ${km} km`,
        line: m.parentTitle ?? m.displayLabel,
        startsAt: Date.parse(m.scheduledAt),
        endsAt: m.endsAt ? Date.parse(m.endsAt) : null,
        allDay: false,
        href: m.href,
      },
    ];
  });
}
