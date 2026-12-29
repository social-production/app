import { t } from '#lib/i18n/index.ts';
import {
  audienceOf,
  isPrivateSeed,
  postSummaryOf,
  summaryOf,
  type EventGovernance,
  type Charter,
  type FeedSort,
  type FeedWindow,
  type Project,
  type ProjectCard,
  type RequestMode,
  type Stance,
} from '#lib/domain/projects.ts';
import {
  callCell,
  callZome,
  clonedSeeds,
  commonsCell,
  hashToString,
  projectCell,
  projectFeed,
  spaceSeed,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { listedAt, rememberListings, type ListedAt } from './listingSeeds.ts';
import { myStances, withMine } from './myVotes.ts';
import { noteName } from './nameBook.ts';
import { myAgent } from './people.ts';
import { charterIn, charterOut, type CharterWire } from './scopeImages.ts';

interface ListingWire {
  id: ActionHash;
  creator: AgentPubKey;
  listing: { network_seed: string; title: string };
}

interface ProjectWire {
  creator: AgentPubKey;
  charter: CharterWire | null;
  members: AgentPubKey[];
  demand: number;
  opposition: number;
  am_member: boolean;
  my_signal: Stance | null;
  created_at: number | null;
  last_activity_at: number | null;
  phase: string;
  stage: string;
  phases: { id: string; label: string }[];
  next_phase: { id: string; label: string } | null;
  returns: { id: string; label: string }[];
  updates: { proposal: ActionHash; author: AgentPubKey; body: string; at: number }[];
  audience: string;
  governance: EventGovernance;
  organizers: AgentPubKey[];
  am_organizer: boolean;
  requests?: { enabled: boolean; mode: RequestMode; off_schedule: boolean };
  lineage?: { converted: boolean; continues: string | null; continued_by: string | null };
  /** A moderator removed it (ADR 0184): there is no charter to wait for. */
  removed?: boolean;
}

const directory = <T>(fn: string, payload?: unknown) =>
  callZome<T>('directory', 'identity', fn, payload);

export interface FeedQuery {
  sort: FeedSort;
  window: FeedWindow;
  q: string;
  offset: number;
  /** Only this person's projects (their profile's feed). */
  creator?: string;
  /** Only items tagged with this channel or community (`#food`, ADR 0068). */
  tag?: string;
  /** web's personal feed for `me` (`creator` = who they follow): their own posts join it, and
   * with `popular` ("Following + popular") everyone else's posts and threads. */
  personal?: { me: string; popular: boolean };
  /** Cards per page (the index's default is 20, its most 50). */
  limit?: number;
}

export async function feed(query: FeedQuery): Promise<{ items: ProjectCard[]; total: number }> {
  const tzOffset = String(-new Date().getTimezoneOffset());
  const { creator, tag, personal, limit, ...rest } = query;
  const mine = myStances(); // asked with the feed, not after it
  const page = await projectFeed<{ items: ProjectCard[]; total: number }>({
    ...rest,
    offset: String(query.offset),
    ...(limit ? { limit: String(limit) } : {}),
    tzOffset,
    ...(creator ? { creator } : {}),
    ...(tag ? { tag } : {}),
    ...(personal ? { me: personal.me, popular: String(personal.popular) } : {}),
  });
  rememberListings(page.items.map((p) => [p.id, { seed: p.networkSeed, title: p.title }]));
  // Its page then opens with the name its card showed.
  for (const p of page.items) noteName(p.creator, p.creatorName);
  return { ...page, items: withMine(page.items, await mine) };
}

/** How many more projects you may start this week; `null` means no limit (Full members). */
export async function projectAllowance(): Promise<number | null> {
  return (await directory<{ remaining: number | null }>('project_allowance')).remaining;
}

/** Start a project: its charter founds a space in the commons (ADR 0065), then its
 * directory listing names that space. */
export async function createProject(charter: Charter): Promise<string> {
  if ((await projectAllowance()) === 0) {
    throw new Error(t('New members can start 10 projects per 7 days; full members have no limit.'));
  }
  const space = await callCell<ActionHash>(
    await commonsCell(),
    'project',
    'create_charter',
    charterOut(charter),
  );
  const seed = spaceSeed(await myAgent(), space);
  const id = await directory<ActionHash>('create_listing', listingFor(seed, charter));
  return hashToString(id);
}

/** Seeds of the projects this person is in: the spaces they joined in the commons, and the
 * private events opened on this node (the rail, notifications and the Public tab read them). */
export async function myProjectSeeds(): Promise<string[]> {
  const [mine, clones] = await Promise.all([
    callCell<{ space: ActionHash; creator: AgentPubKey }[]>(
      await commonsCell(),
      'project',
      'my_spaces',
      null,
    ),
    clonedSeeds('project'),
  ]);
  return [...mine.map((s) => spaceSeed(hashToString(s.creator), s.space)), ...clones];
}

/** A page opening reads a project through several calls at once, each needing its listing:
 * share one read for a minute instead of six (speed test, 15 Dec 2026). */
const listings = new Map<string, { at: number; read: Promise<ListingWire> }>();

function listing(id: string): Promise<ListingWire> {
  const kept = listings.get(id);
  if (kept && Date.now() - kept.at < 60_000) return kept.read;
  const read = directory<ListingWire | null>('get_listing', stringToHash(id)).then((found) => {
    if (!found) throw new Error(t("That project isn't listed (yet). Try again in a moment."));
    return found;
  });
  read.catch(() => listings.delete(id));
  listings.set(id, { at: Date.now(), read });
  return read;
}

/** A listed project's network seed (`null` for a private space, which is never public). */
export async function publicSeedOf(project: ProjectRef): Promise<string | null> {
  const seed =
    typeof project === 'string'
      ? isPrivateSeed(project)
        ? project
        : (listedAt(project) ?? (await whereListed(project))).seed
      : project.seed;
  return isPrivateSeed(seed) ? null : seed;
}

/** A listed project's title from the directory, without joining its network. */
export async function listingTitle(id: string): Promise<string | null> {
  const found = await directory<ListingWire | null>('get_listing', stringToHash(id));
  // A removed space's listing has no title (ADR 0184).
  return found?.listing.title || null;
}

/** A project's cell on this node (the commons cell for a public space; a private event's
 * clone is created on first use). A private event isn't listed: its id is its seed. */
export async function cellOf(id: string) {
  if (isPrivateSeed(id)) return { cell: await projectCell(id, 'Event'), seed: id };
  const { seed, title } = listedAt(id) ?? (await whereListed(id));
  return { cell: await projectCell(seed, title), seed };
}

async function whereListed(id: string): Promise<ListedAt> {
  const { network_seed: seed, title } = (await listing(id)).listing;
  rememberListings([[id, { seed, title }]]);
  return { seed, title };
}

/** A project by its listing id (project pages), or by its network seed (lists built from the
 * person's own spaces: Messages' Public tab, notifications). */
export type ProjectRef = string | { seed: string };

export async function cellFor(project: ProjectRef) {
  return typeof project === 'string'
    ? (await cellOf(project)).cell
    : projectCell(project.seed, 'Project');
}

/** A project's listing id from its network seed (`null` while the listing can't be found). */
export async function listingIdOf(seed: string): Promise<string | null> {
  if (isPrivateSeed(seed)) return seed;
  const found = await directory<ListingWire | null>('find_listing', seed);
  return found ? hashToString(found.id) : null;
}

export async function getProject(id: string): Promise<Project> {
  const { cell, seed } = await cellOf(id);
  const p = await callCell<ProjectWire | null>(cell, 'project', 'get_project');
  if (!p) throw new Error(t('That project has no charter yet.'));
  return {
    id,
    removed: p.removed ?? false,
    networkSeed: seed,
    creator: hashToString(p.creator),
    charter: charterIn(p.charter),
    members: p.members.map(hashToString),
    demand: p.demand,
    opposition: p.opposition,
    amMember: p.am_member,
    mySignal: p.my_signal,
    createdAt: p.created_at ?? 0,
    lastActivityAt: p.last_activity_at,
    phase: p.phase,
    stage: p.stage,
    phases: p.phases,
    nextPhase: p.next_phase,
    returns: p.returns,
    updates: p.updates.map((u) => ({
      proposal: hashToString(u.proposal),
      author: hashToString(u.author),
      body: u.body,
      at: u.at,
    })),
    audience: audienceOf(p.audience, charterIn(p.charter)),
    governance: p.governance,
    organizers: p.organizers.map(hashToString),
    amOrganizer: p.am_organizer,
    requests: p.requests
      ? { enabled: p.requests.enabled, mode: p.requests.mode, offSchedule: p.requests.off_schedule }
      : { enabled: false, mode: 'both', offSchedule: false },
    lineage: {
      converted: p.lineage?.converted ?? false,
      continues: p.lineage?.continues ?? null,
      continuedBy: p.lineage?.continued_by ?? null,
    },
  };
}

/** Convert (ADR 0106): on project `id`, name `other` as the project it continues from, or
 * (`continuedBy`) the proposal that continues it. */
export async function linkLineage(id: string, other: string, continuedBy: boolean): Promise<void> {
  const { cell } = await cellOf(id);
  await callCell<unknown>(cell, 'project', 'link_lineage', { other, continued_by: continuedBy });
}

export async function joinProject(id: string, join: boolean): Promise<void> {
  const { cell } = await cellOf(id);
  await callCell<null>(cell, 'project', join ? 'join' : 'leave');
}

export async function setSignal(id: string, stance: Stance | null): Promise<void> {
  const { cell } = await cellOf(id);
  await callCell<null>(cell, 'project', 'set_signal', stance);
}

/** A space's directory listing (`create_listing` and `update_listing` take it). */
export function listingFor(seed: string, c: Charter) {
  const scopeArt = c.mode === 'channel' || c.mode === 'community';
  return {
    network_seed: seed,
    title: c.title,
    summary: c.mode === 'post' ? postSummaryOf(c.description) : summaryOf(c.description),
    mode: c.mode,
    subtype: c.subtype,
    location_label: c.location_label,
    phase: c.phase,
    tags: c.tags,
    // Only a channel's or community's listing names its art (ADR 0109); a project's cards
    // read it from the charter (ADR 0117).
    picture: scopeArt && c.picture ? stringToHash(c.picture) : null,
    cover: scopeArt && c.cover ? stringToHash(c.cover) : null,
  };
}
