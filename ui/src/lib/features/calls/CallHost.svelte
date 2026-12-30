<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '#lib/i18n/index.ts';
  import CallControls from '#lib/components/calls/CallControls.svelte';
  import { dropBootSplash } from '#lib/components/loading/dropBootSplash.ts';
  import { callStatusLine, formatElapsed } from '#lib/domain/calls.ts';
  import { canSelectAudioOutput } from '#lib/services/callMedia.ts';
  import { faceOf, keptFace } from '#lib/services/callFaces.ts';
  import { startCallTone, type CallTone } from '#lib/services/callTones.ts';
  import { callRequest } from '#lib/stores/callRequest.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  import { calls, isLive } from './callSession.svelte.ts';
  import MicPrimer from './MicPrimer.svelte';
  import { followPhoneRing, leaveLockScreen, phoneRing, tellPhone } from './phoneRing.svelte.ts';

  import '#lib/components/styles/calls.css';

  /** web/src/lib/calls/CallHost.svelte: the full-screen call (ring, ringback, timer) and its
   * "Tap to return" pill. Mounted once by the root layout; takes calls while signed in, and
   * opens on the call a closed Android app was woken for (ADR 0181). */

  const speakerSupported = canSelectAudioOutput();
  const ENDED_DISMISS_MS = 2500;

  let now = $state(Date.now());
  let minimized = $state(false);

  const view = $derived(calls.view);
  const visible = $derived(view.phase !== 'idle');
  const live = $derived(isLive(view.phase));
  const finished = $derived(visible && !live);
  const elapsed = $derived(formatElapsed(view.connectedAt ? now - view.connectedAt : 0));
  const status = $derived(callStatusLine(view, elapsed));
  const initials = $derived(
    (view.peerName || '?')
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 2)
      .toUpperCase() || '?',
  );

  /** Their picture: the kept one at once, then as it is now. */
  let face = $state<string | null>(null);
  const chat = $derived(view.conversationId);
  $effect(() => {
    if (!chat) return;
    let here = true;
    face = keptFace(chat);
    void faceOf(chat).then((now) => here && (face = now));
    return () => (here = false);
  });

  const unfollow = followPhoneRing(calls);
  $effect(() => unfollow);
  $effect(() => {
    const ringing = view.phase === 'ringing' && !view.connecting;
    tellPhone(ringing ? view.callId : null, live);
  });
  // The opening screen covers the app until it is connected, which takes a closed phone most of
  // the ring; the call can be answered before that.
  $effect(() => {
    if (visible) dropBootSplash();
  });
  // Over a locked phone only the call shows; the rest of the app waits for the unlock.
  $effect(() => {
    if (!visible || minimized) leaveLockScreen(!visible);
  });

  const signedIn = $derived(connection.current.status === 'connected');
  $effect(() => {
    if (!signedIn) return;
    // Connecting looks at the call on the screen; following it would hang up at every change.
    untrack(() => calls.connect());
    return () => calls.disconnect();
  });

  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });

  // A call asked for from a direct chat's header.
  $effect(() => {
    const next = callRequest.next;
    if (!next) return;
    callRequest.next = null;
    untrack(() => void calls.placeDirectCall(next.seed, next.name, next.peer));
  });

  $effect(() => {
    if (!live) minimized = false;
  });

  // Ring for the person being called; ringback for the caller until they answer.
  const wanted = $derived(
    view.connecting
      ? null
      : view.phase === 'ringing'
        ? 'ring'
        : view.phase === 'calling'
          ? 'ringback'
          : null,
  );
  $effect(() => {
    // The phone itself rings with its own ringtone when a push told it first.
    if (!wanted || (wanted === 'ring' && phoneRing.on)) return;
    const tone: CallTone = startCallTone(wanted);
    return () => tone.stop();
  });

  // A problem notice (e.g. the microphone) stays long enough to read; it can be closed sooner.
  const dismissAfter = $derived(
    finished ? (view.notice ? ENDED_DISMISS_MS * 3 : ENDED_DISMISS_MS) : null,
  );
  $effect(() => {
    if (dismissAfter === null) return;
    const timer = setTimeout(() => calls.dismiss(), dismissAfter);
    return () => clearTimeout(timer);
  });
</script>

<div class="call-host">
  {#if visible && minimized}
    <button class="call-pill" type="button" onclick={() => (minimized = false)}>
      <span class="pill-dot" aria-hidden="true"></span>
      <span class="pill-text">
        <strong>{view.peerName || t('Call')}</strong>
        <span>{view.phase === 'active' ? elapsed : status}</span>
      </span>
      <span class="pill-return">{t('Tap to return')}</span>
    </button>
  {:else if visible}
    <div class="call-screen" role="dialog" aria-modal="true" aria-labelledby="call-title">
      <div class="call-top">
        {#if live && view.phase !== 'ringing'}
          <button
            class="icon-plain"
            type="button"
            aria-label={t('Back to the app')}
            title={t('Back to the app')}
            onclick={() => (minimized = true)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26">
              <path
                d="M6 9l6 6 6-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        {:else}
          <span></span>
        {/if}
        <span class="call-kind">{t('Voice call')}</span>
        <span></span>
      </div>

      <div class="call-identity">
        <div
          class="avatar"
          class:pulsing={view.phase === 'calling' || view.phase === 'ringing'}
          aria-hidden="true"
        >
          {#if face}
            <img
              alt=""
              src={face}
              style="width: 100%; height: 100%; border-radius: inherit; object-fit: cover"
            />
          {:else}
            {initials}
          {/if}
        </div>
        <h2 id="call-title">{view.peerName || t('Someone')}</h2>
        <p class="call-status" aria-live="polite">{t(status)}</p>
        {#if view.hint}<p class="call-status">{view.hint}</p>{/if}
        {#if view.notice && view.detail}
          <small dir="ltr">{view.detail}</small>
        {/if}
      </div>

      <CallControls
        {view}
        {live}
        speaker={speakerSupported}
        onAccept={() => void calls.acceptCall()}
        onDecline={() => calls.declineCall()}
        onMute={() => calls.toggleMute()}
        onSpeaker={() => void calls.toggleSpeaker()}
        onHangUp={() => calls.hangUpCall()}
        onDismiss={() => calls.dismiss()}
      />
    </div>
  {/if}
</div>

<MicPrimer />
