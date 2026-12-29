import { t } from '#lib/i18n/index.ts';
import { CONTACT, OPERATOR } from '#lib/domain/operator.ts';

import type { LegalSection } from './content.ts';

/**
 * The rules against child sexual abuse and exploitation, which Google Play asks of apps where people
 * post, with a contact. They wait for the owner's approval.
 */
export const childSafety = (): LegalSection[] => [
  {
    title: t('Never allowed'),
    text: [
      t(
        'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.',
      ),
    ],
  },
  {
    title: t('If you see it'),
    text: [
      t(
        'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.',
        { contact: CONTACT },
      ),
      t(
        'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.',
      ),
    ],
  },
  {
    title: t('If a child is in danger now'),
    text: [t('Call the police first. In Australia the number is 000.')],
  },
  {
    title: t('What we do'),
    text: [
      t(
        '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]',
      ),
      t('Copies on other people’s devices can’t be called back, so telling the police matters.'),
    ],
  },
  {
    title: t('Who to contact'),
    text: [`${OPERATOR}, ${CONTACT}`],
  },
];
