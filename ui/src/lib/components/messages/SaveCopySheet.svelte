<script module lang="ts">
  interface Ready {
    chats: unknown[];
    photos: number;
    files: number;
    bytes: number;
    /** Messages nobody online has right now. */
    missing: number;
    unread: number;
  }
  interface Copy {
    blob: Blob;
    name: string;
    missing: number;
  }
</script>

<script lang="ts" generics="R extends Ready, C extends Copy">
  import { plural, t } from '#lib/i18n/index.ts';
  import { formatByteSize } from '#lib/components/chat/chatFormat.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { saveFile } from '#lib/components/qr/saveFile.ts';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';

  import '#lib/components/styles/settings.css';
  import '#lib/components/styles/ux/savecopy.css';

  /**
   * "Save a copy" (approved drawing "Keep a copy", 23 Dec 2026; ADR 0169): of one chat from its
   * menu, or of all of them from Settings. Photos and files go in unless turned off; the
   * password is off until someone wants one, and its warning shows only then.
   */
  interface Props {
    title: string;
    read: () => Promise<R>;
    make: (
      ready: R,
      choice: { files: boolean; password: string },
      progress: (done: number) => void,
    ) => Promise<C>;
    /** In the app: saves it and says where; null in a browser, which saves files itself. */
    keep: (copy: C) => Promise<string | null>;
    explain: (e: unknown) => string;
    onClose: () => void;
  }

  let { title, read, make, keep, explain, onClose }: Props = $props();

  let ready = $state.raw<R | null>(null);
  let withFiles = $state(true);
  let locked = $state(false);
  let password = $state('');
  let shown = $state(false);
  let progress = $state<number | null>(null);
  let saved = $state<string>();
  let missing = $state(0);
  let error = $state<string>();

  $effect(() => {
    read().then(
      (r) => (ready = r),
      (e: unknown) => (error = explain(e)),
    );
  });

  const inside = $derived.by(() => {
    if (!ready) return t('Counting…');
    const parts = [
      ready.photos ? plural(ready.photos, '{n} photo', '{n} photos') : '',
      ready.files ? plural(ready.files, '{n} file', '{n} files') : '',
    ].filter(Boolean);
    if (!parts.length) return t('None in here');
    return t('{things}, about {size}', {
      things: parts.join(', '),
      size: formatByteSize(ready.bytes),
    });
  });
  const canSave = $derived(
    !!ready && ready.chats.length > 0 && progress === null && (!locked || !!password),
  );

  async function save(): Promise<void> {
    if (!ready) return;
    progress = 0;
    error = undefined;
    try {
      const choice = { files: withFiles, password: locked ? password : '' };
      const copy = await make(ready, choice, (done) => (progress = done));
      const where = await keep(copy);
      if (where === null) await saveFile(copy.blob, copy.name);
      missing = copy.missing;
      saved = where ?? copy.name;
    } catch (e) {
      error = explain(e);
    } finally {
      progress = null;
    }
  }
</script>

<OverlaySheet open {title} labelledById="save-copy-title" rootClass="save-copy" {onClose}>
  {#if saved}
    <p class="copy-done" role="status">{t('Your copy is ready: {name}', { name: saved })}</p>
    <p>{t('Keep it somewhere safe, and open it once to check it.')}</p>
    {#if missing}
      <p class="copy-note">
        {plural(
          missing,
          '{n} photo or file isn’t in it, because nobody who has it is online. Try again later.',
          '{n} photos or files aren’t in it, because nobody who has them is online. Try again later.',
        )}
      </p>
    {/if}
  {:else}
    <p>
      {t('A file you can open and read on any phone or computer, without this app.')}
    </p>
    <div class="settings-scope">
      <SettingSwitch
        label={t('Photos and files')}
        note={inside}
        checked={withFiles}
        disabled={progress !== null}
        onToggle={() => (withFiles = !withFiles)}
      />
      <SettingSwitch
        label={t('Add a password')}
        note={t('Only people who know it can open the copy')}
        checked={locked}
        disabled={progress !== null}
        onToggle={() => (locked = !locked)}
      />
    </div>
    {#if locked}
      <label class="copy-field">
        <b>{t('What should the password be?')}</b>
        <span class="copy-password">
          <input
            type={shown ? 'text' : 'password'}
            bind:value={password}
            autocomplete="new-password"
            autocapitalize="off"
            spellcheck="false"
          />
          <button type="button" aria-pressed={shown} onclick={() => (shown = !shown)}
            >{shown ? t('Hide') : t('Show')}</button
          >
        </span>
      </label>
      <p class="copy-note">
        {t('If you forget this password, nobody can open the copy, including us.')}
      </p>
    {/if}
    {#if ready && ready.chats.length === 0}
      <p class="copy-note">{t('You have no private chats to save.')}</p>
    {/if}
    {#if ready?.missing}
      <p class="copy-note">
        {plural(
          ready.missing,
          '{n} message isn’t in it, because nobody who has it is online. Try again later.',
          '{n} messages aren’t in it, because nobody who has them is online. Try again later.',
        )}
      </p>
    {/if}
    {#if ready?.unread}
      <p class="copy-note">
        {plural(
          ready.unread,
          '{n} chat can’t be read right now, so it won’t be in the copy.',
          '{n} chats can’t be read right now, so they won’t be in the copy.',
        )}
      </p>
    {/if}
  {/if}
  {#if error}<p class="copy-note" role="alert">{error}</p>{/if}

  {#snippet footer()}
    {#if !saved}
      <div class="sheet-actions">
        <button class="sheet-submit" type="button" disabled={!canSave} onclick={() => void save()}
          >{progress === null
            ? t('Save copy')
            : t('Saving… {n}%', { n: Math.round(progress * 100) })}</button
        >
      </div>
    {/if}
  {/snippet}
</OverlaySheet>
