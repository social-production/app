import type { Pickup } from '#lib/domain/stock.ts';
import { msg, t } from '#lib/i18n/index.ts';
import { roleSuggestedNotice, roleTakenNotice } from '#lib/services/pushNotices.ts';
import { wallMicros } from '#lib/domain/zone.ts';
import type { Activity } from '#lib/domain/activities.ts';
import { defaultTimes } from '#lib/domain/activityCalendar.ts';
import { withinWindow } from '#lib/domain/eventSchedule.ts';
import {
  emptyRole,
  namedRoles,
  newActivityForm,
  type ActivityForm,
} from '#lib/domain/activityForm.ts';
import { toLocalInput } from '#lib/domain/helpRequests.ts';
import { rankMentions, type MentionPool } from '#lib/domain/mentions.ts';
import { fitLabel, onlinePlaceValue, placeRecord } from '#lib/domain/places.ts';
import { LOCATION_LABEL_MAX } from '#lib/domain/projects.ts';
import type { PlanBoard, PlanKind } from '#lib/domain/plans.ts';
import {
  checkIn,
  createActivity,
  declineSuggestion,
  listActivities,
  rateActivity,
  setCommitment,
  suggestRole,
} from '#lib/services/activities.ts';
import { explain } from '#lib/services/errors.ts';
import { mentionPool } from '#lib/services/messages.ts';
import { namesOf } from '#lib/services/people.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';

/** A linked plan stage: web's `production:<stage>` id, its label and its plan's group. */
export interface StageOption {
  id: string;
  label: string;
  group: string;
}

/**
 * web's Activity phase (ProductiveLifecyclePhaseFive + ActivitySchedulingPanel): the project's
 * activities, the composer, and the writes behind take/leave, suggest and decline (ADR 0056).
 * One write at a time, as the chain takes them.
 */
const local = (micros: number): string => toLocalInput(new Date(micros / 1000));

export class ActivitiesState {
  activities = $state<Activity[]>([]);
  names = $state<Record<string, string>>({});
  loaded = $state(false);
  /** Opens the stock card's batch form (ADR 0141), once the distribution plan allows a method. */
  produced = $state<(() => void) | null>(null);
  /** A role a non-member tapped Join on, waiting for "Join the project first?" (2026-12-15). */
  joinFirst = $state<{ activity: string; role: number; ticked: boolean } | null>(null);
  error = $state('');
  composing = $state(false);
  /** The Activity phase's tab (ADR 0102): upcoming activities, or past ones. */
  showing = $state<'upcoming' | 'past'>('upcoming');
  /** A software project's Take part tab: its activities or its code (mockup B, 2026-12-02). */
  pane = $state<'activities' | 'code' | 'produced' | 'requests'>('activities');
  /** Batches plus incoming deliveries, for the Produced tab's count. */
  producedCount = $state(0);
  /** Hand-out sessions' pick-up lines, keyed by activity id. */
  pickups = $state<Record<string, Pickup>>({});
  busy = $state(false);
  form = $state<ActivityForm>(newActivityForm());
  selectedDay = $state('');
  highlighted = $state<string | null>(null);
  /** The collective service request the composer plans (ADR 0089), booked by `submit`. */
  planning = $state<{ request: string; requester: string } | null>(null);
  private pool: Promise<MentionPool> | undefined;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    readonly projectId: string,
    readonly me: () => string,
    /** Tells the other members about a new activity (push, ADR 0108). */
    private readonly added: (a: { id: string; title: string }) => void = () => {},
  ) {}

  readonly live = $derived(this.activities.filter((a) => a.rolesOpen));
  readonly past = $derived(this.activities.filter((a) => !a.rolesOpen));

  async load(): Promise<void> {
    try {
      const all = await listActivities(this.projectId);
      const people = all.flatMap((a) => [
        a.author,
        ...a.roles.flatMap((r) => [...r.people, ...(r.suggestion ? [r.suggestion.person] : [])]),
        ...a.ratings.map((r) => r.author),
        ...(a.booking ? [a.booking.requester] : []),
      ]);
      const unique = people.filter((a, i) => people.indexOf(a) === i);
      this.names = { ...this.names, ...(await namesOf(unique)) };
      this.activities = all;
      this.error = '';
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.loaded = true;
    }
  }

  private write(task: () => Promise<unknown>): Promise<void> {
    if (!requireViewer()) return Promise.resolve();
    const run = this.queue.then(task).then(
      () => this.load(),
      (e: unknown) => {
        this.error = explain(e);
      },
    );
    this.queue = run;
    return run;
  }

  /** An event opens on its plan day (`day`), inside that day's window (web). */
  openComposer(
    day = this.selectedDay,
    planWindow: { min: string; max: string } | null = null,
  ): void {
    this.form = {
      ...newActivityForm(),
      ...withinWindow(defaultTimes(day || null, this.activities), planWindow),
    };
    this.planning = null;
    this.error = '';
    this.composing = true;
  }

  /** web's `createRequestPlanningForm`: the request's title, time and details, and one
   * "Service lead" role, planned into an activity that books the request (ADR 0089). */
  openForRequest(
    r: {
      id: string;
      requester: string;
      title: string;
      body: string;
      startsAt: number | null;
      endsAt: number | null;
    },
    place: string,
  ): void {
    const timed = r.startsAt !== null && r.endsAt !== null && r.startsAt > Date.now() * 1000;
    this.form = {
      ...newActivityForm(place),
      ...(timed
        ? { scheduledAt: local(r.startsAt ?? 0), endsAt: local(r.endsAt ?? 0) }
        : defaultTimes(null, this.activities)),
      title: r.title,
      note: r.body,
      roles: [{ ...emptyRole(), label: t('Service lead') }],
    };
    this.planning = { request: r.id, requester: r.requester };
    this.error = '';
    this.composing = true;
  }

  /** Returns whether the activity was written. */
  async submit(): Promise<boolean> {
    const f = this.form;
    const place = fitLabel(
      f.online ? f.place.trim() || msg('Online') : f.place,
      LOCATION_LABEL_MAX,
    );
    this.busy = true;
    try {
      const roles = namedRoles(f.roles);
      const id = await createActivity(this.projectId, {
        title: f.title.trim(),
        startsAt: wallMicros(f.scheduledAt),
        endsAt: wallMicros(f.endsAt),
        online: f.online,
        place,
        location: placeRecord(f.online ? onlinePlaceValue(place) : f.location, place),
        meetingUrl: f.online && f.meetingUrl.trim() ? f.meetingUrl.trim() : null,
        // The note is optional now; a session without one keeps its name (the record needs one).
        note: f.note.trim() || f.title.trim(),
        planStage: f.planStage,
        roles: roles.map((r) => ({ ...r, suggest: r.suggest?.agent ?? null })),
        booking: this.planning,
        safety: f.safety,
      });
      const made = { id, title: f.title.trim() };
      this.added(made);
      for (const r of roles) {
        if (r.suggest) void roleSuggestedNotice(r.suggest.agent, this.projectId, made, r.label);
      }
      this.composing = false;
      this.planning = null;
      await this.load();
      return true;
    } catch (e) {
      this.error = explain(e);
      return false;
    } finally {
      this.busy = false;
    }
  }

  commit = (activity: string, role: number | null, ticked = false): Promise<void> =>
    this.write(async () => {
      await setCommitment(this.projectId, activity, role, ticked);
      const [a, label] = this.roleOf(activity, role);
      if (a && label && a.author !== this.me())
        void roleTakenNotice(a.author, this.projectId, a, label);
    });

  suggest = (activity: string, role: number, agent: string): Promise<void> =>
    this.write(async () => {
      await suggestRole(this.projectId, activity, role, agent);
      const [a, label] = this.roleOf(activity, role);
      if (a && label) void roleSuggestedNotice(agent, this.projectId, a, label);
    });

  /** The activity and its role's name, for the push that tells someone (ADR 0108). */
  private roleOf(id: string, role: number | null): [Activity | undefined, string] {
    const a = this.activities.find((x) => x.id === id);
    return [a, a?.roles.find((r) => r.index === role)?.label ?? ''];
  }

  checkIn = (activity: string, done: boolean): Promise<void> =>
    this.write(() => checkIn(this.projectId, activity, done));

  rate = (activity: string, stars: number | null, comment: string): Promise<void> =>
    this.write(() => rateActivity(this.projectId, activity, stars, comment));

  decline = (suggestion: string): Promise<void> =>
    this.write(() => declineSuggestion(this.projectId, suggestion));

  /** web's searchPeopleSuggestions: people you follow, then your followers, then everyone. */
  searchPeople = async (q: string): Promise<{ agent: string; name: string }[]> => {
    this.pool ??= mentionPool();
    const pool = await this.pool;
    return rankMentions(q, pool.people, [pool.following, pool.followers, pool.partners], this.me());
  };
}

/** web's `selectablePlanPhases`: the stages of the leading approved plans, by plan kind. */
export function stageOptions(board: PlanBoard | undefined, mode: string): StageOption[] {
  const service = mode === 'collective-service';
  const kinds: { kind: PlanKind; key: string; label: string }[] = [
    service
      ? { kind: 'Organisation', key: 'production', label: t('Operations') }
      : { kind: 'Production', key: 'production', label: t('Production') },
    service
      ? { kind: 'Access', key: 'distribution', label: t('Access') }
      : { kind: 'Distribution', key: 'distribution', label: t('Distribution') },
  ];
  return kinds.flatMap(({ kind, key, label }) => {
    const plan = board?.plans.find(
      (p) => p.plan.kind === kind && p.leader === 'Leading' && p.approved,
    );
    return (plan?.plan.stages ?? []).map((s, i) => ({
      id: `${key}:${i}`,
      label: `${label}: ${s.title}`,
      group: label,
    }));
  });
}
