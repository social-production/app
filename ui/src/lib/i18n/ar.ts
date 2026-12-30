import type { Entry } from './languages.ts';
import { part1 } from './ar/part1.ts';
import { part2 } from './ar/part2.ts';
import { part3 } from './ar/part3.ts';
import { part4 } from './ar/part4.ts';
import { part5 } from './ar/part5.ts';
import { part6 } from './ar/part6.ts';
import { part7 } from './ar/part7.ts';
import { part8 } from './ar/part8.ts';
import { part9 } from './ar/part9.ts';
import { part10 } from './ar/part10.ts';
import { part11 } from './ar/part11.ts';
import { part12 } from './ar/part12.ts';
import { part13 } from './ar/part13.ts';
import { part14 } from './ar/part14.ts';
import { part15 } from './ar/part15.ts';
import { part16 } from './ar/part16.ts';
import { part17 } from './ar/part17.ts';
import { part18 } from './ar/part18.ts';
import { part19 } from './ar/part19.ts';
import { part20 } from './ar/part20.ts';
import { part21 } from './ar/part21.ts';
import { part22 } from './ar/part22.ts';
import { part23 } from './ar/part23.ts';
import { part24 } from './ar/part24.ts';
import { part25 } from './ar/part25.ts';
import { part26 } from './ar/part26.ts';
import { part27 } from './ar/part27.ts';
import { part28 } from './ar/part28.ts';
import { chats } from './ar/chats.ts';
import { devices } from './ar/devices.ts';
import { linksCommons } from './ar/linksCommons.ts';
import { moderators } from './ar/moderators.ts';
import { agreed } from './ar/agreed.ts';
import { deleteChat } from './ar/deleteChat.ts';
import { oddities } from './ar/oddities.ts';
import { steps } from './ar/steps.ts';
import { store } from './ar/store.ts';
import { feedLook } from './ar/feedLook.ts';
import { guestLook } from './ar/guestLook.ts';
import { signInPrompt } from './ar/signInPrompt.ts';
import { storeScreens } from './ar/storeScreens.ts';
import { charging } from './ar/charging.ts';
import { relays } from './ar/relays.ts';

/** Machine translation (ADR 0166); a native speaker's check is welcome. Words: docs/GLOSSARY.md. */
export const ar: Record<string, Entry> = {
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
