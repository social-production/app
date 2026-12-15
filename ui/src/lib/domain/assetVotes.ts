/** Asset motions (ADR 0136/0138) shown in the generic vote card, like software votes. */
import { t } from '#lib/i18n/index.ts';

import type { SoftwareVote } from './governance.ts';

/** `{ Asset: { <Variant>: {...} } }` as it comes off the wire. */
export type AssetMotionWire = Record<string, Record<string, unknown> | undefined>;

const LABELS: Record<string, string> = {
  Request: 'Borrow from the commons',
  Fund: 'Approve a fund',
  Resize: 'Enlarge a fund',
  Surplus: 'Use a fund’s surplus',
  Receipt: 'Confirm a purchase',
  HandOver: 'Confirm a hand-over',
  Accept: 'Accept a gift',
  Damage: 'Record damage',
  WriteOff: 'Write off an asset',
  WriteOffLoan: 'Write off an overdue loan',
  Manage: 'Pass on its management',
  Transfer: 'Move it to another holding body',
};

const OUTCOMES: Record<string, string> = {
  Request: 'If this passes, and the other group agrees, the asset is set aside for you.',
  Fund: 'If this passes, the fund opens for donations.',
  Resize: 'If this passes, the fund’s target rises.',
  Surplus: 'If this passes, the rest of the fund moves on.',
  Receipt: 'If this passes, the asset enters the records.',
  HandOver: 'If this passes, the hand-over is recorded.',
  Accept: 'If this passes, the gift enters the records.',
  Damage: 'If this passes, the damage is recorded. Nobody is penalised.',
  WriteOff: 'If this passes, the asset leaves the records.',
  WriteOffLoan:
    'If this passes, the loan is written off and its overdue flag clears. Nobody is penalised.',
  Manage: 'If this passes, another group manages it.',
  Transfer: 'If this passes, another holding body holds it.',
};

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** The card for an asset motion; unknown variants still get a readable card. */
export function assetVote(
  motion: AssetMotionWire,
  named: (id: unknown) => string | undefined = () => undefined,
): SoftwareVote {
  const [variant = '', body = {}] = Object.entries(motion)[0] ?? [];
  const fields = body ?? {};
  // The kind line says it's about assets; the headline says which decision, and on what.
  const what = named(fields.asset) ?? named(fields.fund);
  const title = t(LABELS[variant] ?? 'Asset decision');
  return {
    label: t('Commons'),
    title: what ? `${title}: ${what}` : title,
    description: t(OUTCOMES[variant] ?? 'If this passes, the asset records change.'),
    reason: text(fields.note) || text(fields.reason) || text(fields.proof),
  };
}
