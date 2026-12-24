/**
 * Holding bodies (ADR 0136): non-profits that legally hold the network's assets. Standing is a
 * running Support/Oppose vote, replayed by the zome (`holding/read.rs`).
 */

export type Standing = 'pending' | 'approved' | 'grace' | 'frozen';

export interface HoldingBody {
  id: string;
  legalName: string;
  form: string;
  registration: string;
  /** ISO 3166 codes ("AU-VIC", "DE"). */
  jurisdictions: string[];
  agreement: number;
  constitution: string | null;
  appliedAt: number;
  founder: string;
  purchasers: string[];
  standing: Standing;
  graceEnds: number | null;
  support: number;
  oppose: number;
  /** The votes it needs now (null from an older node that doesn't say). */
  quorum: number | null;
  myMark: 'support' | 'oppose' | null;
  /** Directory listing of its asset management project, once opened. */
  project: string | null;
  /** How to pay it (a link or bank details), only while approved or in grace (ADR 0139). */
  pay: string | null;
  /** What it is insured for and how that's paid (LAUNCH A4), one line. */
  insurance: string | null;
}

/** Longest insurance line (`holding_integrity::INSURANCE_MAX`). */
export const INSURANCE_MAX = 200;

export interface HoldingApplication {
  legalName: string;
  form: string;
  registration: string;
  jurisdictions: string[];
  constitution: string | null;
  /** Its own payment page or bank details (ADR 0139). */
  pay: string | null;
}

/** The holding agreement version the app signs (`sp_asset::holding::AGREEMENT_VERSION`). */
export const AGREEMENT_VERSION = 1;

/** Share of marks that support it, 0–100 (no marks: 0). */
export function supportShare(b: Pick<HoldingBody, 'support' | 'oppose'>): number {
  const all = b.support + b.oppose;
  return all === 0 ? 0 : Math.round((b.support / all) * 100);
}

/** Whether a body may hold in `place` ("AU-VIC"): a country covers its regions. */
export function covers(jurisdictions: string[], place: string): boolean {
  return jurisdictions.some(
    (j) => place === j || (place.startsWith(j) && place.charAt(j.length) === '-'),
  );
}

/** Whether any approved (or still in grace) body covers the country code, or a region of it
 * ("AU-VIC" counts for "AU": a home area often names only the country). */
export function coveredIn(bodies: HoldingBody[], country: string): boolean {
  return bodies.some(
    (b) =>
      (b.standing === 'approved' || b.standing === 'grace') &&
      (covers(b.jurisdictions, country) || b.jurisdictions.some((j) => covers([country], j))),
  );
}

/** Parse "AU-VIC, de" into ["AU-VIC", "DE"]. */
export function parseJurisdictions(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,\s]+/)
        .map((s) => s.trim().toUpperCase())
        .filter((s) => /^[A-Z]{2}(-[A-Z0-9]{1,3})?$/.test(s)),
    ),
  ];
}

/** Sort: approved first, then by name. */
export function byStanding(a: HoldingBody, b: HoldingBody): number {
  const rank: Record<Standing, number> = { approved: 0, grace: 1, pending: 2, frozen: 3 };
  return rank[a.standing] - rank[b.standing] || a.legalName.localeCompare(b.legalName);
}

/** Your mark as the side of the Oppose / Support pair it is (ADR 0190). */
export const markSide = (mark: 'support' | 'oppose' | null): 'no' | 'yes' | null =>
  mark === 'support' ? 'yes' : mark === 'oppose' ? 'no' : null;
