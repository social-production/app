<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Standing } from '#lib/domain/holding.ts';

  /** A holding body's standing as a coloured dot and a word. */
  interface Props {
    standing: Standing;
    /** "Approved holding body" on its own page. */
    long?: boolean;
  }

  let { standing, long = false }: Props = $props();

  const LABELS: Record<Standing, string> = {
    approved: 'Approved',
    grace: 'Short of support',
    pending: 'Network vote',
    frozen: 'Frozen',
  };
</script>

<span class={`hb-standing hb-${standing}`}
  ><i aria-hidden="true"></i>{long && standing === 'approved'
    ? t('Approved holding body')
    : t(LABELS[standing])}</span
>
