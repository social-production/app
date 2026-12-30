import type { Entry } from './languages.ts';
import { part1 } from './id/part1.ts';
import { part2 } from './id/part2.ts';
import { part3 } from './id/part3.ts';
import { part4 } from './id/part4.ts';
import { part5 } from './id/part5.ts';
import { part6 } from './id/part6.ts';
import { part7 } from './id/part7.ts';
import { part8 } from './id/part8.ts';
import { part9 } from './id/part9.ts';
import { part10 } from './id/part10.ts';
import { part11 } from './id/part11.ts';
import { part12 } from './id/part12.ts';
import { part13 } from './id/part13.ts';
import { part14 } from './id/part14.ts';
import { part15 } from './id/part15.ts';
import { part16 } from './id/part16.ts';
import { part17 } from './id/part17.ts';
import { part18 } from './id/part18.ts';
import { part19 } from './id/part19.ts';
import { part20 } from './id/part20.ts';
import { part21 } from './id/part21.ts';
import { part22 } from './id/part22.ts';
import { part23 } from './id/part23.ts';
import { part24 } from './id/part24.ts';
import { part25 } from './id/part25.ts';
import { part26 } from './id/part26.ts';
import { part27 } from './id/part27.ts';
import { part28 } from './id/part28.ts';
import { chats } from './id/chats.ts';
import { devices } from './id/devices.ts';
import { linksCommons } from './id/linksCommons.ts';
import { moderators } from './id/moderators.ts';
import { agreed } from './id/agreed.ts';
import { deleteChat } from './id/deleteChat.ts';
import { oddities } from './id/oddities.ts';
import { steps } from './id/steps.ts';
import { store } from './id/store.ts';
import { feedLook } from './id/feedLook.ts';
import { guestLook } from './id/guestLook.ts';
import { signInPrompt } from './id/signInPrompt.ts';
import { storeScreens } from './id/storeScreens.ts';
import { charging } from './id/charging.ts';
import { relays } from './id/relays.ts';

/** Machine translation (ADR 0166); a native speaker's check is welcome. Words: docs/GLOSSARY.md. */
export const id: Record<string, Entry> = {
  ...part1,
  ...part2,
  ...part3,
  ...part4,
  ...part5,
  ...part6,
  ...part7,
  ...part8,
  ...part9,
  ...part10,
  ...part11,
  ...part12,
  ...part13,
  ...part14,
  ...part15,
  ...part16,
  ...part17,
  ...part18,
  ...part19,
  ...part20,
  ...part21,
  ...part22,
  ...part23,
  ...part24,
  ...part25,
  ...part26,
  ...part27,
  ...part28,
  ...chats,
  ...devices,
  ...linksCommons,
  ...moderators,
  ...steps,
  ...oddities,
  ...agreed,
  ...deleteChat,
  ...store,
  ...storeScreens,
  ...signInPrompt,
  ...guestLook,
  ...feedLook,
  ...charging,
  ...relays,
};
