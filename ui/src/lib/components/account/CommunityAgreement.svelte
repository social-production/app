<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { AGREEMENT } from '#lib/domain/agreement.ts';

  import '#lib/components/styles/ux/agreement.css';

  /** The community agreement's points, numbered (ADR 0133), for sign-up and About. */
</script>

<ol class="agreement">
  {#each AGREEMENT as point, i (point.title)}
    <li>
      <span class="agreement-n" aria-hidden="true">{i + 1}</span>
      <div>
        <b>{t(point.title)}</b>
        <span>{t(point.body)}</span>
      </div>
    </li>
  {/each}
</ol>
