import type { Entry } from './languages.ts';
import { part1 } from './bn/part1.ts';
import { part2 } from './bn/part2.ts';
import { part3 } from './bn/part3.ts';
import { part4 } from './bn/part4.ts';
import { part5 } from './bn/part5.ts';
import { part6 } from './bn/part6.ts';
import { part7 } from './bn/part7.ts';
import { part8 } from './bn/part8.ts';
import { part9 } from './bn/part9.ts';
import { part10 } from './bn/part10.ts';
import { part11 } from './bn/part11.ts';
import { part12 } from './bn/part12.ts';
import { part13 } from './bn/part13.ts';
import { part14 } from './bn/part14.ts';
import { part15 } from './bn/part15.ts';
import { part16 } from './bn/part16.ts';
import { part17 } from './bn/part17.ts';
import { part18 } from './bn/part18.ts';
import { part19 } from './bn/part19.ts';
import { part20 } from './bn/part20.ts';
import { part21 } from './bn/part21.ts';
import { part22 } from './bn/part22.ts';
import { part23 } from './bn/part23.ts';
import { part24 } from './bn/part24.ts';
import { part25 } from './bn/part25.ts';
import { part26 } from './bn/part26.ts';
import { part27 } from './bn/part27.ts';
import { part28 } from './bn/part28.ts';
import { chats } from './bn/chats.ts';
import { devices } from './bn/devices.ts';
import { linksCommons } from './bn/linksCommons.ts';
import { moderators } from './bn/moderators.ts';
import { agreed } from './bn/agreed.ts';
import { deleteChat } from './bn/deleteChat.ts';
import { oddities } from './bn/oddities.ts';
import { steps } from './bn/steps.ts';
import { store } from './bn/store.ts';
import { feedLook } from './bn/feedLook.ts';
import { guestLook } from './bn/guestLook.ts';
import { signInPrompt } from './bn/signInPrompt.ts';
import { storeScreens } from './bn/storeScreens.ts';
import { charging } from './bn/charging.ts';
import { relays } from './bn/relays.ts';

/** Machine translation (ADR 0166); a native speaker's check is welcome. Words: docs/GLOSSARY.md. */
export const bn: Record<string, Entry> = {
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
