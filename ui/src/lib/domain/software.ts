import { t } from '#lib/i18n/index.ts';
/** Software projects (ADR 0086): what web's software panel shows, in the app's shape. */

export type SoftwareStage =
  'approval' | 'awaiting-merge' | 'confirmation' | 'confirmed' | 'rejected' | 'replaced';

export type MergerSource = 'plan-creator' | 'approved-request' | 'repo-replacement';

export interface SoftwareTally {
  yes: number;
  no: number;
  population: number;
  required: number;
  status: 'Open' | 'Passed' | 'Rejected';
  myVote: 'Yes' | 'No' | 'Neutral' | null;
  settled: boolean;
  closedAt: number | null;
  neutral: number;
  added: number;
  missing: number;
  challengeUntil: number | null;
  canChallenge: boolean;
}

export interface SoftwareMerge {
  proposal: string;
  mergeId: string;
  mergeUrl: string;
  by: string;
  /** When it was recorded (µs). */
  at: number | null;
}

export interface SoftwarePullRequest {
  id: string;
  author: string;
  createdAt: number;
  title: string;
  summary: string;
  pullRequestId: string;
  pullRequestUrl: string;
  stage: SoftwareStage;
  stageLabel: string;
  merge: SoftwareMerge | null;
  tally: SoftwareTally;
  /** The vote that directed the merge, once one is recorded. */
  approval: SoftwareTally | null;
  /** The pull request's own vote passed: when, and who closed it (`pr-approved`). */
  approved: { at: number; by: string } | null;
  canRecordMerge: boolean;
}

export interface SoftwareCapabilityRequest {
  id: string;
  author: string;
  createdAt: number;
  agent: string;
  grant: boolean;
  tally: SoftwareTally;
}

export interface SoftwareRepositoryRequest {
  id: string;
  author: string;
  createdAt: number;
  repositoryUrl: string;
  previousRepositoryUrl: string;
  reason: string;
  /** The pull request that prompted it, if any (ADR 0126: none for an edit-like move). */
  pullRequest: string | null;
  tally: SoftwareTally;
}

export interface SoftwareGovernance {
  repositoryUrl: string;
  mergers: { agent: string; source: MergerSource }[];
  candidates: string[];
  pullRequests: SoftwarePullRequest[];
  capabilityRequests: SoftwareCapabilityRequest[];
  repositoryRequests: SoftwareRepositoryRequest[];
  canPropose: boolean;
  /** #platform: platform moderators merge; no merge capability is granted (ADR 0095). */
  platform: boolean;
}

export type SoftwareRequest =
  | {
      PullRequest: {
        title: string;
        summary: string;
        pull_request_id: string;
        pull_request_url: string;
      };
    }
  | { Merge: { pull_request: string; merge_id: string; merge_url: string } }
  | { MergeCapability: { agent: string; grant: boolean } }
  | {
      Repository: { repository_url: string; reason: string; pull_request: string | null };
    };

/** web shows the software panel in software projects that do productive or service work. */
export function isSoftwareProject(
  charter: { mode: string; subtype?: string | null } | null | undefined,
): boolean {
  return (
    charter?.subtype === 'software' && ['productive', 'collective-service'].includes(charter.mode)
  );
}

/** The proposal a pull request's open vote is cast on: its recorded merge's while confirming. */
export const votedProposal = (pr: SoftwarePullRequest): string =>
  pr.stage === 'confirmation' && pr.merge ? pr.merge.proposal : pr.id;

/** web's `isInProgressPullRequest`. */
export function inProgress(pr: SoftwarePullRequest): boolean {
  return pr.stage === 'approval' || pr.stage === 'awaiting-merge' || pr.stage === 'confirmation';
}

/** Undecided: a vote can be cast, or changed (ADR 0191). */
export function voteOpen(pr: SoftwarePullRequest): boolean {
  const open = pr.stage === 'approval' || pr.stage === 'confirmation';
  return open && pr.tally.status === 'Open' && !pr.tally.settled;
}

/** The vote a member is asked for now: web's `viewerCanVote && canStillPass && !passes`. */
export const canVote = (pr: SoftwarePullRequest): boolean =>
  voteOpen(pr) && pr.tally.myVote === null;

/** web's stage dots: how many of the three stages are reached. */
export function stageFilled(stage: SoftwareStage): number {
  if (stage === 'confirmation' || stage === 'confirmed') return 3;
  return stage === 'awaiting-merge' ? 2 : 1;
}

export function stageTooltip(stage: SoftwareStage): string {
  if (stage === 'awaiting-merge') return t('Stage 2 of 3: merge needed');
  if (stage === 'confirmation') return t('Stage 3 of 3: merge confirmation needed');
  return t('Stage 1 of 3: pull request vote needed');
}

export function stageHelperCopy(stage: SoftwareStage): string {
  if (stage === 'awaiting-merge')
    return t('Awaiting a merge-capable member to record the merge ID and merge link.');
  if (stage === 'confirmation')
    return t('Awaiting confirmation that the recorded merge matches this pull request.');
  return t('Awaiting approval before anyone can record a merge.');
}

/** web's `normalizeExternalUrl`. */
export function externalUrl(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const APPROVAL_PERCENT = 66;

function approval(v: SoftwareTally): number {
  const voted = v.yes + v.no;
  return voted > 0 ? Math.round((v.yes / voted) * 100) : 0;
}

/** web's `formatCompactVoteStatus(summary, 66)`. */
export function compactVoteStatus(v: SoftwareTally): string {
  return t('{percent}% yes · {n}/{total} voted · {needed}% needed', {
    percent: approval(v),
    n: v.yes + v.no,
    total: v.population,
    needed: APPROVAL_PERCENT,
  });
}

/** The Network software service (ADR 0126; `sp_scope`'s constants). */
// i18n-sent: written into the space itself.
export const NETWORK_SOFTWARE_TITLE = 'Network software';
// i18n-sent
export const NETWORK_SOFTWARE_DESCRIPTION =
  "Maintain and upgrade the network's software: review pull requests, merge them and publish updates.";

/** Whether a space is the Network software: its title in a #platform collective service. */
export function isNetworkSoftware(mode: string, title: string, tags: string[]): boolean {
  return (
    mode === 'collective-service' &&
    title === NETWORK_SOFTWARE_TITLE &&
    tags.some((t) => t.replace(/^#/, '').toLowerCase() === 'platform')
  );
}
