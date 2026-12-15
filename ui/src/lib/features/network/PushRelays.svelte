<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import StandingDot from '#lib/components/assets/StandingDot.svelte';
  import { supportShare } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import { markPushRelay, pushRelays, type PushRelay } from '#lib/services/pushRelays.ts';

  import '#lib/components/styles/ux/assets.css';

  /**
   * Network › Push relays (ADR 0150): the always-on nodes that wake people whose app is closed.
   * Everyone votes on them like holding bodies; a relay only ever forwards sealed copies it
   * can't read, so the vote is about trusting it to stay up and to be fair, not with content.
   */
  let relays = $state<PushRelay[] | null>(null);
  let busy = $state<string | null>(null);
  let error = $state<string>();

  const load = () =>
    pushRelays().then(
      (r) => (relays = r),
      (e: unknown) => (error = explain(e)),
    );
  $effect(() => {
    void load();
  });

  async function mark(relay: PushRelay, m: 'support' | 'oppose') {
    busy = relay.id;
    error = undefined;
    try {
      await markPushRelay(relay.id, relay.myMark === m ? 'neutral' : m);
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = null;
    }
  }
</script>

<section class="settings-section" id="push-relays">
  <h2>{t('Push relays')}</h2>
  <p class="section-intro">
    {t(
      'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.',
    )}
  </p>
  {#if error}<p class="setting-hint error" role="alert">{error}</p>{/if}
  {#if relays && relays.length === 0}
    <p class="setting-hint">{t('No relays yet.')}</p>
  {:else if relays}
    <ul class="hb-list">
      {#each relays as relay (relay.id)}
        <li class="hb-row">
          <div class="hb-main">
            <b>{relay.name}</b>
            <span
              >{relay.founding
                ? t('{area} · the first relay', { area: relay.area })
                : relay.area}</span
            >
          </div>
          <div class="hb-facts">
            <StandingDot standing={relay.standing} />
            {#if !relay.founding}
              <span class="hb-meter" aria-hidden="true"
                ><i style={`width:${supportShare(relay)}%`}></i></span
              >
              <span class="hb-share">{t('{n}% support', { n: supportShare(relay) })}</span>
            {/if}
          </div>
          {#if !relay.founding}
            <div
              class="hb-vote"
              role="group"
              aria-label={t('Your vote on {name}', { name: relay.name })}
            >
              {#each ['support', 'oppose'] as const as m (m)}
                <button
                  type="button"
                  class:on={relay.myMark === m}
                  aria-pressed={relay.myMark === m}
                  disabled={busy === relay.id}
                  onclick={() => void mark(relay, m)}
                  >{m === 'support' ? t('Support') : t('Oppose')}</button
                >
              {/each}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
