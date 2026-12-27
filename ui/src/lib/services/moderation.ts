import type { ContentReport, Moderation, ReportReason } from '#lib/domain/moderation.ts';
import {
  callCell,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { queued } from './chat.ts';
import { inGroups } from './olderMessages.ts';
import { cellFor, type ProjectRef } from './projects.ts';
import { urgentReportNotice } from './pushNotices.ts';

/**
 * Reports on a space (ADR 0071): the discussion zome's `report_space`, `vote_report`,
 * `moderation`; on its chat messages and comments (part b): `report_message`,
 * `message_moderation`.
 */
interface ReportWire {
  id: ActionHash;
  reporter: AgentPubKey;
  reason: string;
  description: string;
  created_at: number;
  resolution: ContentReport['resolution'];
  yes: number;
  no: number;
  mine: boolean | null;
  audience: number;
  delete_quorum: number;
  hide_quorum: number;
  delete_share: number;
  hide_share: number;
}

export interface ModerationWire {
  state: Moderation['state'];
  report: ReportWire | null;
  removal?: { id: ActionHash; by: AgentPubKey; at: number } | null;
  /** The moderators a new child abuse report was sent to (ADR 0184). */
  told?: AgentPubKey[];
}

/** A report's or vote's answer, and which moderators it was sent to. */
export type Reported = Moderation & { told: string[] };

const REASONS: Record<string, ReportReason> = {
  spam: 'spam',
  'serious-harm': 'serious-harm',
  'child-abuse': 'child-abuse',
};

function toReport(r: ReportWire): ContentReport {
  return {
    id: hashToString(r.id),
    reporter: hashToString(r.reporter),
    reason: REASONS[r.reason] ?? 'spam',
    description: r.description,
    createdAt: r.created_at,
    resolution: r.resolution,
    yesCount: r.yes,
    noCount: r.no,
    activeVote: r.mine === null ? null : r.mine ? 'yes' : 'no',
    audienceSize: r.audience,
    deleteQuorum: r.delete_quorum,
    hideQuorum: r.hide_quorum,
    deleteYesShare: r.delete_share / 100,
    hideYesShare: r.hide_share / 100,
  };
}

export function toModeration(m: ModerationWire): Moderation {
  const removal = m.removal && {
    id: hashToString(m.removal.id),
    by: hashToString(m.removal.by),
    at: m.removal.at,
  };
  return { state: m.state, report: m.report ? toReport(m.report) : null, removal: removal ?? null };
}

/** Wake the moderators a child abuse report went to; the sealed copies are theirs already. */
function reported(m: ModerationWire, what?: string): Reported {
  const told = (m.told ?? []).map(hashToString);
  if (told.length) void urgentReportNotice(told, what);
  return { ...toModeration(m), told };
}

/** The item's moderation state and its open (or removing) report; guests read it too. */
export async function getModeration(id: ProjectRef): Promise<Moderation> {
  return toModeration(
    await callCell<ModerationWire>(await cellFor(id), 'discussion', 'moderation'),
  );
}

/** web's `submitReport`: your report, with your yes vote. */
export async function reportItem(
  id: string,
  reason: ReportReason,
  description: string,
  what?: string,
): Promise<Reported> {
  const cell = await cellFor(id);
  const wire = await queued(() =>
    callCell<ModerationWire>(cell, 'discussion', 'report_space', {
      reason,
      description: description.trim(),
    }),
  );
  return reported(wire, what);
}

/** web's `setReportVote`: yes takes it down, no keeps it; a later vote replaces yours. */
export async function voteOnReport(
  id: ProjectRef,
  report: string,
  yes: boolean,
): Promise<Moderation> {
  const cell = await cellFor(id);
  const wire = await queued(() =>
    callCell<ModerationWire>(cell, 'discussion', 'vote_report', {
      report: stringToHash(report),
      yes,
    }),
  );
  return toModeration(wire);
}

interface MessageModerationWire {
  id: ActionHash;
  moderation: ModerationWire;
}

/** The reported ones among a space's messages, by id (the rest are visible). */
export async function getMessageModeration(
  id: ProjectRef,
  messages: string[],
): Promise<Record<string, Moderation>> {
  if (messages.length === 0) return {};
  const cell = await cellFor(id);
  const read = (group: string[]) =>
    callCell<MessageModerationWire[]>(
      cell,
      'discussion',
      'message_moderation',
      group.map(stringToHash),
    );
  const wire = (await Promise.all(inGroups(messages).map(read))).flat();
  return Object.fromEntries(wire.map((m) => [hashToString(m.id), toModeration(m.moderation)]));
}

/** web's `submitReport` on a comment or chat message, with your yes vote. */
export async function reportMessage(
  id: string,
  message: string,
  reason: ReportReason,
  description: string,
  what?: string,
): Promise<Reported> {
  const cell = await cellFor(id);
  const wire = await queued(() =>
    callCell<ModerationWire>(cell, 'discussion', 'report_message', {
      message: stringToHash(message),
      reason,
      description: description.trim(),
    }),
  );
  return reported(wire, what);
}
