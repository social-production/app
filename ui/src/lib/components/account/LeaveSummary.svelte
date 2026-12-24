<script lang="ts">
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/leave.css';

  /** What deactivating takes away and what stays on the network (ADR 0133, approved mockup):
   * said plainly, because on a P2P network public work can't be fully deleted. `hosted`: seen in
   * a browser, whose chats the seed holds until `graceDays` after leaving. An app can't know
   * whether the same person also uses the website, so there it says "if". */
  let { hosted = false, graceDays = 30 }: { hosted?: boolean; graceDays?: number } = $props();

  const gone = $derived([
    t('Your name, pictures, bio and area.'),
    t('Your public posts, threads and comments, from every page of the app.'),
    t('Your account, for good: nobody, you included, can sign in or post as you again.'),
    t('This device removes its copy of your account and your private chats.'),
    hosted
      ? t(
          'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.',
          { n: graceDays },
        )
      : t(
          'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.',
          { n: graceDays },
        ),
  ]);
  const stays = [
    t(
      'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.',
    ),
    t('Copies on other people’s devices. Nobody can call those back.'),
    t('Messages you sent stay with the people you sent them to.'),
    t(
      'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.',
    ),
  ];
</script>

<div class="leave-summary">
  <h4>{t('Gone')}</h4>
  <ul>
    {#each gone as line (line)}
      <li class="go"><i aria-hidden="true">×</i><span>{line}</span></li>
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
