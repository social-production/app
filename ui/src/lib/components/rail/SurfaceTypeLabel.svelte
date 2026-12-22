<script lang="ts">
  import { msg, t } from '#lib/i18n/index.ts';
  import KindGlyph from '#lib/components/icons/KindGlyph.svelte';
  import { kindColor, kindOfSpace } from '#lib/domain/kindGlyphs.ts';
  import SurfaceIcon from '#lib/components/icons/SurfaceIcon.svelte';
  import type { SurfaceIconId } from '#lib/components/icons/surface.ts';
  import { modeAccent, type CharterMode } from '#lib/domain/projects.ts';

  /** web's SurfaceTypeLabel for a project, an event or a help request. */
  let {
    projectMode,
    feedGlyph = false,
    meetup = false,
  }: { projectMode: CharterMode; feedGlyph?: boolean; meetup?: boolean } = $props();

  // A meetup is an event with no single date (ADR 0119).
  const kind = $derived(kindOfSpace(projectMode, meetup ? 'meetup' : null));
  const label = $derived(meetup && projectMode === 'event' ? msg('Meetup') : null);

  // web's projectSubjectLabel, and `surfaceTypeLabel('event')`.
  const LABELS: Record<CharterMode, string> = {
    proposal: msg('Proposal'),
    productive: t('Project'),
    'collective-service': t('Service'),
    'personal-service': t('Personal Service'),
    event: msg('Event'),
    'help-request': msg('Request'),
    thread: msg('Thread'),
    post: msg('Post'),
    channel: t('Channel'),
    community: t('Community'),
  };
  const typeIcon: SurfaceIconId = $derived(
    projectMode === 'event' ||
      projectMode === 'help-request' ||
      projectMode === 'channel' ||
      projectMode === 'thread' ||
      projectMode === 'post'
      ? projectMode
      : projectMode === 'community'
        ? 'community'
        : 'project',
  );
  // A feed row's glyph (owner, 2026-11-15): the mockups' own, not web's house and lines.
  const FEED_GLYPHS: Partial<Record<SurfaceIconId, SurfaceIconId>> = {
    project: 'cube',
    thread: 'bubble',
  };
  const icon = $derived(
    !feedGlyph
      ? typeIcon
      : projectMode === 'proposal'
        ? 'bulb'
        : (FEED_GLYPHS[typeIcon] ?? typeIcon),
  );
</script>

{#if feedGlyph && projectMode !== 'channel' && projectMode !== 'community'}
  <!-- A feed row's icon: the map pins' symbol on its kind's colour (Map Redesign, 2026-11-17). -->
  <span class="surface-type-label kind-tile" style={`--surface-accent: ${kindColor(kind)}`}>
    <KindGlyph {kind} size={18} />
    <span class="label-copy">{t(label ?? LABELS[projectMode] ?? projectMode)}</span>
  </span>
{:else}
  <span class="surface-type-label" style={`--surface-accent: ${modeAccent(projectMode)}`}>
    <SurfaceIcon {icon} size="sm" />
    <span class="label-copy">{t(label ?? LABELS[projectMode] ?? projectMode)}</span>
  </span>
{/if}
