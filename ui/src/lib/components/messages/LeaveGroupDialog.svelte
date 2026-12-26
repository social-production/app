<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';

  /** "Leave this group?", from a chat's menu and from the group's page. */
  interface Props {
    open: boolean;
    /** You started the group, so someone else takes over managing it. */
    started: boolean;
    onSettle: (confirmed: boolean) => void;
  }

  let { open, started, onSettle }: Props = $props();
</script>

<ConfirmDialog
  {open}
  title={t('Leave this group?')}
  body={started
    ? t(
        "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.",
      )
    : t("You'll stop getting its messages. Someone in the group can add you back.")}
  confirmLabel={t('Leave')}
  danger
  {onSettle}
/>
