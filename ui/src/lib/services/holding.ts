import {
  AGREEMENT_VERSION,
  type HoldingApplication,
  type HoldingBody,
  type Standing,
} from '#lib/domain/holding.ts';
import {
  callZome,
  inNativeApp,
  publicRead,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import type { Place } from '#lib/domain/places.ts';
import { createProject } from './projects.ts';

/** Holding bodies (ADR 0136), in the directory cell's `holding` zome. */
const holding = <T>(fn: string, payload?: unknown) =>
  callZome<T>('directory', 'holding', fn, payload);

interface BodyWire {
  id: ActionHash;
  body: {
    legal_name: string;
    form: string;
    registration: string;
    jurisdictions: string[];
    agreement: number;
    constitution: string | null;
  };
  applied_at: number;
  pay: string | null;
  insurance?: string | null;
  founder: AgentPubKey;
  purchasers: AgentPubKey[];
  standing: Standing;
  grace_ends: number | null;
  support: number;
  oppose: number;
  quorum?: number;
  my_mark: 'Support' | 'Oppose' | null;
  project: ActionHash | null;
}

const ms = (micros: number) => Math.floor(micros / 1000);

function fromWire(w: BodyWire): HoldingBody {
  return {
    id: hashToString(w.id),
    legalName: w.body.legal_name,
    form: w.body.form,
    registration: w.body.registration,
    jurisdictions: w.body.jurisdictions,
    agreement: w.body.agreement,
    constitution: w.body.constitution,
    appliedAt: ms(w.applied_at),
    founder: hashToString(w.founder),
    purchasers: w.purchasers.map(hashToString),
    standing: w.standing,
    graceEnds: w.grace_ends === null ? null : ms(w.grace_ends),
    support: w.support,
    oppose: w.oppose,
    quorum: w.quorum ?? null,
    myMark: w.my_mark === null ? null : w.my_mark === 'Support' ? 'support' : 'oppose',
    project: w.project ? hashToString(w.project) : null,
    pay: w.pay,
    insurance: w.insurance ?? null,
  };
}

export async function listHoldingBodies(): Promise<HoldingBody[]> {
  return (await holding<BodyWire[]>('list_holding', null)).map(fromWire);
}

/** One body from your own cell: with your own mark, and what you just changed. */
export async function getMyHoldingBody(id: string): Promise<HoldingBody | null> {
  const w = await holding<BodyWire | null>('get_holding', stringToHash(id));
  return w ? fromWire(w) : null;
}

/** One body, from the seed's short cache when it answers (ADR 0157), else your own cell. The
 * cache can't know your own mark (`getMyHoldingBody`). */
export async function getHoldingBody(id: string): Promise<HoldingBody | null> {
  const w = await publicRead<BodyWire | null>(
    undefined,
    'holding',
    'get_holding',
    stringToHash(id),
  ).catch(() => holding<BodyWire | null>('get_holding', stringToHash(id)));
  return w ? fromWire(w) : null;
}

/** Every body from the seed's short cache (ADR 0157), without your own marks; else your cell. */
export async function listHoldingBodiesFast(): Promise<HoldingBody[]> {
  const w = await publicRead<BodyWire[]>(undefined, 'holding', 'list_holding', null).catch(() =>
    holding<BodyWire[]>('list_holding', null),
  );
  return w.map(fromWire);
}

/** Apply: the caller signs the holding agreement and becomes founder and first purchaser. */
export async function applyHoldingBody(a: HoldingApplication): Promise<string> {
  const id = await holding<ActionHash>('apply_holding', {
    legal_name: a.legalName.trim(),
    form: a.form.trim(),
    registration: a.registration.trim(),
    jurisdictions: a.jurisdictions,
    agreement: AGREEMENT_VERSION,
    constitution: a.constitution?.trim() || null,
    pay: a.pay?.trim() || null,
  });
  return hashToString(id);
}

/** Support, Oppose, or withdraw the mark (`neutral`). */
export async function markHoldingBody(
  id: string,
  mark: 'support' | 'oppose' | 'neutral',
): Promise<void> {
  await holding<ActionHash>('mark_holding', { body: stringToHash(id), mark });
}

export async function changePurchasers(
  id: string,
  change: 'add' | 'remove' | 'hand_over',
  agent: string,
): Promise<void> {
  await holding<ActionHash>('change_purchasers', {
    body: stringToHash(id),
    change,
    agent: stringToHash(agent),
  });
}

/** A purchaser replaces the body's payment details (ADR 0139); empty clears them. */
export async function setHoldingPay(id: string, pay: string): Promise<void> {
  await holding<ActionHash>('set_holding_pay', {
    body: stringToHash(id),
    pay: pay.trim() || null,
  });
}

/** A purchaser replaces the body's insurance line (LAUNCH A4); empty clears it. */
export async function setHoldingInsurance(id: string, insurance: string): Promise<void> {
  await holding<ActionHash>('set_holding_insurance', {
    body: stringToHash(id),
    insurance: insurance.trim() || null,
  });
}

/** A purchaser opens the approved body's asset management project; returns its listing id. */
export async function openHoldingProject(
  body: HoldingBody,
  place: Place,
  tags: string[],
): Promise<string> {
  const listing = await createProject({
    title: `${body.legalName} assets`,
    description: `Looking after the tools, spaces and materials ${body.legalName} holds for the network.`,
    mode: 'collective-service',
    subtype: 'asset-management',
    location_label: place.label,
    place,
    phase: 'Proposal',
    tags,
    picture: null,
    cover: null,
  });
  await holding<ActionHash>('open_holding_project', {
    body: stringToHash(body.id),
    listing: stringToHash(listing),
  });
  return listing;
}

/** Whether this device can hold a body's payment key: only the desktop app (ADR 0140). */
export const paymentKeyHere = (): boolean => inNativeApp();

/** Seal the body's read-only Stripe key to every purchaser; returns how many copies. */
export async function setPaymentKey(id: string, key: string): Promise<number> {
  return holding<number>('set_payment_key', { body: stringToHash(id), key: key.trim() });
}

/** Your copy of the body's read-only key, for the desktop's Stripe check only; never shown. */
export async function openPaymentKey(id: string): Promise<string | null> {
  return holding<string | null>('open_payment_key', stringToHash(id));
}

/** Whether a copy of the key is sealed to you (the key itself stays in the zome). */
export async function havePaymentKey(id: string): Promise<boolean> {
  return (await holding<string | null>('open_payment_key', stringToHash(id))) !== null;
}

/** Seal your copy to purchasers who joined since; quiet, on opening the body's page. */
export async function resharePaymentKey(id: string): Promise<number> {
  return holding<number>('reshare_payment_key', stringToHash(id));
}

/** Open a holding body's payment page in the app window, or a pop-up (ADR 0140). */
export { openPaymentWindow as openPayment } from '#lib/holo/index.ts';
