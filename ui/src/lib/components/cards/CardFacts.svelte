<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { placeOnMap } from '#lib/components/map/placeOnMap.ts';
  import { implementedLabel } from '#lib/domain/eventSchedule.ts';
  import { shortPlace } from '#lib/domain/shortPlace.ts';

  /**
   * A feed card's when and where (owner, 2026-11-15): the date on its own line, then the
   * place on a separate soft row that opens the app's map on it. "Online" is not a place.
   * The place is shortened to its name and suburb (owner, 2026-11-17).
   */
  let {
    when = '',
    whenHref = '',
    place = '',
    target,
  }: {
    when?: string;
    /** Opens My calendar on that day with this outlined (ADR 0155). */
    whenHref?: string;
    place?: string | null;
    /** The card's own page: the map opens with its pin selected. */
    target?: string;
  } = $props();
  const map = placeOnMap();

  const where = $derived(implementedLabel(place));
  const mappable = $derived(!!where && where.toLowerCase() !== 'online');
  // The card shows a short place; the full address stays in the link and its title.
  const short = $derived(shortPlace(where));

  function show(e: MouseEvent): void {
    if (!map || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    map.show(where, target);
  }
</script>

{#if when || where}
  <div class="card-facts">
    {#if when && whenHref}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a built /calendar address -->
      <a class="card-when date-to-calendar" href={whenHref} title={t('Show in my calendar')}>
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9h16M8 3v4M16 3v4" /></svg
        >
        {when}
      </a>
    {:else if when}
      <p class="card-when">
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9h16M8 3v4M16 3v4" /></svg
        >
        {when}
      </p>
    {/if}
    {#if mappable}
      <a
        class="card-place"
        href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(where)}`}
        rel="noopener noreferrer"
        title={`${where} · ${t('Show on the map')}`}
        onclick={show}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><path d="M12 21s6.5-5.1 6.5-10a6.5 6.5 0 1 0-13 0c0 4.9 6.5 10 6.5 10Z" /><circle
            cx="12"
            cy="11"
            r="2.3"
          /></svg
        >
        <span>{short}</span>
        <svg class="card-place-go" aria-hidden="true" viewBox="0 0 24 24"
          ><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" /></svg
        >
      </a>
    {:else if where}
      <p class="card-when">{where}</p>
    {/if}
  </div>
{/if}
