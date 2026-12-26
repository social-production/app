import type { Distribution, ShareRule } from '#lib/domain/distribution.ts';
import type { VoteChoice } from '#lib/domain/governance.ts';
import { stockAnswered } from '#lib/domain/heldAnswers.ts';
import type { StockItem } from '#lib/domain/stock.ts';
import { claimShare } from '#lib/services/distribution.ts';
import { explain } from '#lib/services/errors.ts';
import { myAgent } from '#lib/services/people.ts';
import { checkUseBy, listStock, markArrived, planMethods } from '#lib/services/stock.ts';
import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

/**
 * The stock under the Activity calendar (ADR 0141, owner 9 Dec): every batch with its vote, its
 * list or its delivery, the plan's methods (what a new batch may pick), and the open item sheet.
 */
export class StockState {
  #read = $state.raw<StockItem[]>([]);
  /** With your own votes, also those still waiting for Undo (ADR 0190). */
  readonly items = $derived(stockAnswered(this.#read, heldVotes.answers));
  plan = $state<Distribution | null>(null);
  me = $state('');
  loaded = $state(false);
  error = $state('');
  busy = $state(false);
  /** The item whose sheet is open. */
  openId = $state<string | null>(null);
  /** The batch form is open. */
  registering = $state(false);

  constructor(private readonly project: () => string) {}

  /** Batches still to come into stock, those here, and deliveries. */
  readonly shown = $derived(this.items.filter((s) => s.status !== 'rejected'));
  readonly incoming = $derived(
    this.items.filter((s) => s.status === 'incoming' || s.status === 'arriving'),
  );
  readonly open = $derived(this.items.find((s) => s.id === this.openId) ?? null);
  readonly methods = $derived<ShareRule[]>(this.plan?.methods ?? []);
  /** Methods a delivery arriving here may be shared by. */
  readonly arrivalMethods = $derived(this.methods.filter((m) => m !== 'deliver'));

  load = async (): Promise<void> => {
    const project = this.project();
    try {
      const [items, plan, me] = await Promise.all([
        listStock(project),
        planMethods(project),
        myAgent(),
      ]);
      if (project !== this.project()) return;
      this.#read = items;
      this.plan = plan;
      this.me = me;
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.loaded = true;
    }
  };

  /** Reload after a write elsewhere (the item sheet). */
  refresh = () => this.load();

  private async run(write: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await write();
      await this.load();
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.busy = false;
    }
  }

  claim = (id: string) => this.run(() => claimShare(this.project(), id));

  vote = (proposal: string, choice: VoteChoice): void =>
    heldVotes.hold({ project: this.project(), proposal, choice, after: this.load });

  checkUseBy = (id: string, goneOff: boolean) =>
    this.run(() => checkUseBy(this.project(), id, goneOff));

  arrived = (id: string, method: ShareRule) =>
    this.run(() => markArrived(this.project(), id, method));
}
