<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { CONTACT } from '#lib/domain/operator.ts';

  import '#lib/components/styles/ux/safetypages.css';

  /**
   * Reporting a person from their profile (docs/mockups/store-ready.html). The network's records
   * can only hold a report about a post or a message (ADR 0071), so until a reset adds one about a
   * person, each choice leads to what works today.
   */
  interface Props {
    open: boolean;
    name: string;
    blocked: boolean;
    /** Why the viewer can't mark them as a bot, or ''. */
    noMark: string;
    onPosts: () => void;
    onBlock: () => void;
    onMark: () => void;
    onClose: () => void;
  }

  let { open, name, blocked, noMark, onPosts, onBlock, onMark, onClose }: Props = $props();

  const then = (act: () => void) => () => {
    onClose();
    act();
  };
</script>

<OverlaySheet {open} title={t('Report {name}', { name })} rootClass="setting-sheet" {onClose}>
  <p class="setting-hint">{t('What is it about?')}</p>
  <div class="report-person">
    <button type="button" onclick={then(onPosts)}>
      <b>{t('Something they wrote or posted')}</b>
      <span>{t('Choose it below on their profile, tap ⋮, then Report.')}</span>
    </button>
    <button type="button" disabled={blocked} onclick={then(onBlock)}>
      <b>{t('Messages or calls to me')}</b>
      <span>
        {blocked
          ? t('You blocked them. You can also report a message in the chat.')
          : t('Block them. You can also report a message in the chat.')}
      </span>
    </button>
    <button type="button" disabled={!!noMark} onclick={then(onMark)}>
      <b>{t('It isn’t a real person')}</b>
      <span>{noMark || t('Mark the account as a bot. Members review it.')}</span>
    </button>
    <div>
      <b>{t('Their name, picture or bio, or something illegal')}</b>
      <span>
        {t('Write to {contact}. If someone is in danger now, call the police first.', {
          contact: CONTACT,
        })}
      </span>
    </div>
  </div>
</OverlaySheet>
