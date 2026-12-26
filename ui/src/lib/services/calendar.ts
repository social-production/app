import { t } from '#lib/i18n/index.ts';
import type { CalItem } from '#lib/domain/myCalendar.ts';
import { nearKindOk, type NearSettings } from '#lib/domain/nearSettings.ts';
import { scopeTag } from '#lib/domain/scopes.ts';
import type { ProjectCard } from '#lib/domain/projects.ts';
import { getMapMarkers } from './map.ts';
import { feed } from './projects.ts';
import { myScopes } from './scopes.ts';

/** Public events and sessions near `at` from `from` to `to` (ISO days), for "Show what's on
 * near me" (ADR 0155): the map's index, so nothing new is asked of anyone. */
export async function nearMe(
  at: { latitude: number; longitude: number },
  from: string,
  to: string,
  s: NearSettings,
): Promise<CalItem[]> {
  const markers = await getMapMarkers({
    lat: at.latitude,
    lon: at.longitude,
    radiusKm: s.km,
    window: 'custom',
    dateFrom: from,
    dateTo: to,
    upcomingOnly: false,
  });
  return markers.flatMap((m): CalItem[] => {
    if (!m.scheduledAt || !nearKindOk(m.entityType, s)) return [];
    const far = m.distanceKm ?? 0;
    const km = far < 10 ? far.toFixed(1) : String(Math.round(far));
    return [
      {
        id: `near:${m.id}`,
        kind: 'near',
        title: m.title,
        kicker: `${t('Near you')} · ${t('{n} km', { n: km })}`,
        line: m.parentTitle ?? m.displayLabel,
        startsAt: Date.parse(m.scheduledAt),
        endsAt: m.endsAt ? Date.parse(m.endsAt) : null,
        allDay: false,
        href: m.href,
      },
    ];
  });
}

const ms = (micros: number): number => Math.round(micros / 1000);

/** A tagged card's date: an event's start, a help request's time, or its next session. */
function cardItem(card: ProjectCard, where: string): CalItem | null {
  const at = card.scheduledAt ?? card.help?.neededAt ?? card.nextActivity?.startsAt ?? null;
  if (at == null) return null;
  const end = card.help?.endsAt ?? card.nextActivity?.endsAt ?? null;
  return {
    id: `scope:${card.id}`,
    kind: 'near',
    title: card.nextActivity && !card.scheduledAt ? card.nextActivity.title : card.title,
    kicker: where,
    line: card.nextActivity && !card.scheduledAt ? card.title : card.locationLabel,
    startsAt: ms(at),
    endsAt: end == null ? null : ms(end),
    allDay: false,
    seed: card.networkSeed,
    mode: card.mode,
  };
}

/** Dated things tagged with your public channels and communities (the feed's index). */
export async function fromMyScopes(): Promise<CalItem[]> {
  const scopes = (await myScopes()).filter((s) => !s.isPrivate);
  if (scopes.length === 0) return [];
  const tags = new Map(scopes.map((s) => [scopeTag(s.kind, s.slug), s.handle || s.slug]));
  const tag = [...tags.keys()].join(',');
  const { items } = await feed({ sort: 'recent', window: 'all', q: '', offset: 0, tag, limit: 80 });
  return items.flatMap((card) => {
    const name = card.tags.map((x) => tags.get(x)).find(Boolean);
    const item = cardItem(card, name ? t('In {name}', { name }) : t('In your channels'));
    return item ? [item] : [];
  });
}
