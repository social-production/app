<script lang="ts">
  import { cropPhoto, type CropShape } from '#lib/stores/photoCrop.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import type { Snippet } from 'svelte';

  import PeopleSheet from '#lib/components/overlay/PeopleSheet.svelte';
  import ProfileHero from '#lib/components/people/ProfileHero.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import { acceptedCount, shownRows } from '#lib/domain/follows.ts';
  import { profileHidden } from '#lib/domain/privacy.ts';
  import { VOUCHES_FOR_FULL, type Person, type Standing } from '#lib/domain/people.ts';
  import { explain } from '#lib/services/errors.ts';
  import {
    claimFullStanding,
    getPerson,
    getProfileOnly,
    pairingOf,
    vouchFor,
  } from '#lib/services/people.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import ProfileBlockSheet from './ProfileBlockSheet.svelte';
  import { ProfileBlock } from './blockState.svelte.ts';
  import BotReviewCard from './BotReviewCard.svelte';
  import EditProfileSheet from './EditProfileSheet.svelte';
  import FollowButton from './FollowButton.svelte';
  import FollowRequests from './FollowRequests.svelte';
  import { ProfileFollows } from './followState.svelte.ts';
  import MessageButton from './MessageButton.svelte';
  import ProfileMenu from './ProfileMenu.svelte';
  import { ProfileEditor } from './profileEdit.svelte.ts';
  import TrustSheets from './TrustSheets.svelte';
  import { ProfileTrust } from './trustState.svelte.ts';

  import '#lib/components/styles/profile.css';

  /** web's profile page (hero, Message, Vouch); `children` is the person's feed under it. */
  let { agent, children }: { agent: string; children?: Snippet | undefined } = $props();

  let person = $state<Person>();
  const PENDING: Standing = { level: 'Full', founder: false, vouchers: [], deactivated: false };
  let me = $state<Person>();
  let devices = $state(1);
  let busy = $state(false);
  let error = $state<string>();

  const myAgent = $derived(
    connection.current.status === 'connected' ? connection.current.agent : '',
  );
  const own = $derived(agent === myAgent);
  const canClaim = $derived(
    own && person?.standing.level === 'New' && person.standing.vouchers.length >= VOUCHES_FOR_FULL,
  );

  const follows = $derived(new ProfileFollows(agent, own));
  const hidden = $derived(!!follows.view && profileHidden(follows.view, agent, myAgent || null)); // ADR 0112
  const editor = $derived(new ProfileEditor(agent, load));
  const trust = $derived(new ProfileTrust(agent, load));
  const block = $derived(new ProfileBlock(agent));
  const viewerPaused = $derived(me?.standing.level === 'Paused'); // bots can't message or vouch
  const viewerFull = $derived(me?.standing.level === 'Full');
  const sheetPeople = $derived.by(() => {
    const view = follows.view;
    if (!view || !follows.list) return [];
    const rows = shownRows(follows.list === 'followers' ? view.followers : view.following, own);
    return rows.flatMap((r) => follows.people[r.agent] ?? []);
  });

  async function load(): Promise<void> {
    // Name and picture first: standing reads can take a minute on a slow network (2026-12-10).
    void getProfileOnly(agent)
      .then((profile) => {
        if (!person && profile) person = { agent, profile, standing: PENDING };
      })
      .catch(() => undefined);
    try {
      const [p, pairing, mine] = await Promise.all([
        getPerson(agent),
        // Guests can't read devices (holo/guest.ts allowlist); the hero then shows one.
        pairingOf(agent).catch(() => ({ primary: null, devices: [] })),
        myAgent ? getPerson(myAgent) : Promise.resolve(undefined),
      ]);
      person = p;
      me = mine;
      devices = 1 + pairing.devices.length;
      await trust.load(p);
    } catch (e) {
      error = explain(e);
    }
  }

  async function run(action: () => Promise<unknown>): Promise<void> {
    busy = true;
    error = undefined;
    try {
      await action();
      await load();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }

  $effect(() => {
    void agent;
    void load();
  });
  $effect(() => {
    void follows.load();
  });
  $effect(() => {
    void editor.loadCover();
  });

  /** A chosen photo is placed in its frame first (Owner Notes Mockups §3). */
  async function placed(
    file: File,
    shape: CropShape,
    save: (file: File) => Promise<void>,
  ): Promise<void> {
    const ready = await cropPhoto(file, shape);
    if (ready) await save(ready);
  }
</script>

<div class="profile-page">
  <section class="page">
    {#if person}
      {@const shown = person}
      <ProfileHero
        person={shown}
        {devices}
        cover={editor.cover}
        onCoverFile={own
          ? (file) => void placed(file, 'wide', (f) => editor.pickCover(f))
          : undefined}
        onPhotoFile={own
          ? (file) => void placed(file, 'round', (f) => editor.pickPhoto(shown, f))
          : undefined}
      >
        {#snippet counts()}
          {@const view = follows.view}
          {#if view}
            {@const followers = acceptedCount(view.followers)}
            <button
              class:active={follows.list === 'followers'}
              type="button"
              onclick={() => {
                follows.list = follows.list === 'followers' ? null : 'followers';
                trust.open = false;
              }}
            >
              <strong>{followers}</strong>
              {followers === 1 ? 'follower' : 'followers'}
            </button>
            <button
              class:active={follows.list === 'following'}
              type="button"
              onclick={() => {
                follows.list = follows.list === 'following' ? null : 'following';
                trust.open = false;
              }}
            >
              <strong>{acceptedCount(view.following)}</strong>
              {t('following')}
            </button>
          {/if}
        {/snippet}
        {#snippet actions()}
          <!-- As on web, guests see no actions on someone's profile. -->
          {#if !own && me}
            <div class="action-row">
              <FollowButton
                name={shown.profile?.name ?? t('them')}
                status={follows.view?.myStatus ?? null}
                busy={follows.busy || !follows.view}
                onToggle={() => void follows.toggle()}
              />
              {#if !viewerPaused}
                <MessageButton
                  person={{ agent: shown.agent, name: shown.profile?.name ?? 'Unnamed' }}
                />
              {/if}
            </div>
          {/if}
        {/snippet}
        {#snippet aside()}
          <!-- Edit profile opens over the profile, beside the photo (Profiles mockups §2); the ⋮
               holds Share, standing, Vouch and Mark as bot (owner, 2026-11-24). -->
          {#if own}
            <button class="edit-profile" type="button" onclick={() => (editor.open = true)}
              >{t('Edit profile')}</button
            >
          {/if}
          <ProfileMenu
            person={shown}
            viewer={me}
            {own}
            marked={!!me && trust.markedBy(me.agent)}
            canMark={viewerFull && !trust.review?.myCooldownUntil}
            busy={busy || trust.stancePending || !trust.review}
            onStanding={() => {
              trust.open = true;
              follows.list = null;
            }}
            onVouch={() => run(() => vouchFor(agent))}
            onMark={() => me && trust.toggleMark(me.agent)}
            blocked={block.blocked}
            onBlock={() => block.choose()}
          />
        {/snippet}
      </ProfileHero>
      {#if own}<EditProfileSheet {editor} person={shown} />{/if}
      {#if !own}<ProfileBlockSheet {block} name={shown.profile?.name || t('them')} />{/if}
      {#if editor.error && !editor.open}
        <p class="warning-card" role="alert">{editor.error}</p>
      {/if}
      {#if follows.error}<p class="warning-card" role="alert">{follows.error}</p>{/if}
      {#if trust.stanceMessage}<p class="warning-card" role="alert">{trust.stanceMessage}</p>{/if}
      {#if trust.review && trust.review.status !== 'none'}
        <BotReviewCard
          review={trust.review}
          {own}
          canVote={!own && !viewerPaused}
          pending={trust.reviewPending}
          message={trust.reviewMessage}
          onVote={(vote) => void trust.vote(vote)}
          onReReview={() => void trust.reReview()}
        />
      {/if}
      {#if own}
        <FollowRequests
          requests={follows.requests}
          people={follows.people}
          pending={follows.deciding}
          onDecide={(who, accept) => void follows.decide(who, accept)}
        />
      {/if}
      <PeopleSheet
        open={follows.list !== null}
        title={follows.list === 'followers' ? t('Followers') : t('Following')}
        emptyCopy={follows.list === 'followers'
          ? t('No followers yet.')
          : t('Not following anyone yet.')}
        people={sheetPeople}
        onClose={() => (follows.list = null)}
      />
      <TrustSheets {trust} person={shown} />

      {#if own && canClaim}
        <section class="empty-card own-card">
          {#if canClaim}
            <div class="button-row">
              <button
                class="button-primary"
                type="button"
                disabled={busy}
                onclick={() => run(claimFullStanding)}
              >
                {t('Become a full member')}
              </button>
            </div>
          {/if}
        </section>
      {/if}
    {:else if !error}
      <SkeletonRows count={2} />
    {/if}
    {#if error}<p class="warning-card">{error}</p>{/if}
    {#if hidden}
      <EmptyState
        icon="shield"
        title={`${person?.profile?.name || 'This person'} shares their activity with followers`}
        text={t('Follow them to see their projects, threads, events and posts here.')}
      />
    {/if}
    <!-- The feed loads meanwhile but shows once we know it isn't for followers only, so it
         can't appear and then vanish (owner, 2026-12-17). -->
    <div class="profile-feed-slot" hidden={hidden || !(follows.view || follows.error)}>
      {@render children?.()}
    </div>
  </section>
</div>

<style>
  .profile-feed-slot {
    display: contents;
  }

  .profile-feed-slot[hidden] {
    display: none;
  }

  .own-card {
    display: grid;
    gap: 10px;
  }
</style>
