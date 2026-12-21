/**
 * Opt-in timing of zome calls, to find slow reads: `localStorage['sp-trace'] = '1'` logs each
 * call's function and milliseconds to the console as `[sp-trace] fn ms` (a warning, which the
 * lint allows). Off by default.
 */
function tracing(): boolean {
  try {
    return globalThis.localStorage?.getItem('sp-trace') === '1';
  } catch {
    return false;
  }
}

export async function traced<T>(fn: string, call: () => Promise<T>): Promise<T> {
  if (!tracing()) return call();
  const start = performance.now();
  try {
    return await call();
  } finally {
    console.warn(`[sp-trace] ${fn} ${Math.round(performance.now() - start)}`);
  }
}
