/**
 * Two writes by one person can land together (a second device, or a background write beside
 * a button press). Holochain refuses the later one before running it ("the source chain head
 * has moved since the bundle began"), so nothing was written and it is safe to send again.
 * A browser account whose app slept on the seed (ADR 0149) is woken and the call tried again.
 */
import { asleep, pingAlive } from './awake.ts';

export async function withHeadRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      // The browser client throws Errors, the desktop's IPC plain objects or strings.
      if (attempt === 0 && asleep(error) && (await pingAlive())) continue;
      const text = `${error instanceof Error ? error.message : ''} ${String(error)} ${JSON.stringify(error ?? '')}`;
      if (attempt >= 3 || !/head has moved/i.test(text)) throw error;
      await new Promise((done) => setTimeout(done, 200 * (attempt + 1)));
    }
  }
}
