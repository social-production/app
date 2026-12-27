import type { ChatMessage } from '#lib/domain/chat.ts';
import { msg, t } from '#lib/i18n/index.ts';
/**
 * Reports (web's ⋮ Report, ADR 0071): the discussion zome's `ModerationView`, and web's
 * `utils/moderation.ts` labels and threshold lines.
 */

export type ReportReason = 'spam' | 'serious-harm' | 'child-abuse';
export type ReportResolution = 'open' | 'under_review' | 'hidden' | 'removed' | 'dismissed';
/** `covered`: a card hidden after enough child abuse reports, which has no words (ADR 0184). */
export type ModerationState = 'visible' | 'under_review' | 'hidden' | 'covered' | 'removed';

/** web's `ContentReportSummary` (shares as fractions, as web's are). */
export interface ContentReport {
  id: string;
  reporter: string;
  reason: ReportReason;
  description: string;
  createdAt: number;
  resolution: ReportResolution;
  yesCount: number;
  noCount: number;
  activeVote: 'yes' | 'no' | null;
  audienceSize: number;
  deleteQuorum: number;
  hideQuorum: number;
  deleteYesShare: number;
  hideYesShare: number;
}

export interface Moderation {
  state: ModerationState;
  report: ContentReport | null;
  /** Who removed it, when a moderator did alone (child abuse only, ADR 0184). */
  removal?: { id: string; by: string; at: number } | null;
}

export const VISIBLE: Moderation = { state: 'visible', report: null };

/** What a chat's own list says of a message a moderator removed, until its report is read. */
export const REMOVED: Moderation = {
  state: 'removed',
  report: null,
  removal: { id: '', by: '', at: 0 },
};

/** web's ModerationRestrictionNotice test: the item is hidden, or its report resolved so. */
export function isHidden(m: Moderation): boolean {
  return m.state === 'hidden' || m.report?.resolution === 'hidden';
}

/** Hidden after enough child abuse reports (ADR 0184): nobody can uncover it, also to vote. */
export function isCovered(m: Moderation | undefined): boolean {
  return m?.state === 'covered' || (!!m && isHidden(m) && m.report?.reason === 'child-abuse');
}

/** Whether a page shows only the note about its item (`CoveredPage`). */
export const standsIn = (m: Moderation): boolean => m.state === 'removed' || isCovered(m);

/** `lines` with what is known of their reports; an answer to a covered one doesn't quote it. */
export function moderated<
  L extends { id: string; replyToId?: string | null; replyPreview?: string | null },
>(lines: L[], byId: Record<string, Moderation>): (L & { moderation?: Moderation })[] {
  return lines.map((l) => {
    const moderation = byId[l.id];
    const quote = l.replyToId && isCovered(byId[l.replyToId]) ? { replyPreview: '' } : {};
    return { ...l, ...quote, ...(moderation ? { moderation } : {}) };
  });
}

/** `messages` as a saved copy holds them: a covered or removed one only says so (`words`). */
export function withoutCovered(
  messages: ChatMessage[],
  byId: Record<string, Moderation>,
  words: { covered: string; removed: string },
): ChatMessage[] {
  const away = (id: string, own?: Moderation): string | null => {
    const m = byId[id] ?? own;
    if (isCovered(m)) return words.covered;
    return m?.state === 'removed' ? words.removed : null;
  };
  return messages.map((m) => {
    const body = away(m.id, m.moderation);
    if (body) return { ...m, body, replyTo: null, attachments: [] };
    return m.replyTo && away(m.replyTo.id) ? { ...m, replyTo: null } : m;
  });
}

const CARD_STATES: ModerationState[] = ['under_review', 'hidden', 'covered', 'removed'];

/** A card's moderation field from the index (absent while nothing is reported). */
export function cardModeration(state: string | undefined): ModerationState {
  return CARD_STATES.find((s) => s === state) ?? 'visible';
}

/** web's `moderationStatusLabel`. */
export function moderationStatusLabel(
  state: ModerationState,
  report: ContentReport | null,
): 'Under review' | 'Hidden' | null {
  if (state === 'hidden' || state === 'covered' || report?.resolution === 'hidden') {
    return msg('Hidden');
  }
  if (state === 'under_review' || (report && report.resolution !== 'dismissed')) {
    return msg('Under review');
  }
  return null;
}

/** web's ReportMenu `resolutionLabel`. */
export function resolutionLabel(resolution: ReportResolution): string {
  switch (resolution) {
    case 'hidden':
      return t('Hidden');
    case 'removed':
      return t('Removed');
    case 'dismissed':
      return t('Dismissed');
    default:
      return t('Under review');
  }
}

export function reasonLabel(reason: ReportReason): string {
  if (reason === 'child-abuse') return t('Child abuse');
  return reason === 'serious-harm' ? t('Serious harm') : t('Spam');
}

/** The report's words. Child abuse can be reported without any: every second counts. */
export const reportText = (reason: ReportReason, words: string): string =>
  words.trim() || (reason === 'child-abuse' ? NO_WORDS : '');

/** What a child abuse report without words says on the network (the zome requires some). */
export const NO_WORDS = msg('Child abuse');

/** What the reveal button of a hidden comment or message says. */
export function hiddenLabel(reason: ReportReason | undefined): string {
  return reason === 'child-abuse'
    ? t('Hidden: reported for child abuse')
    : t('Hidden for serious harm report — reveal to read');
}

/** A comment or message whose words stay folded until the reader opens them (web's
 * supportsHiddenToggle): reported for more than spam, or hidden by votes. */
export function foldsBody(m: Moderation | undefined): boolean {
  if (!m || m.state === 'removed' || isCovered(m)) return false;
  return m.state === 'hidden' || (!!m.report && m.report.reason !== 'spam');
}

/** web's `formatReportThresholdLines`. */
export function thresholdLines(report: ContentReport): string[] {
  const audience = report.audienceSize;
  const note = (quorum: number) =>
    audience > quorum ? ` · ${t('sized from audience of ~{n}', { n: audience })}` : '';
  const lines = [
    `${t('Delete at {n} votes cast', { n: report.deleteQuorum })} · ${t('{percent}% yes', { percent: Math.round(report.deleteYesShare * 100) })}${note(report.deleteQuorum)}`,
  ];
  if (report.reason !== 'spam' && report.resolution !== 'removed') {
    const n = report.hideQuorum;
    const share = t('{percent}% yes', { percent: Math.round(report.hideYesShare * 100) });
    // Counted in yes votes, from a table of how many people can vote there (ADR 0184).
    const people = `${t('Hidden once {n} people say yes', { n })} · ${share}`;
    const at =
      report.resolution === 'hidden'
        ? t('Hidden at {n} votes cast', { n })
        : t('Hide at {n} votes cast', { n });
    lines.unshift(report.reason === 'child-abuse' ? people : `${at} · ${share}${note(n)}`);
  }
  return lines;
}

/** web's vote count line under the thresholds. */
export function voteCountLine(report: ContentReport): string {
  const total = report.yesCount + report.noCount;
  return t('Current: {yes} yes · {no} no · {total} total', {
    yes: report.yesCount,
    no: report.noCount,
    total,
  });
}

/** web's `removed_placeholder`: what stands in for an item a report took down. */
export function removedLabel(reason: ReportReason | undefined): string {
  if (reason === 'child-abuse') return t('Removed for child abuse');
  return reason === 'serious-harm' ? t('Removed for serious harm') : t('Removed for spam');
}

/** web's report `itemLabel` for a space's mode. */
export function itemLabelOf(mode: string): string {
  switch (mode) {
    case 'event':
      return 'event';
    case 'help-request':
      return 'request';
    case 'thread':
      return 'thread';
    case 'post':
      return 'post';
    default:
      return 'project';
  }
}
