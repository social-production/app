<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AnswerPair from '#lib/components/governance/AnswerPair.svelte';
  import StandingDot from '#lib/components/assets/StandingDot.svelte';
  import { markSide, supportShare } from '#lib/domain/holding.ts';
  import { explain } from '#lib/services/errors.ts';
  import { markPushRelay, pushRelays, type PushRelay } from '#lib/services/pushRelays.ts';
  import { onPull } from '#lib/stores/returns.ts';

  import '#lib/components/styles/ux/assets.css';

  /**
   * Network › Relays (ADR 0150, 0209): the always-on nodes that wake people whose app is closed, and
   * pass calls on when two phones can't reach each other. Everyone votes on them like holding
   * bodies, once for both jobs. A relay only ever forwards what it can't read or hear, but it sees
   * the internet addresses of the calls it passes on.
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
    return onPull(load);
  });

  /** What it does now, as it says itself; nothing for an approved one that hasn't said so lately. */
  function jobs({ standing, wakes, calls }: PushRelay): string {
    if (standing === 'pending') return t('Offers to do both jobs');
    if (standing === 'frozen') return '';
    if (wakes && calls) return t('Wakes phones, passes calls on');
    return calls ? t('Passes calls on') : wakes ? t('Wakes phones') : '';
  }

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
  <h2>{t('Relays')}</h2>
  <p class="section-intro">
    {t(
      'Always-on computers that wake your phone while the app is closed, and pass calls on when two phones can’t reach each other. They can’t read or hear any of it, but they see the internet addresses of calls they pass on. One vote covers both jobs.',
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
            {#if jobs(relay)}<span>{jobs(relay)}</span>{/if}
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
            <AnswerPair
              no={t('Oppose')}
              yes={t('Support')}
              mine={markSide(relay.myMark)}
              disabled={busy === relay.id}
              label={t('Your vote on {name}', { name: relay.name })}
              onAnswer={(yes) => void mark(relay, yes ? 'support' : 'oppose')}
            />
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
