<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { USERNAME_MAX, usernameProblem } from '#lib/domain/handle.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { devicePositionMessage } from '#lib/domain/defaultLocation.ts';
  import { BIO_MAX, HOME_AREA_MAX, type Person } from '#lib/domain/people.ts';
  import { townOf } from '#lib/domain/homeCountry.ts';
  import { devicePlace } from '#lib/services/locations.ts';
  import { keepHomeCountry } from '#lib/stores/homeCountry.svelte.ts';
  import { cropPhoto } from '#lib/stores/photoCrop.svelte.ts';

  import type { ProfileEditor } from './profileEdit.svelte.ts';

  /**
   * Edit profile, opened over your profile (Profiles and Comments mockups §2): the cover and the
   * photo with their camera buttons, then name, about and area. Settings keeps the same fields.
   */
  let { editor, person }: { editor: ProfileEditor; person: Person } = $props();

  let name = $state('');
  let bio = $state('');
  let area = $state('');
  let locating = $state(false);
  let removingCover = $state(false);
  let areaNote = $state('');

  /** The Area field's locate button (Profiles mockups §2): this device's place, once. */
  async function locate(): Promise<void> {
    locating = true;
    areaNote = '';
    const result = await devicePlace();
    locating = false;
    if (!result.ok) {
      areaNote = devicePositionMessage(result.error);
      return;
    }
    area = townOf(result.place.displayLabel);
    keepHomeCountry({ area, country: result.place.country });
  }
  let coverInput = $state<HTMLInputElement>();
  let photoInput = $state<HTMLInputElement>();
  const problem = $derived(usernameProblem(name));

  $effect(() => {
    if (!editor.open) return;
    name = person.profile?.name ?? '';
    bio = person.profile?.bio ?? '';
    area = person.profile?.home_area ?? '';
  });

  /** The chosen file, framed in the crop screen first; undefined when none or cancelled. */
  async function picked(event: Event, shape: 'round' | 'wide'): Promise<File | undefined> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    return file ? ((await cropPhoto(file, shape)) ?? undefined) : undefined;
  }

  async function save(): Promise<void> {
    const done = await editor.run(() =>
      editor.save(person, { name: name.trim(), bio, home_area: area.trim() }),
    );
    if (done) editor.open = false;
  }
</script>

<OverlaySheet
  open={editor.open}
  title={t('Edit profile')}
  labelledById="edit-profile-title"
  rootClass="edit-profile-sheet"
  onClose={() => (editor.open = false)}
>
  <div class="edit-profile">
    <div class="edit-cover" style:background-image={editor.cover ? `url(${editor.cover})` : null}>
      <button class="edit-cam wide" type="button" onclick={() => coverInput?.click()}>
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path
            d="m21 16-5-5-8 8"
          /></svg
        >{editor.cover ? t('Change cover') : t('Add a cover')}</button
      >
      {#if editor.cover}
        <button class="edit-cover-remove" type="button" onclick={() => (removingCover = true)}
          >{t('Remove')}</button
        >
      {/if}
    </div>
    <button
      class="edit-avatar"
      type="button"
      aria-label={t('Change profile photo')}
      onclick={() => photoInput?.click()}
    >
      <AvatarBadge
        size="md"
        name={person.profile?.name ?? ''}
        avatar={person.profile?.avatar ?? null}
      />
      <span class="hero-cam" aria-hidden="true"
        ><svg viewBox="0 0 24 24"
          ><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /></svg
        ></span
      >
    </button>
    <input
      bind:this={coverInput}
      hidden
      type="file"
      accept="image/*"
      aria-label={t('Cover photo')}
      onchange={async (e) => {
        const file = await picked(e, 'wide');
        if (file) void editor.pickCover(file);
      }}
    />
    <input
      bind:this={photoInput}
      hidden
      type="file"
      accept="image/*"
      aria-label={t('Profile photo')}
      onchange={async (e) => {
        const file = await picked(e, 'round');
        if (file) void editor.pickPhoto(person, file);
      }}
    />
    <label class="edit-field">
      <span>{t('Name')}</span>
      <input bind:value={name} maxlength={USERNAME_MAX} autocomplete="name" />
    </label>
    {#if problem}<p class="edit-hint">{problem}</p>{/if}
    <label class="edit-field">
      <span>{t('About you')}</span>
      <textarea bind:value={bio} maxlength={BIO_MAX} rows="3"></textarea>
    </label>
    <label class="edit-field">
      <span>{t('Home area')}</span>
      <span class="edit-area">
        <input
          bind:value={area}
          maxlength={HOME_AREA_MAX}
          placeholder={t('e.g. Fitzroy, Melbourne')}
        />
        <button
          class="edit-locate"
          type="button"
          aria-label={t('Use my location')}
          title={t('Use my location')}
          disabled={locating}
          onclick={() => void locate()}><ToolbarIcon name="locate" /></button
        >
      </span>
    </label>
    {#if areaNote}<p class="edit-hint">{areaNote}</p>{/if}
    {#if editor.error}<p class="edit-hint error" role="alert">{editor.error}</p>{/if}
  </div>
  {#snippet footer()}
    <div class="sheet-actions">
      <button
        class="sheet-submit"
        type="button"
        disabled={editor.saving || !!problem}
        onclick={() => void save()}>{editor.saving ? t('Saving…') : t('Save')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>

<ConfirmDialog
  open={removingCover}
  title={t('Remove your cover?')}
  body={t('It goes from your profile at once. You can add a cover again any time.')}
  confirmLabel={t('Remove')}
  danger
  onSettle={(ok) => {
    removingCover = false;
    if (ok) void editor.removeCover();
  }}
/>
