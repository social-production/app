/**
 * A holding body's own payment page (ADR 0140): in the desktop app, an app window with no app
 * permissions (native/src/pay.rs); in a browser, a pop-up. Returns false if the app window failed.
 */
interface TauriWindow {
  __TAURI_INTERNALS__?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
}

export async function openPaymentWindow(url: string, title: string): Promise<boolean> {
  const internals = (window as TauriWindow).__TAURI_INTERNALS__;
  if (internals) {
    try {
      await internals.invoke('open_payment', { url, title });
      return true;
    } catch {
      return false;
    }
  }
  // `noopener`: the provider's page gets no handle on this one (window.open then returns null).
  window.open(url, 'sp-pay', 'popup,width=480,height=760,noopener');
  return true;
}
