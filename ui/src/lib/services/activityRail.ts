import { t } from '#lib/i18n/index.ts';
import {
  inActivityPhase,
  railItems,
  type RailItem,
  type RailLink,
  type RailProject,
} from '#lib/domain/activityRail.ts';
import { railHistory } from '#lib/domain/activityRailHistory.ts';
import { helpRailHistory, helpRailItems } from '#lib/domain/helpRail.ts';
import { requestRailItems } from '#lib/domain/requestRail.ts';
import { loanItems, sessionItems, type CalItem } from '#lib/domain/myCalendar.ts';
import type { VoteChoice } from '#lib/domain/governance.ts';
import type { SideStatus } from '#lib/domain/links.ts';
import type { CharterMode, ProjectCard } from '#lib/domain/projects.ts';
import { scopeTag } from '#lib/domain/scopes.ts';
import { pickups, type Pickup } from '#lib/domain/stock.ts';
import { isSoftwareProject } from '#lib/domain/software.ts';
import {
  callCell,
  hashToString,
  projectCell,
  type ActionHash,
  type AgentPubKey,
  type CellId,
} from '#lib/holo/index.ts';

import { listActivities } from './activities.ts';
import { myLoans } from './loans.ts';
import { listProposals } from './governance.ts';
import { getModeration } from './moderation.ts';
import { listPlans } from './plans.ts';
import { namesOf, myAgent } from './people.ts';
import { feed, listingTitle, myProjectSeeds } from './projects.ts';
import { myScopes } from './scopes.ts';
import { myServiceRequests } from './serviceRequests.ts';
import { listStock } from './stock.ts';
import { loadSoftware } from './software.ts';
import { glanceEach } from '#lib/holo/glance.ts';
import { inBackground } from '#lib/holo/priority.ts';

/** What the rail reads of each project, fetched together first (ADR 0163). */
const RAIL_READS = [
  ['project', 'get_project'],
  ['discussion', 'moderation'],
  ['activities', 'list_activities'],
  ['governance', 'list_proposals'],
  ['governance', 'asset_decisions'],
  ['governance', 'list_plans'],
  ['governance', 'link_sides'],
] as const;

/** The part of `get_project` the rail reads. */
interface GlanceWire {
  creator: AgentPubKey;
  charter: {
    title: string;
    description: string;
    mode: CharterMode;
    subtype: string;
    picture?: Uint8Array | null;
  } | null;
  am_member: boolean;
  phase: string;
  phases: { id: string; label: string }[];
}

/** The part of `link_sides` the rail reads (this project's halves of link requests). */
interface SidesWire {
  halves: {
    id: ActionHash;
    created_at: number;
    request: { other: { listing: ActionHash }; sever: ActionHash | null };
    tally: { yes: number; no: number; my_vote: VoteChoice | null; settled: boolean };
    status: SideStatus;
  }[];
}

/** Listing titles don't change; the rail refreshes every minute, so keep the ones found. */
const titles = new Map<string, string>();

async function titleOf(listing: string): Promise<string> {
  const known = titles.get(listing);
  if (known) return known;
  const found = await listingTitle(listing).catch(() => null);
  if (found) titles.set(listing, found);
  return found ?? t('linked record');
}

async function railLinks(cell: CellId): Promise<RailLink[]> {
  const sides = await callCell<SidesWire>(cell, 'governance', 'link_sides');
  return Promise.all(
    sides.halves.map(async (h) => ({
      id: hashToString(h.id),
      sever: h.request.sever !== null,
      otherTitle: await titleOf(hashToString(h.request.other.listing)),
      createdAt: h.created_at,
      yes: h.tally.yes,
      no: h.tally.no,
      status: h.status,
      settled: h.tally.settled,
      myVote: h.tally.my_vote,
    })),
  );
}

/**
 * web's bootstrap `activityRail` and `activityRailHistory`, built from the projects this
 * person is in, as notifications are (ADR 0046, 0065). `page`: for the calendar on screen, so it
 * waits for nothing in the background.
 */
export async function myActivityRail(page = false): Promise<{
  items: RailItem[];
  history: RailItem[];
  /** Your calendar's sessions and loans (ADR 0155), from the same reads. */
  calendar: CalItem[];
}> {
  const [me, seeds] = await Promise.all([myAgent(), myProjectSeeds()]);
  const [settled, requests, openHelp, loans] = await Promise.all([
    glanceEach(seeds, RAIL_READS, page ? atOnce : inBackground, railProject, page),
    railRequests().catch(() => []),
    scopeHelpRequests().catch(() => []),
    myLoans().catch(() => []),
  ]);
  const projects = settled.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
  const now = Date.now() * 1000;
  // Each card shows its space's picture and kind (a meetup, not an event; owner, 2026-11-25).
  const art = new Map(projects.map((p) => [p.seed, { subtype: p.subtype, picture: p.picture }]));
  const withArt = (i: RailItem): RailItem => ({ ...i, ...art.get(i.seed) });
  const ups = await railPickups(projects, me);
  return {
    items: [
      ...railItems(projects, now).map((i) => {
        const up = ups[i.activityId ?? ''];
        return up ? { ...i, pickup: up } : i;
      }),
      ...helpRailItems(projects, openHelp, me, now),
      ...requests,
    ].map(withArt),
    history: [...railHistory(projects, now), ...helpRailHistory(projects, me, now)]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(withArt),
    calendar: [...sessionItems(projects), ...loanItems(loans)],
  };
}

const atOnce = <T>(task: () => Promise<T>): Promise<T> => task();

/** Hand-out sessions' pick-up lines (what's handed out, your place) in Activity-phase projects. */
async function railPickups(projects: RailProject[], me: string): Promise<Record<string, Pickup>> {
  const busy = projects.filter((p) => inActivityPhase(p) && p.activities.length > 0);
  const stocks = await Promise.all(busy.map((p) => listStock({ seed: p.seed }).catch(() => [])));
  return Object.assign({}, ...stocks.map((items) => pickups(items, me)));
}

/**
 * Cards tagged with your public channels and communities (web-backend's open help requests in
 * your memberships), from the index's newest page; `helpRail.ts` keeps the help requests.
 */
async function scopeHelpRequests(): Promise<ProjectCard[]> {
  const scopes = (await myScopes()).filter((s) => !s.isPrivate);
  if (scopes.length === 0) return [];
  const tag = scopes.map((s) => scopeTag(s.kind, s.slug)).join(',');
  const { items } = await feed({ sort: 'recent', window: 'all', q: '', offset: 0, tag, limit: 50 });
  return items;
}

/** Open requests to the services you run (ADR 0076), from your direct chats. */
async function railRequests(): Promise<RailItem[]> {
  const [me, requests] = await Promise.all([myAgent(), myServiceRequests()]);
  const asking = requests.filter((r) => r.status === 'open' && r.requester !== me);
  if (asking.length === 0) return [];
  const names = await namesOf([...new Set(asking.map((r) => r.requester))]);
  return requestRailItems(asking, me, names);
}

async function railProject(seed: string): Promise<RailProject | null> {
  const cell = await projectCell(seed, 'Project');
  const [project, moderation] = await Promise.all([
    callCell<GlanceWire | null>(cell, 'project', 'get_project'),
    getModeration({ seed }).catch(() => null),
  ]);
  if (!project?.charter || !project.am_member) return null;
  // web ends a removed project's memberships, open votes and sign-ups (ADR 0071).
  if (moderation?.state === 'removed') return null;
  const [activities, proposals, board, links, software] = await Promise.all([
    listActivities({ seed }).catch(() => []),
    listProposals({ seed }).catch(() => []),
    listPlans({ seed }).catch(() => null),
    railLinks(cell).catch(() => []),
    isSoftwareProject(project.charter) ? railSoftware(seed).catch(() => null) : null,
  ]);
  const labels = new Map(project.phases.map((p) => [p.id, p.label]));
  return {
    seed,
    title: project.charter.title,
    description: project.charter.description,
    creator: hashToString(project.creator),
    mode: project.charter.mode,
    subtype: project.charter.subtype,
    // The wire gives the hash's bytes; cards look pictures up by its text form.
    picture: project.charter.picture ? hashToString(project.charter.picture) : null,
    amMember: project.am_member,
    phase: project.phase,
    phaseLabel: (id) => t(labels.get(id) ?? id),
    activities,
    proposals,
    plans: board?.plans ?? [],
    links,
    software,
  };
}

/** A software project's pull requests (ADR 0086), with the names merge capability votes cite. */
async function railSoftware(seed: string): Promise<RailProject['software']> {
  const governance = await loadSoftware({ seed });
  const agents = [...new Set(governance.capabilityRequests.map((c) => c.agent))];
  return { governance, names: agents.length ? await namesOf(agents) : {} };
}
