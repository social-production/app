/** Mirrors the project DNA's zome and the gateway's project index. */
import { t } from '#lib/i18n/index.ts';
import type { FundLine } from './funds.ts';
import type { ProjectUpdate } from './governance.ts';
import type { NextActivity } from './nextSession.ts';
import {
  fitLabel,
  fromPlace,
  editedPlace,
  samePlace,
  type Place,
  type PlaceValue,
} from './places.ts';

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
  /** An event's start from its leading plan (web's `scheduledAt`; Holochain micros). */
  scheduledAt?: number;
  /** The soonest activity not over yet (gateway `next_activity`; owner, 2026-11-24). */
  nextActivity?: NextActivity | null;
  /** web's moderationState while a report is open: `under_review` or `hidden` (ADR 0071). */
  moderation?: string;
  /** A channel's or community's picture and cover hashes (ADR 0109). */
  picture?: string;
  cover?: string;
  /** The fund under way with the soonest deadline (ADR 0136). */
  fund?: FundLine;
}

export interface Project {
  id: string;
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

export type EventAudience = 'public' | 'private_community' | 'invite_only';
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
  productive: 'Project',
  'collective-service': 'Service',
  'personal-service': 'Personal service',
};

/** The listing summary: the description's first paragraph, trimmed to fit. */
export function summaryOf(description: string): string {
  const first = description.trim().split(/\n\s*\n/)[0] ?? '';
  return first.length > SUMMARY_MAX ? `${first.slice(0, SUMMARY_MAX - 1)}…` : first;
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

/** The fields the edit sheet changes (web's ProposeEditSheet). */
export interface CharterDraft {
  title: string;
  description: string;
  /** web's ProposeEditSheet location picker (ADR 0080). */
  location: PlaceValue;
  /** A new picture or cover (a `ScopeImage` hash; ADR 0117), when one was chosen. */
  picture?: string | null;
  cover?: string | null;
  /** Where it's shared after the edit (ADR 0126); unchanged when left out. */
  tags?: string[] | null;
}

export interface ProjectTypeOption {
  value: ProjectMode;
  label: string;
  summary: string;
}

/** The create flow's type choices, worded as on web (features/projects/projectMode.ts). */
export const PROJECT_TYPES: ProjectTypeOption[] = [
  {
    value: 'productive',
    label: 'Project',
    summary: t(
      'Build or produce something new — e.g. construction, materials, tools, or software from scratch.',
    ),
  },
  {
    value: 'collective-service',
    label: 'Service',
    summary: t(
      'Maintain, update, or operate something already in use — e.g. keep software running, dinner service, shared care.',
    ),
  },
  {
    value: 'personal-service',
    label: t('Personal service'),
    summary: t('One person offering time or skill through calendar slots and/or written requests.'),
  },
];

/** web's `serviceRequestModeOptions` (the create flow's "Service request mode"). */
export const REQUEST_MODES: { value: RequestMode; label: string; summary: string }[] = [
  {
    value: 'calendar',
    label: t('Calendar booking'),
    summary: t('Show availability on the calendar and let people request a slot.'),
  },
  {
    value: 'direct',
    label: t('Direct requests'),
    summary: t('Let people send written requests without calendar booking.'),
  },
  {
    value: 'both',
    label: t('Calendar + direct'),
    summary: t('Keep slot booking and allow standalone written requests.'),
  },
];

/** Where a new project happens (web's location intent). */
export type LocationChoice = 'physical' | 'online' | 'later';

/** A detail page's tabs (web's detailTabs.ts); each appears once its milestone lands. */
export type DetailTabId = 'context' | 'participation' | 'assets' | 'chat' | 'links' | 'history';

/** web's ProposeEditSheet: only the fields that change (null otherwise). A new place under the
 * same label is a location change too, since an edit's place rides with its label (ADR 0078). */
export function charterEdit(draft: CharterDraft, c: Charter) {
  const changed = (next: string, now: string): string | null =>
    next.trim() === now.trim() ? null : next;
  const label = fitLabel(draft.location.displayLabel, LOCATION_LABEL_MAX);
  const place = editedPlace(draft.location, label, c);
  const moved = label !== c.location_label.trim() || !samePlace(place, c.place);
  return {
    title: changed(draft.title, c.title),
    description: changed(draft.description, c.description),
    location: moved ? label : null,
    place: moved ? place : null,
    picture: draft.picture ? { Set: draft.picture } : null,
    cover: draft.cover ? { Set: draft.cover } : null,
    tags: draft.tags && draft.tags.join('\n') !== c.tags.join('\n') ? draft.tags : null,
  };
}

/** The edit sheet opens on the charter as it is. */
export function charterDraft(c: Charter): CharterDraft {
  return {
    title: c.title,
    description: c.description,
    location: fromPlace(c.place, c.location_label),
  };
}
