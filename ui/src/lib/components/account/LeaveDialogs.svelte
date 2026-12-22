<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';

  /** Signing out of the app (ADR 0092): the wait until other computers hold the account, and the
   * warning before leaving without that. */
  interface Props {
    /** stores/leaving.svelte.ts. */
    leaving: {
      step: 'here' | 'saving' | 'warning';
      /** Chains only this device is known to hold in full. */
      unsaved: { account: number; private: number };
      closing: boolean;
      warn: () => void;
      stay: () => void;
      leaveUnsaved: () => Promise<void>;
    };
  }

  let { leaving }: Props = $props();

  const chatsOnly = $derived(leaving.unsaved.account === 0 && leaving.unsaved.private > 0);

  const waiting = $derived.by(() => {
    if (leaving.closing)
      return {
        title: t('Telling the network your account is closed…'),
        body: t('This can take a few minutes. Keep the app open.'),
      };
    if (chatsOnly)
      return {
        title: t('Saving your private chats…'),
        body: plural(
          leaving.unsaved.private,
          'Your account is saved. {n} private chat or event hasn’t fully reached the other people in it yet. They may need to open the app first.',
          'Your account is saved. {n} private chats or events haven’t fully reached the other people in them yet. They may need to open the app first.',
        ),
      };
    return {
      title: t('Saving your account to the network…'),
      body: t(
        'Signing out removes your account from this device, so other computers need a full copy first. This can take a few minutes. Keep the app open.',
      ),
    };
  });

  const warning = $derived.by(() => {
    if (leaving.closing)
      return {
        title: t('Others may still see your account'),
        body: t(
          'The network may not know yet that your account is closed. If you sign out now, it may never find out.',
        ),
      };
    if (chatsOnly)
      return {
        title: t('You could lose private chats for good'),
        body: t(
          'Your account is saved, but this device may hold the only copy of some private chats or events. If you sign out now, what you wrote there may be lost for good.',
        ),
      };
    return {
      title: t('You could lose your account for good'),
      body: t(
        'This device may hold the only full copy. If you sign out now, your profile, history and chats may be lost for good. Your 24 words won’t bring them back.',
      ),
    };
  });
</script>

<ConfirmDialog
  open={leaving.step === 'saving'}
  title={waiting.title}
  body={waiting.body}
  confirmLabel={t('Sign out anyway')}
  keepLabel={t('Stay signed in')}
  keepFirst
  onSettle={(ok) => (ok ? leaving.warn() : leaving.stay())}
/>
<ConfirmDialog
  open={leaving.step === 'warning'}
  title={warning.title}
  body={warning.body}
  confirmLabel={t('Sign out anyway')}
  keepLabel={t('Stay signed in')}
  danger
  keepFirst
  onSettle={(ok) => (ok ? void leaving.leaveUnsaved() : leaving.stay())}
/>
