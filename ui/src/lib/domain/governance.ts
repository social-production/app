/** Mirrors the project DNA's governance zome (Proposal → Vote → Outcome, ADR 0033). */

import { locale, t } from '#lib/i18n/index.ts';
import type { Place } from './places.ts';

export type VoteChoice = 'Yes' | 'No' | 'Neutral';
export type ImageChange = { Set: string } | 'Remove';
export type ProposalStatus = 'Open' | 'Passed' | 'Rejected';

export type ProposalKind =
  | {
      Edit: {
        title: string | null;
        description: string | null;
        location: string | null;
        /** With `location`: its place (ADR 0078); none leaves the label without one. */
        place?: Place | null;
        /** A scope's new picture or cover (a `ScopeImage` hash), or its removal (ADR 0109). */
        picture?: ImageChange | null;
        cover?: ImageChange | null;
        /** Where it's shared after the edit (ADR 0126). */
        tags?: string[] | null;
        /** A channel's or community's pinned items after the edit, as listing ids (ADR 0129). */
        pins?: string[] | null;
      };
    }
  | { Update: { body: string } }
  /** `plan`: the approved plan a move out of a plan phase goes ahead with (ADR 0039);
   * `reason`: web's required "why" for a phase change. */
  | { Phase: { to: string; plan: string | null; reason: string } }
  /** web's revert request: back to an earlier planning phase, with a reason (ADR 0040). */
  | { Return: { to: string; reason: string } }
  /** Close this and continue its work as a new proposal (ADR 0106). */
  | { Convert: { reason: string } }
  /** A channel's or community's member vote to remove someone (ADR 0068). */
  | { RemoveMember: { agent: string } }
  /** A service's request settings (ADR 0076): voted in a collective service, saved at once
   * by a personal service's creator. */
  | {
      RequestSettings: {
        enabled: boolean;
        mode: 'calendar' | 'direct' | 'both';
        off_schedule: boolean;
        reason: string;
      };
    }
  /** A software project's merge capability or repository vote (ADR 0086), built from the
   * `software` read in web's generic vote sheet shape: a card (title, description) and why. */
  | { Software: SoftwareVote };

export interface SoftwareVote {
  label: string;
  title: string;
  description: string;
  reason: string;
}

export interface Proposal {
  id: string;
  author: string;
  kind: ProposalKind;
  createdAt: number;
  yes: number;
  no: number;
  neutral: number;
  population: number;
  required: number;
  status: ProposalStatus;
  closedAt: number | null;
  myVote: VoteChoice | null;
  /** Decided by its votes, but not closed yet; the app closes it on the next load. */
  settled: boolean;
  /** Members a challenge added to the count (ADR 0040). */
  added: number;
  /** Its votes passed it, but too few came from Full members, so nothing changed (ADR 0033). */
  uncounted?: boolean;
  /** Members from before the proposal its count still leaves out. */
  missing: number;
  /** Challenges count until then (48 h after it first closed); null while undecided. */
  challengeUntil: number | null;
  canChallenge: boolean;
}

/** An update that passed (or, for personal services, was posted). */
export interface ProjectUpdate {
  proposal: string;
  author: string;
  body: string;
  at: number;
}

/** Needs 66% yes, as on web (sp_governance::Threshold::DEFAULT). */
export const APPROVAL_PERCENT = 66;

/** A move or a return: web allows one open phase vote at a time. */
export function isPhaseChange(
  kind: ProposalKind,
): kind is Extract<ProposalKind, { Phase: unknown } | { Return: unknown }> {
  return 'Phase' in kind || 'Return' in kind;
}

/** An edit that changes only a channel's or community's pins (ADR 0129). */
export function pinsOnly(kind: ProposalKind): boolean {
  if (!('Edit' in kind)) return false;
  const e = kind.Edit;
  const others = [e.title, e.description, e.location, e.picture, e.cover, e.tags];
  return Array.isArray(e.pins) && others.every((v) => v === null || v === undefined);
}

/** web's VoteDecisionBody outcome sentence. */
export function outcomeSentence(
  kind: ProposalKind,
  from: string,
  to: (id: string) => string,
): string {
  if ('Update' in kind) return t('If this passes, this update is posted.');
  if ('RemoveMember' in kind) return t('If this passes, this member is removed.');
  if ('RequestSettings' in kind) return t('If this passes, the request settings change.');
  if ('Software' in kind) return t('If this passes, this change is applied.');
  if ('Phase' in kind)
    return t('If this passes, this moves from {from} to {to}.', {
      from: t(from),
      to: t(to(kind.Phase.to)),
    });
  if ('Return' in kind)
    return t('If this passes, this moves from {from} to {to}.', {
      from: t(from),
      to: t(to(kind.Return.to)),
    });
  if ('Convert' in kind)
    return t('If this passes, this closes and its work continues as a new proposal.');
  if (pinsOnly(kind)) return t('If this passes, the pinned items change.');
  const e = kind.Edit;
  const names = [
    e.title !== null && t('title'),
    e.description !== null && t('description'),
    e.location !== null && t('location'),
  ].filter((n): n is string => !!n);
  const list = new Intl.ListFormat(locale()).format(names) || t('details');
  return names.length > 1
    ? t('If this passes, the {list} change. Everything else stays as it is.', { list })
    : t('If this passes, the {list} changes. Everything else stays as it is.', { list });
}
