<script lang="ts">
  import { nameIn } from '#lib/domain/people.ts';
  import { locale, t } from '#lib/i18n/index.ts';
  import SignalStrip from '#lib/components/cards/SignalStrip.svelte';
  import StanceChip from '#lib/components/StanceChip.svelte';
  import DetailActionDock from '#lib/components/DetailActionDock.svelte';
  import ShareUserMenu from '#lib/components/overlay/ShareUserMenu.svelte';
  import type { ActivityRole } from '#lib/domain/activities.ts';
  import { slotsOf } from '#lib/domain/helpRequests.ts';
  import type { Contact } from '#lib/domain/messages.ts';
  import type { Stance } from '#lib/domain/projects.ts';
  import { searchShareContacts } from '#lib/services/shareContacts.ts';
  import { explain } from '#lib/services/errors.ts';
  import { shareHelpRequest } from '#lib/services/helpRequests.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import type { HelpState } from './helpState.svelte.ts';
  import GuestShare from '../detail/GuestShare.svelte';

  /**
   * web's HelpRequestRolesSection as drawn (Invites, Help Requests and Software Screens, 2):
   * how many roles are filled, each role as a soft card with who is in and Join / Leave / Full,
   * and the dock with the vote strip and web's Share menu. Detail Pages Cleanup §4: the dock
   * has no "Join a role" (each role has its own Join) and the heading is sentence case.
   */
  let { help }: { help: HelpState } = $props();

  const signedIn = $derived(connection.current.status === 'connected');
  const url = $derived(`${location.origin}${location.pathname}`);

  const search = (query: string): Promise<Contact[]> => searchShareContacts(query);

  async function send(contact: Contact): Promise<string | null> {
    try {
      await shareHelpRequest(contact, help.project?.charter?.title ?? t('Request'), url);
      return null;
    } catch (e) {
      return explain(e);
    }
  }

  const roles = $derived(help.activity?.roles ?? []);

  // The dock's stance, as on a project (ADR 0125).
  let voteOpen = $state(false);
  let rowHidden = $state(false);
  const rowOpen = $derived(help.project?.mySignal ? voteOpen : !rowHidden);
  const percent = $derived.by(() => {
    const total = (help.project?.demand ?? 0) + (help.project?.opposition ?? 0);
    return total > 0 ? `${Math.round(((help.project?.demand ?? 0) / total) * 100)}%` : '—';
  });

  async function signal(next: Stance | null): Promise<void> {
    await help.vote(next);
    voteOpen = false;
  }
  const filled = $derived(roles.filter((r) => !help.hasRoom(r)).length);

  // Past its date, the request shows it's over instead of a Join that does nothing (owner, 9 Dec).
  const past = $derived(!!help.activity && help.activity.endsAt / 1000 < Date.now());

  function label(role: ActivityRole): string {
    if (past) return help.activity?.myRole === role.index ? t('You helped') : t('Past');
    if (help.pending === role.index) return t('Working...');
    if (help.activity?.myRole === role.index) return t('Leave');
    return help.hasRoom(role) ? t('Join') : t('Full');
  }
</script>

<!-- ADR 0099: the roles are part of the page; the dock holds the votes and Share. -->
{#if help.activity && help.activity.roles.length > 0}
  <div class="help-roles help-roles-page">
    <div class="detail-section-head">
      <h2>{t('Roles')}</h2>
      <span
        >{past
          ? t('Past · {date}', {
              date: new Date((help.activity?.endsAt ?? 0) / 1000).toLocaleDateString(locale()),
            })
          : t('{n} of {total} filled', { n: filled, total: roles.length })}</span
      >
    </div>
    <div class="role-stack">
      {#each help.activity.roles as role (role.index)}
        {@const mine = help.activity.myRole === role.index}
        <article class="role-bar">
          <div class="role-copy">
            <strong>{role.label}</strong>
            {#if role.description}<p>{role.description}</p>{/if}
            <span>
              {slotsOf(role.maximum) > 0
                ? `${t('{n} needed', { n: slotsOf(role.maximum) })} · `
                : ''}{role.people.length
                ? role.people.map((a) => nameIn(help.names, a)).join(', ')
                : t('nobody yet')}
            </span>
          </div>
          <button
            class:selected={mine}
            class="signup"
            disabled={past ||
              help.pending === role.index ||
              !help.activity.rolesOpen ||
              (!mine && !help.hasRoom(role))}
            type="button"
            onclick={() => void help.toggle(role)}
          >
            {t(label(role))}
          </button>
        </article>
      {/each}
    </div>
  </div>
{/if}
<!-- ADR 0125: back, your stance in the middle (Support / Oppose above it until you vote),
     Share. The roles are on the page itself (owner, 2026-11-30: no button to scroll to them). -->
<DetailActionDock active>
  {#snippet vote()}
    {#if help.project && rowOpen}
      <div id="participation-signals">
        <SignalStrip
          bare
          support={help.project.demand}
          oppose={help.project.opposition}
          mine={help.project.mySignal}
          onSignal={signal}
        />
      </div>
    {/if}
  {/snippet}
  {#if help.project}
    <StanceChip
      mine={help.project.mySignal}
      {percent}
      open={rowOpen}
      onToggle={() => (help.project?.mySignal ? (voteOpen = !voteOpen) : (rowHidden = !rowHidden))}
    />
    {#if signedIn}
      <ShareUserMenu
        copyLinkUrl={url}
        menuTitle={t('Share request')}
        compact
        shareTitle={help.project.charter?.title ?? null}
        searchContacts={search}
        submitShare={send}
      />
    {:else}
      <GuestShare title={help.project.charter?.title ?? ''} />
    {/if}
  {/if}
</DetailActionDock>
{#if help.roleMessage}<div class="help-roles">
    <p class="role-message">{help.roleMessage}</p>
  </div>{/if}
