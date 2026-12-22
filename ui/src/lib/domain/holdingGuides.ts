import { t } from '#lib/i18n/index.ts';

/**
 * The set-up guide for a holding body, by country (approved mockup, 3 Dec). General guidance,
 * not legal advice. Countries without a guide show the United States one.
 */

export interface HoldingGuide {
  code: string;
  name: string;
  /** Example values for the application form. */
  example: { name: string; form: string; reg: string; where: string };
  steps: { title: string; text: string }[];
}

const APPLY = {
  title: t('Apply here'),
  text: t(
    'The whole network votes. Once approved, its asset management project opens in Activity.',
  ),
};
const BANK = {
  title: t('Open a bank account'),
  text: t('In its name. Link a payment provider so the app confirms each donation.'),
};

export const HOLDING_GUIDES: HoldingGuide[] = [
  {
    code: 'US',
    name: t('United States'),
    example: {
      name: t('Northside Commons, Inc.'),
      form: t('Nonprofit corporation, 501(c)(3)'),
      reg: t('EIN 12-3456789'),
      where: 'US-OR',
    },
    steps: [
      {
        title: t('Pick a legal form'),
        text: t(
          'A nonprofit corporation in your state. Apply to the IRS for 501(c)(3) status (Form 1023-EZ if small) so donations are tax-deductible.',
        ),
      },
      {
        title: t('Put the agreement in its articles'),
        text: t(
          'Your articles of incorporation need a dissolution clause anyway: make it the holding agreement, word for word.',
        ),
      },
      {
        title: t('Register it'),
        text: t('File articles with your Secretary of State, then get an EIN from the IRS.'),
      },
      {
        title: t('Open a bank account'),
        text: t(
          'In its name, using the EIN. Link a payment provider so the app confirms each donation.',
        ),
      },
      APPLY,
    ],
  },
  {
    code: 'GB',
    name: t('United Kingdom'),
    example: {
      name: t('Northside Commons CIO'),
      form: t('Charitable incorporated organisation'),
      reg: t('Charity no. 1201234'),
      where: 'GB-ENG',
    },
    steps: [
      {
        title: t('Pick a legal form'),
        text: t(
          'A charitable incorporated organisation (CIO), or a community interest company (CIC) limited by guarantee, which comes with a statutory asset lock.',
        ),
      },
      {
        title: t('Put the agreement in its constitution'),
        text: t(
          'Add the clauses to the CIO constitution or the CIC articles alongside the asset lock.',
        ),
      },
      {
        title: t('Register it'),
        text: t(
          'A CIO with the Charity Commission; a CIC with Companies House and the CIC Regulator.',
        ),
      },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'CA',
    name: t('Canada'),
    example: {
      name: t('Northside Commons'),
      form: t('Not-for-profit corporation (CNCA)'),
      reg: t('Corp. no. 1234567-8'),
      where: 'CA-ON',
    },
    steps: [
      {
        title: t('Pick a legal form'),
        text: t(
          'A not-for-profit corporation, federally under the CNCA or in your province. Charity registration with the CRA is optional.',
        ),
      },
      {
        title: t('Put the agreement in its by-laws'),
        text: t(
          'Include the clauses in the articles and by-laws, especially distribution of property on dissolution.',
        ),
      },
      { title: t('Register it'), text: t('With Corporations Canada or your provincial registry.') },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'AU',
    name: t('Australia'),
    example: {
      name: t('Northside Commons Inc.'),
      form: t('Incorporated association'),
      reg: 'A0123456B',
      where: 'AU-VIC',
    },
    steps: [
      {
        title: t('Pick a legal form'),
        text: t(
          'An incorporated association in your state, or a company limited by guarantee for all of Australia. ACNC charity registration is optional.',
        ),
      },
      {
        title: t('Put the agreement in its rules'),
        text: t(
          'Add the clauses to its rules or constitution, including where assets go on winding up.',
        ),
      },
      {
        title: t('Register it'),
        text: t(
          'With your state regulator (e.g. Consumer Affairs Victoria) or with ASIC, then get an ABN.',
        ),
      },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'DE',
    name: t('Germany'),
    example: {
      name: t('Gemeingut Werkzeug e.V.'),
      form: t('Eingetragener Verein (e.V.)'),
      reg: t('VR 12345'),
      where: 'DE',
    },
    steps: [
      {
        title: t('Pick a legal form'),
        text: t(
          'A registered association (e.V.), founded by at least 7 members. Ask the Finanzamt for non-profit status (Gemeinnützigkeit).',
        ),
      },
      {
        title: t('Put the agreement in its Satzung'),
        text: t('Add the clauses to the statutes, including the Vermögensbindung on dissolution.'),
      },
      {
        title: t('Register it'),
        text: t('At the Vereinsregister of your local Amtsgericht, through a notary.'),
      },
      BANK,
      APPLY,
    ],
  },
];

/** The holding agreement v1, clause by clause. */
export const AGREEMENT_CLAUSES = [
  t('Assets are held for the network and never sold, rented out or used as security.'),
  t('Their use, lending, moves and write-offs are decided by the network’s votes in the app.'),
  t('Fund money is spent only on its item, or returned to donors.'),
  t('If support is withdrawn, all assets pass to another approved body in the same jurisdiction.'),
  t('Any member of the network may enforce these rules.'),
];

const NAMES: Record<string, string> = {
  'united states': 'US',
  usa: 'US',
  'united kingdom': 'GB',
  uk: 'GB',
  canada: 'CA',
  australia: 'AU',
  germany: 'DE',
  deutschland: 'DE',
};

/** A country name from the saved home place, as a code ("Australia" → "AU"), if known. */
export function countryCode(name: string | null | undefined): string | null {
  if (!name) return null;
  const n = name.trim();
  if (/^[A-Za-z]{2}$/.test(n)) return n.toUpperCase();
  return NAMES[n.toLowerCase()] ?? null;
}

const US: HoldingGuide = HOLDING_GUIDES[0] as HoldingGuide;

/** The guide for a code; `known` is false when it falls back to the United States. */
export function guideFor(code: string | null): { guide: HoldingGuide; known: boolean } {
  const found = HOLDING_GUIDES.find((g) => g.code === code);
  return { guide: found ?? US, known: !!found };
}
