import { msg, t } from '#lib/i18n/index.ts';
import type { PlanKind } from './plans.ts';
import type { CharterMode, ProjectSubtype } from './projects.ts';

/**
 * web-backend's `lifecycle_copy.py` phase summaries (web shows the first sentence under the
 * phase title). Collective and personal services override some phases.
 */
const DEFAULT: Record<string, string> = {
  'phase-1': t(
    'Define what this project should achieve and how strongly members care about each value.',
  ),
  'phase-2': t('Turn agreed values into a concrete production or operations plan.'),
  'phase-3': t('Decide how outputs reach the people who need them.'),
  'phase-4': t('Prepare inventory, materials, and acquisition steps before execution.'),
  'phase-5': t(
    'Make it together, then share what’s made: plan sessions, register what was produced, and hand it out.',
  ),
  'phase-6': t('Confirm execution is complete and ready for final closure.'),
  'phase-7': t('The project has finished its lifecycle and is archived for reference.'),
};

const OVERRIDES: Partial<Record<CharterMode, Record<string, string>>> = {
  'collective-service': {
    'phase-2': t('Define how the service will operate day to day.'),
    'phase-3': t('Decide who can access the service and under what conditions.'),
    'phase-5': t(
      'Run the service: anyone can ask for help in Requests, and members plan each request into a session.',
    ),
  },
  'personal-service': {
    'phase-1': t('One person offers this service.'),
    'phase-2': t('This personal service is closed and no longer takes requests.'),
  },
  // A proposal has no type yet (ADR 0059).
  proposal: {
    'phase-1': t('Gather interest and name the values this should serve.'),
    'phase-2': t('The leading plan decides what this becomes: a project, a service or an event.'),
  },
  // web-backend `DEFAULT_EVENT_PHASE_COPY` (events use the app's phase ids, ADR 0057).
  event: {
    'phase-1': t('Gather interest and define the values this event should optimize for.'),
    'phase-2': t('Propose schedules, locations, and staged plans for the event.'),
    'phase-5': t('Run scheduled event activities and fill roles.'),
    'phase-7': t('The event has ended; outcomes and history remain visible.'),
  },
};

/** Subtypes whose Activity phase works differently from making and sharing things (walkthrough,
 * 2026-12-15: a meetup or a software project read the distribution wording). */
const SUBTYPE_ACTIVITY: Partial<Record<ProjectSubtype, string>> = {
  meetup: t('Meet up: every session is on the calendar, so join one or add the next.'),
  software: t('Build it together: plan work sessions, open pull requests and merge them.'),
  'asset-management': t('Look after the assets: record gifts, run funds and lend things out.'),
};

export function phaseSummary(
  mode: CharterMode | undefined,
  phaseId: string,
  subtype?: string,
): string {
  if (phaseId === 'phase-5' && subtype && subtype in SUBTYPE_ACTIVITY) {
    return SUBTYPE_ACTIVITY[subtype as ProjectSubtype] ?? '';
  }
  return (mode && OVERRIDES[mode]?.[phaseId]) ?? DEFAULT[phaseId] ?? '';
}

/** A stage's name as the network writes it (what messages to others carry; show it with `t`). */
export function stageName(
  project: { phases: { id: string; label: string }[] } | undefined,
  id: string,
): string {
  return project?.phases.find((p) => p.id === id)?.label ?? id;
}

/** web's phaseProgressLabel: the kicker above the phase title. */
export function phaseProgressLabel(phases: { id: string }[], current: string, id: string): string {
  const at = phases.findIndex((p) => p.id === current);
  const i = phases.findIndex((p) => p.id === id);
  if (i === at) return t('Current phase');
  return i < at ? t('Complete') : t('Upcoming');
}

/** sp_governance::phases::signal_gate_met: demand ≥ 66% of all signals, and at least one. */
export function signalGateMet(demand: number, opposition: number): boolean {
  const total = demand + opposition;
  return total > 0 && demand * 10_000 >= 6_600 * total;
}

/** web's projectPlanGateMessage, for the plan kind the next move needs an approved leader of. */
export function planGateMessage(gate: PlanKind, hasPlans: boolean): string {
  // web's EventPhaseChangeSection note.
  if (gate === 'Event')
    return t('Planning cannot advance until a plan clears quorum and approval.');
  const kind =
    gate === 'Production' || gate === 'Organisation'
      ? msg('production or operations plan')
      : msg('distribution or access plan');
  return hasPlans
    ? t('A {kind} is waiting on quorum before this project can advance.', { kind: t(kind) })
    : t('This project needs an approved {kind} before it can advance.', { kind: t(kind) });
}
