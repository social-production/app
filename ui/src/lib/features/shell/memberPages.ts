/** Pages only for people with an account (their route sits in an `AccountGate` without `guests`):
 * someone signed out who presses a link to one is asked to sign in where they are (ADR 0204).
 * tests/memberPages.test.mjs compares this list with the routes. */
export const MEMBER_PAGES = [
  '/calendar',
  '/create/channel',
  '/create/community',
  '/create/event',
  '/create/help-request',
  '/create/post',
  '/create/project',
  '/create/thread',
  '/invites',
  '/messages',
  '/notifications',
  '/people',
  '/profile',
  '/settings',
  '/urgent',
];
