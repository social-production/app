import type { ChatHistory } from './chatHistory.svelte.ts';
import { reach } from './chatScrollBack.ts';
import { centerIn } from './chatViewport.ts';

/** Tapped reply quotes and pins: to the original, reading back to it if it's an old message,
 * and flash it (web's highlightedMessageId). */
export class Jumps {
  flashed = $state<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly log: () => HTMLElement | undefined,
    private readonly element: (id: string) => HTMLElement | undefined,
    private readonly history: () => ChatHistory | undefined,
  ) {}

  async to(id: string | null): Promise<void> {
    const target = id ? await reach(id, this.element, this.history()) : undefined;
    const log = this.log();
    if (!id || !target || !log) return;
    centerIn(log, target, 'smooth');
    this.flashed = id;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (this.flashed = null), 1800);
  }
}
