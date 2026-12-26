<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import { childSafety } from './childSafety.ts';
  import LegalPage from './LegalPage.svelte';
</script>

<LegalPage title={t('Child safety rules')} sections={childSafety()} />
