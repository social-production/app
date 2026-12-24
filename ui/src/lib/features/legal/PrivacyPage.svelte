<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import { privacyIntro, privacyPolicy } from './privacy.ts';
  import LegalPage from './LegalPage.svelte';
</script>

<LegalPage title={t('Privacy policy')} intro={privacyIntro()} sections={privacyPolicy()} />
