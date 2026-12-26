/**
 * Android's Back button (BackButton.kt) first asks the page, as `window.spBack()`, whether it
 * had something to close: a photo, a sheet, a menu. All of them close on Escape and mark that
 * key as used, so Back is sent to the page as Escape. When nothing took it, Android goes back a
 * page, and from the first page the app moves to the background.
 */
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
  return key.defaultPrevented;
}

/** Only inside the Android app, where `SpBack` is there. */
export function startAndroidBack(): void {
  const w = window as unknown as BackWindow;
  if (!w.SpBack) return;
  w.spBack = pressEscape;
  w.SpBack.ready();
}
