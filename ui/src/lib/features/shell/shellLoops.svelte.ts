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
import { forgetReadAhead } from '#lib/services/readAhead.ts';
import { applyAppearance, appearance } from '#lib/stores/appearance.svelte.ts';
import { applyBackButtons } from '#lib/stores/backButtons.svelte.ts';
import { activityRail, forgetRailCopies, useRailViewer } from '#lib/stores/activityRail.svelte.ts';
import { forgetFeedCopies } from '#lib/stores/feedCopies.ts';
import { forgetNotificationCopies } from '#lib/stores/notificationCopies.ts';
import { dropPageCopies } from '#lib/stores/pageCopies.ts';
import { connection, personHere } from '#lib/stores/connection.svelte.ts';
import { pageGate } from '#lib/stores/pageGate.svelte.ts';
import { knownName } from '#lib/services/nameBook.ts';
import { viewer } from '#lib/stores/viewer.svelte.ts';

import { refreshActivityRail, startActivityRail } from './activityRailLoop.ts';
import { startAndroidBack } from './androidBack.ts';
import { startBell } from './bellLoop.ts';
import { settleBootSplash } from './bootSplash.ts';
import { showDeactivatedReason, watchDeactivated } from './deactivated.ts';
import { startMyScopes } from './myScopesLoop.ts';
import { warmRoutes } from './warmRoutes.ts';
import { startReadAhead } from './readAheadLoop.ts';
import { startPhonePush } from './phonePushLoop.ts';

/** Background loops start one by one after the first page is whole, so that neither it nor a tap
 * right after it waits for them (ADR 0205). What makes calls and messages reach this device (the
 * bell's notices, phone push) starts at once. */
const SCOPES_AFTER_MS = 500;
const AHEAD_AFTER_MS = 1_000;
const RAIL_AFTER_MS = 5_000;
const DEVICES_AFTER_MS = 10_000;
const whole = (after: number, loop: () => () => void): (() => void) =>
  untrack(() => pageGate.spread(after, () => untrack(loop)));

/** Signed out: nothing of the person stays on the device. */
function forgetPerson(): void {
  forgetRailCopies();
  forgetFeedCopies();
  forgetNames();
  forgetReadAhead();
  forgetNotificationCopies();
  void forgetCallers().catch(() => undefined);
  void forgetChats().catch(() => undefined);
}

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

  dropPageCopies();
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
    if (!signedIn()) return;
    // On a computer they are on screen with the page.
    if (window.matchMedia('(min-width: 1081px)').matches) return untrack(() => startMyScopes());
    return whole(SCOPES_AFTER_MS, startMyScopes);
  });
  // The common pages' code loads while idle, so a tap waits only for data.
  $effect(() => whole(0, warmRoutes));
  // Each page opened: the ones its cards lead to.
  $effect(() => {
    void page.url.pathname;
    if (signedIn()) return whole(AHEAD_AFTER_MS, startReadAhead);
  });
  // This device's push token reaches the person's relays (ADR 0150), and who may call it stays
  // on the device (ADR 0181).
  $effect(() => {
    if (signedIn()) return untrack(startPhonePush);
  });
  $effect(() => {
    const current = connection.current;
    if (current.status === 'signed-out') forgetPerson();
    if (current.status !== 'connected') return;
    untrack(() => useRailViewer(current.agent));
    return whole(RAIL_AFTER_MS, startActivityRail);
  });
  // The calendar is made of the same: opened before the rail's first read, it doesn't wait for its turn.
  $effect(() => {
    if (page.url.pathname !== '/calendar' || !activityRail.viewer) return;
    if (!untrack(() => activityRail.loaded)) void untrack(() => refreshActivityRail(true));
  });

  $effect(() => settleBootSplash(connection.current.status, pageGate.closed));
  $effect(showDeactivatedReason);
  showViewer();
  $effect(() => {
    const current = connection.current;
    if (current.status !== 'connected') return;
    return whole(DEVICES_AFTER_MS, () => watchDeactivated(current.agent));
  });
}

/** Your own name and picture for the top bar and More sheet: the name this device kept until then. */
function showViewer(): void {
  $effect.pre(() => {
    const kept = knownName(personHere());
    if (kept && !untrack(() => viewer.name)) viewer.name = kept;
  });
  $effect(() => {
    const current = connection.current;
    if (current.status !== 'connected') return;
    void finishSignUp()
      .catch((e) => console.warn('sign-up not finished:', e))
      .then(() => getPerson(current.agent))
      .then(({ profile: me }) =>
        Object.assign(viewer, { name: me?.name ?? t('Profile'), avatar: me?.avatar ?? null }),
      );
  });
}
