<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';

  import '#lib/components/styles/ux/confirmtick.css';

  /** "Delete this chat?" (ADR 0197, `docs/mockups/delete-from-phone.html`): it goes from all your
   * devices, and the other person keeps theirs. It first looks for messages that would be lost. */
  interface Props {
    /** The other person. */
    name: string;
    /** Your messages that nobody else has yet, and whether a request in it is still open. */
    check: () => Promise<{ unsent: number; request: boolean }>;
    explain: (e: unknown) => string;
    onSettle: (confirmed: boolean) => void;
  }

  let { name, check, explain, onSettle }: Props = $props();

  let found = $state<{ unsent: number; request: boolean } | null>(null);
  let problem = $state('');
  $effect(() => {
    check().then(
      (f) => (found = f),
      (e: unknown) => (problem = explain(e)),
    );
  });
  const unsent = $derived(found?.unsent ?? 0);
</script>

<ConfirmDialog
  open
  title={t('Delete this chat?')}
  body={unsent > 0
    ? ''
    : t(
        'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.',
      )}
  confirmLabel={!found && !problem ? t('Checking…') : unsent > 0 ? t('Delete anyway') : t('Delete')}
  danger
  disabled={!found || found.request}
  {onSettle}
>
  {#if problem}
    <p class="confirm-strong" role="alert">{problem}</p>
  {:else if found?.request}
    <p class="confirm-strong" role="alert">
      {t('A request in this chat still waits for an answer. Settle or cancel it first.')}
    </p>
  {:else if unsent > 0}
    <p class="confirm-strong">
      {plural(
        unsent,
        '{n} message may not have reached {name} yet. If you delete now, it may never arrive.',
        '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.',
        { name },
      )}
    </p>
    <p>{t('The rest goes from all your devices, and you can’t bring it back.')}</p>
  {/if}
  <p>{t('{name} keeps their copy. Files you saved stay too.', { name })}</p>
</ConfirmDialog>
