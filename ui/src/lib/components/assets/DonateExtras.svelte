<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  /** The Donate sheet's choice (approved mockup "Donate"): show your username or give as
   * "a private donor". */
  let { named = $bindable(), body }: { named: boolean; body: string } = $props();
</script>

<label class="donate-opt">
  <input type="checkbox" role="switch" class="donate-switch" bind:checked={named} />
  <span
    >{t('Show my username')}<small
      >{t('Off: you’re listed as “a private donor”. Only {body} can see it’s you, for refunds.', {
        body,
      })}</small
    ></span
  >
</label>
