/**
 * web's History tab (`ProjectHistoryTab`, `DecisionHistoryList`, `DecisionHistoryCard`): every
 * decision on a project or event, open ones first in their own group. Built from the
 * governance zome's proposals and plans, as web-backend's `_build_project_history` builds it
 * from its request tables.
 */
import { plural, t } from '#lib/i18n/index.ts';
import { APPROVAL_PERCENT, type Proposal, type VoteChoice } from './governance.ts';
import type { PlanKind, PlanView } from './plans.ts';

export type HistoryStatus = 'open' | 'approved' | 'rejected';

export interface HistoryEntry {
  id: string;
  /** The proposal itself (decisions with web's vote sheet); plans open their own sheet. */
  proposal: Proposal | null;
  plan: PlanView | null;
  kindLabel: string;
  author: string;
  createdAt: number;
  status: HistoryStatus;
  yes: number;
  no: number;
  required: number;
  population: number;
  myVote: VoteChoice | null;
}

function statusOf(status: Proposal['status']): HistoryStatus {
  if (status === 'Passed') return 'approved';
  return status === 'Rejected' ? 'rejected' : 'open';
}

/** web-backend's phase decision label: Return to …, Close project, Advance to …. */
function proposalKindLabel(p: Proposal, stageLabel: (id: string) => string): string | null {
  const kind = p.kind;
  if ('Software' in kind) return kind.Software.title;
  if ('Update' in kind) return t('Update decision');
  if ('Edit' in kind) return t('Edit decision');
  if ('Return' in kind) return t('Return to {phase}', { phase: stageLabel(kind.Return.to) });
  if ('Convert' in kind) return t('Convert to a new proposal');
  if ('Phase' in kind) {
    const to = stageLabel(kind.Phase.to);
    return to === 'Closed' ? t('Close project') : t('Advance to {phase}', { phase: to });
  }
  return null;
}

/** web-backend's plan decision label. */
function planKindLabel(kind: PlanKind, title: string): string {
  if (kind === 'Distribution' || kind === 'Access') return `${t('Distribution plan')} · ${title}`;
  if (kind === 'Production' || kind === 'Organisation') return `${t('Production plan')} · ${title}`;
  return `${t('Plan')} · ${title}`;
}

/** Every decision, newest first. Member removals (scopes) are not project history. */
export function historyEntries(
  proposals: Proposal[],
  plans: PlanView[],
  stageLabel: (id: string) => string,
): HistoryEntry[] {
  const out: HistoryEntry[] = [];
  for (const p of proposals) {
    const kindLabel = proposalKindLabel(p, stageLabel);
    if (!kindLabel) continue;
    out.push({
      id: p.id,
      proposal: p,
      plan: null,
      kindLabel,
      author: p.author,
      createdAt: p.createdAt,
      status: statusOf(p.status),
      yes: p.yes,
      no: p.no,
      required: p.required,
      population: p.population,
      myVote: p.myVote,
    });
  }
  for (const v of plans) {
    out.push({
      id: v.id,
      proposal: null,
      plan: v,
      kindLabel: planKindLabel(v.plan.kind, v.plan.title),
      author: v.author,
      createdAt: v.createdAt,
      status: statusOf(v.tally.status),
      yes: v.tally.yes,
      no: v.tally.no,
      required: v.tally.required,
      population: v.tally.population,
      myVote: v.tally.myVote,
    });
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

/** web's `minimumAdditionalYesVotesNeeded`: null when it can no longer pass. */
export function yesStillNeeded(e: HistoryEntry, percent = APPROVAL_PERCENT): number | null {
  const total = e.yes + e.no;
  const left = Math.max(e.population - total, 0);
  if (e.required <= 0) return 0;
  for (let more = 0; more <= left; more++) {
    const after = total + more;
    const quorumGap = Math.max(e.required - after, 0);
    if (more + quorumGap > left) continue;
    const final = after + quorumGap;
    if (final > 0 && (e.yes + more) * 100 >= percent * final) return more;
  }
  return null;
}

/** web's DecisionHistoryCard `requirementLabel`. */
export function requirementLabel(e: HistoryEntry): string {
  if (e.status !== 'open') return t('{percent}% approval needed', { percent: APPROVAL_PERCENT });
  const needed = yesStillNeeded(e) ?? 0;
  const left = Math.max(e.population - e.yes - e.no, 0);
  const need = needed > 0 ? t('Needs {n} more yes', { n: needed }) : t('Enough yes votes so far');
  const waiting =
    left > 0 ? ` · ${plural(left, '{n} person has not voted', '{n} people have not voted')}` : '';
  return `${need} (${t('{percent}% approval', { percent: APPROVAL_PERCENT })})${waiting}`;
}

/** web's DecisionHistoryCard `statusLabel`. */
export function statusLabel(status: HistoryStatus): string {
  if (status === 'approved') return t('Approved');
  return status === 'rejected' ? t('Rejected') : t('Active');
}

/** When a decided proposal took effect (its close), else when it was made. */
function decidedAt(p: Proposal): number {
  return p.closedAt ?? p.createdAt;
}

/**
 * The stage a phase decision moved from (web stores it; here the passed moves and returns
 * before it are replayed from the first phase). Open ones move from the current stage.
 */
export function stageBefore(p: Proposal, proposals: Proposal[], current: string): string {
  if (p.status === 'Open') return current;
  let stage = 'phase-1';
  const passed = proposals
    .filter((q) => q.status === 'Passed' && decidedAt(q) < decidedAt(p))
    .sort((a, b) => decidedAt(a) - decidedAt(b));
  for (const q of passed) {
    if ('Phase' in q.kind) stage = q.kind.Phase.to;
    else if ('Return' in q.kind) stage = q.kind.Return.to;
  }
  return stage;
}

/** The glyph a History row leads with (Polish Pass mockups), from what the decision is. */
export function historyIcon(kindLabel: string): string {
  if (/link/i.test(kindLabel)) return 'link';
  if (/plan\b/i.test(kindLabel) && !/^(advance|return)/i.test(kindLabel)) return 'layers';
  if (/^(advance|return|close|convert)/i.test(kindLabel)) return 'trending';
  if (/edit|update|description|title/i.test(kindLabel)) return 'pencil';
  return 'clock';
}
