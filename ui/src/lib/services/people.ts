import { msg, t } from '#lib/i18n/index.ts';
import type { Avatar, Person, Profile, Standing, StandingLevel } from '#lib/domain/people.ts';
import { cleanUsername } from '#lib/domain/handle.ts';
import {
  callZome,
  GatewayError,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

const identity = <T>(fn: string, payload?: unknown) =>
  callZome<T>('directory', 'identity', fn, payload);

interface StandingWire {
  level: StandingLevel;
  founder: boolean;
  grant: ActionHash | null;
  vouchers: AgentPubKey[];
  deactivated?: number | null;
}

export async function myAgent(): Promise<string> {
  return hashToString(await identity<AgentPubKey>('my_agent'));
}

/** A page asks for the same members from several places as it opens: share one read for a
 * few seconds (speed test, 15 Dec 2026). Saving your profile clears it. */
const people = new Map<string, { at: number; read: Promise<Person> }>();

export function getPerson(agent: string): Promise<Person> {
  const kept = people.get(agent);
  if (kept && Date.now() - kept.at < 10_000) return kept.read;
  const read = readPerson(agent);
  read.catch(() => people.delete(agent));
  people.set(agent, { at: Date.now(), read });
  return read;
}

/** The people asked for in the same moment, read in one call (ADR 0173). */
interface Asked {
  agent: string;
  give: (person: Person | Promise<Person>) => void;
}
let asked: Asked[] = [];
/** As many as the directory answers about at once (`MOST_PEOPLE`). */
const PER_CALL = 50;
/** Set when the server is from before `get_people`: read each person as then. */
let oneByOne = false;

function readPerson(agent: string): Promise<Person> {
  if (oneByOne) return readOne(agent);
  return new Promise((give) => {
    asked.push({ agent, give });
    if (asked.length === 1) queueMicrotask(readAsked);
  });
}

function readAsked(): void {
  const all = asked;
  asked = [];
  for (let i = 0; i < all.length; i += PER_CALL) void readTogether(all.slice(i, i + PER_CALL));
}

async function readTogether(batch: Asked[]): Promise<void> {
  try {
    const found = await identity<{ profile: Profile | null; standing: StandingWire }[]>(
      'get_people',
      batch.map((a) => stringToHash(a.agent)),
    );
    batch.forEach(({ agent, give }, i) => {
      const p = found[i];
      give(p ? { agent, profile: p.profile, standing: toStanding(p.standing) } : readOne(agent));
    });
  } catch (e) {
    // Not known there yet (a guest is refused what the gateway doesn't list).
    if (/doesn't exist/.test(String(e)) || (e instanceof GatewayError && e.status === 403))
      oneByOne = true;
    for (const { agent, give } of batch) give(readOne(agent));
  }
}

async function readOne(agent: string): Promise<Person> {
  const key = stringToHash(agent);
  const [profile, standing] = await Promise.all([
    identity<Profile | null>('get_profile', key),
    identity<StandingWire>('get_standing', key),
  ]);
  return { agent, profile, standing: toStanding(standing) };
}

/** Just the profile, which a page can show before standing's network reads come back. */
export async function getProfileOnly(agent: string): Promise<Profile | null> {
  return identity<Profile | null>('get_profile', stringToHash(agent));
}

/** The signed-in person as chats show them. */
export async function viewer(): Promise<{ agent: string; name: string; paused: boolean }> {
  const person = await getPerson(await myAgent());
  return {
    agent: person.agent,
    name: person.profile?.name ?? msg('Unnamed'),
    paused: person.standing.level === 'Paused',
  };
}

/** Display names by agent key. */
export async function namesOf(agents: string[]): Promise<Record<string, string>> {
  const people = await Promise.all(agents.map(getPerson));
  return Object.fromEntries(people.map((p) => [p.agent, p.profile?.name ?? t('Unnamed')]));
}

export async function listPeople(): Promise<string[]> {
  return (await identity<AgentPubKey[]>('list_people')).map(hashToString);
}

export interface ProfileInput {
  name: string;
  bio: string;
  home_area: string;
  avatar: Avatar | null;
}

export async function saveProfile(input: ProfileInput): Promise<void> {
  await identity<ActionHash>('set_profile', { ...input, name: cleanUsername(input.name) });
  people.clear();
}

export async function vouchFor(agent: string): Promise<void> {
  await identity<ActionHash>('vouch', stringToHash(agent));
  people.clear();
}

/** Turn received vouches (or steady activity) into Full standing. */
export async function claimFullStanding(): Promise<void> {
  await identity<ActionHash>('claim_full_standing');
  people.clear();
}

export async function founders(): Promise<{ name: string; agent: string }[]> {
  return identity('founders');
}

function toStanding(wire: StandingWire): Standing {
  return {
    level: wire.level,
    founder: wire.founder,
    vouchers: wire.vouchers.map(hashToString),
    deactivated: wire.deactivated != null,
  };
}

export interface DeviceLink {
  primary: string;
  device: string;
}

/** Devices paired with `agent` (both halves written). */
export async function devicesOf(agent: string): Promise<string[]> {
  return (await identity<AgentPubKey[]>('get_devices', stringToHash(agent))).map(hashToString);
}

/** Pairings another device started with me, waiting for my confirmation. */
export async function deviceRequests(): Promise<DeviceLink[]> {
  const links = await identity<{ primary: AgentPubKey; device: AgentPubKey }[]>('device_requests');
  return links.map((l) => ({ primary: hashToString(l.primary), device: hashToString(l.device) }));
}

/** Write my half of a pairing (to start it, or to confirm one sent to me). */
export async function writeDeviceLink(link: DeviceLink): Promise<void> {
  await identity<ActionHash>('link_device', {
    primary: stringToHash(link.primary),
    device: stringToHash(link.device),
  });
}

export interface Pairing {
  /** Set when `agent` is a paired device of another person's main account. */
  primary: string | null;
  devices: string[];
}

export async function pairingOf(agent: string): Promise<Pairing> {
  const wire = await identity<{ primary: AgentPubKey | null; devices: AgentPubKey[] }>(
    'get_pairing',
    stringToHash(agent),
  );
  return {
    primary: wire.primary ? hashToString(wire.primary) : null,
    devices: wire.devices.map(hashToString),
  };
}

// One read per person while the app is open, for pickers that re-render as you type.
const picked = new Map<string, Promise<Person>>();

/** `getPerson`, remembered (a picker row's place and standing). */
export function cachedPerson(agent: string): Promise<Person> {
  let found = picked.get(agent);
  if (!found) {
    found = getPerson(agent);
    found.catch(() => picked.delete(agent));
    picked.set(agent, found);
  }
  return found;
}
