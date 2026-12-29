/**
 * The app frame's background work, started once from AppShell: appearance settings, the
 * connection, and the loops that keep the bell, the joined channels, the activity rail and
 * your own name and picture fresh while you're signed in. Each loop stops when you sign out.
 */

import { t } from '#lib/i18n/index.ts';
import { untrack } from 'svelte';
import { page } from '$app/state';
import { connect, finishSignUp } from '#lib/services/account.ts';
import { forgetChats } from '#lib/services/chatList.ts';
import { forgetCallers } from '#lib/services/callers.ts';
import { forgetNames } from '#lib/services/nameBook.ts';
import { openLinksOutside } from '#lib/services/outside.ts';
import { getPerson } from '#lib/services/people.ts';
import { applyAppearance, appearance } from '#lib/stores/appearance.svelte.ts';
import { applyBackButtons } from '#lib/stores/backButtons.svelte.ts';
import { forgetRailCopies } from '#lib/stores/activityRail.svelte.ts';
import { forgetFeedCopies } from '#lib/stores/feedCopies.ts';
import { forgetNotificationCopies } from '#lib/stores/notificationCopies.ts';
import { forgetPageCopies } from '#lib/stores/pageCopies.ts';
import { connection } from '#lib/stores/connection.svelte.ts';
import { viewer } from '#lib/stores/viewer.svelte.ts';

import { startActivityRail } from './activityRailLoop.ts';
import { startAndroidBack } from './androidBack.ts';
import { startBell } from './bellLoop.ts';
import { settleBootSplash } from './bootSplash.ts';
import { showDeactivatedReason, watchDeactivated } from './deactivated.ts';
import { startMyScopes } from './myScopesLoop.ts';
import { startPhonePush } from './phonePushLoop.ts';

/** Call from a component's script: registers the shell's effects for its lifetime. */
export function startShellLoops(): void {
  // Appearance (theme, accent, font, text size) and the back-button preference, re-applied when
  // they or the system's dark mode change.
  $effect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (): void => (applyAppearance(query.matches), applyBackButtons());
    void [appearance.theme, appearance.accent, appearance.font, appearance.textSize];
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  });

  $effect(startAndroidBack);
  $effect(openLinksOutside);

  // Connect in the background on every page; public pages work signed out.
  $effect(() => {
    void connect();
  });

  const signedIn = (): boolean => connection.current.status === 'connected';
  $effect(() => {
    if (signedIn())
      return untrack(() => startBell(() => page.url.pathname.startsWith('/messages')));
  });
  // The left rail lists the channels and communities you joined (ADR 0068).
  $effect(() => {
    if (signedIn()) return untrack(() => startMyScopes());
  });
  // This device's push token reaches the person's relays (ADR 0150), and who may call it stays
  // on the device (ADR 0181).
  $effect(() => {
    if (signedIn()) return untrack(() => startPhonePush());
  });
  $effect(() => {
    const current = connection.current;
    if (current.status === 'signed-out') {
      forgetRailCopies();
      forgetPageCopies();
      forgetFeedCopies();
      forgetNames();
      forgetNotificationCopies();
      void forgetCallers().catch(() => undefined);
      void forgetChats().catch(() => undefined);
    }
    if (current.status !== 'connected') return;
    return untrack(() => startActivityRail(current.agent));
  });

  $effect(() => settleBootSplash(connection.current.status, page.url.pathname));
  $effect(showDeactivatedReason);
  // Your own name and picture for the top bar and More sheet.
  $effect(() => {
    const current = connection.current;
    if (current.status !== 'connected') return;
    void finishSignUp()
      .catch((e) => console.warn('sign-up not finished:', e))
      .then(() => getPerson(current.agent))
      .then(({ profile: me }) =>
        Object.assign(viewer, { name: me?.name ?? t('Profile'), avatar: me?.avatar ?? null }),
      );
    return untrack(() => watchDeactivated(current.agent));
  });
}
