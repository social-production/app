<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';

  import '#lib/components/styles/ux/confirmtick.css';

  /** "Leave this group?", from a chat's menu and from the group's page. Its messages can go from
   * your devices too (ADR 0197); then you can't come back to it. */
  interface Props {
    open: boolean;
    /** You started the group, so someone else takes over managing it. */
    started: boolean;
    onSettle: (confirmed: boolean, erase: boolean) => void;
  }

  let { open, started, onSettle }: Props = $props();
  let erase = $state(false);
  $effect(() => {
    if (open) erase = false;
  });
</script>

<ConfirmDialog
  {open}
  title={t('Leave this group?')}
  body={erase
    ? started
      ? t(
          "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.",
        )
      : t("You'll stop getting its messages. Everyone else keeps theirs.")
    : started
      ? t(
          "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.",
        )
      : t("You'll stop getting its messages. Someone in the group can add you back.")}
  confirmLabel={t('Leave')}
  danger
  onSettle={(ok) => onSettle(ok, erase)}
>
  <label class="confirm-tick">
    <input type="checkbox" bind:checked={erase} />
    <span>
      {t('Also delete its messages')}
      <small>{t('From all your devices. You can’t come back to this group afterwards.')}</small>
    </span>
  </label>
</ConfirmDialog>
