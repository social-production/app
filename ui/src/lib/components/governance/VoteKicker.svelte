<script lang="ts">
  /** The vote sheet's top line (owner, 2026-11-18): the kind in green, then who and when. Each dot
   * stays with the part before it, so a line that wraps never starts with one. */
  let {
    label,
    meta = '',
    status = null,
  }: { label: string; meta?: string; status?: string | null } = $props();
</script>

<p class="vote-kicker">
  <span><b>{label}</b>{status || meta ? ' ·' : ''}</span>
  {#if status}<span class="vote-kicker-status">{status}{meta ? ' ·' : ''}</span>{/if}
  {#if meta}<span>{meta}</span>{/if}
</p>
