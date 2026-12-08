<script lang="ts">
  import GroupsIcon from './GroupsIcon.svelte';
  import type { SurfaceIconId } from './surface.ts';

  interface Props {
    icon: SurfaceIconId;
    size?: 'sm' | 'md';
    className?: string;
  }

  let { icon, size = 'md', className = '' }: Props = $props();

  const dimension = $derived(size === 'sm' ? '16px' : '18px');
</script>

{#if icon === 'community'}
  <GroupsIcon className={`surface-icon ${size === 'sm' ? 'sm' : ''} ${className}`.trim()} />
{:else}
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    class={`surface-icon ${className}`.trim()}
    style={`width: ${dimension}; height: ${dimension};`}
  >
    {#if icon === 'post' || icon === 'bubble'}
      <path
        d="M6 5.5h12a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 16.5H10l-4 3v-3H6A1.5 1.5 0 0 1 4.5 12V7A1.5 1.5 0 0 1 6 5.5Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else if icon === 'cube'}
      <!-- Feed Headers mockup: a project's cube in a feed row. -->
      <path
        d="M12 3.5l7.5 4v9L12 20.5l-7.5-4v-9zM4.500 7.5L12 11.5l7.5-4M12 11.5v9"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else if icon === 'bulb'}
      <!-- Feed Headers mockup: a proposal's lightbulb in a feed row. -->
      <path
        d="M9 17h6M10 20.5h4M8 14a6 6 0 1 1 8 0c-.7.7-1 1.5-1 3H9c0-1.5-.3-2.3-1-3z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    {:else if icon === 'thread'}
      <path
        d="M5 6h14M5 12h10M5 18h12"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        fill="none"
      />
    {:else if icon === 'help-request'}
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" />
      <path
        d="M9.5 9.2a2.7 2.7 0 1 1 4.8 1.6c-.8.5-1.3 1.1-1.3 2.2M12 17.2h.01"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        fill="none"
      />
    {:else if icon === 'proposal'}
      <!-- Creating Through Plans mockup: a proposal's star. -->
      <path
        d="M12 3.5 14 9l5.5.3-4.3 3.5 1.5 5.4L12 15l-4.7 3.2 1.5-5.4L4.5 9.3 10 9Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else if icon === 'project'}
      <path
        d="M5 8.5 12 4l7 4.5V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8.5Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <path
        d="M9.5 19v-6h5v6"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else if icon === 'event'}
      <rect
        x="4"
        y="5"
        width="16"
        height="15"
        rx="2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      />
      <path
        d="M4 9h16M8 3v4M16 3v4"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        fill="none"
      />
    {:else if icon === 'channel'}
      <path
        d="M8 7.5h8M8 12h8M8 16.5h5"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        fill="none"
      />
      <path
        d="M6.5 5.5h11A2.5 2.5 0 0 1 20 8v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V8a2.5 2.5 0 0 1 2.5-2.5Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      />
    {:else if icon === 'assets'}
      <path
        d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16zM3.5 8 12 12.5 20.5 8M12 12.5v8"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else if icon === 'platform'}
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" />
      <path
        d="M4.5 12h15M12 3.5a14.5 14.5 0 0 1 0 17M12 3.5a14.5 14.5 0 0 0 0 17"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    {:else if icon === 'user'}
      <circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8" />
      <path
        d="M6.2 18.5c1.2-2.4 3.2-3.5 5.8-3.5s4.6 1.1 5.8 3.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    {:else if icon === 'shield'}
      <path
        d="M12 4.5 6.5 7v5.2c0 3.1 2.3 5.9 5.5 7.3 3.2-1.4 5.5-4.2 5.5-7.3V7L12 4.5Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else}
      <path
        d="M8 7.5h8M8 12h8M8 16.5h5"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        fill="none"
      />
      <path
        d="M6.5 5.5h11A2.5 2.5 0 0 1 20 8v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V8a2.5 2.5 0 0 1 2.5-2.5Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
      />
    {/if}
  </svg>
{/if}

<style>
  :global(.surface-icon) {
    flex: 0 0 auto;
    color: var(--text-soft);
  }

  :global(.groups-icon.surface-icon) {
    width: 18px;
    height: 18px;
  }

  :global(.groups-icon.surface-icon.sm) {
    width: 16px;
    height: 16px;
  }
</style>
