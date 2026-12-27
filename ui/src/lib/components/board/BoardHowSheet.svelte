<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';

  /**
   * How moderators work (Platform and Moderators mockups §3): numbered steps, the last
   * two saying plainly what a moderator does (web's explainer, ADR 0095's rules).
   */
  let { open, onClose }: { open: boolean; onClose: () => void } = $props();

  const steps = [
    [t('Volunteer'), t('Anyone can put themselves forward.')],
    [
      t('Members vote'),
      t('Every Full member can vote yes or no on each person, and change it any time.'),
    ],
    [
      t('A seat'),
      t(
        'Enough votes (sized from the people active in the last 7 days) and at least 66% yes. With nobody active in the last 7 days, a volunteer is seated straight away.',
      ),
    ],
    [
      t("A week's grace"),
      t('If votes fall short but stay mostly yes, a seat lasts a week before it is lost.'),
    ],
    [
      t('Voted out'),
      t(
        'Once as many people have voted as a seat needs, and at least three, less than 66% yes ends it at once. This goes for founders too.',
      ),
    ],
    [
      t('What moderators do'),
      t(
        'Merge the changes members approved on platform software projects. Members’ votes decide everything else, with one exception.',
      ),
    ],
    [
      t('The one exception'),
      t(
        'Founders, and moderators with enough votes (at least three), can remove reported child abuse material alone, at once. Anyone can read what they removed under Activity, and more than half of them can put it back.',
      ),
    ],
  ];
</script>

<OverlaySheet
  {open}
  title={t('How moderators work')}
  labelledById="board-how-title"
  rootClass="platform-board"
  elevated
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
