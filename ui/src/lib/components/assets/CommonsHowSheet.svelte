<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';

  import '#lib/components/styles/ux/board.css';

  /**
   * What the empty commons pages open (approved drawing "First pages in the commons", 23 Dec
   * 2026): how sharing starts, and how funds work, in a few numbered steps.
   */
  let { about, onClose }: { about: 'sharing' | 'funds'; onClose: () => void } = $props();

  const sharing = [
    [
      t('Someone sets up a holding body'),
      t('A non-profit that legally holds things for everyone. The whole network votes on it.'),
    ],
    [t('It opens a commons project'), t('Anyone can join it and help look after the things.')],
    [t('Things come in'), t('People give them, or a project raises the money to buy them.')],
    [t('Anyone can ask to use them'), t('Nothing in the commons is ever sold.')],
  ];
  const funds = [
    [
      t('A project asks'),
      t('It says what it wants to buy, what it costs and by when. The project votes on it first.'),
    ],
    [
      t('People give'),
      t('Money goes straight to an approved holding body’s own account, never to the network.'),
    ],
    [
      t('It gets bought'),
      t('The money can only be spent on that one thing, and it then belongs to the commons.'),
    ],
    [t('Or everyone is paid back'), t('If the fund misses its date, donors get it all back.')],
  ];
  const steps = $derived(about === 'sharing' ? sharing : funds);
</script>

<OverlaySheet
  open
  title={about === 'sharing' ? t('How sharing starts') : t('How funds work')}
  labelledById="commons-how-title"
  rootClass="platform-board"
  {onClose}
>
  <ol class="board-steps">
    {#each steps as [title, body], i (title)}
      <li>
        <span class="board-step-num" aria-hidden="true">{i + 1}</span>
        <div>
          <b>{title}</b>
          <p>{body}</p>
        </div>
      </li>
    {/each}
  </ol>
</OverlaySheet>
