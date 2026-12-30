<script lang="ts">
  import { resolve } from '$app/paths';
  import type { ResolvedPathname } from '$app/types';
  import { plural, t } from '#lib/i18n/index.ts';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import { explain } from '#lib/services/errors.ts';
  import {
    followRequests,
    followView,
    setFollowApproval,
    setPrivacy,
  } from '#lib/services/follows.ts';
  import { onlyDirect, setOnlyDirect } from '#lib/stores/onlyDirect.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';
  import { PRIVACY_SWITCHES, type PrivacySwitch } from '#lib/domain/privacy.ts';

  /** web's "Follow requests" and "Privacy" settings. The directory is public to its network,
   *  so approval decides whose follow counts; it can't make anything secret (ADR 0054). Requests
   *  are answered in Notifications and on your profile (owner, 26 Dec 2026): this links there. */
  /** `onRequests`: how many requests wait (the settings nav links them when there are any). */
  let { me, onRequests }: { me: string; onRequests: (count: number) => void } = $props();

  let waiting = $state(0);
  let approval = $state(false);
  let privacy = $state<PrivacySwitch[]>([]);
  let pending = $state<string | null>(null);
  let error = $state<string>();

  async function load(): Promise<void> {
    try {
      const [view, requests] = await Promise.all([followView(me), followRequests()]);
      approval = view.requiresApproval;
      privacy = view.privacy;
      waiting = requests.length;
      onRequests(waiting);
    } catch (e) {
      error = explain(e);
    }
  }

  async function run(key: string, action: () => Promise<void>): Promise<void> {
    pending = key;
    error = undefined;
    try {
      await action();
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      pending = null;
    }
  }

  $effect(() => {
    void load();
    return onPull(load);
  });
</script>

{#snippet place(label: string, href: ResolvedPathname)}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the caller -->
  <a class="set-row set-action link-row" {href}>
    <span class="set-row-label">{label}</span>
    <span class="set-pill">{t('Open')}</span>
  </a>
{/snippet}

{#if waiting > 0}
  <section class="settings-section" id="settings-follow-requests">
    <h2>{t('Follow requests')}</h2>
    <p class="section-intro">
      {plural(waiting, '{n} person wants to follow you.', '{n} people want to follow you.')}
      {t('You can answer in Notifications or on your profile.')}
    </p>
    <div class="card stack flush">
      {@render place(t('Notifications'), resolve('/notifications'))}
      {@render place(t('Your profile'), resolve('/profile'))}
    </div>
  </section>
{/if}

<section class="settings-section" id="settings-privacy">
  <h2>{t('Privacy')}</h2>
  <p class="section-intro">
    {t(
      "Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it.",
    )}
  </p>
  <div class="card stack flush">
    <SettingSwitch
      label={t('Require approval to follow you')}
      note={t('New followers must be approved before they see follower-only content.')}
      checked={approval}
      disabled={pending === 'approval'}
      onToggle={() => void run('approval', () => setFollowApproval(!approval))}
    />
    {#each PRIVACY_SWITCHES as item (item.name)}
      {@const on = privacy.includes(item.name)}
      <SettingSwitch
        label={item.label}
        note={item.note}
        checked={on}
        disabled={pending === item.name}
        onToggle={() => void run(item.name, () => setPrivacy(item.name, !on).then(() => undefined))}
      />
    {/each}
    <SettingSwitch
      label={t('Only call directly')}
      note={t(
        'On this device. Your calls never go through a relay, a computer that passes the sound on when two phones can’t reach each other. More calls will fail.',
      )}
      checked={onlyDirect.on}
      onToggle={() => setOnlyDirect(!onlyDirect.on)}
    />
  </div>
  {#if error}<p class="warning-card" role="alert">{error}</p>{/if}
</section>
