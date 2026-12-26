<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import type { AccountStep } from '#lib/services/account.ts';

  let { current, onCancel }: { current: AccountStep; onCancel?: (() => void) | undefined } =
    $props();

  const labels: Record<AccountStep, string> = {
    checking: t('Proving you are not a bot (a few seconds)…'),
    passkey: t('Confirm with your passkey when your device asks…'),
    connecting: t('Setting up your node…'),
    finding: t('Looking for your account…'),
    restoring: t('Bringing your history from the network. This can take a few minutes…'),
  };
</script>

<p class="active helper-text" role="status">{labels[current]}</p>
{#if onCancel}
  <StepButtons back={t('Cancel')} onBack={onCancel} />
{/if}

<style>
  .active {
    font-weight: 600;
  }
</style>
