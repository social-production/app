import type {
  CallLine,
  ChatKindOfLine,
  ChatMessage,
  ChatPlace,
  OlderMessages,
} from '#lib/domain/chat.ts';
import type {
  ChatKind,
  ChatPin,
  ChatSummary,
  Contact,
  ListPrefs,
  NewChat,
} from '#lib/domain/messages.ts';
import {
  admitWith,
  callCell,
  callZome,
  conversationCell,
  hashToString,
  newChatSeed,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { uploadFiles } from './attachments.ts';
import { olderInput, toChatMessage, toOlder, type MessageWire, type OlderWire } from './chat.ts';
import type { MentionPool } from '#lib/domain/mentions.ts';
import { followCircles } from './follows.ts';
import { listPeople, myAgent, namesOf } from './people.ts';

interface InvitationWire {
  from: AgentPubKey;
  seed: string;
  at: number;
  proof: Uint8Array | null;
}

interface SummaryWire {
  kind: ChatKind;
  creator: AgentPubKey;
  manager: AgentPubKey | null;
  managers?: AgentPubKey[];
  picture?: Uint8Array | null;
  members: AgentPubKey[];
  title: string | null;
  last: {
    author: AgentPubKey;
    preview: string;
    created_at: number;
    kind: ChatKindOfLine;
  } | null;
  unread: number;
  member: boolean;
  can_pin: boolean;
  pinned: boolean;
  muted: boolean;
  hidden: boolean;
}

interface PinWire {
  message: ActionHash;
  preview: string;
}

/** The base conversation cell: everyone's inbox of chat invitations (ADR 0043). */
const inbox = <T>(fn: string, payload?: unknown): Promise<T> =>
  callZome<T>('conversation', 'messages', fn, payload);

const chat = async <T>(seed: string, fn: string, payload?: unknown): Promise<T> =>
  callCell<T>(await conversationCell(seed), 'messages', fn, payload);

/** Everything in your inbox, each once: chat and private-event seeds (ADR 0043, 0061). */
export async function inboxInvitations(): Promise<{ seed: string; from: string; at: number }[]> {
  const wire = await inbox<InvitationWire[]>('inbox');
  for (const i of wire) if (i.proof) admitWith(i.seed, i.proof);
  return wire.map((i) => ({ seed: i.seed, from: hashToString(i.from), at: i.at }));
}

/** A chat seed is `<creator>.direct|group.<nonce>`; private events share the inbox. */
const isChatSeed = (seed: string) => /^[^.]+\.(direct|group)\./.test(seed);

/** Every chat you're in, each once: their seeds and when the invitation came. */
export async function myChats(): Promise<{ seed: string; at: number }[]> {
  return (await inboxInvitations())
    .filter((i) => isChatSeed(i.seed))
    .map(({ seed, at }) => ({ seed, at }));
}

const pictures = new Map<string, { size: number; url: string }>();

/** One object URL per group photo, replaced (and the old one freed) when it changes. */
function pictureUrl(seed: string, bytes: Uint8Array): string {
  const known = pictures.get(seed);
  if (known?.size === bytes.length) return known.url;
  if (known) URL.revokeObjectURL(known.url);
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: 'image/jpeg' }));
  pictures.set(seed, { size: bytes.length, url });
  return url;
}

export async function chatSummary(seed: string, invitedAt: number): Promise<ChatSummary> {
  const s = await chat<SummaryWire>(seed, 'summary');
  return {
    id: seed,
    kind: s.kind,
    creator: hashToString(s.creator),
    manager: s.manager && hashToString(s.manager),
    managers: (s.managers ?? []).map(hashToString),
    picture: s.picture ? pictureUrl(seed, s.picture) : null,
    members: s.members.map(hashToString),
    title: s.title,
    last: s.last && {
      author: hashToString(s.last.author),
      preview: s.last.preview,
      createdAt: s.last.created_at,
      kind: s.last.kind,
    },
    unread: s.unread,
    invitedAt,
    member: s.member,
    canPin: s.can_pin,
    pinned: s.pinned,
    muted: s.muted,
    hidden: s.hidden,
  };
}

/** Start a chat (web's start_direct/create_group_conversation): invite everyone, send each
 * (and yourself, for your other devices) the seed, then post the first message. Returns its id. */
export async function startChat(
  kind: ChatKind,
  members: string[],
  title: string | null,
  body: string | null,
  /** A seed worked out ahead (a request's planners' chat, ADR 0113); else a new one. */
  given?: string,
): Promise<string> {
  const me = await myAgent();
  const seed = given ?? newChatSeed(me, kind);
  await chat<null>(seed, 'start_chat', { members: members.map(stringToHash), title });
  for (const to of [me, ...members]) await invite(seed, to, to !== me);
  if (body !== null) await postChatMessage(seed, body, null);
  return seed;
}

export async function listChatMessages(seed: string): Promise<ChatMessage[]> {
  return (await chat<MessageWire[]>(seed, 'list_messages')).map(toChatMessage);
}

/** A direct or group chat's messages before `before`, back to the first (ADR 0171). */
export async function olderChatMessages(
  seed: string,
  before: ChatPlace | null,
  limit?: number,
): Promise<OlderMessages> {
  return toOlder(await chat<OlderWire>(seed, 'older_messages', olderInput(before, limit)));
}

/** A message, with any photos and files written first (ADR 0049). */
export async function postChatMessage(
  seed: string,
  body: string,
  replyTo: string | null,
  files: File[] = [],
): Promise<string> {
  const attachments = files.length ? await uploadFiles(seed, files) : [];
  const id = await chat<ActionHash>(seed, 'post_message', {
    body,
    reply_to: replyTo ? stringToHash(replyTo) : null,
    attachments,
  });
  return hashToString(id);
}

export async function deleteChatMessage(seed: string, id: string): Promise<void> {
  await chat<null>(seed, 'delete_message', stringToHash(id));
}

/** web's `edit_message`: a new text for your own message. */
export async function editChatMessage(seed: string, id: string, body: string): Promise<void> {
  await chat<null>(seed, 'edit_message', { id: stringToHash(id), body });
}

/** web's pin_message / unpin_message (at most 5). */
export async function pinChatMessage(seed: string, id: string, pinned: boolean): Promise<void> {
  await chat<null>(seed, 'pin_message', { id: stringToHash(id), pinned });
}

/** The pinned messages, oldest pin first. */
export async function chatPins(seed: string): Promise<ChatPin[]> {
  const wire = await chat<PinWire[]>(seed, 'pins');
  return wire.map((p) => ({ messageId: hashToString(p.message), preview: p.preview }));
}

/** web's set_conversation_preferences: your own pin, mute and delete (hide). */
export async function setChatPrefs(seed: string, prefs: ListPrefs): Promise<void> {
  await chat<null>(seed, 'set_prefs', {
    pinned: prefs.pinned ?? null,
    muted: prefs.muted ?? null,
    hidden: prefs.hidden ?? null,
  });
}

/** web's rename_group_conversation (the manager only). */
export async function renameGroup(seed: string, title: string): Promise<void> {
  await chat<null>(seed, 'rename_group', title);
}

/** web's add_group_member: invite them in the chat, then send them its seed. */
export async function addGroupMember(seed: string, agent: string): Promise<void> {
  await chat<null>(seed, 'add_member', stringToHash(agent));
  await invite(seed, agent, true);
}

/** Send `to` the chat's seed through the inbox, with the admission they join with (D5). */
async function invite(seed: string, to: string, admit: boolean): Promise<void> {
  const proof = admit ? await chat<Uint8Array>(seed, 'admit', stringToHash(to)) : null;
  await inbox<null>('send_invite', { to: stringToHash(to), seed, proof });
}

export async function removeGroupMember(seed: string, agent: string): Promise<void> {
  await chat<null>(seed, 'remove_member', stringToHash(agent));
}

/** web's leave_group: a leaving manager hands the group to the longest-standing member. */
export async function leaveGroup(seed: string): Promise<void> {
  await chat<null>(seed, 'leave');
}

/** A private read mark (web's mark_conversation_as_read), and in a direct chat a read receipt
 * for the other person; written only when something is unread. */
export async function markChatRead(seed: string): Promise<void> {
  await chat<null>(seed, 'mark_read');
}

/** How far the other person in a direct chat has read (web's `peer_read_at`), in
 * milliseconds; `null` before they have read anything. */
export async function chatPeerReadAt(seed: string): Promise<number | null> {
  const at = await chat<number | null>(seed, 'peer_read_at');
  return at === null ? null : at / 1000;
}

/** web's `log_call`: a finished call's line in a direct chat (ADR 0051). Either phone may
 * report it; the first report shows. */
export async function logChatCall(
  seed: string,
  callId: string,
  outcome: CallLine['outcome'],
  seconds: number,
): Promise<void> {
  await chat<null>(seed, 'log_call', {
    call_id: callId,
    outcome,
    seconds: outcome === 'completed' ? Math.min(Math.round(seconds), 24 * 3600) : 0,
  });
}

/** Everyone with a profile, by name, for the compose sheet's suggestions. */
export async function contacts(): Promise<Contact[]> {
  const agents = await listPeople();
  const names = await namesOf(agents);
  return agents.map((agent) => ({ agent, name: names[agent] ?? 'Unnamed' }));
}

/**
 * What @mention suggestions draw on (ADR 0047): the directory, your follows, and the people in
 * the chats you are in. `known` saves reading every chat when the caller already has the list.
 */
export async function mentionPool(known?: ChatSummary[]): Promise<MentionPool> {
  const chats = async (): Promise<ChatSummary[]> => {
    if (known) return known;
    const invites = await myChats();
    const settled = await Promise.allSettled(invites.map((i) => chatSummary(i.seed, i.at)));
    return settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  };
  const [people, mine, follows] = await Promise.all([contacts(), chats(), followCircles()]);
  return { people, ...follows, partners: mine.filter((c) => c.member).flatMap((c) => c.members) };
}

/**
 * Start what the compose sheet asked for, or post into the direct chat you already have with
 * that person (web's start_direct_conversation reuses it). `known` saves reading every chat
 * when the caller already has the list. Returns the chat's id.
 */
export async function sendNewChat(
  chat: NewChat,
  known?: ChatSummary[],
  files: File[] = [],
): Promise<string> {
  const [only] = chat.members;
  if (chat.kind === 'direct' && only) {
    const chats =
      known ??
      (await Promise.all(
        (await myChats()).map((c) => chatSummary(c.seed, c.at).catch(() => null)),
      ));
    const existing = chats.find(
      (c) => c?.kind === 'direct' && c.members.length === 2 && c.members.includes(only.agent),
    );
    if (existing) {
      await postChatMessage(existing.id, chat.body, null, files);
      return existing.id;
    }
  }
  const members = chat.members.map((m) => m.agent);
  // A group may start empty (New group names it and creates it; the first message follows).
  const seed = await startChat(chat.kind, members, chat.title || null, null);
  if (chat.body || files.length > 0) await postChatMessage(seed, chat.body, null, files);
  return seed;
}
