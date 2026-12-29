<script lang="ts">
  import DirectionsSheet from '#lib/features/map/DirectionsSheet.svelte';

  let open = $state(false);
  const to = { latitude: -37.8183, longitude: 144.9671, label: 'Flinders Street Station' };
</script>

<div style="padding: 24px; display: grid; gap: 24px; justify-items: start">
  <button type="button" onclick={() => (open = true)}>Open directions</button>
  <a href="https://github.com/social-production" target="_blank" rel="noreferrer">Source link</a>
</div>
<DirectionsSheet {open} {to} onClose={() => (open = false)} />
