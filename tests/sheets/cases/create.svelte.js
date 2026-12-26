import { click, leaveTyped, next, nothing, photo, through, type } from '../tools.mjs';
import * as s from '../sample.mjs';

const plan = (kind, more) => ({
  open: true, kind, mode: 'productive', subtype: 'standard', productionLocation: null, places: s.places, demand: 8, opposition: 1,
  required: 6, members: 12, pending: false, message: undefined, onSubmit: async () => false, onDismiss: nothing, ...more,
});
const edit = (more) => ({
  open: true, sheetTitle: 'Propose Edit', submitLabel: 'Propose Edit', appliesDirectly: false, charter: s.charter, pending: false,
  message: undefined, places: s.places, onSubmit: nothing, onClose: nothing, ...more,
});
const discussion = { id: 't1', project: { charter: { ...s.charter, mode: 'thread' } }, version: null, readVersion: async () => {} };
const link = { pending: false, message: undefined, search: async () => [{ id: 'p2', title: 'Bike repair workshop' }], onSubmit: nothing, onClose: nothing };
const software = (mode) => ({
  sw: {
    mode, active: null, names: s.names, busy: false, error: '', close: nothing, vote: nothing, submit: async () => false,
    governance: { candidates: ['sam'], pullRequests: [s.pull('awaiting-merge')], canPropose: true },
  },
});
const detail = {
  id: 'p1', project: { charter: { ...s.charter, mode: 'proposal' }, amMember: true, members: ['maria'], demand: 8, opposition: 1 },
  plans: { plans: [], openKinds: ['Production', 'Organisation', 'Event'], members: 12, required: 6 }, saving: false, names: s.names, submitPlan: async () => false,
};
const stages = async () => {
  await through(1);
  for (let i = 0; i < 6 && !document.querySelector('.stage-fields, .stage-add'); i++) await through(1);
};
/** 'step 2' … 'step n', the steps between the first and the last. */
const stepsTo = (n) => Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [`step ${i + 2}`, { act: () => through(i + 1) }]));
const linked = async () => {
  await type('.link-find input', 'bike');
  await click('.link-result', 0);
  await next();
};
const pullSteps = async (steps = 3) => {
  await type('.question-block input', 'Faster search');
  await next();
  if (steps === 1) return;
  await type('.question-block input', '42', 0);
  await type('.question-block input', 'https://git.example.org/pr/42', 1);
  await next();
  if (steps === 2) return;
  await type('.question-block textarea', 'Search answers in half the time.');
  await next();
};

export default [
  {
    id: 'create-project', name: 'New project', of: 'features/projects/create/CreateProject.svelte', load: () => import('#lib/features/projects/create/CreateProject.svelte'),
    states: {
      'step 1': {},
      'something missing': { act: next },
      'step 2': { act: () => through(1) },
      'step 3': { act: () => through(2) },
      'last step': { act: () => through(3) },
      'the direct-use rule': { act: () => click('.policy-chip button') },
      'asks: unsaved': { act: () => leaveTyped('.overlay-body input[aria-required=true]', '.sheet-corner') },
    },
  },
  {
    id: 'create-event', name: 'New private event', of: 'features/projects/create/CreateEvent.svelte', load: () => import('#lib/features/projects/create/CreateEvent.svelte'),
    states: { 'step 1': {}, ...stepsTo(6), 'last step': { act: () => through(6) } },
  },
  {
    id: 'create-request', name: 'New help request', of: 'features/projects/help/CreateHelpRequest.svelte', load: () => import('#lib/features/projects/help/CreateHelpRequest.svelte'),
    states: { 'step 1': {}, ...stepsTo(5), 'last step': { act: () => through(5) } },
  },
  {
    id: 'create-thread', name: 'New thread', of: 'features/projects/discussions/CreateThread.svelte', load: () => import('#lib/features/projects/discussions/CreateThread.svelte'),
    states: {
      'step 1': {},
      'last step': { act: () => through(1) },
      busy: { act: () => through(2) },
      failed: { writes: 'fail', act: () => through(2) },
    },
  },
  {
    id: 'create-post', name: 'New post', of: 'features/projects/discussions/CreatePost.svelte', load: () => import('#lib/features/projects/discussions/CreatePost.svelte'),
    states: { empty: {}, written: { act: () => type('.composer textarea', 'Soup is ready.') } },
  },
  {
    id: 'create-scope', name: 'New channel or community', of: 'features/projects/scopes/CreateScope.svelte', load: () => import('#lib/features/projects/scopes/CreateScope.svelte'),
    states: { channel: { props: { kind: 'channel' } }, community: { props: { kind: 'community' } }, named: { url: '/create/channel?name=Seed%20swap', props: { kind: 'channel' } }, busy: { props: { kind: 'channel' }, act: () => through(1) } },
  },
  {
    id: 'plan-kind', name: 'What kind of plan?', of: 'features/projects/phases/PlanPhase.svelte', load: () => import('#lib/features/projects/phases/PlanPhase.svelte'),
    states: { choose: { props: { detail, kind: 'Production' }, act: () => click('.plan-phase button, .round-plus, [aria-label="Add plan"], .phase-nav-bar button') } },
  },
  {
    id: 'plan-wizard', name: 'Making a plan', of: 'components/plans/PlanWizard.svelte', load: () => import('#lib/components/plans/PlanWizard.svelte'),
    states: {
      'step 1': { props: plan('Production') },
      'step 2': { props: plan('Production'), act: () => through(1) },
      stages: { props: plan('Production'), ends: true, act: stages },
      'two stages': { props: plan('Production'), ends: true, act: async () => (await stages(), await click('.stage-add')) },
      'last step': { props: plan('Production'), act: async () => (await stages(), await through(1)) },
      'event plan': { props: plan('Event'), act: () => through(1) },
      'event date': { props: plan('Event'), act: () => through(2) },
      'event times': { props: plan('Event'), act: () => through(3) },
      where: { props: plan('Production'), act: () => through(2) },
      repository: { props: plan('Production'), act: async () => (await through(1), await click('.overlay-body [role=radio]', 1), await next()) },
      requests: { props: plan('Organisation'), act: () => through(3) },
      'how it is shared': { props: plan('Distribution'), act: () => through(2) },
      support: { props: plan('Production'), act: () => through(3) },
    },
  },
  {
    id: 'propose-edit', name: 'Propose an edit', of: 'features/projects/detail/ProposeEditSheet.svelte, overlay/EditSheet.svelte', load: () => import('#lib/features/projects/detail/ProposeEditSheet.svelte'),
    states: { edit: { props: edit() }, 'saved at once': { props: edit({ sheetTitle: 'Edit event', submitLabel: 'Save', appliesDirectly: true }) }, busy: { props: edit({ pending: true }) } },
  },
  {
    id: 'edit-thread', name: 'Edit a thread or post', of: 'features/projects/discussions/EditSpace.svelte', load: () => import('#lib/features/projects/discussions/EditSpace.svelte'),
    states: { thread: { props: { discussion, kind: 'thread', onClose: nothing } }, post: { props: { discussion, kind: 'post', onClose: nothing } } },
  },
  {
    id: 'link', name: 'Link a project', of: 'components/links/LinkComposer.svelte', load: () => import('#lib/components/links/LinkComposer.svelte'),
    states: { 'step 1': { props: link }, 'last step': { props: link, act: linked }, busy: { props: { ...link, pending: true }, act: linked } },
  },
  {
    id: 'software', name: 'Software wizards', of: 'features/projects/software/SoftwareWizard.svelte', load: () => import('#lib/features/projects/software/SoftwareWizard.svelte'),
    states: {
      'pull request, step 1': { props: software('create-pr') },
      'pull request, step 2': { props: software('create-pr'), act: () => pullSteps(1) },
      'pull request, step 3': { props: software('create-pr'), act: () => pullSteps(2) },
      'pull request, last step': { props: software('create-pr'), act: () => pullSteps() },
      'who may merge': { props: software('merge-capability'), act: next },
      'who may merge, last step': { props: software('merge-capability'), act: async () => (await next(), await next()) },
      'replace repository': { props: software('repository-replacement'), act: next },
    },
  },
  {
    id: 'crop', name: 'Adjust a photo', of: 'components/overlay/ImageCropper.svelte', load: () => import('#lib/components/overlay/ImageCropper.svelte'),
    states: {
      cover: { props: () => ({ src: photo(), slot: 'cover', onDone: nothing, onCancel: nothing, onReplace: nothing }) },
      picture: { props: () => ({ src: photo(), slot: 'picture', onDone: nothing, onCancel: nothing }) },
    },
  },
];
