<script lang="ts">
  import type { AssetRequestItem } from '#lib/domain/assets.ts';
  import { canVoteOn } from '#lib/domain/board.ts';
  import { networkAssets, type NetworkAsset } from '#lib/services/networkAssets.ts';
  import { namesOf } from '#lib/services/people.ts';

  import type { DetailState } from '../detail/detailState.svelte.ts';
  import AskedSheet from './AskedSheet.svelte';

  /** What one request asks for, read from the project that keeps it (the borrowing side has no
   * list of its own), with this page's vote on it. */
  interface Props {
    detail: DetailState;
    request: AssetRequestItem;
    onClose: () => void;
  }
  let { detail, request, onClose }: Props = $props();

  let thing = $state<NetworkAsset>();
  let asker = $state<string>();
  $effect(() => {
    networkAssets().then(
      ({ assets }) => (thing = assets.find((a) => a.id === request.asset)),
      () => undefined,
    );
    namesOf([request.custodian]).then(
      (names) => (asker = names[request.custodian]),
      () => undefined,
    );
  });
</script>

<AskedSheet
  {request}
  {thing}
  {asker}
  proposal={detail.openProposals.find((p) => p.id === request.id)}
  canVote={canVoteOn(detail.project) && detail.viewerVotes !== false}
  onVote={(p, choice) => detail.vote(p, choice)}
  {onClose}
/>
