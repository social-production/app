/**
 * "Show what's on near me" and its settings (ADR 0155, owner 19 Dec: "it should have settings
 * as discussed"): how far, which kinds of public things, and what your channels and
 * communities have on. Kept on this device.
 */
export interface NearSettings {
  on: boolean;
  km: number;
  events: boolean;
  activities: boolean;
  help: boolean;
  /** Dated things tagged with your public channels and communities, wherever they are. */
  scopes: boolean;
}

export const NEAR_DISTANCES = [2, 5, 10, 25, 50];

export const NEAR_DEFAULTS: NearSettings = {
  on: false,
  km: 10,
  events: true,
  activities: true,
  help: true,
  scopes: true,
};

/** Settings saved as JSON, or the old on/off flag ("1"), or nothing. */
export function readNear(raw: string | null, old: string | null): NearSettings {
  try {
    const saved = raw ? (JSON.parse(raw) as Partial<NearSettings>) : {};
    const km = NEAR_DISTANCES.includes(Number(saved.km)) ? Number(saved.km) : NEAR_DEFAULTS.km;
    return { ...NEAR_DEFAULTS, on: old === '1', ...saved, km };
  } catch {
    return { ...NEAR_DEFAULTS, on: old === '1' };
  }
}

/** Which map markers the settings let in. */
export function nearKindOk(entity: string, s: NearSettings): boolean {
  if (entity === 'event' || entity === 'meetup') return s.events;
  if (entity === 'activity') return s.activities;
  if (entity === 'help_request') return s.help;
  return false;
}
