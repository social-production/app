import { click, nothing } from '../tools.mjs';
import * as s from '../sample.mjs';

const plan = (more, votes) => ({
  open: true, plan: s.plan(more, votes), authorName: 'sam', kindLine: 'Production plan · makes this a project', canVote: true,
  onRate: nothing, onVote: nothing, onClose: nothing,
});
const rated = { criteria: s.plan().criteria.map((c) => ({ ...c, mine: 4 })) };
const votes = { names: s.names, charter: s.charter, stage: 'Plan', phaseLabel: (id) => id, onVote: nothing };
const entry = (proposal, more = {}) => ({
  id: 'v1', proposal, plan: null, kindLabel: 'Update', author: 'sam', createdAt: proposal.createdAt, status: 'open',
  yes: 4, no: 1, required: 6, population: 12, myVote: proposal.myVote, ...more,
});
const history = (more, extra) => ({
  entry: entry(s.proposal(more), extra), names: s.names, charter: s.charter, stageOf: () => 'Plan', phaseLabel: (id) => id, onVote: nothing,
});
const moves = [
  { id: 'on', label: 'Advance to Activity', detail: 'The leading plan becomes the work.', disabled: false },
  { id: 'back', label: 'Return to Proposal', detail: 'Collect more ideas first.', disabled: false, to: 'phase-1' },
  { id: 'close', label: 'Close project', detail: 'Ends the work for everyone.', disabled: false, danger: true },
];
const phase = { open: true, moves, pending: false, message: undefined, onSubmit: nothing, onClose: nothing };
const board = (viewerState, canVolunteer = false) => ({
  open: true, board: s.board(viewerState), people: Object.fromEntries(['sam', 'leila', 'maria'].map((a) => [a, s.person(a)])),
  me: 'maria', canVolunteer, onVolunteer: () => new Promise(nothing), onVote: async () => {}, onClose: nothing,
  acts: null, onActivity: nothing, onPutBack: async () => {},
});
// What moderators did (ADR 0184): who, when and why, never what was removed.
const minute = 60_000;
const removal = (more) => ({ id: 't1', by: 'sam', at: s.micros(-40 * minute), kind: 'post', putBack: null, yes: 1, of: 3, mine: null, mayVote: false, ...more });
const activity = (more) => ({
  ...board(null), startOnActivity: true,
  acts: [
    { type: 'removed', id: 't1', at: s.micros(-40 * minute), takedown: removal(more) },
    { type: 'merged', id: 'm1', at: s.micros(-60 * minute), by: 'leila', title: 'Bigger map pins', yes: 8, no: 1, project: 'p1', pullRequest: 'r1' },
    { type: 'put-back', id: 't2:back', at: s.micros(-90 * minute), takedown: removal({ id: 't2', kind: 'comment', putBack: { at: s.micros(-90 * minute), yes: 2, of: 3 } }) },
  ],
});
const decision = { act: () => click('.board-acts button', 0) };
const opened = { act: () => click('.history-toggle') };
const pr = (stage, mode, more) => ({
  sw: {
    mode, active: s.pull(stage, more), names: s.names, busy: false, error: '', close: nothing, vote: nothing, submit: async () => false,
    governance: { candidates: ['sam'], pullRequests: [s.pull('awaiting-merge')], canPropose: true },
  },
});
const scopeVotes = (votable) => ({ open: true, gov: { votable, open: votable, past: [], loaded: true, busy: false, vote: nothing }, memberName: (a) => a, onClose: nothing });

export default [
  {
    id: 'plan-sheet', name: 'Voting on a plan', of: 'components/plans/PlanSheet.svelte', load: () => import('#lib/components/plans/PlanSheet.svelte'),
    states: {
      plan: { props: plan() },
      question: { props: plan(), act: () => click('.plan-begin') },
      answers: { props: plan(rated), act: () => click('.plan-begin') },
      voted: { props: plan(rated, { myVote: 'Yes' }) },
      'no questions': { props: plan({ criteria: [] }) },
      'may not vote': { props: { ...plan(), canVote: false } },
    },
  },
  {
    id: 'vote-dock', name: 'Votes one after another', of: 'components/governance/VoteDock.svelte', load: () => import('#lib/components/governance/VoteDock.svelte'),
    states: {
      several: { props: { ...votes, proposals: [s.proposal(), s.proposal({ id: 'v2' })] }, act: () => click('.vote-dock-row') },
      one: { props: { ...votes, proposals: [s.proposal()] }, act: () => click('.vote-dock-row') },
      voted: { props: { ...votes, proposals: [s.proposal({ myVote: 'No' })] }, act: () => click('.vote-dock-row') },
      'too new to vote': { props: { ...votes, proposals: [s.proposal()], newVoter: true }, act: () => click('.vote-dock-row') },
    },
  },
  {
    id: 'history-decision', name: 'A decision in History', of: 'components/governance/DecisionHistoryCard.svelte', load: () => import('#lib/components/governance/DecisionHistoryCard.svelte'),
    states: {
      card: { props: history() },
      open: { props: history(), ...opened },
      voted: { props: history({ myVote: 'Yes' }), ...opened },
      passed: { props: history({ status: 'Passed' }, { status: 'approved' }), ...opened },
    },
  },
  {
    id: 'phase-move', name: 'Where should this go next?', of: 'components/governance/PhaseMoveSheet.svelte', load: () => import('#lib/components/governance/PhaseMoveSheet.svelte'),
    states: {
      choose: { props: phase },
      'reason missing': { props: phase, act: () => click('.sheet-submit') },
      busy: { props: { ...phase, pending: true } },
      'other votes only': { props: { ...phase, moves: [], extras: { title: 'Repository votes', items: [{ id: 'r', label: 'Replace repository', detail: 'Move the code.', onSelect: nothing }] } } },
    },
  },
  {
    id: 'phase-menu', name: 'Phase menu', of: 'components/governance/PhaseMenu.svelte', load: () => import('#lib/components/governance/PhaseMenu.svelte'),
    states: {
      open: {
        props: { items: moves.map((m) => ({ id: m.id, glyph: '→', label: m.label, detail: m.detail })), currentPhaseLabel: 'Plan' },
        act: () => click('.phase-menu-trigger'),
      },
      'what can be added': {
        props: {
          items: [
            { id: 'activity', glyph: '+', label: 'Activity', detail: 'A session, shift or meeting people can join.' },
            { id: 'produced', glyph: '⇪', label: 'Produced for distribution', detail: 'Something that was made, ready to share. Members confirm it.' },
          ],
          standout: true, icon: 'plus', label: 'Add', sheetTitle: 'Add',
        },
        act: () => click('.phase-menu-trigger'),
      },
    },
  },
  {
    id: 'board', name: 'Moderators', of: 'components/board/PlatformBoardPanel.svelte', load: () => import('#lib/components/board/PlatformBoardPanel.svelte'),
    states: {
      'can volunteer': { props: board(null, true) },
      candidate: { props: board('candidate') },
      moderator: { props: board('member') },
      'only looking': { props: board(null) },
      failed: { props: { ...board(null), board: null, error: 'Try again later.', onRetry: nothing } },
      'asks: volunteer': { props: board(null, true), act: () => click('.sheet-submit') },
      'asks: step down': { props: board('member'), act: () => click('.sheet-cancel') },
      'asks: withdraw': { props: board('candidate'), act: () => click('.sheet-cancel') },
      busy: { props: board(null, true), act: async () => (await click('.sheet-submit'), await click('.sheet-submit')) },
      'how it works': { props: board(null, true), act: () => click('.board-how-link') },
      activity: { props: activity() },
      'activity, nothing yet': { props: { ...activity(), acts: [] } },
    },
  },
  {
    id: 'takedown', name: 'A removal’s decision', of: 'components/board/TakedownSheet.svelte', load: () => import('#lib/components/board/PlatformBoardPanel.svelte'),
    states: {
      'only looking': { props: activity(), ...decision },
      'a moderator': { props: activity({ mayVote: true }), ...decision },
      'voted to put it back': { props: activity({ mayVote: true, mine: true }), ...decision },
    },
  },
  {
    id: 'network-vote', name: 'Voting on #platform', of: 'components/board/NetworkVoteSheet.svelte', load: () => import('#lib/components/board/NetworkVoteSheet.svelte'),
    states: { read: { props: { open: true, weeklyActive: 30, onClose: nothing } } },
  },
  {
    id: 'pull-request', name: 'Pull request vote and merge', of: 'features/projects/software/PullRequestSheet.svelte', load: () => import('#lib/features/projects/software/SoftwareWizard.svelte'),
    states: {
      vote: { props: pr('approval', 'vote-pr') },
      'confirm the merge': { props: pr('confirmation', 'vote-pr') },
      voted: { props: pr('approval', 'vote-pr', { tally: { ...s.pull('approval').tally, myVote: 'Yes' } }) },
      'record the merge': { props: pr('awaiting-merge', 'record-merge') },
    },
  },
  {
    id: 'scope-vote', name: 'Votes in a channel or community', of: 'features/projects/scopes/ScopeVoteSheet.svelte', load: () => import('#lib/features/projects/scopes/ScopeVoteSheet.svelte'),
    states: {
      several: { props: scopeVotes([s.proposal(), s.proposal({ id: 'v2' })]) },
      one: { props: scopeVotes([s.proposal()]) },
      none: { props: scopeVotes([]) },
    },
  },
];
