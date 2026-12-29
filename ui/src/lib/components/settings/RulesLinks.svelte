<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';

  import '#lib/components/styles/ux/safetypages.css';

  /** The three texts everyone can read, at the end of Settings and of About. */
  const links = [
    { label: t('Privacy policy'), href: resolve('/privacy') },
    { label: t('Child safety rules'), href: resolve('/child-safety') },
    { label: t('Community agreement'), href: resolve('/agreement') },
  ];
</script>

<div class="card stack flush rules-links">
  {#each links as link (link.href)}
    <a class="set-row" href={link.href}>
      <span class="set-row-label">{t(link.label)}</span>
      <svg class="flip" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
        <path
          d="M9.5 6.5 15 12l-5.5 5.5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </a>
  {/each}
</div>
