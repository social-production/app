<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { FollowStatus } from '#lib/domain/follows.ts';

  /** web's profile "Follow" action: Follow → Requested (pending approval) or Following. */
  interface Props {
    name: string;
    status: FollowStatus | null;
    busy: boolean;
    onToggle: () => void;
  }

  let { name, status, busy, onToggle }: Props = $props();

  const label = $derived(
    busy
      ? t('Updating follow')
      : status === 'accepted'
        ? t('Unfollow {name}', { name })
        : status === 'pending'
          ? t('Cancel follow request to {name}', { name })
          : t('Follow {name}', { name }),
  );
</script>

<button
  aria-label={label}
  title={label}
  class="action primary"
  class:on={status !== null}
  disabled={busy}
  type="button"
  onclick={onToggle}
>
  <ToolbarIcon name={status === 'accepted' ? 'person-check' : 'person-plus'} />
  <span class="action-text"
    >{status === 'pending'
      ? t('Requested')
      : status === 'accepted'
        ? t('Following')
        : t('Follow')}</span
  >
</button>
