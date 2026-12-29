import { t } from '#lib/i18n/index.ts';
import type { LinksFrame, ProjectLink } from '#lib/domain/links.ts';
import type { Project, ProjectCard } from '#lib/domain/projects.ts';
import { callCell, hashToString, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { closeProposal } from './governance.ts';
import { frameOf, linkedTo, type Other, type SidesWire, type ViewWire } from './linkFrames.ts';
import { cellOf, feed, getProject } from './projects.ts';

const governance = async <T>(projectId: string, fn: string, payload?: unknown): Promise<T> => {
  const { cell } = await cellOf(projectId);
  return callCell<T>(cell, 'governance', fn, payload);
};

/** The other project's side; unreachable projects show as not received yet. */
async function readOther(id: string): Promise<{ sides: SidesWire | null; other: Other }> {
  try {
    const [project, sides] = await Promise.all([
      getProject(id),
      governance<SidesWire>(id, 'link_sides'),
    ]);
    return { sides, other: { project, amMember: sides.am_member } };
  } catch {
    return { sides: null, other: { project: null, amMember: false } };
  }
}

/** Halves its votes decide but nobody closed yet: a member closes them on load (ADR 0033). */
async function closeSettled(projectId: string, sides: SidesWire | null): Promise<boolean> {
  const settled = sides?.am_member ? sides.halves.filter((h) => h.tally.settled) : [];
  await Promise.all(settled.map((h) => closeProposal(projectId, hashToString(h.id))));
  return settled.length > 0;
}

const sidesOf = (id: string): Promise<SidesWire> => governance<SidesWire>(id, 'link_sides');

/** Reads already on their way, each used once: a link to the Links tab starts them with the page. */
const ahead = new Map<string, Promise<SidesWire>>();

/** The page was opened on its Links tab: ask for its votes while the project itself is read. */
export function readLinksAhead(id: string): void {
  const mine = sidesOf(id);
  ahead.set(id, mine);
  // Each linked place is its own network, asleep until its first question.
  mine.then(
    (sides) => linkedTo(sides).forEach((other) => void cellOf(other).catch(() => undefined)),
    () => ahead.delete(id),
  );
}

function takeAhead(id: string): Promise<SidesWire> {
  const mine = ahead.get(id);
  ahead.delete(id);
  return mine?.catch(() => sidesOf(id)) ?? sidesOf(id);
}

/**
 * web's links frame: this project's halves paired with each linked project's. Each linked
 * project is its own network, so they are asked together. A vote found decided is closed after
 * the list is given; `renew` gets the list as it is then.
 */
export async function listLinks(
  here: Project,
  renew: (frame: LinksFrame) => void = () => undefined,
): Promise<LinksFrame> {
  const mine = await takeAhead(here.id);
  const others = new Map<string, Other>();
  const sides = new Map<string, SidesWire | null>();
  await Promise.all(
    linkedTo(mine).map(async (id) => {
      const read = await readOther(id);
      others.set(id, read.other);
      sides.set(id, read.sides);
    }),
  );
  const back = [...sides.values()].filter((s) => s !== null);
  const frame = frameOf(await governance<ViewWire>(here.id, 'list_links', back), here, others);
  const read = [[here.id, mine] as const, ...sides];
  void Promise.all(read.map(([id, s]) => closeSettled(id, s))).then(
    async (closed) => closed.some(Boolean) && renew(await listLinks(here)),
    () => undefined, // whoever opens it next tries again
  );
  return frame;
}

/** File this project's half, then mirror it into the other project (ADR 0042). */
async function request(
  here: Project,
  otherId: string,
  summary: string,
  severs: [string, string] | null,
): Promise<void> {
  const other = await cellOf(otherId);
  const link = (
    listing: string,
    seed: string,
    sever: string | null,
    source: ActionHash | null,
  ) => ({
    Link: {
      other: { listing: stringToHash(listing), network_seed: seed },
      relationship: '',
      summary: summary.trim(),
      sever: sever ? stringToHash(sever) : null,
      source,
    },
  });
  const id = await governance<ActionHash>(
    here.id,
    'propose',
    link(otherId, other.seed, severs?.[0] ?? null, null),
  );
  await callCell<ActionHash>(
    other.cell,
    'governance',
    'propose',
    link(here.id, here.networkSeed, severs?.[1] ?? null, id),
  );
}

/** web's "Create link vote". */
export function proposeLink(here: Project, otherId: string, summary: string): Promise<void> {
  return request(here, otherId, summary, null);
}

/** web's "Start sever vote" (both projects' create halves are cited). */
export async function proposeSever(here: Project, link: ProjectLink): Promise<void> {
  const theirs = link.create.otherSide.half;
  if (!theirs) throw new Error(t("The other project's side of this link hasn't arrived yet."));
  await request(here, link.create.target.id, '', [link.id, theirs.id]);
}

/** Open link votes in this project still waiting for the viewer's vote (the Links tab badge). */
export async function linkVotesWaiting(projectId: string): Promise<number> {
  const sides = await governance<SidesWire>(projectId, 'link_sides');
  if (!sides.am_member) return 0;
  return sides.halves.filter(
    (h) => h.status === 'Open' && !h.tally.settled && h.tally.my_vote === null,
  ).length;
}

/** What a link can join (ADR 0154): projects (a new one is still a `proposal`), services, events
 * and requests. */
const LINKABLE = new Set([
  'proposal',
  'productive',
  'collective-service',
  'personal-service',
  'event',
  'help-request',
]);

/** web's link composer search: projects, events and requests by name, not this one. */
export async function searchProjects(q: string, exclude: string): Promise<ProjectCard[]> {
  const { items } = await feed({ sort: 'recent', window: 'all', q, offset: 0 });
  return items.filter((p) => p.id !== exclude && LINKABLE.has(p.mode)).slice(0, 8);
}
