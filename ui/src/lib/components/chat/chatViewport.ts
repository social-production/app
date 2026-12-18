/**
 * web LiveChatPanel's syncPanelHeight: on phones the panel fills the space under the top bar,
 * and while the keyboard is open it is pinned above it. Returns whether the keyboard is open.
 */

const PINNED = ['position', 'left', 'right', 'top', 'bottom', 'height', 'maxHeight', 'zIndex'];

function topbarPx(): number {
  return document.querySelector<HTMLElement>('.topbar')?.getBoundingClientRect().height ?? 0;
}

function clearPinned(panel: HTMLElement): void {
  for (const key of PINNED) panel.style.setProperty(key.replace(/[A-Z]/g, '-$&').toLowerCase(), '');
}

function typing(): boolean {
  const active = document.activeElement;
  return (
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLInputElement ||
    (active instanceof HTMLElement && active.isContentEditable)
  );
}

function pinAboveKeyboard(panel: HTMLElement, viewportHeight: number, offsetTop: number): void {
  const bar = topbarPx();
  const top = Math.max(offsetTop + bar, offsetTop);
  const bottomGap = Math.max(0, window.innerHeight - offsetTop - viewportHeight);
  Object.assign(panel.style, {
    position: 'fixed',
    left: '0',
    right: '0',
    top: `${Math.floor(top)}px`,
    bottom: `${Math.floor(bottomGap)}px`,
    height: 'auto',
    maxHeight: 'none',
    zIndex: '40',
  });
  panel.style.setProperty(
    '--chat-panel-height',
    `${Math.floor(Math.max(viewportHeight - bar, 240))}px`,
  );
}

export function syncPanelHeight(
  panel: HTMLElement,
  options: { embedded: boolean; fitViewport: boolean },
): boolean {
  const vv = window.visualViewport;
  const viewportHeight = vv?.height ?? window.innerHeight;
  const offsetTop = vv?.offsetTop ?? 0;
  const keyboardOpen = Boolean(vv && window.innerHeight - vv.height > 120 && typing());

  if (options.embedded) {
    // The project page sizes the chat shell; keep the panel filling it.
    clearPinned(panel);
    return keyboardOpen;
  }
  if (!options.fitViewport) {
    panel.style.removeProperty('--chat-panel-height');
    return keyboardOpen;
  }
  if (keyboardOpen) {
    pinAboveKeyboard(panel, viewportHeight, offsetTop);
    return keyboardOpen;
  }
  clearPinned(panel);
  const topOffset = Math.max(panel.getBoundingClientRect().top, topbarPx() + 12);
  const height = Math.max(viewportHeight - topOffset, 320);
  panel.style.setProperty('--chat-panel-height', `${Math.floor(height)}px`);
  return keyboardOpen;
}

/** web's scroll to a message: centre it in the chat log. */
export function centerIn(log: HTMLElement, target: HTMLElement, behavior: ScrollBehavior): void {
  const bounds = log.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  const top = box.top - bounds.top + log.scrollTop - log.clientHeight / 2 + box.height / 2;
  log.scrollTo({ top: Math.max(top, 0), behavior });
}

/** A linked message centred, and kept there while photos and sizing above it land, until the
 * reader touches or scrolls the log (owner, 2026-12-17). */
export function centerAndHold(log: HTMLElement, target: HTMLElement): void {
  const apply = (): void => centerIn(log, target, 'auto');
  apply();
  hold(log, apply, 4000);
}

/** To the newest message, again after layout settles. */
export function scrollToEnd(log: HTMLElement | undefined): void {
  if (!log) return;
  const apply = (): void => {
    log.scrollTop = log.scrollHeight;
  };
  apply();
  requestAnimationFrame(apply);
  stickToEnd(log, apply);
}

/** Photos and the panel's own sizing land after the first jump, which left a chat opened
 * part-way up (owner, 2026-11-23). For a moment the log stays at its end while it grows,
 * unless the reader touches or scrolls it themselves. */
function stickToEnd(log: HTMLElement, apply: () => void): void {
  hold(log, apply, 2500);
}

/** Re-applies `apply` while the log or its contents resize, for `ms` or until the reader acts. */
function hold(log: HTMLElement, apply: () => void, ms: number): void {
  if (typeof ResizeObserver === 'undefined') return;
  const observer = new ResizeObserver(apply);
  const stop = (): void => {
    observer.disconnect();
    for (const event of ['wheel', 'touchstart', 'keydown'] as const)
      log.removeEventListener(event, stop);
  };
  observer.observe(log);
  for (const child of Array.from(log.children)) observer.observe(child);
  for (const event of ['wheel', 'touchstart', 'keydown'] as const)
    log.addEventListener(event, stop, { passive: true });
  setTimeout(stop, ms);
}

/** Where web's bubble menu opens: below the pointer, above it near the bottom, inside the
 * window's right edge. */
export function menuPlacement(event: MouseEvent): { x: number; y: number } {
  const [width, height, gap] = [220, 300, 8];
  let x = event.clientX;
  let y = event.clientY + gap;
  const below = window.innerHeight - event.clientY;
  if (below < height + gap && event.clientY > below) y = Math.max(8, event.clientY - gap - height);
  if (x + width > window.innerWidth - 8) x = Math.max(8, window.innerWidth - 8 - width);
  return { x, y };
}
