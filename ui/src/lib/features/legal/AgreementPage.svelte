<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import CommunityAgreement from '#lib/components/account/CommunityAgreement.svelte';

  import LegalPage from './LegalPage.svelte';
</script>

<LegalPage title={t('Community agreement')} sections={[]}><CommunityAgreement /></LegalPage>
