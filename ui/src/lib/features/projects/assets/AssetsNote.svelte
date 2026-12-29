<script lang="ts">
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';

  /** The Commons tab's last lines: how things get here, and the way to the network's commons. */
  let { member, manager }: { member: boolean; manager: boolean } = $props();
</script>

<p class="assets-soft small">
  {#if member}{manager
      ? t(
          'A gift: a member receives it, adds a photo, and members vote that it’s here. Running costs (rent, insurance, repairs) are funds raised against a quote.',
        )
      : t(
          'Look for what the network already has first. What you ask to borrow is voted on in Take part.',
        )}<br />{/if}
  <a class="assets-link" href={resolve('/assets')}>{t('See everything the network holds')} ›</a>
</p>
