/**
 * Who runs the network and how to reach them, for the privacy policy and the child safety rules.
 * The code is public, so the real values never go in it: they are set when the app is built
 * (`VITE_SP_OPERATOR`, `VITE_SP_CONTACT`, `VITE_SP_POLICY_DATE`,
 * `VITE_SP_SERVER_COUNTRY`), and until then the pages show
 * the blanks.
 */
const set = (value: unknown, blank: string): string =>
  typeof value === 'string' && value.trim() ? value.trim() : blank;

export const OPERATOR = set(import.meta.env.VITE_SP_OPERATOR, '[name]');
export const CONTACT = set(import.meta.env.VITE_SP_CONTACT, '[contact address]');
export const POLICY_DATE = set(import.meta.env.VITE_SP_POLICY_DATE, '[date]');
export const SERVER_COUNTRY = set(import.meta.env.VITE_SP_SERVER_COUNTRY, '[country]');
