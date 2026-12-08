<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    amountsMatter,
    mayTake,
    tickFor,
    type DistributionView,
    type HandOutState,
  } from '#lib/domain/distribution.ts';

  /** Where you stand at the hand-out shown, and "I received one" while it's under way (the
   * receiver ticks themselves; owner, 9 Dec). */
  interface Props {
    view: DistributionView;
    me: string;
    phase: HandOutState;
    busy: boolean;
    onReceived: () => void;
  }

  let { view, me, phase, busy, onReceived }: Props = $props();

  const position = $derived(view.order.indexOf(me));
  const mine = $derived(tickFor(view, me));
  const got = $derived(!!mine && !mine.disputed);
  const room = $derived(mayTake(view, position));
  const inLine = $derived(position >= 0 && position < view.given);
  const walkUp = $derived(position >= view.order.length - view.walkUps);

  const line = $derived.by((): { text: string; tone: '' | 'share-you' | 'share-miss' } => {
    if (got && mine) {
      return {
        text: amountsMatter(view)
          ? t('You took {n}. Join the list again for the next hand-out.', { n: mine.amount })
          : t('You received one. Join the list again for the next.'),
        tone: 'share-you',
      };
    }
    if (mine?.disputed) {
      return { text: t('That tick is disputed, so you stay on the list.'), tone: 'share-miss' };
    }
    if (phase === 'none' || position < 0) {
      return phase === 'upcoming' && view.rule === 'lottery'
        ? {
            text: t('The draw is when the hand-out starts. Everyone on the list by then is in it.'),
            tone: '',
          }
        : { text: '', tone: '' };
    }
    if (!view.decided) return { text: '', tone: '' };
    if (inLine) return { text: t('There’s one for you at this hand-out.'), tone: 'share-you' };
    if (walkUp) {
      return {
        text: !Number.isFinite(room)
          ? t('You joined after the start: you get some if any is left.')
          : room > 0
            ? t('You joined after the start: {n} up for grabs.', { n: room })
            : t('You joined after the start. Nothing spare yet.'),
        tone: room > 0 ? 'share-you' : 'share-miss',
      };
    }
    return view.rule === 'lottery'
      ? {
          text: t('Not this time. You stay on the list for the next hand-out.'),
          tone: 'share-miss',
        }
      : { text: t('You’re number {n} on the list.', { n: position + 1 }), tone: '' };
  });
</script>

{#if line.text}<p class={line.tone}>{line.text}</p>{/if}
{#if phase === 'under-way' && position >= 0 && !got && room > 0}
  <button class="share-self" disabled={busy} type="button" onclick={onReceived}>
    {t('I received one')}
  </button>
{/if}
