<script lang="ts">
  /** One picture per kind of commons item, so a list is quick to scan (drawing "Links and
   * commons, tidied", owner 23 Dec 2026). */
  let { category }: { category: string } = $props();

  const PATHS: Record<string, string> = {
    tools: 'M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.5-.5-.5-2.5Z',
    materials: 'M5 19c0-9 5-14 15-14 0 10-5 15-13 14M5 20c3-6 6-8 9-9',
    equipment: 'M5 8h14v9H5ZM8 17v3M16 17v3M9 8V5h6v3M9 12.5h6',
    space: 'M4 11l8-7 8 7v9H4ZM10 20v-6h4v6',
    vehicle:
      'M3 7h11v9H3ZM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    other: 'M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8',
  };
</script>

<span class="thing-icon" aria-hidden="true"
  ><svg viewBox="0 0 24 24"><path d={PATHS[category] ?? PATHS.other} /></svg></span
>
