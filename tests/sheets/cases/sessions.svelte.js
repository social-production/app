import { click, next, nothing, type } from '../tools.mjs';
import * as s from '../sample.mjs';
import { newActivityForm } from '#lib/domain/activityForm.ts';

const people = { searchPeople: s.findPeople };
const card = (activity, more) => ({
  activity, names: s.names, me: 'maria', planStage: 'Production: Set up the kitchen', highlighted: true, readOnly: false, canSuggest: true,
  onCommit: nothing, onSuggest: nothing, onDecline: nothing, ...people, ...more,
});
const asked = (more) => {
  const a = s.activity(more);
  a.roles[0].suggestion = { id: 'g1', person: 'maria', by: 'sam', at: s.micros(0) };
  return a;
};
const wizard = (more) => {
  const day = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  let form = $state({ ...newActivityForm(), title: 'Cook Thursday’s meals', scheduledAt: `${day}T17:00`, endsAt: `${day}T20:00`, location: s.hall, place: s.hall.displayLabel });
  return () => ({
    open: true, form, planStages: [], busy: false, error: '', onSubmit: nothing, onCancel: nothing, ...people, places: s.places, quickPicks: [], ...more,
  });
};
const steps = (n) => async () => {
  for (let i = 0; i < n; i++) await next();
};
const history = (a) => ({ items: [a], names: s.names, me: 'maria', planStageOf: () => null, onCheckIn: nothing, onRate: async () => {} });
const checked = (mine) => s.past({ completion: { ...s.past().completion, mine } });
const booking = s.past({ booking: { request: 'q', requester: 'leila' }, completion: { ...s.past().completion, requesterCanSet: true } });
const row = { act: () => click('.agenda-row') };

export default [
  {
    id: 'activity-wizard', name: 'New activity', of: 'components/activities/ActivityWizard.svelte', load: () => import('#lib/components/activities/ActivityWizard.svelte'),
    states: {
      'step 1': { props: wizard() },
      'step 2': { props: wizard(), act: steps(1) },
      'step 3': { props: wizard(), act: steps(2) },
      'last step': { props: wizard(), act: steps(3) },
      'last step, session': { props: wizard({ session: true }), act: steps(3) },
      failed: { props: wizard({ error: 'The network didn’t answer.' }), act: steps(3) },
      busy: {
        // It turns busy on the last step.
        props: () => {
          const p = $state(wizard()());
          p.onSubmit = () => (p.busy = true);
          return p;
        },
        act: steps(4),
      },
    },
  },
  {
    id: 'activity', name: 'An activity', of: 'components/activities/ActivityCard.svelte', load: () => import('#lib/components/activities/ActivityCard.svelte'),
    states: {
      join: { props: card(s.activity()) },
      joined: { props: card(s.activity({ myRole: 0 })) },
      'asked to take a role': { props: card(asked()) },
      online: { props: card(s.activity({ online: true, place: 'Online', meetingUrl: 'https://meet.example.org/x' })) },
    },
  },
  {
    id: 'safety', name: 'Safety steps before joining', of: 'components/activities/SafetyJoinSheet.svelte', load: () => import('#lib/components/activities/SafetyJoinSheet.svelte'),
    states: {
      read: { props: { safety: s.safety, onJoin: nothing, onClose: nothing } },
      agreed: { props: { safety: s.safety, onJoin: nothing, onClose: nothing }, act: () => click('.safety-join input') },
    },
  },
  {
    id: 'activity-history', name: 'A past activity: was it completed?', of: 'components/activities/ActivityHistory.svelte, HistoryRating.svelte', load: () => import('#lib/components/activities/ActivityHistory.svelte'),
    states: {
      'not answered': { props: history(s.past()), ...row },
      completed: { props: history(checked(true)), ...row },
      uncompleted: { props: history(checked(false)), ...row },
      'a booking, both sides': { props: history(booking), ...row },
      rating: { props: history(s.past()), act: async () => (await click('.agenda-row'), await click('.star-button', 3), await type('.rating-editor textarea', 'Good food.')) },
    },
  },
];
