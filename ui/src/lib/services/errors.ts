import { t } from '#lib/i18n/index.ts';

import { said } from './serverTexts.ts';

/**
 * A message fit to show a person, from any error a flow throws. Zome errors arrive wrapped
 * ("…Guest(\"New members can start…\")…"); the sentence the zome wrote is what people see.
 */
export function explain(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return t('The passkey step was cancelled or timed out.');
  }
  const text = error instanceof Error ? error.message : String(error);
  // The browser's own words for a request that never got through (Safari's, Chrome's, Firefox's).
  if (error instanceof TypeError && /^(Load failed|Failed to fetch|NetworkError)/.test(text))
    return t('Check your connection, then reload the page.');
  // A deactivated account's directory chain is closed (ADR 0088): signing in, which grants
  // this device a capability there, is refused.
  if (text.includes('No more actions are allowed after a chain close')) return DEACTIVATED;
  const guest = /Guest\("((?:[^"\\]|\\.)*)"\)/.exec(text)?.[1];
  const invalid = /InvalidCommit\(\s*"?((?:[^"\\]|\\.)*)"?\s*\)/.exec(text)?.[1];
  // A read that found nobody to answer it: Holochain's own words mean nothing to a person.
  if (!guest && !invalid && /Failed to get (Record|Action|Entry)/.test(text))
    return t('Check your connection, then reload the page.');
  // Every device it asked was closed or out of reach (ADR 0182).
  if (!guest && !invalid && /iroh connect|response timeout|Request timed out/.test(text))
    return t('Check your connection, then try again.');
  return guest ? said(guest) : invalid ? `${t('Not allowed')}: ${said(invalid)}` : said(text);
}

export const DEACTIVATED = t('This account was deactivated, so it can no longer sign in.');
