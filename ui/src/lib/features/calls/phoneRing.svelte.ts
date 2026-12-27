import { onPhoneCall, phoneCall, phoneCallGone, phoneRingOver } from '#lib/services/phonePush.ts';

import type { CallSession } from './callSession.svelte.ts';

/**
 * The Android app's own ring (ADR 0181). A push rings the phone before this page exists, so the
 * page opens on that call, stays quiet while the phone rings, and tells the phone when to stop.
 */
export const phoneRing = $state<{ on: boolean }>({ on: false });

/** The call the phone was told about, until it is told that the ringing is over. */
let ringing: string | null = null;

function read(session: CallSession): void {
  const call = phoneCall();
  phoneRing.on = call?.state === 'ringing';
  if (!call) return;
  const mine = session.view.callId === call.id && session.view.phase === 'ringing';
  switch (call.state) {
    case 'ringing':
    case 'shown':
    case 'answer':
      // Not for a call this app has already ended, or while it is in another.
      if (!session.incoming(call.id, call.chat, call.name)) return phoneRingOver(call.id, false);
      if (call.state === 'answer') {
        void session.acceptCall();
        phoneRingOver(call.id, true);
      }
      return;
    case 'declined':
      if (mine || session.incoming(call.id, call.chat, call.name)) session.declineCall();
      return;
    case 'over':
      if (mine && !session.view.connecting) session.reset('ended');
  }
}

/** Follow the phone's calls from now on; returns the stop function. Read at once, so that the
 * first thing drawn over a locked screen is the call and not the feed. */
export function followPhoneRing(session: CallSession): () => void {
  read(session);
  return onPhoneCall(() => read(session));
}

/** The page's call changed: `callId` rings here (null: none does), or it was answered. */
export function tellPhone(callId: string | null, live: boolean): void {
  if (ringing && ringing !== callId) {
    phoneRingOver(ringing, live);
    phoneRing.on = false;
  }
  ringing = callId;
}

/** No call on the screen (`over`: nor behind it): the app goes behind the lock screen again. */
export function leaveLockScreen(over: boolean): void {
  phoneCallGone(over);
}
