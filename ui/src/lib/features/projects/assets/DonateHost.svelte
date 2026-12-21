<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import type { FundItem } from '#lib/domain/assets.ts';
  import { projectFunds } from '#lib/services/assets.ts';

  import FundDonate from './FundDonate.svelte';

  /**
   * A feed card's Donate (`sp:donate` from FundLine): the fund's Donate sheet over whatever page
   * you're on, without leaving it. If the fund can't be read, it goes to the space's Commons tab.
   */
  let open = $state<{ fund: FundItem; space: string; title: string } | null>(null);

  $effect(() => {
    const hear = (e: Event) => {
      const want = (e as CustomEvent<{ space: string; fund: string; title: string }>).detail;
      projectFunds(want.space).then(
        (funds) => {
          const fund = funds.find((f) => f.id === want.fund);
          if (fund) open = { fund, space: want.space, title: want.title };
          else fallback(want);
        },
        () => fallback(want),
      );
    };
    window.addEventListener('sp:donate', hear);
    return () => window.removeEventListener('sp:donate', hear);
  });

  function fallback(want: { space: string; fund: string }): void {
    void goto(
      `${resolve('/projects/[id]', { id: want.space })}?tab=assets&donate=${encodeURIComponent(want.fund)}`,
    );
  }
</script>

<FundDonate
  fund={open?.fund ?? null}
  space={open?.space ?? ''}
  title={open?.title ?? ''}
  onClose={() => (open = null)}
/>
