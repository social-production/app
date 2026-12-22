/**
 * web's CreateEventPage rules (ADR 0057, 0061): which steps each audience shows, and the up-front
 * plan an organizer-controlled private event starts with (web's `validatePrivatePlan`).
 */

import { msg, t } from '#lib/i18n/index.ts';
import { scheduleBounds, scheduleFromForm } from './eventSchedule.ts';
import type { PlanForm } from './planForm.ts';

export type EventStepId =
  'basics' | 'audience' | 'scope' | 'control' | 'location' | 'plan' | 'overview';

export interface EventStep {
  id: EventStepId;
  title: string;
  question?: string;
}

/** web's three wizard step lists: public, private, and private organizer-controlled. */
export function eventSteps(isPrivate: boolean, upfrontPlan: boolean): EventStep[] {
  if (!isPrivate) {
    return [
      { id: 'basics', title: t('Basics'), question: t('What is happening?') },
      { id: 'audience', title: t('Audience'), question: t('Who is it for?') },
      { id: 'scope', title: t('Tags'), question: t('Where should people find it?') },
      { id: 'location', title: t('Location'), question: t('Where does it happen?') },
      { id: 'overview', title: t('Overview'), question: t('Check and publish') },
    ];
  }
  return [
    { id: 'basics', title: t('Basics'), question: t('What is happening?') },
    { id: 'audience', title: t('Audience'), question: t('Who can find it?') },
    { id: 'scope', title: t('Who'), question: t('Who is invited?') },
    { id: 'control', title: t('Control'), question: t('Who runs it?') },
    { id: 'location', title: t('Location'), question: t('Where does it happen?') },
    ...(upfrontPlan
      ? [
          {
            id: 'plan',
            title: msg('Plan'),
            question: t('When is it, and what happens?'),
          } as EventStep,
        ]
      : []),
    { id: 'overview', title: t('Overview'), question: t('Check and publish') },
  ];
}

/** web's `validatePrivatePlan` messages, in its order (an empty list means ready). */
export function upfrontPlanProblems(f: PlanForm, physical: boolean, now = Date.now()): string[] {
  const out: string[] = [];
  const undated = f.scheduleMode === 'any-day' || f.scheduleMode === 'weekly';
  const range = f.scheduleMode === 'range';
  const hasDates = range ? !!f.rangeStartDate && !!f.rangeEndDate : !!f.scheduledDate;
  if (!f.title.trim()) out.push(t('Add a plan title.'));
  if (!f.description.trim()) out.push(t('Add a plan description.'));
  if (!f.location.trim() && physical) out.push(t('Add a location for the event plan.'));
  if (!undated) {
    if (!range && !f.scheduledDate) out.push(t('Choose the event date.'));
    if (range && !hasDates) out.push(t('Choose both the start date and end date.'));
    if (!f.startTime) out.push(t('Choose a start time.'));
    if (!f.finishTime) out.push(t('Choose a finish time.'));
  }
  if (!undated && hasDates && f.startTime && f.finishTime) {
    const bounds = scheduleBounds(scheduleFromForm(f));
    if (!bounds || bounds.end <= bounds.start) out.push(t('Finish must be after the event start.'));
    else if (bounds.start <= now) out.push(t('Event plans cannot start in the past.'));
  }
  const done = (s: PlanForm['stages'][number]) => !!s.title.trim() && !!s.details.trim();
  const started = (s: PlanForm['stages'][number]) => !!s.title.trim() || !!s.details.trim();
  if (!f.stages.some(done)) out.push(t('Add at least one stage with both a title and details.'));
  else if (f.stages.some((s) => started(s) && !done(s)))
    out.push(t('Finish every stage you start.'));
  return out;
}

/** The demand note the up-front plan carries: web leaves it empty, plan integrity needs one
 * (ADR 0061). */
// i18n-sent: kept with the event's plan.
export const ORGANIZER_DEMAND_NOTE = 'Set by the organizers; this event takes no support signals.';
