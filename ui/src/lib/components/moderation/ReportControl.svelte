<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { isPrivateSeed } from '#lib/domain/projects.ts';
  import {
    VISIBLE,
    reportText,
    type Moderation,
    type ModerationState,
    type ReportReason,
  } from '#lib/domain/moderation.ts';

  import ReportComposer from './ReportComposer.svelte';
  import ReportMenu from './ReportMenu.svelte';
  import { reportActions } from './reportActions.ts';

  import '#lib/components/styles/report.css';

  /**
   * web's ReportControl (ADR 0071): the ⋮ menu on a card or a detail header, and the report
   * composer. Cards pass the index's state; the open report itself loads when the menu opens.
   */
  interface Props {
    /** The space's listing id. */
    id: string;
    /** One of the space's chat messages or comments, when that is what is reported. */
    message?: string;
    itemLabel: string;
    /** The state the card or page already knows (`visible` when nothing is reported). */
    known?: ModerationState;
    /** What a detail page already read (wins over `known`). */
    moderation?: Moderation | null;
    /** The item's author: they can't report it (web's blockedMessage). */
    owner?: string;
    /** web's copyUrl: the page link for "Copy link" (empty leaves it out). */
    copyUrl?: string;
    /** A feed's Pin or Unpin row (ADR 0129). */
    pin?: { label: string; run: () => void } | null;
    /** Your own item's Edit and Delete rows (ADR 0151), shown only to its author. */
    owned?: { label: string; danger?: boolean; run: () => void }[];
    /** Told when a report or vote changes the state (a page re-reads or hides the item). */
    onChange?: (next: Moderation) => void;
  }

  let {
    id,
    message,
    itemLabel,
    known = 'visible',
    moderation = null,
    owner = '',
    copyUrl = '',
    pin = null,
    owned = [],
    onChange,
  }: Props = $props();

  const actions = reportActions();
  let menuOpen = $state(false);
  let composerOpen = $state(false);
  let pending = $state(false);
  let loading = $state(false);
  let loaded = $state<Moderation | null>(null);
  let reason = $state<ReportReason>('spam');
  let description = $state('');
  let sent = $state(false);
  let told = $state(0);
  let error = $state('');
  let voteError = $state('');

  const current = $derived(loaded ?? moderation ?? { ...VISIBLE, state: known });

  /** A parent told of changes keeps the state (and re-reads it); otherwise this menu does. */
  function apply(next: Moderation): void {
    if (onChange) onChange(next);
    else loaded = next;
  }

  async function load(): Promise<void> {
    if (loaded || moderation || known === 'visible') return;
    loading = true;
    try {
      loaded = await actions.load(id, message);
    } catch {
      // The menu still offers Copy link and Report; a report already open refuses a second.
    } finally {
      loading = false;
    }
  }

  function toggle(): void {
    if (!actions.requireViewer(t('Sign in to report this {item}.', { item: t(itemLabel) }))) return;
    menuOpen = !menuOpen;
    voteError = '';
    if (menuOpen) void load();
  }

  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(copyUrl);
      return true;
    } catch {
      return false;
    }
  }

  function closeComposer(): void {
    composerOpen = false;
    sent = false;
    reason = 'spam';
    description = '';
    error = '';
  }

  async function submit(): Promise<void> {
    pending = true;
    error = '';
    try {
      const next = await actions.report(
        id,
        reason,
        reportText(reason, description),
        message,
        itemLabel,
      );
      told = next.told.length;
      apply(next);
      sent = true;
    } catch (e) {
      error = actions.explain(e);
    } finally {
      pending = false;
    }
  }

  async function vote(yes: boolean): Promise<void> {
    const report = current.report;
    if (!report) return;
    menuOpen = false;
    pending = true;
    voteError = '';
    try {
      apply(await actions.vote(id, report.id, yes));
    } catch (e) {
      // The menu reopens with the reason (web toasts it).
      voteError = actions.explain(e);
      menuOpen = true;
    } finally {
      pending = false;
    }
  }
</script>

<div class="report-control">
  <ReportMenu
    {itemLabel}
    moderation={current.state}
    report={current.report}
    open={menuOpen}
    {pending}
    {loading}
    error={voteError}
    {copyUrl}
    pin={pin && {
      label: pin.label,
      run: () => {
        menuOpen = false;
        pin.run();
      },
    }}
    owned={!!owner && owner === actions.me()
      ? owned.map((item) => ({
          ...item,
          run: () => {
            menuOpen = false;
            item.run();
          },
        }))
      : []}
    blocked={!!owner && owner === actions.me()}
    onToggle={toggle}
    onClose={() => (menuOpen = false)}
    onCopy={copy}
    onCompose={() => {
      menuOpen = false;
      composerOpen = true;
    }}
    onVote={(yes) => void vote(yes)}
  />
</div>

<ReportComposer
  open={composerOpen}
  {itemLabel}
  {pending}
  {error}
  {sent}
  {told}
  hidden={isPrivateSeed(id)}
  bind:reason
  bind:description
  onClose={closeComposer}
  onSubmit={() => void submit()}
/>
