import { explain } from '#lib/services/errors.ts';
import { blockedSet, blockPerson, unblockPerson } from '#lib/services/blocks.ts';

/** Whether you blocked this profile's person, and the Block sheet (ADR 0133). */
export class ProfileBlock {
  blocked = $state(false);
  asking = $state(false);
  /** The Report sheet beside it, which can lead here. */
  reporting = $state(false);
  busy = $state(false);
  error = $state<string>();

  constructor(private readonly agent: string) {
    blockedSet().then(
      (s) => (this.blocked = s.has(agent)),
      () => undefined,
    );
  }

  /** Unblocking needs no sheet; blocking asks first. */
  choose(): void {
    if (this.blocked) void this.toggle();
    else this.asking = true;
  }

  async toggle(): Promise<void> {
    this.busy = true;
    this.error = undefined;
    try {
      await (this.blocked ? unblockPerson(this.agent) : blockPerson(this.agent));
      this.blocked = (await blockedSet()).has(this.agent);
      this.asking = false;
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.busy = false;
    }
  }
}
