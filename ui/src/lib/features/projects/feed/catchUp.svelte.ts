import { wakeAccount } from '#lib/services/awake.ts';

/** What a quiet look at a feed found. */
export interface Found {
  /** Something made since the feed was loaded, that it doesn't show. */
  added: boolean;
  /** One of those is your own: it shows at once. */
  mine: boolean;
  /** Put the feed as it is now on screen. */
  show: () => void;
  /** Bring the cards already on screen up to date, where they are. */
  update: () => void;
}

/** Checked less than this ago: nothing to look for. */
const RECENT_MS = 60_000;

/**
 * Keeps a feed on screen while it checks for news (ADR 0176). Cards never move while you read:
 * new posts wait behind a "New posts" button; without any, the counts on the cards you see are
 * brought up to date in place.
 */
export class CatchUp {
  /** New posts are in; the button shows. */
  waiting = $state(false);
  #found: Found | null = null;
  #checkedAt = 0;
  #round = 0;

  /** `since`: when the feed on screen was loaded (ms). */
  constructor(
    private readonly look: () => Promise<Found | null>,
    readonly since: () => number,
  ) {}

  /** The feed just loaded in full: nothing is waiting. */
  loaded(): void {
    this.#round++;
    this.#found = null;
    this.waiting = false;
  }

  /** Look, and put what is new on screen without asking: the person reloaded to see it. */
  async renew(): Promise<void> {
    await this.check(true);
    this.show();
  }

  /** Look for news quietly. A look that fails leaves everything as it is. */
  async check(always = false): Promise<void> {
    if (!always && Date.now() - Math.max(this.#checkedAt, this.since()) < RECENT_MS) return;
    const round = ++this.#round;
    this.#checkedAt = Date.now();
    await wakeAccount();
    const found = await this.look().catch(() => null);
    if (round !== this.#round) return;
    if (!found) return void (this.#checkedAt = 0);
    if (found.mine) return this.#put(found);
    if (!found.added) return found.update();
    this.#found = found;
    this.waiting = true;
  }

  /** The button: the new posts, from the top. */
  show = (): void => {
    if (this.#found) this.#put(this.#found);
  };

  #put(found: Found): void {
    found.show();
    this.loaded();
  }
}

/** Index lag: a post made a little before the feed loaded may only have reached it since. */
const LAG_MICROS = 10 * 60_000_000;

/** What `now` has that `shown` doesn't, made since the feed was loaded (`since`, ms). */
export function news(
  shown: { key: string }[],
  now: { key: string; madeAt: number; by: string }[],
  since: number,
  me: string,
): Pick<Found, 'added' | 'mine'> {
  const have = shown.map((row) => row.key);
  const from = since * 1000 - LAG_MICROS;
  // For an empty feed everything is new, however old.
  const fresh = now.filter(
    (row) => (have.length === 0 || row.madeAt > from) && !have.includes(row.key),
  );
  return { added: fresh.length > 0, mine: !!me && fresh.some((row) => row.by === me) };
}
