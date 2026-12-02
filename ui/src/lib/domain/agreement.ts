/**
 * The community agreement people accept at sign-up (ADR 0133, owner-approved 2026-12-02).
 * The owner asked for "no threats and no harassment" and nothing broader such as "hate", which
 * could be stretched to silence people. No moderator hides posts: reports are decided by the
 * members' votes (ADR 0071; owner, 2026-12-02). Raise `AGREEMENT_VERSION` when the wording changes.
 */
export const AGREEMENT_VERSION = 2;

export interface AgreementPoint {
  title: string;
  body: string;
}

export const AGREEMENT: AgreementPoint[] = [
  {
    title: 'One real person, one account',
    body: 'Accounts that act like bots get marked by members and lose their vote until a review.',
  },
  {
    title: 'Treat people decently',
    body: 'No threats and no harassment. Anyone can report a post, and the members vote on whether it stays.',
  },
  {
    title: 'Public is public, and it lasts',
    body: 'Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members.',
  },
  {
    title: 'Your recovery phrase is your account',
    body: 'Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe.',
  },
  {
    title: 'You can leave',
    body: 'Deactivate any time; your name stops showing and nobody can act as you.',
  },
];
