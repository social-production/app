<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { availability, type AssetItem } from '#lib/domain/assets.ts';

  import ThingAbout from './ThingAbout.svelte';

  /** One commons item's details, over the list it was tapped in (owner, 23 Dec 2026: details
   * first, not straight to the project that keeps it): its photo and description, then who
   * manages it and who legally holds it, each opening its own page (approved drawing "Popups
   * made for a mouse", 24 Dec 2026). */
  interface Props {
    thing: AssetItem & { managerTitle?: string; holder?: string; frozen?: boolean };
    /** The project that keeps it. */
    manager: string;
    managerHref: string;
    holderHref: string;
    /** Finds a photo's address (`scopeImageUrl`). */
    photoUrl?: (hash: string) => Promise<string | null>;
    onClose: () => void;
  }
  let { thing, manager, managerHref, holderHref, photoUrl, onClose }: Props = $props();

  const free = $derived(availability(thing));
  /** It can be asked for, now or for later dates, unless it isn't usable or is changing hands. */
  const lendable = $derived(thing.status === 'held' && !thing.damageReports && !thing.frozen);

  /** BorrowHost hears it and opens the request over this page. Tell it first: once closed, the
   * page has forgotten which item this was. */
  function borrow(): void {
    window.dispatchEvent(new CustomEvent('sp:borrow', { detail: { thing, manager } }));
    onClose();
  }
</script>

{#snippet actions()}
  <div class="sheet-actions">
    <button class="sheet-submit" type="button" onclick={borrow}>{t('Borrow')}</button>
  </div>
{/snippet}

<OverlaySheet
  open
  title={thing.name}
  labelledById="thing-sheet-title"
  rootClass="setting-sheet thing-sheet"
  footer={lendable ? actions : undefined}
  {onClose}
>
  {#snippet headerActions()}
    <span class={`thing-tag ${free.tone}`}>{free.label}</span>
  {/snippet}
  <div class="thing-sheet-body">
    <ThingAbout {thing} {managerHref} {holderHref} {photoUrl} onLeave={onClose} />
  </div>
</OverlaySheet>
