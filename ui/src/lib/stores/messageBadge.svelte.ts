/**
 * The send icon's unread count (web's unreadCounts.messages): unread messages in your shown
 * personal chats plus your project chats. The app shell refreshes it while someone is signed
 * in; the Messages page sets it from its own lists, so reading a chat clears it at once.
 */
export const messageBadge = $state<{ unread: number; projects: number }>({
  unread: 0,
  /** Your project chats' share of it: the Public tab's count until its list has been read. */
  projects: 0,
});
