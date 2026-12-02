<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/leave.css';

  /** What deactivating takes away and what stays on the network (ADR 0133, approved mockup):
   * said plainly, because on a P2P network public work can't be fully deleted. */
  const gone = [
    'Your account is closed for good: nobody, you included, can sign in or post as you again.',
    'Your name shows as “deactivated” and you leave every space and chat.',
    'This device forgets your keys and your private chats.',
  ];
  const stays = [
    'Public posts, comments, votes and spaces you made, under your old name. Other people’s devices hold copies, and spaces depend on the votes.',
    'Messages you sent stay with the people you sent them to.',
  ];
</script>

<div class="leave-summary">
  <h4>{t('Gone')}</h4>
  <ul>
    {#each gone as line (line)}
      <li class="go"><i aria-hidden="true">×</i><span>{t(line)}</span></li>
    {/each}
  </ul>
  <h4>{t('Stays')}</h4>
  <ul>
    {#each stays as line (line)}
      <li><i aria-hidden="true">–</i><span>{t(line)}</span></li>
    {/each}
  </ul>
  <p>{t('Just taking a break? Sign out instead; your 24 words bring everything back.')}</p>
</div>
