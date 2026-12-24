import { notReached } from '#lib/holo/index.ts';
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
  // Every device it asked was closed or out of reach (ADR 0187, 0193).
  if (!guest && !invalid && notReached(error))
    return t('Check your connection, then try again.');
  // This page thought the device had no account, but it has one in use (native/src/account.rs).
  if (text.includes('This device already has an account'))
    return t('This device already has an account. Close the app and open it again.');
  const words = guest ?? invalid ?? text;
  if (ENGINE.test(words)) {
    console.warn('shown as a plain sentence:', text);
    return t("That didn't go through. Try again.");
  }
  return invalid && !guest ? `${t('Not allowed')}: ${said(invalid)}` : said(words);
}

/** How Holochain's own messages read (`RibosomeError(WasmError { … })`): never for a person. */
const ENGINE = /[a-z]Error\b|Wasm|\w::\w|K2|iroh|[Cc]onductor|[Ss]ource chain|database is locked/;

export const DEACTIVATED = t('This account was deactivated, so it can no longer sign in.');
