import { mapFocus } from '#lib/stores/mapFocus.svelte.ts';

/**
 * Android's Back button (BackButton.kt) first asks the page, as `window.spBack()`, whether it
 * had something to close: a photo, a sheet, a menu. All of them close on Escape and mark that
 * key as used, so Back is sent to the page as Escape. When nothing took it, Android goes back a
 * page, and from the first page the app moves to the background.
 */
/** The map lies over the page it was opened from: Back returns to that page (a real phone, 1 Jan 2027:
 * it went to the page before it). What is open on the map closes first. */
function closeMap(): boolean {
  const open = mapFocus.open;
  mapFocus.open = false;
  return open;
}

interface BackWindow {
  spBack?: () => boolean;
  SpBack?: { ready(): void };
}

export function pressEscape(): boolean {
  const focused = document.activeElement;
  // The wizards listen on their own box, not on the window.
  const target =
    focused && focused !== document.body
      ? focused
      : (document.querySelector('.wizard-backdrop') ?? document.body);
  const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  target.dispatchEvent(key);
  return key.defaultPrevented || closeMap();
}

/** Only inside the Android app, where `SpBack` is there. */
export function startAndroidBack(): void {
  const w = window as unknown as BackWindow;
  if (!w.SpBack) return;
  w.spBack = pressEscape;
  w.SpBack.ready();
}
