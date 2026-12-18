<script lang="ts">
  import BlockSheet from './BlockSheet.svelte';
  import type { ProfileBlock } from './blockState.svelte.ts';

  /** The profile's Block sheet, driven by its `ProfileBlock` (ADR 0133). */
  let { block, name }: { block: ProfileBlock; name: string } = $props();
</script>

<BlockSheet
  open={block.asking}
  {name}
  busy={block.busy}
  error={block.error}
  onBlock={() => void block.toggle()}
  onClose={() => (block.asking = false)}
/>
