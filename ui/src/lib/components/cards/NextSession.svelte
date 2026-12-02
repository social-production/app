<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { nextGoing, nextMore, nextTile, type NextActivity } from '#lib/domain/nextSession.ts';

  /**
   * A card's next planned activity as a date tile (feed card facts option C, owner
   * 2026-12-02): "THU 3", the session's name and time, who's going, and Join, which opens the
   * activity on its page to take a role.
   */
  import '#lib/components/styles/ux/nextsession.css';

  let { next, href }: { next: NextActivity; href: string } = $props();

  const tile = $derived(nextTile(next));
  const going = $derived(nextGoing(next));
  const more = $derived(nextMore(next));
  const sub = $derived([tile.soon, going, more].filter(Boolean).join(' · '));
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the card's resolved page -->
<a class="next-session" href={`${href}?activity=${encodeURIComponent(next.id)}`}>
  <span class="next-tile" aria-hidden="true"><small>{tile.weekday}</small><b>{tile.day}</b></span>
  <span class="next-copy">
    <b>{next.title} · {tile.time}</b>
    {#if sub}<small>{sub}</small>{/if}
  </span>
  <span class="next-join">{t('Join')}</span>
</a>
