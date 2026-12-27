import { t } from '#lib/i18n/index.ts';
import type { CallEnvelope } from '#lib/domain/calls.ts';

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

function candidateFrom(
  payload: Record<string, unknown> | null | undefined,
): RTCIceCandidateInit | null {
  const candidate = payload?.['candidate'];
  if (!candidate || typeof candidate !== 'object') return null;
  return candidate as RTCIceCandidateInit;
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
    if (session.view.phase === 'ringing') session.send('ringing');
    return;
  }
  if (!session.incoming(callId, conversationId, fromUsername || t('Someone')))
    session.reply(envelope, 'reject');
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
  session.notices?.over();
  session.send('taken', { device });
  session.patch({ connecting: true });
  session.connectSoon();
  void orHangUp(session, async () => {
    const offer = await (await session.ensureMedia()).createOffer();
    session.offer = { type: offer.type, sdp: offer.sdp, device };
    session.send('offer', session.offer);
  });
}

function offered(session: CallSession, envelope: CallEnvelope): void {
  // Only the device that pressed Accept answers, and only once: the offer may be repeated.
  if (session.role !== 'callee' || !session.view.connecting || session.answering) return;
  const to = deviceIn(envelope);
  const offer = descriptionFrom(envelope.payload);
  if (!offer || (to && to !== session.device)) return;
  session.answering = true;
  void orHangUp(session, async () => {
    const media = session.media ?? (await session.ensureMedia());
    const answer = await media.acceptOffer(offer);
    session.send('answer', { type: answer.type, sdp: answer.sdp });
    session.patch({ phase: 'active', connectedAt: Date.now(), connecting: false });
  });
}

/** Another of this person's devices answered: stop ringing here. */
function taken(session: CallSession, envelope: CallEnvelope): void {
  if (session.role !== 'callee' || session.view.phase !== 'ringing') return;
  if (deviceIn(envelope) === session.device) return;
  session.reset('ended', t('Answered on another device'));
}

function answered(session: CallSession, envelope: CallEnvelope): void {
  const answer = descriptionFrom(envelope.payload);
  const media = session.media;
  if (!answer || !media || session.view.phase !== 'calling') return;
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
    case 'ice': {
      const candidate = candidateFrom(envelope.payload);
      if (candidate && session.media) {
        void session.media.addIceCandidate(candidate).catch(() => {
          /* A late candidate after hangup is ignored. */
        });
      }
    }
  }
}
