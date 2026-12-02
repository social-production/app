/** A map pin (Map Redesign, owner 2026-11-17): a round head in its kind's colour with the
 * kind's symbol (the same set as the feed cards' icons), a white ring and a short tail.
 * Proposals and activities are a size smaller, past events are faded, and the selected pin
 * grows and names itself. A tap selects the pin (the map opens its card); it never leaves
 * the map by itself. */
import { KIND_GLYPHS, kindOfMarker } from '#lib/domain/kindGlyphs.ts';
import { buildTooltipHtml, truncate } from './markerLook.ts';
import type { MapMarker } from './types.ts';

export interface Tooltip {
  show: (html: string, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  hide: () => void;
}

export interface PinContext {
  tooltip: Tooltip;
  navigate: (href: string) => void;
  /** A tapped pin: the map selects it and shows its card. */
  select: (markerId: string) => void;
  /** A tapped stack: the map lists what's at that spot. */
  selectSpot: (markerIds: string[]) => void;
}

/** A pin's extras: its picture, and the things behind it at the same spot. */
export interface PinLook {
  picture?: string | null;
  /** The others at this spot, drawn as heads stacked behind (owner, 2026-12-02: option B). */
  behind?: { kind: string; picture: string | null }[];
  /** Tapping a stack lists its spot instead of selecting the front pin. */
  onTap?: () => void;
  /** A stack's name for screen readers ("3 things here"). */
  label?: string;
}

const cssUrl = (url: string): string => `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`;

function headParts(element: HTMLElement, look: PinLook): void {
  const face = element.querySelector('.sp-pin__face');
  const head = element.querySelector('.sp-pin__head');
  if (look.picture && head) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = look.picture;
    head.querySelector('svg')?.replaceWith(img);
    head.classList.add('has-picture');
  }
  (look.behind ?? []).slice(0, 2).forEach((other, index, all) => {
    const back = document.createElement('span');
    back.className = `sp-pin__back sp-pin__back--${all.length - index}`;
    back.style.setProperty('--pin', `var(--kind-${other.kind})`);
    if (other.picture) back.style.backgroundImage = cssUrl(other.picture);
    face?.insertBefore(back, head);
  });
}

export function isPastMarker(item: MapMarker, now = Date.now()): boolean {
  const end = Date.parse(item.endsAt ?? item.scheduledAt ?? '');
  return Number.isFinite(end) && end < now;
}

export function buildMarkerElement(
  item: MapMarker,
  highlighted: boolean,
  ctx: PinContext,
  look: PinLook = {},
): HTMLButtonElement {
  const kind = kindOfMarker(item);
  const small = kind === 'proposal' || item.entityType === 'activity';
  const element = document.createElement('button');
  element.type = 'button';
  element.className = [
    'sp-pin',
    `sp-pin--${kind}`,
    small && !highlighted ? 'sp-pin--small' : '',
    highlighted ? 'sp-pin--selected' : '',
    isPastMarker(item) ? 'sp-pin--past' : '',
    item.entityType === 'help_request' && item.precision === 'approximate' ? 'sp-pin--about' : '',
    look.behind?.length ? 'sp-pin--stack' : '',
  ]
    .filter(Boolean)
    .join(' ');
  element.setAttribute('aria-label', item.label);
  element.dataset.markerId = item.id;
  element.style.setProperty('--pin', `var(--kind-${kind})`);
  // Numbers are only on the round clusters now (owner, 2026-12-02): several things at one
  // spot stack their heads behind the front one instead of counting on a badge.
  element.innerHTML =
    (highlighted ? `<span class="sp-pin__name"></span>` : '') +
    `<span class="sp-pin__face"><span class="sp-pin__head"><svg viewBox="0 0 24 24" aria-hidden="true">${KIND_GLYPHS[kind]}</svg></span></span>` +
    `<span class="sp-pin__tail"></span>`;
  headParts(element, look);
  if (look.label) element.setAttribute('aria-label', look.label);
  const name = element.querySelector('.sp-pin__name');
  if (name) name.textContent = truncate(item.label, 32);
  const tooltipHtml = buildTooltipHtml(item);
  element.addEventListener('mouseenter', (event) => {
    if (!highlighted) ctx.tooltip.show(tooltipHtml, event.clientX, event.clientY);
  });
  element.addEventListener('mousemove', (event) => ctx.tooltip.move(event.clientX, event.clientY));
  element.addEventListener('mouseleave', () => ctx.tooltip.hide());
  element.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    ctx.tooltip.hide();
    if (look.onTap) look.onTap();
    else ctx.select(item.id);
  });
  return element;
}

/** Pins too close to tell apart, as one round count; a tap zooms in on them. */
export function buildClusterElement(count: number, onTap: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'sp-cluster';
  element.setAttribute('aria-label', `${count} places here. Zoom in`);
  element.textContent = String(count);
  element.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onTap();
  });
  return element;
}
