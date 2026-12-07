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
  title: 'Apply here',
  text: 'The whole network votes. Once approved, its asset management project opens in Activity.',
};
const BANK = {
  title: 'Open a bank account',
  text: 'In its name. Link a payment provider so the app confirms each donation.',
};

export const HOLDING_GUIDES: HoldingGuide[] = [
  {
    code: 'US',
    name: 'United States',
    example: {
      name: 'Northside Commons, Inc.',
      form: 'Nonprofit corporation, 501(c)(3)',
      reg: 'EIN 12-3456789',
      where: 'US-OR',
    },
    steps: [
      {
        title: 'Pick a legal form',
        text: 'A nonprofit corporation in your state. Apply to the IRS for 501(c)(3) status (Form 1023-EZ if small) so donations are tax-deductible.',
      },
      {
        title: 'Put the agreement in its articles',
        text: 'Your articles of incorporation need a dissolution clause anyway: make it the holding agreement, word for word.',
      },
      {
        title: 'Register it',
        text: 'File articles with your Secretary of State, then get an EIN from the IRS.',
      },
      {
        title: 'Open a bank account',
        text: 'In its name, using the EIN. Link a payment provider so the app confirms each donation.',
      },
      APPLY,
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    example: {
      name: 'Northside Commons CIO',
      form: 'Charitable incorporated organisation',
      reg: 'Charity no. 1201234',
      where: 'GB-ENG',
    },
    steps: [
      {
        title: 'Pick a legal form',
        text: 'A charitable incorporated organisation (CIO), or a community interest company (CIC) limited by guarantee, which comes with a statutory asset lock.',
      },
      {
        title: 'Put the agreement in its constitution',
        text: 'Add the clauses to the CIO constitution or the CIC articles alongside the asset lock.',
      },
      {
        title: 'Register it',
        text: 'A CIO with the Charity Commission; a CIC with Companies House and the CIC Regulator.',
      },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'CA',
    name: 'Canada',
    example: {
      name: 'Northside Commons',
      form: 'Not-for-profit corporation (CNCA)',
      reg: 'Corp. no. 1234567-8',
      where: 'CA-ON',
    },
    steps: [
      {
        title: 'Pick a legal form',
        text: 'A not-for-profit corporation, federally under the CNCA or in your province. Charity registration with the CRA is optional.',
      },
      {
        title: 'Put the agreement in its by-laws',
        text: 'Include the clauses in the articles and by-laws, especially distribution of property on dissolution.',
      },
      { title: 'Register it', text: 'With Corporations Canada or your provincial registry.' },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'AU',
    name: 'Australia',
    example: {
      name: 'Northside Commons Inc.',
      form: 'Incorporated association',
      reg: 'A0123456B',
      where: 'AU-VIC',
    },
    steps: [
      {
        title: 'Pick a legal form',
        text: 'An incorporated association in your state, or a company limited by guarantee for all of Australia. ACNC charity registration is optional.',
      },
      {
        title: 'Put the agreement in its rules',
        text: 'Add the clauses to its rules or constitution, including where assets go on winding up.',
      },
      {
        title: 'Register it',
        text: 'With your state regulator (e.g. Consumer Affairs Victoria) or with ASIC, then get an ABN.',
      },
      BANK,
      APPLY,
    ],
  },
  {
    code: 'DE',
    name: 'Germany',
    example: {
      name: 'Gemeingut Werkzeug e.V.',
      form: 'Eingetragener Verein (e.V.)',
      reg: 'VR 12345',
      where: 'DE',
    },
    steps: [
      {
        title: 'Pick a legal form',
        text: 'A registered association (e.V.), founded by at least 7 members. Ask the Finanzamt for non-profit status (Gemeinnützigkeit).',
      },
      {
        title: 'Put the agreement in its Satzung',
        text: 'Add the clauses to the statutes, including the Vermögensbindung on dissolution.',
      },
      {
        title: 'Register it',
        text: 'At the Vereinsregister of your local Amtsgericht, through a notary.',
      },
      BANK,
      APPLY,
    ],
  },
];

/** The holding agreement v1, clause by clause. */
export const AGREEMENT_CLAUSES = [
  'Assets are held for the network and never sold, rented out or used as security.',
  'Their use, lending, moves and write-offs are decided by the network’s votes in the app.',
  'Fund money is spent only on its item, or returned to donors.',
  'If support is withdrawn, all assets pass to another approved body in the same jurisdiction.',
  'Any member of the network may enforce these rules.',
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
