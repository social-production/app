import { part1 } from './ru/part1.ts';
import { part2 } from './ru/part2.ts';
import { part3 } from './ru/part3.ts';
import { part4 } from './ru/part4.ts';
import { part5 } from './ru/part5.ts';
import { part6 } from './ru/part6.ts';
import { part7 } from './ru/part7.ts';
import { part8 } from './ru/part8.ts';
import { part9 } from './ru/part9.ts';
import { part10 } from './ru/part10.ts';
import { part11 } from './ru/part11.ts';
import { part12 } from './ru/part12.ts';
import { part13 } from './ru/part13.ts';
import { part14 } from './ru/part14.ts';
import { part15 } from './ru/part15.ts';
import { part16 } from './ru/part16.ts';
import { part17 } from './ru/part17.ts';
import { part18 } from './ru/part18.ts';
import { part19 } from './ru/part19.ts';
import { part20 } from './ru/part20.ts';
import { part21 } from './ru/part21.ts';
import { part22 } from './ru/part22.ts';
import { part26 } from './ru/part26.ts';
import { part27 } from './ru/part27.ts';
import { part28 } from './ru/part28.ts';
import { part30 } from './ru/part30.ts';
import { part31 } from './ru/part31.ts';
import { part32 } from './ru/part32.ts';
import { part33 } from './ru/part33.ts';
import { part34 } from './ru/part34.ts';
import { part36 } from './ru/part36.ts';
import { part37 } from './ru/part37.ts';
import { part38 } from './ru/part38.ts';
import { part39 } from './ru/part39.ts';
import { part40 } from './ru/part40.ts';
import { part41 } from './ru/part41.ts';
import { part42 } from './ru/part42.ts';
import { part43 } from './ru/part43.ts';
import { part44 } from './ru/part44.ts';
import { part45 } from './ru/part45.ts';
import { part46 } from './ru/part46.ts';
import { part47 } from './ru/part47.ts';
import { part48 } from './ru/part48.ts';
import { part49 } from './ru/part49.ts';
import { part50 } from './ru/part50.ts';
import { part51 } from './ru/part51.ts';
import { part52 } from './ru/part52.ts';
import { part53 } from './ru/part53.ts';
import { part54 } from './ru/part54.ts';
import { part55 } from './ru/part55.ts';
import { part56 } from './ru/part56.ts';
import { part57 } from './ru/part57.ts';
import { part58 } from './ru/part58.ts';
import { part59 } from './ru/part59.ts';
import { part61 } from './ru/part61.ts';
import { part60 } from './ru/part60.ts';
import { part62 } from './ru/part62.ts';
import { part63 } from './ru/part63.ts';
import { part64 } from './ru/part64.ts';
import { part66 } from './ru/part66.ts';
import { part67 } from './ru/part67.ts';
import { part68 } from './ru/part68.ts';
import { part65 } from './ru/part65.ts';
import { part35 } from './ru/part35.ts';
import { part29 } from './ru/part29.ts';
import { part23 } from './ru/part23.ts';
import { part25 } from './ru/part25.ts';
import { part24 } from './ru/part24.ts';
import { part69 } from './ru/part69.ts';
import { chats } from './ru/chats.ts';
import { devices } from './ru/devices.ts';
import { linksCommons } from './ru/linksCommons.ts';
import { part70 } from './ru/part70.ts';
import { part71 } from './ru/part71.ts';
import { part72 } from './ru/part72.ts';
import { part73 } from './ru/part73.ts';
import { part74 } from './ru/part74.ts';
import { part75 } from './ru/part75.ts';
import { part76 } from './ru/part76.ts';
import { part77 } from './ru/part77.ts';
import { part78 } from './ru/part78.ts';
import { agreed } from './ru/agreed.ts';
import { deleteChat } from './ru/deleteChat.ts';
import { oddities } from './ru/oddities.ts';
import { steps } from './ru/steps.ts';
import { store } from './ru/store.ts';
import { feedLook } from './ru/feedLook.ts';
import { guestLook } from './ru/guestLook.ts';
import { signInPrompt } from './ru/signInPrompt.ts';
import { storeScreens } from './ru/storeScreens.ts';
import { charging } from './ru/charging.ts';

/**
 * Russian (ADR 0114): English text → Russian, split into parts to keep files short. A plural
 * entry has one, few and many forms (`languages.ts` `Forms`). Drafted by Claude; the owner reads it before it counts as
 * reviewed. Add new text to the last part.
 */
import type { Entry } from './languages.ts';
import { moderators } from './ru/moderators.ts';
import { relays } from './ru/relays.ts';

export const ru: Record<string, Entry> = {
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
  ...part26,
  ...part27,
  ...part28,
  ...part30,
  ...part31,
  ...part32,
  ...part33,
  ...part34,
  ...part36,
  ...part37,
  ...part38,
  ...part39,
  ...part40,
  ...part41,
  ...part42,
  ...part45,
  ...part46,
  ...part47,
  ...part48,
  ...part49,
  ...part50,
  ...part51,
  ...part52,
  ...part53,
  ...part54,
  ...part55,
  ...part56,
  ...part57,
  ...part58,
  ...part59,
  ...part61,
  ...part60,
  ...part62,
  ...part63,
  ...part64,
  ...part66,
  ...part67,
  ...part68,
  ...part65,
  ...part43,
  ...part44,
  ...part35,
  ...part29,
  ...part23,
  ...part25,
  ...part24,
  ...part69,
  ...chats,
  ...devices,
  ...linksCommons,
  ...part70,
  ...part71,
  ...part72,
  ...part73,
  ...part74,
  ...part75,
  ...part76,
  ...part77,
  ...part78,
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
