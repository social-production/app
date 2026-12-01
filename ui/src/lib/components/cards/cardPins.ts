import { getContext, setContext } from 'svelte';

/** A channel's or community's feed lets its cards be pinned from their ⋯ menu (ADR 0129).
 * The scope page provides it (CODE_RULES: components don't read services). */
export interface CardPins {
  /** Whether this card is pinned here now. */
  pinned: (id: string) => boolean;
  /** Pin or unpin it: a vote, or at once where organisers decide. */
  toggle: (id: string) => void;
}

const KEY = Symbol('card-pins');

export function provideCardPins(pins: CardPins): void {
  setContext(KEY, pins);
}

export function cardPins(): CardPins | undefined {
  return getContext<CardPins | undefined>(KEY);
}
