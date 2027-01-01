import { t } from '#lib/i18n/index.ts';
import { canCall, ownEngine } from '#lib/domain/calls.ts';

/**
 * Before the browser asks for the microphone, the app says why (Owner Notes Mockups §8). The
 * sheet shows only while the browser hasn't decided; once refused, it says how to allow it.
 */
export const micAsk = $state<{ open: boolean; blocked: boolean }>({ open: false, blocked: false });

/** The microphone opened here before. The Android app's page and Safari are told "prompt" for ever, so
 * without this the sheet came before every call (owner, 28 Dec 2026). */
const WORKED = 'sp.mic.worked';

export function micWorked(worked: boolean): void {
  try {
    if (worked) localStorage.setItem(WORKED, '1');
    else localStorage.removeItem(WORKED);
  } catch {
    /* Private windows may refuse storage: it explains again next time. */
  }
}

function workedBefore(): boolean {
  try {
    return localStorage.getItem(WORKED) === '1';
  } catch {
    return false;
  }
}

let answer: ((go: boolean) => void) | null = null;

async function micState(): Promise<PermissionState | 'unknown'> {
  try {
    return (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state;
  } catch {
    return 'unknown'; // No permission query (older Safari): the browser asks by itself.
  }
}

/** Whether to go on and open the microphone. */
export async function micReady(): Promise<boolean> {
  if (navigator.webdriver) return true; // Browser tests grant a fake microphone.
  if (ownEngine()) return true; // No browser that would ask.
  const state = await micState();
  if (state === 'granted' || state === 'unknown') return true;
  if (state === 'prompt' && workedBefore()) return true;
  answer?.(false);
  micAsk.blocked = state === 'denied';
  micAsk.open = true;
  return new Promise((resolve) => (answer = resolve));
}

export function micAnswer(go: boolean): void {
  micAsk.open = false;
  answer?.(go && !micAsk.blocked);
  answer = null;
}

/** Why no call could start. */
export const whyNot = (): string =>
  canCall()
    ? t('Microphone unavailable. Allow microphone access to call.')
    : t("This app can't make calls yet. Open Social Production in your browser to call.");
