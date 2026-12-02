<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    bytesLabel,
    copiesHealthy,
    nodesOnline,
    serverAddress,
    type NetworkSummary,
  } from '#lib/domain/network.ts';

  /**
   * The Network page's Network tab (mockup B, owner 2026-12-02; ADR 0132): how the network is
   * doing, whether it shards yet, whether it could run without the seed, and the servers.
   */
  let { summary, names = {} }: { summary: NetworkSummary; names?: Record<string, string> } =
    $props();

  const n = $derived(summary.nodes);
  const online = $derived(nodesOnline(n));
  const healthy = $derived(copiesHealthy(summary));
  const headline = $derived(
    !healthy
      ? t('Few copies · more desktops keeping everything would help')
      : summary.sharding
        ? t('Healthy · each full node holds a slice')
        : t('Healthy · every full node keeps everything'),
  );
  const kinds = $derived([
    { key: 'everything', label: t('Desktops keeping everything'), count: n.everything },
    { key: 'slice', label: t('Desktops sharing a slice'), count: n.slice },
    { key: 'light', label: t('Light desktops'), count: n.light },
    { key: 'phones', label: t('Phones'), count: n.phones },
    { key: 'seeds', label: t('Seed and community nodes'), count: n.seeds },
    { key: 'hosted', label: t('Browser accounts on a seed'), count: n.hosted },
  ]);
  const barTotal = $derived(
    Math.max(
      1,
      kinds.reduce((sum, k) => sum + k.count, 0),
    ),
  );
  const shardShare = $derived(Math.min(100, (summary.fullNodes / summary.shardAt) * 100));
  const checks = $derived([
    {
      done: summary.desktopsOnline >= summary.readyDesktops,
      mark: String(summary.desktopsOnline),
      title: t('Desktops online'),
      detail: t('{n} of {need} heard from in the last day', {
        n: summary.desktopsOnline,
        need: summary.readyDesktops,
      }),
    },
    {
      done: summary.servers.length >= summary.readyServers,
      mark: String(summary.servers.length),
      title: t('Bootstrap and relay servers by different people'),
      detail: t('{n} of {need}', { n: summary.servers.length, need: summary.readyServers }),
    },
    {
      done: n.hosted === 0,
      mark: String(n.hosted),
      title: t('Browser accounts still hosted on a seed'),
      detail: t('Their keys and chats live on the seed until they move to the app'),
    },
  ]);
</script>

<section class="net-card">
  <div class="net-hero">
    <span class="net-dot" class:warn={!healthy} aria-hidden="true"><i></i></span>
    <div>
      <h2>{headline}</h2>
      <p>
        {summary.versions.length ? t('Versions {list}', { list: summary.versions.join(', ') }) : ''}
      </p>
    </div>
  </div>
  <div class="net-stats">
    <div><b>{online}</b><small>{t('nodes online now')}</small></div>
    <div><b>{bytesLabel(summary.totalBytes)}</b><small>{t('total data')}</small></div>
    <div>
      <b>{summary.sharding ? '20+' : summary.fewestCopies}</b><small
        >{t('copies of each space (fewest)')}</small
      >
    </div>
    <div><b>{summary.servers.length}</b><small>{t('bootstrap and relay servers')}</small></div>
  </div>
  <div class="net-bar" aria-hidden="true">
    {#each kinds as kind (kind.key)}
      {#if kind.count}<i class={`k-${kind.key}`} style={`width: ${(kind.count / barTotal) * 100}%`}
        ></i>{/if}
    {/each}
  </div>
  <ul class="net-kinds">
    {#each kinds as kind (kind.key)}
      <li>
        <span class={`sw k-${kind.key}`} aria-hidden="true"></span><span>{kind.label}</span><em
          >{kind.count}</em
        >
      </li>
    {/each}
  </ul>
</section>

<section class="net-card">
  <h2>{t('Sharding')}</h2>
  <p>
    {t(
      'While the network is small, every full node keeps a whole copy. Once about {n} desktops stay online, each holds a slice instead, sized so every piece of data has 20+ copies.',
      { n: summary.shardAt },
    )}
  </p>
  <div class="net-meter" aria-hidden="true"><i style={`width: ${shardShare}%`}></i></div>
  <p>
    <b>{t('{n} of {need}', { n: summary.fullNodes, need: summary.shardAt })}</b>
    {t('full nodes')} · {summary.sharding ? t('sharding') : t('not sharding yet')}
  </p>
  <div class="net-row">
    <span>{t('Copies of each public space')}</span>
    <em class:ok={healthy} class:warn={!healthy}>
      {summary.sharding ? '20+' : summary.fewestCopies} · {healthy
        ? t('healthy (3+)')
        : t('too few')}
    </em>
  </div>
  <div class="net-row">
    <span>{t('Private spaces and chats')}</span>
    <em>{t('only on their members’ devices')}</em>
  </div>
</section>

<section class="net-card">
  <h2>{t('Ready to run without the seed?')}</h2>
  {#each checks as check (check.title)}
    <div class="net-check">
      <i class:done={check.done} aria-hidden="true">{check.done ? '✓' : check.mark}</i>
      <div>{check.title}<small>{check.detail}</small></div>
    </div>
  {/each}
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
