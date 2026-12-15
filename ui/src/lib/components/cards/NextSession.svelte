<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { nextGoing, nextMore, nextTile, type NextActivity } from '#lib/domain/nextSession.ts';

  /**
   * A card's next planned activity as a date tile (feed card facts option C, owner
   * 2026-12-02): "THU 3", the session's name and time, who's going, and Join, which opens the
   * activity on its page to take a role.
   */
  import '#lib/components/styles/ux/nextsession.css';

  /** `target` overrides the link (a help request's own page has no activity list). */
  let { next, href, target }: { next: NextActivity; href: string; target?: string } = $props();
  const link = $derived(target ?? `${href}?activity=${encodeURIComponent(next.id)}`);

  const tile = $derived(nextTile(next));
  const going = $derived(nextGoing(next));
  const more = $derived(nextMore(next));
  // The time leads the second line so a long title can't push it out of view (owner, 9 Dec).
  const sub = $derived(
    [tile.soon ? `${tile.soon} ${tile.time}` : tile.time, going, more].filter(Boolean).join(' · '),
  );
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the card's resolved page -->
<a class="next-session" href={link}>
  <span class="next-tile" aria-hidden="true"><small>{tile.weekday}</small><b>{tile.day}</b></span>
  <span class="next-copy">
    <b>{next.title}</b>
    {#if sub}<small>{sub}</small>{/if}
  </span>
  <span class="next-join">{t('Join')}</span>
</a>
