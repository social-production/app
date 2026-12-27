<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { isEvent } from '#lib/domain/projects.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import { resolve } from '$app/paths';

  import DetailShare from './DetailShare.svelte';
  import type { DetailState } from './detailState.svelte.ts';
  import GuestShare from './GuestShare.svelte';

  /**
   * The dock before you join (Detail Pages Cleanup §4): signed out, "Sign up to join" (it
   * opens sign-up) and Share; signed in, Join and Share. The member count lives in Details.
   */
  let { detail, share = true }: { detail: DetailState; share?: boolean } = $props();

  const guest = $derived(connection.current.status === 'signed-out');
  const title = $derived(detail.project?.charter?.title ?? '');
  const mode = $derived(detail.project?.charter?.mode);
  const noun = $derived(mode && isEvent(mode) ? 'event' : 'project');
</script>

{#if guest}
  <a
    class="dock-labelled primary dock-signup"
    href={resolve('/onboarding')}
    aria-label={t('Sign up to join')}
    title={t('Sign up to join')}
    ><ToolbarIcon name="person-plus" /><span class="dock-word">{t('Join')}</span></a
  >
  {#if share}<GuestShare {title} />{/if}
{:else}
  <button
    id="participation-join"
    type="button"
    aria-label={t('Join {noun}', { noun: t(noun) })}
    title={t('Join')}
    class="dock-labelled primary"
    disabled={detail.joining}
    onclick={() => detail.requestToggleJoin()}
  >
    <ToolbarIcon name="person-plus" /><span class="dock-word">{t('Join')}</span>
  </button>
  {#if share}<DetailShare {detail} />{/if}
{/if}
