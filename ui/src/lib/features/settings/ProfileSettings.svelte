<script lang="ts">
  import { cropPhoto } from '#lib/stores/photoCrop.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import PlaceSearchField from '#lib/components/settings/PlaceSearchField.svelte';
  import SettingRow from '#lib/components/settings/SettingRow.svelte';
  import { devicePositionMessage } from '#lib/domain/defaultLocation.ts';
  import type { PlaceValue } from '#lib/domain/places.ts';
  import { devicePlace, placeSearch } from '#lib/services/locations.ts';
  import { townOf } from '#lib/domain/homeCountry.ts';
  import { USERNAME_MAX, usernameProblem } from '#lib/domain/handle.ts';
  import { BIO_MAX, HOME_AREA_MAX, type Avatar } from '#lib/domain/people.ts';
  import { toAvatar } from '#lib/components/people/avatar.ts';
  import { explain } from '#lib/services/errors.ts';
  import { getPerson, saveProfile } from '#lib/services/people.ts';
  import { keepHomeCountry } from '#lib/stores/homeCountry.svelte.ts';
  import { viewer } from '#lib/stores/viewer.svelte.ts';

  import QrPanel from './qr/QrPanel.svelte';

  let { me }: { me: string } = $props();

  let name = $state('');
  const problem = $derived(usernameProblem(name));
  let bio = $state('');
  let homeArea = $state('');
  let avatar = $state<Avatar | null>(null);
  let status = $state<string>();
  let error = $state<string>();
  let saving = $state(false);
  let loaded = $state(false);
  let photoInput = $state<HTMLInputElement>();
  let removingPhoto = $state(false);
  let editing = $state<'name' | 'area' | 'bio' | null>(null);
  let qr = $state<'mine' | 'scan' | null>(null);
  // Home area comes from the place picker, as the Region place does (owner, 2026-11-24):
  // the suburb or town and its state, e.g. "Fitzroy, Victoria". Words that were only typed are
  // never saved: the sheet's button waits for a picked place.
  let pickedArea = $state<PlaceValue | null>(null);
  let areaMessage = $state('');
  const areaOf = (p: PlaceValue): string =>
    [p.displayLabel.split(',')[0]?.trim(), p.region ?? p.country]
      .filter(Boolean)
      .join(', ')
      .slice(0, HOME_AREA_MAX);
  function saveArea(p: PlaceValue): void {
    homeArea = areaOf(p);
    keepHomeCountry({ area: homeArea, country: p.country });
  }
  async function locateArea(): Promise<void> {
    areaMessage = '';
    const result = await devicePlace();
    if (result.ok)
      pickedArea = { ...result.place, displayLabel: townOf(result.place.displayLabel) };
    else areaMessage = devicePositionMessage(result.error);
  }

  $effect(() => {
    void getPerson(me).then((person) => {
      name = person.profile?.name ?? '';
      bio = person.profile?.bio ?? '';
      homeArea = person.profile?.home_area ?? '';
      avatar = person.profile?.avatar ?? null;
      loaded = true;
    });
  });

  async function pick(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const chosen = input.files?.[0];
    input.value = '';
    if (!chosen) return;
    // Placed in its round frame first (Owner Notes Mockups §3).
    const file = await cropPhoto(chosen, 'round');
    if (!file) return;
    error = undefined;
    try {
      avatar = await toAvatar(file);
      const note = t('Picture resized to 256×256 ({kb} KB).', {
        kb: Math.ceil(avatar.bytes.length / 1024),
      });
      status = note;
      await save();
      if (!error) status = `${note} ${t('Saved.')}`;
    } catch (e) {
      error = explain(e);
    }
  }

  async function save(): Promise<void> {
    saving = true;
    error = undefined;
    status = undefined;
    try {
      await saveProfile({ name: name.trim(), bio, home_area: homeArea.trim(), avatar });
      Object.assign(viewer, { name: name.trim(), avatar });
      status = t('Saved.');
    } catch (e) {
      error = explain(e);
    } finally {
      saving = false;
    }
  }
</script>

<section class="settings-section" id="settings-profile">
  {#if !loaded}
    <SkeletonRows count={3} kind="row" />
  {:else}
    <!-- As drawn: who you are on top, then one row per field; a row opens a small sheet. -->
    <div class="profile-head">
      <div class="avatar-wrap">
        <button
          class="avatar-picker"
          type="button"
          aria-label={t('Change profile photo')}
          onclick={() => photoInput?.click()}
        >
          <AvatarBadge size="md" {name} {avatar} />
        </button>
        {#if avatar}
          <button
            class="avatar-remove"
            type="button"
            aria-label={t('Remove photo')}
            onclick={() => (removingPhoto = true)}>×</button
          >
        {/if}
      </div>
      <input bind:this={photoInput} accept="image/*" class="sr-only" type="file" onchange={pick} />
      <div class="profile-head-copy">
        <strong>{name || t('Unnamed')}</strong>
        <span>
          {#if homeArea}{homeArea} ·{/if}
          <button class="text-link" type="button" onclick={() => photoInput?.click()}
            >{t('Change photo')}</button
          >
        </span>
      </div>
    </div>
    <h2>{t('Profile')}</h2>
    <div class="card stack flush">
      <SettingRow label={t('Username')} value={name} onOpen={() => (editing = 'name')} />
      <SettingRow
        label={t('Home area')}
        value={homeArea || t('Add')}
        onOpen={() => ((pickedArea = null), (editing = 'area'))}
      />
      <SettingRow
        label={t('About you')}
        value={bio ? `${bio.slice(0, 24)}${bio.length > 24 ? '…' : ''}` : t('Add')}
        onOpen={() => (editing = 'bio')}
      />
      <SettingRow label={t('My QR code')} value={t('Show')} onOpen={() => (qr = 'mine')} />
      <SettingRow label={t('Scan a QR code')} value="" onOpen={() => (qr = 'scan')} />
    </div>
    <!-- Reserved height: messages appear without pushing the page down. -->
    <p class:profile-image-error={!!error} class:bio-saved={!error} class="status-line">
      {error ?? status ?? ''}
    </p>
  {/if}
</section>

{#if qr}
  <QrPanel start={qr} {me} {name} {avatar} onClose={() => (qr = null)} />
{/if}

<OverlaySheet
  open={editing !== null}
  title={editing === 'name' ? t('Username') : editing === 'area' ? t('Home area') : t('About you')}
  labelledById="setting-profile-field"
  rootClass="setting-sheet"
  onClose={() => (editing = null)}
>
  <div class="setting-field">
    {#if editing === 'name'}
      <input
        bind:value={name}
        maxlength={USERNAME_MAX}
        aria-label={t('Username')}
        placeholder={t('Username')}
        autocomplete="name"
      />
      {#if problem}<p class="setting-hint">{problem}</p>{/if}
    {:else if editing === 'area'}
      <p class="setting-hint">
        {t(
          'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.',
        )}
      </p>
      <PlaceSearchField
        initial={homeArea}
        picked={pickedArea}
        onPick={(p) => (pickedArea = p)}
        onLocate={() => void locateArea()}
        search={placeSearch.search}
        failure={placeSearch.failure}
      />
      {#if areaMessage}<p class="setting-hint">{areaMessage}</p>{/if}
    {:else if editing === 'bio'}
      <textarea
        bind:value={bio}
        maxlength={BIO_MAX}
        rows="5"
        aria-label={t('About you')}
        placeholder={t('About you')}></textarea>
      <span class="bio-counter">{bio.length}/{BIO_MAX}</span>
    {/if}
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button
        class="sheet-submit"
        disabled={saving || !!problem || (editing === 'area' && !pickedArea)}
        type="button"
        onclick={() => {
          if (editing === 'area' && pickedArea) saveArea(pickedArea);
          void save().then(() => (editing = null));
        }}
      >
        {saving
          ? t('Saving…')
          : editing !== 'area'
            ? t('Save profile')
            : pickedArea
              ? t('Use {place}', { place: pickedArea.displayLabel.split(',')[0] ?? '' })
              : t('Pick a place')}
      </button>
    </div>
  {/snippet}
</OverlaySheet>

<ConfirmDialog
  open={removingPhoto}
  title={t('Remove your photo?')}
  body={t('Your profile shows your first letter instead. You can add a photo again any time.')}
  confirmLabel={t('Remove')}
  danger
  onSettle={(ok) => {
    removingPhoto = false;
    if (!ok) return;
    avatar = null;
    void save();
  }}
/>

<style>
  .status-line {
    min-height: 1.5em;
  }
</style>
