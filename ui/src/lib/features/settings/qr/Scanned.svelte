<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import type { FollowStatus } from '#lib/domain/follows.ts';
  import type { Person } from '#lib/domain/people.ts';
  import { t } from '#lib/i18n/index.ts';
  import { explain } from '#lib/services/errors.ts';
  import { follow, followView } from '#lib/services/follows.ts';
  import { getPerson } from '#lib/services/people.ts';

  /** A scanned profile (Profile QR mockup board 4): who it is, Follow and Open profile. */
  interface Props {
    agent: string;
    me: string;
    onOpen: () => void;
    onAgain: () => void;
  }
  let { agent, me, onOpen, onAgain }: Props = $props();

  let person = $state<Person | null>(null);
  let status = $state<FollowStatus | null>(null);
  let counts = $state<[number, number] | null>(null);
  let missing = $state(false);
  let error = $state('');
  let busy = $state(false);

  $effect(() => {
    void getPerson(agent).then(
      (p) => (person = p),
      () => (missing = true),
    );
    void followView(agent).then(
      (v) => {
        status = v.myStatus;
        counts = [v.followers.length, v.following.length];
      },
      () => {},
    );
  });

  const name = $derived(person?.profile?.name || t('Unnamed'));

  async function doFollow(): Promise<void> {
    busy = true;
    error = '';
    try {
      status = await follow(agent);
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<section class="qr-found" aria-live="polite" aria-label={t('Scanned')}>
  <span class="qr-found-grab" aria-hidden="true"></span>
  <span class="qr-found-kicker">{t('Scanned')}</span>
  {#if missing}
    <p class="qr-found-note">{t('This profile could not be found.')}</p>
  {:else if !person}
    <Loading />
  {:else}
    <div class="qr-found-who">
      <AvatarBadge size="md" {name} avatar={person.profile?.avatar ?? null} />
      <span>
        <strong>{name}</strong>
        {#if person.profile?.home_area}<small>{person.profile.home_area}</small>{/if}
      </span>
    </div>
    {#if counts}
      <p class="qr-found-stats">
        {t('{n} followers', { n: counts[0] })} · {t('{n} following', { n: counts[1] })}
      </p>
    {/if}
    {#if error}<p class="qr-found-note" role="alert">{error}</p>{/if}
    <div class="qr-found-acts">
      {#if agent === me}
        <span class="qr-found-self">{t("That's you")}</span>
      {:else}
        <button type="button" disabled={busy || status !== null} onclick={() => void doFollow()}>
          {status === 'accepted'
            ? t('Following')
            : status === 'pending'
              ? t('Requested')
              : t('Follow')}
        </button>
      {/if}
      <button class="primary" type="button" onclick={onOpen}>{t('Open profile')}</button>
    </div>
  {/if}
  <button class="qr-found-again" type="button" onclick={onAgain}>{t('Scan another')}</button>
</section>
