<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import HeldVoteBar from '#lib/components/governance/HeldVoteBar.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { castVote } from '#lib/services/governance.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { heldVotes } from '#lib/stores/heldVotes.svelte.ts';

  /** Votes that can still be undone (ADR 0190): sends them, shows their bar, and sends what
   * waits at once when the page is left or the app goes to the background. */
  heldVotes.connect({
    send: (vote) => castVote(vote.project, vote.proposal, vote.choice),
    explain,
  });

  const now = $derived(connection.current);
  const agent = $derived(now.status === 'connected' ? now.agent : null);
  $effect(() => {
    if (agent) return untrack(() => heldVotes.resume());
  });

  beforeNavigate(({ from, to }) => {
    if (from?.url.pathname !== to?.url.pathname) void heldVotes.flush();
  });

  // Someone voting with the keyboard gets Undo under their fingers, then goes back to where
  // they were.
  let undoButton = $state<HTMLButtonElement>();
  let from: Element | null = null;
  const waiting = $derived(heldVotes.waiting);
  $effect(() => {
    if (!waiting || !from) return;
    const back = from;
    void tick().then(() => undoButton?.focus({ preventScroll: true }));
    return () => {
      const here = document.activeElement;
      const lost = !here || here === document.body || here === undoButton;
      void tick().then(() => {
        if (lost && back instanceof HTMLElement && back.isConnected)
          back.focus({ preventScroll: true });
      });
    };
  });
</script>

<svelte:window
  onkeydowncapture={(e) =>
    (from = e.key === 'Enter' || e.key === ' ' ? (e.target as Element) : from)}
  onpointerdowncapture={() => (from = null)}
  onpagehide={() => void heldVotes.flush()}
/>
<svelte:document onvisibilitychange={() => document.hidden && void heldVotes.flush()} />

<HeldVoteBar
  {waiting}
  failed={heldVotes.failed}
  bind:undoButton
  onUndo={heldVotes.undo}
  onRetry={heldVotes.retry}
  onDismiss={heldVotes.dismiss}
/>
