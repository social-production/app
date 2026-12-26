<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { ChatLine } from '#lib/domain/chat.ts';

  import '#lib/components/styles/ux/chatdeleted.css';

  import { callLineText, formatMessageTime } from './chatFormat.ts';

  /** web's centred chat lines: a finished call ("Voice call · 4:12", ADR 0051), a leave
   * ("<name> left the group."), or where one of the two deleted the chat (ADR 0197). */
  let { message }: { message: ChatLine } = $props();
</script>

{#if message.kind === 'call'}
  <div
    id={`comment-${message.id}`}
    class="call-line"
    class:missed={message.call?.outcome !== 'completed'}
  >
    <span aria-hidden="true">📞</span>
    <span>{callLineText(message)}</span>
    <span class="message-time">{formatMessageTime(message.createdAt)}</span>
  </div>
{:else if message.kind === 'deleted'}
  <div id={`comment-${message.id}`} class="call-line system-line deleted-line">
    <span
      >{message.own
        ? t('You deleted the earlier messages. {name} still has them.', { name: message.body })
        : t('{name} deleted the messages above. You still have them.', {
            name: message.authorName,
          })}</span
    >
  </div>
{:else}
  <div id={`comment-${message.id}`} class="call-line system-line">
    <span>{t('{name} left the group.', { name: message.authorName })}</span>
    <span class="message-time">{formatMessageTime(message.createdAt)}</span>
  </div>
{/if}
