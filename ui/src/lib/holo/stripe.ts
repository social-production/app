/**
 * A holding body's paid Stripe donations, read by the desktop with the body's read-only key
 * (ADR 0140, native/src/stripe.rs). Browsers have no such command: they get null.
 */
interface TauriWindow {
  __TAURI_INTERNALS__?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
}

export interface StripePaid {
  /** Stripe's Checkout Session id: the payment's reference. */
  id: string;
  /** In cents. */
  amount: number;
  /** Lower-case ISO code. */
  currency: string;
  /** What the Donate link carried: `<fund id>_<code>`. */
  reference: string;
  /** Unix seconds. */
  created: number;
}

/** Paid sessions since `since` (Unix seconds), or null outside the desktop app. */
export async function stripePaid(key: string, since: number): Promise<StripePaid[] | null> {
  const internals = (window as TauriWindow).__TAURI_INTERNALS__;
  if (!internals) return null;
  return internals.invoke<StripePaid[]>('stripe_paid', { key, since });
}
