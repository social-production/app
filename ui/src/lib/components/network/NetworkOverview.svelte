<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { alwaysOn, bytesLabel, serverAddress, type NetworkSummary } from '#lib/domain/network.ts';

  /**
   * The Network page's Network tab (ADR 0132; owner's mockup, 2026-12-02): how many always-on
   * computers keep the data up, the goal of 10, and running without the seed as a calm "later".
   */
  let { summary, names = {} }: { summary: NetworkSummary; names?: Record<string, string> } =
    $props();

  const on = $derived(alwaysOn(summary));
  const headline = $derived(
    on.total === 0
      ? t('No always-on computer heard this week')
      : on.desktops === 0
        ? t('Safe while the seed is on')
        : t('Kept up by {n} always-on computers', { n: on.total }),
  );
  const keeps = $derived(
    on.total === 0
      ? t('Network data')
      : on.total === 1
        ? t('1 always-on computer keeps everything')
        : t('{n} always-on computers keep everything', { n: on.total }),
  );
  const goalShare = $derived(Math.min(100, (on.total / on.goal) * 100));
  const later = $derived([
    {
      mark: `${on.total} / ${on.goal}`,
      done: on.total >= on.goal,
      title: t('Always-on computers, different people'),
      detail: t('the seed counts as one'),
    },
    {
      mark: `${summary.servers.length} / ${summary.readyServers}`,
      done: summary.servers.length >= summary.readyServers,
      title: t('Bootstrap and relay servers'),
      detail: t('help new devices find each other'),
    },
    {
      mark: String(summary.nodes.hosted),
      done: summary.nodes.hosted === 0,
      title: t('Browser accounts on the seed'),
      detail: t('they move once they get the app'),
    },
  ]);
</script>

<section class="net-card">
  <div class="net-hero">
    <span class="net-dot" class:warn={on.total === 0} aria-hidden="true"><i></i></span>
    <div>
      <h2>{headline}</h2>
      <p>{keeps} · {bytesLabel(summary.totalBytes)}</p>
    </div>
  </div>
  <div class="net-stats">
    <div><b>{on.seeds}</b><small>{t('seeds always on')}</small></div>
    <div><b>{on.desktops}</b><small>{t('desktops always on, keeping everything')}</small></div>
    <div><b>{on.sometimes}</b><small>{t('desktops on now and then')}</small></div>
    <div><b>{summary.nodes.hosted}</b><small>{t('browser accounts kept by the seed')}</small></div>
  </div>
</section>

<section class="net-card">
  <h2>{t('More always-on computers')}</h2>
  <p>
    {t(
      '“Always on” means it answered nearly every hour of the last 7 days. With {goal}, run by different people, the data stays up even when some go off.',
      { goal: on.goal },
    )}
  </p>
  <div class="net-meter" aria-hidden="true"><i style={`width: ${goalShare}%`}></i></div>
  <p><b>{t('{n} of {need}', { n: on.total, need: on.goal })}</b> {t('always-on computers')}</p>
</section>

<section class="net-card">
  <span class="net-calm">{t('Later · no rush')}</span>
  <h2>{t('Running without the seed')}</h2>
  <p>
    {t(
      'The seed will stay on for a long time. The app can already run without it; this shows how close the network is to not needing it.',
    )}
  </p>
  {#each later as row (row.title)}
    <div class="net-check">
      <i class:done={row.done} aria-hidden="true">{row.mark}</i>
      <div>{row.title}<small>{row.detail}</small></div>
    </div>
  {/each}
</section>

<section class="net-card">
  <h2>{t('Copies')}</h2>
  <p>
    {summary.sharding
      ? t(
          'Each computer that keeps everything now holds a slice, sized so every piece of data has 20+ copies. Private spaces and chats stay only on their members’ devices.',
        )
      : t(
          'For now every computer that keeps everything holds a whole copy. Once there are about {n}, each holds a slice instead. Private spaces and chats stay only on their members’ devices.',
          { n: summary.shardAt },
        )}
  </p>
</section>

<section class="net-card">
  <h2>{t('Servers people can reach')}</h2>
  {#each summary.servers as server (server.author)}
    <div class="net-row">
      <span class="net-address">{serverAddress(server.note)}</span>
      <em>{names[server.author] ?? t('a desktop')}</em>
    </div>
  {:else}
    <p>{t('Only the built-in servers so far. A desktop can run one from the Help tab.')}</p>
  {/each}
</section>
