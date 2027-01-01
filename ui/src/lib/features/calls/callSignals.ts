import { t } from '#lib/i18n/index.ts';
import type { CallEnvelope } from '#lib/domain/calls.ts';
import type { CallMedia } from '#lib/services/callMedia.ts';

import { candidatesIn, roundIn } from './callPath.ts';
import type { CallSession } from './callSession.svelte.ts';

/** web's session.ts `handleEnvelope`: what each signal from the other person does. */

function descriptionFrom(
  payload: Record<string, unknown> | null | undefined,
): RTCSessionDescriptionInit | null {
  const sdp = payload?.['sdp'];
  const type = payload?.['type'];
  if (typeof sdp !== 'string' || (type !== 'offer' && type !== 'answer')) return null;
  return { type, sdp };
}

/** Any failure while setting up audio ends the call on both phones. */
async function orHangUp(session: CallSession, run: () => Promise<void>): Promise<void> {
  try {
    await run();
  } catch {
    session.send('hangup');
    session.reset('ended');
  }
}

function invited(session: CallSession, envelope: CallEnvelope): void {
  const { callId, conversationId, fromUsername } = envelope;
  // The caller repeats its invite until someone answers: ring once, and tell it again.
  if (session.hasDeclined(callId)) return session.reply(envelope, 'reject');
  if (session.hasFinished(callId)) return;
  if (callId === session.view.callId) {
    session.path.relays.hears(envelope.payload);
    if (session.view.phase === 'ringing') session.send('ringing');
    return;
  }
  if (!session.incoming(callId, conversationId, fromUsername || t('Someone')))
    return session.reply(envelope, 'reject');
  session.path.relays.hears(envelope.payload);
}

const deviceIn = (envelope: CallEnvelope): string => {
  const device = envelope.payload?.['device'];
  return typeof device === 'string' ? device : '';
};

/** One of their devices answered. The first one takes the call; the others are told. */
function accepted(session: CallSession, envelope: CallEnvelope): void {
  const device = deviceIn(envelope);
  if (session.answeredBy !== null) {
    if (device !== session.answeredBy) session.send('taken', { device: session.answeredBy });
    else if (session.offer && session.view.phase === 'calling')
      session.send('offer', session.offer);
    return;
  }
  session.clearTimers();
  session.answeredBy = device;
  session.path.relays.hears(envelope.payload);
  session.notices?.over();
  session.send('taken', { device });
  session.patch({ connecting: true });
  session.connectSoon();
  void orHangUp(session, async () => {
    session.path.waiting = true;
    const media = await session.ensureMedia();
    await session.path.relays.first();
    if (session.media !== media) return;
    const offer = await media.createOffer();
    session.offer = { type: offer.type, sdp: offer.sdp, device, ...session.path.relays.says() };
    session.send('offer', session.offer);
    session.path.begin();
  });
}

function offered(session: CallSession, envelope: CallEnvelope): void {
  // Only the device that pressed Accept answers.
  if (session.role !== 'callee' || !(session.view.connecting || session.answering)) return;
  const to = deviceIn(envelope);
  const offer = descriptionFrom(envelope.payload);
  if (!offer || (to && to !== session.device)) return;
  const { path } = session;
  path.relays.hears(envelope.payload);
  const round = roundIn(envelope.payload);
  if (session.answering) {
    // An offer said again: our answer got lost, or is still being made. A later round: the path
    // failed, and the caller is trying another.
    if (round === path.round && path.answer) session.send('answer', path.answer);
    if (round > path.round) void answerAgain(session, offer, round).catch(() => path.stop());
    return;
  }
  session.answering = true;
  path.round = round;
  void orHangUp(session, async () => {
    const media = session.media ?? (await session.ensureMedia());
    await path.relays.first();
    if (session.media !== media) return;
    await answerWith(session, media, offer);
    session.patch({ phase: 'active', connectedAt: Date.now(), connecting: false });
  });
}

async function answerWith(
  session: CallSession,
  media: CallMedia,
  offer: RTCSessionDescriptionInit,
): Promise<void> {
  const { path } = session;
  const { round } = path;
  const { type, sdp } = await media.acceptOffer(offer, round);
  if (session.path !== path || path.round !== round) return;
  path.answer = { type, sdp, round };
  session.send('answer', path.answer);
  path.begin();
}

async function answerAgain(
  session: CallSession,
  offer: RTCSessionDescriptionInit,
  round: number,
): Promise<void> {
  if (!session.media) return;
  session.path.round = round;
  session.path.answer = null;
  // The second new try: by now it is worth telling, as on the caller's side.
  if (round > 1) session.path.tell();
  await session.path.relays.use();
  await answerWith(session, session.media, offer);
}

/** Another of this person's devices answered: stop ringing here. */
function taken(session: CallSession, envelope: CallEnvelope): void {
  if (session.role !== 'callee' || session.view.phase !== 'ringing') return;
  if (deviceIn(envelope) === session.device) return;
  session.reset('ended', t('Answered on another device'));
}

function answered(session: CallSession, envelope: CallEnvelope): void {
  const answer = descriptionFrom(envelope.payload);
  const { media, path } = session;
  if (!answer || !media || !path.waiting || roundIn(envelope.payload) !== path.round) return;
  path.answered();
  if (session.view.phase === 'active') {
    void media.acceptAnswer(answer).catch(() => path.stop());
    return;
  }
  void orHangUp(session, async () => {
    await media.acceptAnswer(answer);
    session.patch({ phase: 'active', connectedAt: Date.now(), connecting: false });
  });
}

export function handleEnvelope(session: CallSession, envelope: CallEnvelope): void {
  if (envelope.type === 'invite') {
    invited(session, envelope);
    return;
  }
  if (!envelope.callId || envelope.callId !== session.view.callId) {
    // A phone that was woken for a call this device has already ended.
    const waiting = envelope.type === 'ringing' || envelope.type === 'accept';
    if (waiting && session.hasFinished(envelope.callId)) session.reply(envelope, 'hangup');
    return;
  }
  const caller = session.role === 'caller';
  const device = deviceIn(envelope);
  // One of their devices has the call; another saying no, or closing, doesn't end it.
  const bystander = caller && !!session.answeredBy && !!device && device !== session.answeredBy;
  if (bystander && (envelope.type === 'reject' || envelope.type === 'hangup')) return;
  switch (envelope.type) {
    case 'ringing':
      session.ring?.acked();
      return;
    case 'reject':
      // Their other devices may still be ringing.
      if (caller) session.send('hangup');
      session.reset('declined');
      return;
    case 'hangup':
      session.reset('ended');
      return;
    case 'accept':
      if (caller) accepted(session, envelope);
      return;
    case 'taken':
      taken(session, envelope);
      return;
    case 'offer':
      offered(session, envelope);
      return;
    case 'answer':
      if (caller) answered(session, envelope);
      return;
    case 'ice':
      for (const candidate of candidatesIn(envelope.payload))
        void session.media?.addIceCandidate(candidate).catch(() => {
          /* One for a try or a call that is over; it is said again if it is still wanted. */
        });
  }
}
