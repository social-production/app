<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Person } from '#lib/domain/people.ts';

  import BlockSheet from './BlockSheet.svelte';
  import type { ProfileBlock } from './blockState.svelte.ts';
  import ReportPersonSheet from './ReportPersonSheet.svelte';
  import type { ProfileTrust } from './trustState.svelte.ts';

  /** The profile's Block sheet, driven by its `ProfileBlock` (ADR 0133), and its Report sheet. */
  interface Props {
    block: ProfileBlock;
    trust: ProfileTrust;
    name: string;
    me: Person | undefined;
  }

  let { block, trust, name, me }: Props = $props();

  const noMark = $derived.by(() => {
    if (me && trust.markedBy(me.agent)) return t('You marked this account as a bot.');
    if (me?.standing.level !== 'Full') return t('Opens once two full members vouch for you.');
    return trust.review && !trust.review.myCooldownUntil ? '' : t('Not possible right now.');
  });

  /** The slot around the feed has no box of its own, so go to the feed inside it. */
  function toPosts(): void {
    const feed = document.querySelector('.profile-feed-slot')?.firstElementChild;
    feed?.scrollIntoView({ behavior: 'smooth' });
  }
</script>

<BlockSheet
  open={block.asking}
  {name}
  busy={block.busy}
  error={block.error}
  onBlock={() => void block.toggle()}
  onClose={() => (block.asking = false)}
/>
<ReportPersonSheet
  open={block.reporting}
  {name}
  blocked={block.blocked}
  {noMark}
  onPosts={toPosts}
  onBlock={() => block.choose()}
  onMark={() => me && void trust.toggleMark(me.agent)}
  onClose={() => (block.reporting = false)}
/>
