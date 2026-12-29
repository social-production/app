import { t } from '#lib/i18n/index.ts';

/**
 * The community agreement people accept at sign-up (ADR 0133, owner-approved 2026-12-02).
 * The owner asked for "no threats and no harassment" and nothing broader such as "hate", which
 * could be stretched to silence people. Google Play wants forbidden content named (owner,
 * 24 Dec 2026). No moderator hides posts: reports are decided by the
 * members' votes (ADR 0071; owner, 2026-12-02). Raise `AGREEMENT_VERSION` when the wording changes.
 */
export const AGREEMENT_VERSION = 4;

export interface AgreementPoint {
  title: string;
  body: string;
}

export const AGREEMENT: AgreementPoint[] = [
  {
    title: t('One real person, one account'),
    body: t(
      'Accounts that act like bots get marked by members and lose their vote until a review.',
    ),
  },
  {
    title: t('Treat people decently'),
    body: t(
      'No threats and no harassment. Anyone can report a post, and the members vote on whether it stays.',
    ),
  },
  {
    title: t('Never allowed'),
    body: t('Sexual content involving children, scams, and anything else that is against the law.'),
  },
  {
    title: t('Public is public, and it lasts'),
    body: t(
      'Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members.',
    ),
  },
  {
    title: t('Your recovery phrase is your account'),
    body: t(
      'Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe.',
    ),
  },
  {
    title: t('You can leave'),
    body: t(
      'Delete your account any time in Settings. Your profile and your own posts go with it.',
    ),
  },
];
