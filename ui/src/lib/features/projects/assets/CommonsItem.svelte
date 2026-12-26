<script lang="ts">
  import { resolve } from '$app/paths';
  import ThingSheet from '#lib/components/assets/ThingSheet.svelte';
  import type { AssetItem } from '#lib/domain/assets.ts';
  import { getHoldingBody } from '#lib/services/holding.ts';
  import { scopeImageUrl } from '#lib/services/scopeImages.ts';

  /** An item opened in the Commons tab of the project that keeps it: its legal holder is a
   * record elsewhere, so the holder's row joins once its name is known. */
  interface Props {
    thing: AssetItem;
    /** The project that keeps it. */
    project: string;
    projectTitle: string;
    onClose: () => void;
  }
  let { thing, project, projectTitle, onClose }: Props = $props();

  let holder = $state('');
  $effect(() => {
    getHoldingBody(thing.holderId).then(
      (body) => (holder = body?.legalName ?? ''),
      () => undefined,
    );
  });
</script>

<ThingSheet
  thing={{ ...thing, managerTitle: projectTitle, holder }}
  manager={project}
  managerHref={resolve('/projects/[id]', { id: project })}
  holderHref={resolve('/assets/bodies/[id]', { id: thing.holderId })}
  photoUrl={scopeImageUrl}
  {onClose}
/>
