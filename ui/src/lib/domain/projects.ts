/** Mirrors the project DNA's zome and the gateway's project index. */
import { t } from '#lib/i18n/index.ts';
import type { FundLine } from './funds.ts';
import type { ProjectUpdate } from './governance.ts';
import type { NextActivity } from './nextSession.ts';
import type { Place } from './places.ts';

export type ProjectMode = 'productive' | 'collective-service' | 'personal-service';
/** A charter's mode: a project's, "event" (ADR 0057), "help-request" (ADR 0067), a channel's
 * or community's (ADR 0068), or "proposal": a public project or event before its leading
 * plan gives it its type (ADR 0059). */
export type CharterMode =
  ProjectMode | 'proposal' | 'event' | 'help-request' | 'thread' | 'post' | 'channel' | 'community';
/** `meetup` is an event with no single date (ADR 0119). */
export type ProjectSubtype = 'standard' | 'software' | 'asset-management' | 'meetup';
export type FeedSort = 'trending' | 'recent' | 'top' | 'oldest';
export type FeedWindow = 'today' | 'week' | 'month' | 'all';
export type Stance = 'Demand' | 'Oppose';

export interface Charter {
  title: string;
  description: string;
  mode: CharterMode;
  /** A project's subtype; a channel's or community's join policy (`open`/`closed`). */
  subtype: ProjectSubtype | 'open' | 'closed';
  location_label: string;
  /** The place behind `location_label` (ADR 0078), when it was picked or is online. */
  place?: Place | null;
  phase: string;
  tags: string[];
  /** A channel's or community's picture and cover: base64 `ScopeImage` hashes (ADR 0109). */
  picture?: string | null;
  cover?: string | null;
  /** A scope's pinned listing ids (ADR 0129); `null` until an edit sets them. */
  pins?: string[] | null;
}

/** One feed card (gateway `ProjectCard`). */
export interface ProjectCard {
  id: string;
  /** km from the Region feed's centre (Region cards only; owner, 2026-11-23). */
  distanceKm?: number | null;
  networkSeed: string;
  creator: string;
  /** The creator's username, from the node's index (empty if they have no profile yet). */
  creatorName: string;
  title: string;
  summary: string;
  mode: CharterMode;
  subtype: ProjectSubtype;
  locationLabel: string;
  phase: string;
  tags: string[];
  members: number;
  demand: number;
  opposition: number;
  /** The viewer's own Support or Oppose, from their chain (`services/myVotes.ts`). */
  mine?: Stance | null;
  createdAt: number;
  lastActivityAt: number;
  /** The newest applied update's text (web's `latestDescription`), if any. */
  latestUpdate: string | null;
  /** Messages in the project chat (web's `commentCount`; counts up to the chat's page size). */
  commentCount: number;
  /** A help request's time and sign-ups (ADR 0067; times in Holochain microseconds). */
  help?: {
    neededAt: number | null;
    endsAt: number | null;
    signupCount: number;
    slotsNeeded: number;
  };
  /** An event's start, or a weekly meetup's first usual day, from its leading plan (micros). */
  scheduledAt?: number;
  usualAt?: number;
  /** The soonest activity not over yet (gateway `next_activity`; owner, 2026-11-24). */
  nextActivity?: NextActivity | null;
  /** web's moderationState while a report is open: `under_review` or `hidden` (ADR 0071). */
  moderation?: string;
  /** Picture and cover hashes (ADR 0109). */
  picture?: string;
  cover?: string;
  /** The fund under way with the soonest deadline (ADR 0136). */
  fund?: FundLine;
}

export interface Project {
  id: string;
  /** A moderator removed it (ADR 0184): no charter or words are left. */
  removed: boolean;
  networkSeed: string;
  creator: string;
  charter: Charter | null;
  members: string[];
  demand: number;
  opposition: number;
  amMember: boolean;
  mySignal: Stance | null;
  /** Holochain micros. */
  createdAt: number;
  lastActivityAt: number | null;
  /** web's phase id ("phase-1"…) and its label for this mode ("Production Plan"). */
  phase: string;
  stage: string;
  /** The phases this project shows, and the one a proposal may move it to next. */
  phases: PhaseStep[];
  nextPhase: PhaseStep | null;
  /** Earlier phases a return may go back to (web's `revertablePhaseIds`). */
  returns: PhaseStep[];
  updates: ProjectUpdate[];
  /** web's event audience and governance (ADR 0061); projects are public and collaborative. */
  audience: EventAudience;
  governance: EventGovernance;
  /** The creator first, then co-organizers. */
  organizers: string[];
  amOrganizer: boolean;
  /** A service's request settings (ADR 0076; web's `requestSystem.settings`). */
  requests: RequestSettings;
  /** Convert (ADR 0106): converted, and the project ids either side. */
  lineage: { converted: boolean; continues: string | null; continuedBy: string | null };
}

/** web's request modes: listed slots, written messages, or both. */
export type RequestMode = 'calendar' | 'direct' | 'both';

export interface RequestSettings {
  enabled: boolean;
  mode: RequestMode;
  offSchedule: boolean;
}

export type EventAudience = 'public' | PrivateAudience;
/** Whom a private event can be for. */
export type PrivateAudience = 'private_community' | 'invite_only';
export type EventGovernance = 'collaborative' | 'organizer_controlled';

/** A private event's page id is its seed; a listed project's is its listing id (no dot). */
export const isPrivateSeed = (id: string): boolean =>
  /^[^.]+\.(private|organized)\.[^.]+$/.test(id);

/** web's audience: private or not from the seed (ADR 0061), a community's if tagged (0069). */
export function audienceOf(wire: string, charter: Charter | null): EventAudience {
  if (wire === 'public') return 'public';
  return charter?.tags.some((t) => t.startsWith('@')) ? 'private_community' : 'invite_only';
}

export interface PhaseStep {
  id: string;
  label: string;
}

// Limits mirror sp_core::project (validation enforces them; the UI just helps).
export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 20_000;
export const SUMMARY_MAX = 500;
export const LOCATION_LABEL_MAX = 160;
export const TAGS_MAX = 10;
export const TAG_MAX = 40;

export const MODE_LABELS: Record<ProjectMode, string> = {
  productive: t('Project'),
  'collective-service': t('Service'),
  'personal-service': t('Personal service'),
};

/** The listing summary: the description's first paragraph, trimmed to fit. */
export function summaryOf(description: string): string {
  const first = description.trim().split(/\n\s*\n/)[0] ?? '';
  return first.length > SUMMARY_MAX ? `${first.slice(0, SUMMARY_MAX - 1)}…` : first;
}

const SHARED = /\/(?:projects|events|help-requests|threads|posts)\//;

/** A post's: its first paragraph and the link it ends with, which its card shows as what is
 * shared (the archivist's `post_summary` does the same). */
export function postSummaryOf(body: string): string {
  const words = summaryOf(body);
  const link =
    body
      .trim()
      .split(/\n\s*\n/)
      .slice(1)
      .pop()
      ?.trim() ?? '';
  if (!link || /\s/.test(link) || !SHARED.test(link)) return words;
  const room = SUMMARY_MAX - link.length - 2;
  if (room < 1) return words;
  return `${words.length > room ? `${words.slice(0, room - 1)}…` : words}\n\n${link}`;
}

/** A project proper (not an event, help request, channel or community): it has subtypes. */
export function isProjectMode(mode: CharterMode): mode is ProjectMode {
  return mode === 'productive' || mode === 'collective-service' || mode === 'personal-service';
}

/** A charter's subtype as a project subtype (a scope's join policy isn't one). */
export function projectSubtype(subtype: Charter['subtype']): ProjectSubtype {
  return subtype === 'open' || subtype === 'closed' ? 'standard' : subtype;
}

/** Events are project clones whose charter mode is "event" (ADR 0057). */
export function isEvent(mode: CharterMode | undefined): boolean {
  return mode === 'event';
}

/** The left accent bar colour per mode (web's surfaceTypeAccent). */
export function modeAccent(mode: CharterMode): string {
  if (mode === 'event') return 'var(--type-accent-event)';
  if (mode === 'help-request') return 'var(--type-accent-help-request)';
  if (mode === 'thread') return 'var(--type-accent-thread)';
  if (mode === 'post') return 'var(--type-accent-post)';
  // No type yet (ADR 0059): no type's colour either.
  if (mode === 'proposal') return 'var(--text-soft)';
  if (mode === 'productive') return 'var(--type-accent-project-production)';
  return mode === 'personal-service'
    ? 'var(--type-accent-project-personal-service)'
    : 'var(--type-accent-project-service)';
}

/** Personal-service projects take no demand/opposition signals (as on web). */
export function takesSignals(mode: CharterMode): boolean {
  return mode !== 'personal-service';
}

/** Where a new project happens (web's location intent). */
export type LocationChoice = 'physical' | 'online' | 'later';

/** A detail page's tabs (web's detailTabs.ts); each appears once its milestone lands. */
export type DetailTabId = 'context' | 'participation' | 'assets' | 'chat' | 'links' | 'history';

// The create flow's choices and the edit sheet's draft live beside this file.
export * from './projectTypes.ts';
export * from './charterDraft.ts';
