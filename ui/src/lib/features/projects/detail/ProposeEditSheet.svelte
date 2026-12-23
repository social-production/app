<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '#lib/i18n/index.ts';
  import EditSheet from '#lib/components/overlay/EditSheet.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import { isPrivateSeed } from '#lib/domain/projects.ts';
  import { myClosedCommunities } from '#lib/services/closedCommunities.ts';
  import { publicTags } from '#lib/services/privateProposals.ts';

  import { page } from '$app/state';

  import WhereShared from './WhereShared.svelte';
  import type { SurfaceIconId } from '#lib/components/icons/surface.ts';
  import type { PlaceSearch } from '#lib/domain/places.ts';
  import type { Charter, CharterDraft } from '#lib/domain/projects.ts';

  import { ScopeArt } from '../scopes/scopeArt.svelte.ts';
  import ScopeSheetArt from '../scopes/ScopeSheetArt.svelte';

  /**
   * Propose edit with the space's cover and picture on top (Owner Notes Mockups §2, ADR 0117):
   * a new one is staged until the proposal is filed, and members vote on it with the rest.
   * Help requests, threads and posts have none, so they get the plain sheet.
   */
  interface Props {
    open: boolean;
    sheetTitle: string;
    submitLabel: string;
    appliesDirectly: boolean;
    charter: Charter;
    pending: boolean;
    message: string | undefined;
    places: PlaceSearch;
    onSubmit: (draft: CharterDraft) => void;
    onClose: () => void;
  }

  let { open, charter, onSubmit, onClose, ...rest }: Props = $props();

  const art = new ScopeArt();
  const takesArt = $derived(!['help-request', 'thread', 'post'].includes(charter.mode));
  const icon = $derived<SurfaceIconId>(charter.mode === 'event' ? 'event' : 'project');

  // Where it's shared (ADR 0126): channels and communities, private ones known on this device.
  let tags = $state<string[]>([]);
  let privateSlugs = $state(new Set<string>());
  let confirming = $state<CharterDraft | null>(null);
  const shares = $derived(!['channel', 'community', 'thread', 'post'].includes(charter.mode));
  const isPrivate = $derived(
    isPrivateSeed(page.params.id ?? '') && publicTags(charter.tags, privateSlugs).length === 0,
  );

  $effect(() => {
    if (!open) return;
    // Only as it opens: the page refreshes behind it, and that must not undo your changes.
    untrack(() => {
      art.clearStaged();
      void art.show(charter.picture, charter.cover);
      tags = [...charter.tags];
    });
    void myClosedCommunities()
      .then((all) => (privateSlugs = new Set(all.map((c) => c.slug))))
      .catch(() => undefined);
  });

  function submit(draft: CharterDraft): void {
    const full = {
      ...draft,
      picture: art.newPicture?.hash ?? null,
      cover: art.newCover?.hash ?? null,
      tags: shares ? tags : null,
    };
    // Going public is one way: say so before it goes to a vote.
    if (isPrivate && publicTags(tags, privateSlugs).length > 0) confirming = full;
    else onSubmit(full);
  }
</script>

<EditSheet
  {open}
  {charter}
  {onClose}
  onSubmit={submit}
  {...rest}
  art={takesArt ? artBlock : undefined}
  extra={shares ? whereBlock : undefined}
/>

<ConfirmDialog
  open={!!confirming}
  title={t('Make it public?')}
  body={t(
    "Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again.",
  )}
  confirmLabel={t('Propose going public')}
  onSettle={(yes) => {
    const draft = confirming;
    confirming = null;
    if (yes && draft) onSubmit(draft);
  }}
/>

{#snippet whereBlock()}
  <WhereShared {tags} {isPrivate} {privateSlugs} onChange={(next) => (tags = next)} />
{/snippet}

{#snippet artBlock()}
  <ScopeSheetArt kind="space" {icon} {art} canEdit />
{/snippet}
