/**
 * Project plans (M3b, ADR 0039). Mirrors the governance zome's plan board; wording and wizard
 * steps are web's (web/src/lib/utils/planRubric.ts, ProjectLifecyclePlanPhaseContent.svelte).
 */

import type { Distribution } from './distribution.ts';
import { msg, t } from '#lib/i18n/index.ts';
import type { EventSchedule } from './eventSchedule.ts';
import type { Place } from './places.ts';
import type { ProposalStatus, VoteChoice } from './governance.ts';
import type { CharterMode, ProjectMode, ProjectSubtype, RequestMode } from './projects.ts';

/** sp_governance::plans::PlanKind ("Organisation" is web's operations plan). */
export type PlanKind = 'Production' | 'Distribution' | 'Organisation' | 'Access' | 'Event';
export type PlanRating = 1 | 2 | 3 | 4 | 5;

export interface PlanStage {
  title: string;
  details: string;
  start_date: string | null;
  end_date: string | null;
}

/** project_integrity::Plan, as sent and stored. */
export interface Plan {
  kind: PlanKind;
  title: string;
  description: string;
  demand_note: string;
  subtype: ProjectSubtype | null;
  repository_url: string | null;
  location: string | null;
  /** The place behind `location` (ADR 0078). */
  place?: Place | null;
  recipients: string | null;
  stages: PlanStage[];
  /** Event plans only (ADR 0057). */
  schedule?: EventSchedule | null;
  /** Operations plans only: how the service takes requests from the day this plan leads it
   * out of the Plan phase; none means it takes none until a vote says so (ADR 0059). */
  requests?: RequestMode | null;
  /** Distribution plans only: the rule members vote on (ADR 0141). */
  distribution?: Distribution | null;
}

export interface PlanCriterion {
  id: string;
  label: string;
  /** A rubric question, or one of the project's prominent values (ADR 0041). */
  kind: 'Rubric' | 'Value';
  mine: PlanRating | null;
  count: number;
  /** 0 when unrated. */
  average: number;
}

export interface PlanTally {
  yes: number;
  no: number;
  neutral: number;
  population: number;
  required: number;
  status: ProposalStatus;
  myVote: VoteChoice | null;
  settled: boolean;
}

export interface PlanView {
  id: string;
  author: string;
  createdAt: number;
  plan: Plan;
  tally: PlanTally;
  /** Passed, and still passes counting only Full members' votes. */
  approved: boolean;
  leader: 'Leading' | 'Tied' | null;
  criteria: PlanCriterion[];
  average: number | null;
}

export interface PlanBoard {
  plans: PlanView[];
  /** The kind members can submit now (the current phase's). */
  openKind: PlanKind | null;
  /** Every kind this phase takes: one, or a proposal's three type-giving kinds (ADR 0059). */
  openKinds: PlanKind[];
  /** The kind whose approved leader the next phase move needs, and that leader. */
  gate: PlanKind | null;
  gateLeader: string | null;
  members: number;
  required: number;
}

/** "production plan", "operations plan"… (web's submit labels). */
export const PLAN_KIND_NAMES: Record<PlanKind, string> = {
  Production: t('production plan'),
  Distribution: t('distribution plan'),
  Organisation: t('operations plan'),
  Access: t('access plan'),
  Event: t('event plan'),
};

/** "Production plan", "Operations plan"… (an opened plan's kind line). */
export const PLAN_KIND_LABELS: Record<PlanKind, string> = Object.fromEntries(
  Object.entries(PLAN_KIND_NAMES).map(([k, v]) => [k, v.charAt(0).toUpperCase() + v.slice(1)]),
) as Record<PlanKind, string>;

/** web-backend `_subtype_label`. */
export const SUBTYPE_LABELS: Record<ProjectSubtype, string> = {
  standard: t('Standard'),
  software: msg('Software'),
  'asset-management': t('Commons management'),
  meetup: msg('Meetup'),
};

/** web's `projectSubtypeOptions`, for the wizard's subtype step. */
export function subtypeOptions(mode: ProjectMode): { value: ProjectSubtype; label: string }[] {
  const noun = mode === 'collective-service' ? t('service') : t('project');
  return [
    { value: 'standard', label: t('Standard {noun}', { noun: t(noun) }) },
    { value: 'software', label: t('Software {noun}', { noun: t(noun) }) },
  ];
}

/** What a proposal becomes when a plan of this kind leads it out of its Plan phase
 * (sp_governance `PlanKind::makes`, ADR 0059), with the wizard's choice copy. */
export type PlanChoice = PlanKind | 'Meetup';

export const PLAN_MAKES: {
  value: PlanChoice;
  kind: PlanKind;
  mode: ProjectMode | 'event';
  label: string;
  summary: string;
  makes: string;
}[] = [
  {
    value: 'Production',
    kind: 'Production',
    mode: 'productive',
    label: t('Production plan'),
    summary: t('Build or produce something new. Makes this a project.'),
    makes: t('a project'),
  },
  {
    value: 'Organisation',
    kind: 'Organisation',
    mode: 'collective-service',
    label: t('Operations plan'),
    summary: t('Run or maintain something in use. Makes this a service.'),
    makes: t('a service'),
  },
  {
    value: 'Event',
    kind: 'Event',
    mode: 'event',
    label: t('Event plan'),
    summary: t('Happens on a set date or dates. Makes this a public event.'),
    makes: t('a public event'),
  },
  {
    value: 'Meetup',
    kind: 'Event',
    mode: 'event',
    label: t('Meetup plan'),
    summary: t('Meets regularly or whenever; members add sessions. Makes this a meetup.'),
    makes: t('a meetup'),
  },
];

/** "Production plan · makes this a project", for a plan on a proposal. */
export function planMakesLine(kind: PlanKind, meetup = false): string | null {
  const made = PLAN_MAKES.find((m) => m.value === (meetup && kind === 'Event' ? 'Meetup' : kind));
  return made ? `${t(made.label)} · ${t('makes this {kind}', { kind: t(made.makes) })}` : null;
}

/** The plan kind a phase of this mode takes (sp_governance `PlanKind::for_phase`). A
 * proposal's Plan phase takes three; this names the first (see `PlanBoard.openKinds`). */
export function planKindFor(mode: CharterMode, phase: string): PlanKind | null {
  if (mode === 'proposal') return phase === 'phase-2' ? 'Production' : null;
  if (mode === 'event') return phase === 'phase-2' ? 'Event' : null;
  const collective = mode === 'collective-service';
  if (mode === 'personal-service') return null;
  if (phase === 'phase-2') return collective ? 'Organisation' : 'Production';
  if (phase === 'phase-3') return collective ? 'Access' : 'Distribution';
  return null;
}

/** The phase a plan kind belongs to (the reverse of `planKindFor`). */
export const planPhaseOf = (kind: PlanKind): string =>
  kind === 'Production' || kind === 'Organisation' || kind === 'Event' ? 'phase-2' : 'phase-3';

/** Answers in words that fit a question (Plan review mockup, owner 2026-11-25); 1–5 below. */
export const PLAN_RATING_OPTIONS: { value: PlanRating; label: string }[] = [
  { value: 1, label: t('No') },
  { value: 2, label: t('Not really') },
  { value: 3, label: t('Unsure') },
  { value: 4, label: t('Mostly') },
  { value: 5, label: t('Yes, fully') },
];

/** Each rubric question's tag and short form (sp_governance::rubric ids). */
const RUBRIC_SHORT: Record<string, [string, string]> = {
  'rubric:description-clarity': [t('Clarity'), t('Clear what and why?')],
  'rubric:achievability': [t('Achievable'), t('Realistically achievable?')],
  'rubric:timing-suitable': [t('Timing'), t('Timing realistic?')],
  'rubric:location-appropriate': [t('Place'), t('Place appropriate and accessible?')],
  'rubric:production-approach': [t('Approach'), t('Production approach appropriate?')],
  'rubric:repository-clear': [msg('Repository'), t('Repository clear enough?')],
  'rubric:access-approach': [msg('Access'), t('Access and requests appropriate?')],
};

/** The small tag over a question: what it asks about, or "Shared value". */
export function criterionTag(c: PlanCriterion): string {
  if (c.kind === 'Value') return t('Shared value');
  return t(RUBRIC_SHORT[c.id]?.[0] ?? msg('Plan'));
}

/** The full question, as asked one per screen. */
export function criterionQuestion(c: PlanCriterion): string {
  return c.kind === 'Value'
    ? t('How well does it satisfy "{value}"?', { value: c.label })
    : t(c.label);
}

/** The question in a few words, for the list of your answers. */
export function criterionShort(c: PlanCriterion): string {
  if (c.kind === 'Value') return c.label;
  return t(RUBRIC_SHORT[c.id]?.[1] ?? c.label);
}

export function ratingLabel(rating: PlanRating | null): string {
  return PLAN_RATING_OPTIONS.find((o) => o.value === rating)?.label ?? t('Not rated');
}

export function allCriteriaRated(criteria: PlanCriterion[]): boolean {
  return criteria.every((c) => c.mine !== null);
}

/** web's card chip: Approved once the leader has passed, else Leading or Tied. */
export function planChip(p: PlanView): string | null {
  if (p.leader === 'Leading') return p.approved ? msg('Approved') : msg('Leading');
  if (p.leader === 'Tied') return msg('Tied');
  return p.tally.status === 'Rejected' ? msg('Rejected') : null;
}

/** "67% approved · 2 yes · 1 no" (web's plan footer). */
export function approvalLine({ yes, no }: Pick<PlanTally, 'yes' | 'no'>): string {
  const total = yes + no;
  const percent = total === 0 ? 0 : Math.round((yes / total) * 100);
  return t('{percent}% approved · {yes} yes · {no} no', { percent, yes, no });
}
