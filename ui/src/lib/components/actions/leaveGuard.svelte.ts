/**
 * Leaving a form with something typed asks first (ADR 0192). The guard watches the text fields
 * inside one element: a field counts as typed when the person changed it and it differs from what
 * it said before. Searches don't count, nor do switches and choices.
 */
type Field = HTMLInputElement | HTMLTextAreaElement;

const TEXT = new Set(['text', 'url', 'email', 'number', 'tel', 'password']);

function textField(target: EventTarget | null): Field | null {
  if (target instanceof HTMLTextAreaElement) return target;
  if (!(target instanceof HTMLInputElement) || !TEXT.has(target.type)) return null;
  // A search, or a field a sheet acts on as soon as it is typed (the map's distance).
  return ['search', 'done'].includes(target.enterKeyHint) ? null : target;
}

export class LeaveGuard {
  /** The question is on the screen. */
  asking = $state(false);

  /** What each field said before the person changed it, and what it said last. */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- read when leaving, never rendered
  private readonly before = new Map<Field, string>();
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- the same
  private readonly after = new Map<Field, string>();
  private go: (() => void) | null = null;

  /** `steps`: a field that left the screen with its step still counts. */
  constructor(private readonly steps: () => boolean = () => false) {}

  /** Attach to the element around the fields. Forgets everything when it goes away. */
  watch = (node: HTMLElement): (() => void) => {
    const seen = (target: EventTarget | null): void => {
      const field = textField(target);
      if (field && !this.after.has(field)) this.before.set(field, field.value);
    };
    const focus = (event: Event): void => seen(event.target);
    const input = (event: Event): void => {
      const field = textField(event.target);
      if (field) this.after.set(field, field.value);
    };
    // A field that takes the focus as it appears did so before anyone listened.
    for (const field of node.querySelectorAll('input, textarea')) seen(field);
    node.addEventListener('focusin', focus);
    node.addEventListener('input', input);
    return () => {
      node.removeEventListener('focusin', focus);
      node.removeEventListener('input', input);
      this.forget();
    };
  };

  get typed(): boolean {
    return [...this.after].some(([field, last]) => {
      if (!field.isConnected && !this.steps()) return false;
      const now = field.isConnected ? field.value : last;
      return now.trim() !== (this.before.get(field) ?? '').trim();
    });
  }

  /** Leave now, or ask first when something was typed. */
  leave(go: () => void, typed = this.typed): void {
    this.go = go;
    if (typed) this.asking = true;
    else this.discard();
  }

  discard(): void {
    const go = this.go;
    this.forget();
    go?.();
  }

  keep(): void {
    this.asking = false;
    this.go = null;
  }

  private forget(): void {
    this.keep();
    this.before.clear();
    this.after.clear();
  }
}
