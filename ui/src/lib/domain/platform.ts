/** The devices the app runs on. */
export type Platform = 'windows' | 'macos' | 'linux' | 'android' | 'ios';

/** The visitor's own device, from the browser's user agent, so it can be listed first. */
export function detectPlatform(userAgent: string, touchPoints = 0): Platform | null {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  // iPadOS reports itself as a Mac; only the touch screen tells them apart.
  if (/macintosh/i.test(userAgent)) return touchPoints > 1 ? 'ios' : 'macos';
  if (/windows/i.test(userAgent)) return 'windows';
  if (/linux|x11/i.test(userAgent)) return 'linux';
  return null;
}
