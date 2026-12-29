<script lang="ts">
  import { blockedSet } from '#lib/services/blocks.ts';
  import { t } from '#lib/i18n/index.ts';
  import ChatPanel from '#lib/components/chat/ChatPanel.svelte';
  import { ChatModeration } from '#lib/components/chat/chatModeration.svelte.ts';
  import { ChatState } from '#lib/components/chat/chatState.svelte.ts';
  import { MentionSource } from '#lib/components/chat/mentionSource.svelte.ts';
  import { projectAttachmentBlob } from '#lib/services/attachments.ts';
  import { deleteMessage, listMessages, postMessage } from '#lib/services/chat.ts';
  import { isPrivateSeed } from '#lib/domain/projects.ts';
  import { olderProjectMessages } from '#lib/services/olderMessages.ts';
  import { explain } from '#lib/services/errors.ts';
  import { mentionPool } from '#lib/services/messages.ts';
  import { moderated } from '#lib/domain/moderation.ts';
  import { getMessageModeration, reportMessage, voteOnReport } from '#lib/services/moderation.ts';
  import { notifyMentions } from '#lib/services/notices.ts';
  import { namesAsTheyCome } from '#lib/services/names.ts';
  import { viewer } from '#lib/services/people.ts';
  import { replyNotice } from '#lib/services/pushAsks.ts';
  import { noteComment, unnoteComment } from '#lib/services/profileNotes.ts';
  import { markProjectChatRead } from '#lib/services/publicChats.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';

  /** web's ProjectChatTab: the project's "# project-chat", polled while the tab is open. */
  interface Props {
    projectId: string;
    /** The project's network seed: its read mark's key (ADR 0044). */
    seed: string;
    /** Names the project page already knows, by agent key. */
    names: Record<string, string>;
    fullscreen: boolean;
    active: boolean;
    /** web's `?comment=` link: the message to show first. */
    highlighted: string | null;
    onWrote: () => void;
    /** web's wording: EventChatTab and the help request page name their chat differently. */
    copy?: { title: string; placeholder: string; empty: string } | undefined;
  }

  let {
    projectId,
    seed,
    names,
    fullscreen,
    active,
    highlighted,
    onWrote,
    copy = {
      title: t('# project-chat'),
      placeholder: t('Message the project...'),
      empty: t('No project chat yet.'),
    },
  }: Props = $props();

  let blocked = $state<ReadonlySet<string>>(new Set());
  $effect(() => void blockedSet().then((b) => (blocked = b)));

  // The page mounts this once per project, so the first id and names are the ones to keep.
  // svelte-ignore state_referenced_locally
  const chat = new ChatState(
    {
      list: () => listMessages(projectId),
      older: (before) => olderProjectMessages(projectId, before),
      post: async (body, replyTo, files) => {
        const id = await postMessage(projectId, body, replyTo, files);
        const answered = replyTo ? chat.messages.find((m) => m.id === replyTo)?.author : null;
        await noteComment(projectId, id, body, answered ?? null, files.length);
        // web's reply card goes to the replied-to author, else the owner; tell them (ADR 0108).
        const link = `${location.pathname}?tab=chat&comment=${encodeURIComponent(id)}`;
        void replyNotice(projectId, answered ?? null, body, link);
        notifyMentions(mentions.mentioned(body), 'in a project chat', body, link);
        return id;
      },
      file: (attachment) => projectAttachmentBlob(projectId, attachment),
      remove: async (id) => {
        await deleteMessage(projectId, id);
        await unnoteComment(id);
      },
      viewer,
      names: namesAsTheyCome,
      explain,
    },
    names,
  );
  const reports = new ChatModeration({
    read: (ids) => getMessageModeration(projectId, ids),
    report: (message, reason, description) =>
      reportMessage(projectId, message, reason, description),
    vote: (report, yes) => voteOnReport(projectId, report, yes),
  });
  const lines = $derived(moderated(chat.lines, reports.byId));

  $effect(() => {
    const ids = chat.messages.map((m) => m.id);
    if (!active) return;
    void reports.refresh(ids);
    const timer = setInterval(() => void reports.refresh(ids, true), 30_000);
    return () => clearInterval(timer);
  });

  // Guests read the chat; sending shows web's sign-in notice.
  const guest = $derived(connection.current.status !== 'connected');
  let compact = $state(false);
  const embedded = $derived(compact || fullscreen);

  $effect(() => {
    const media = window.matchMedia('(max-width: 1080px)');
    const apply = (): void => {
      compact = media.matches;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  });

  $effect(() => {
    if (active) chat.start(() => active);
  });

  $effect(() => () => chat.dispose());

  // People in this project come first in @mention suggestions (ADR 0047).
  const mentions = new MentionSource(
    () => mentionPool(),
    () => ({ me: chat.me, agents: Object.keys(chat.names), names: chat.names }),
  );

  $effect(() => {
    if (!guest) mentions.watch(chat.messages.map((m) => m.body));
  });

  // web's LinkedChatReadMarker: reading the Chat tab clears the project in Messages' Public tab.
  $effect(() => {
    const newest = chat.messages.at(-1)?.createdAt;
    if (active && newest && !guest) void markProjectChatRead(seed, newest);
  });
</script>

<section
  class="chat-shell"
  class:chat-shell-compact={embedded}
  class:chat-shell-fullscreen={fullscreen}
>
  <ChatPanel
    {blocked}
    {lines}
    title={copy.title}
    placeholder={copy.placeholder}
    submitLabel={t('Send')}
    emptyCopy={chat.loaded ? copy.empty : ''}
    {embedded}
    fitViewport={embedded}
    showHeader={false}
    paused={chat.paused}
    error={chat.error}
    onSend={(body, replyTo, files) => chat.send(body, replyTo, files)}
    fileUrl={chat.fileUrl}
    history={chat.history}
    onDelete={(id) => chat.remove(id)}
    reports={{
      report: reports.report,
      vote: reports.vote,
      hidden: isPrivateSeed(seed),
      explain,
      signedIn: () => requireViewer('Sign in to report this comment.'),
    }}
    {highlighted}
    {onWrote}
    mentionSearch={guest ? null : mentions.search}
    mentionAgent={mentions.agentOf}
    signIn={guest ? () => void requireViewer('Sign in to send a message.') : null}
  />
</section>
