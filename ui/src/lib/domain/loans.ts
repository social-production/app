import { msg, t } from '#lib/i18n/index.ts';

/** Loans (ADR 0138): what someone or a space borrowed, and where each stands. */

export interface LoanItem {
  request: string;
  /** The managing project's listing id. */
  manager: string;
  custodian: string;
  asset: string;
  assetName: string;
  count: number;
  useUp: boolean;
  from: number;
  until: number | null;
  /** The space it is for: its name, as the manager shows it. */
  forSpace: string | null;
  /** The manager's vote: `open`, `passed` or `rejected`. */
  status: string;
  /** A passed lend's `booked`, `out`, `overdue`, `returned` or `written_off`. */
  state: string | null;
  daysOverdue: number;
}

/** Days a loan must be overdue before its manager may vote it written off. */
export const WRITE_OFF_AFTER_DAYS = 30;

export const LOAN_STATES: Record<string, string> = {
  booked: t('Booked'),
  out: t('Out'),
  overdue: t('Overdue'),
  returned: msg('Returned'),
  written_off: t('Written off'),
};

/** Loans still with someone: booked, out or overdue. */
export const current = (l: Pick<LoanItem, 'state' | 'status'>): boolean =>
  l.status === 'open' || ['booked', 'out', 'overdue'].includes(l.state ?? '');
