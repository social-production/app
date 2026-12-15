import type { PhaseMenuItem } from '#lib/components/governance/PhaseMenu.svelte';
import { t } from '#lib/i18n/index.ts';

/**
 * The calendar's Add ▾ beyond Activity (owner, 2026-12-02 and 9 Dec): a software project's Pull
 * request, "Produced for distribution" once a distribution plan allows any method, and a collective
 * service's request items.
 */
export function takePartAdds(
  pullRequest: (() => void) | null,
  produced: (() => void) | null,
  more: PhaseMenuItem[] = [],
): PhaseMenuItem[] | undefined {
  const adds: PhaseMenuItem[] = [];
  if (produced) {
    adds.push({
      id: 'produced',
      glyph: '⇪',
      label: t('Produced for distribution'),
      detail: t('Something that was made, ready to share. Members confirm it.'),
      onSelect: produced,
    });
  }
  if (pullRequest) {
    adds.push({
      id: 'pull-request',
      glyph: '⑂',
      label: t('Pull request'),
      detail: t('Propose a change to the code for members to vote on.'),
      onSelect: pullRequest,
    });
  }
  adds.push(...more);
  return adds.length > 0 ? adds : undefined;
}
