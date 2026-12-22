/** Asset motions (ADR 0136/0138) shown in the generic vote card, like software votes. */
import { t } from '#lib/i18n/index.ts';

import type { SoftwareVote } from './governance.ts';

/** `{ Asset: { <Variant>: {...} } }` as it comes off the wire. */
export type AssetMotionWire = Record<string, Record<string, unknown> | undefined>;

const LABELS: Record<string, string> = {
  Request: t('Borrow from the commons'),
  Fund: t('Approve a fund'),
  Resize: t('Enlarge a fund'),
  Surplus: t('Use a fund’s surplus'),
  Receipt: t('Confirm a purchase'),
  HandOver: t('Confirm a hand-over'),
  Accept: t('Accept a gift'),
  Damage: t('Record damage'),
  WriteOff: t('Write off an asset'),
  WriteOffLoan: t('Write off an overdue loan'),
  Manage: t('Pass on its management'),
  Transfer: t('Move it to another holding body'),
};

const OUTCOMES: Record<string, string> = {
  Request: t('If this passes, and the other group agrees, the asset is set aside for you.'),
  Fund: t('If this passes, the fund opens for donations.'),
  Resize: t('If this passes, the fund’s target rises.'),
  Surplus: t('If this passes, the rest of the fund moves on.'),
  Receipt: t('If this passes, the asset enters the records.'),
  HandOver: t('If this passes, the hand-over is recorded.'),
  Accept: t('If this passes, the gift enters the records.'),
  Damage: t('If this passes, the damage is recorded. Nobody is penalised.'),
  WriteOff: t('If this passes, the asset leaves the records.'),
  WriteOffLoan: t(
    'If this passes, the loan is written off and its overdue flag clears. Nobody is penalised.',
  ),
  Manage: t('If this passes, another group manages it.'),
  Transfer: t('If this passes, another holding body holds it.'),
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
