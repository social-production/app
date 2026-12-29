import { onConnectionChange, rememberedAccount, type ConnectionState } from '#lib/holo/index.ts';

/** Reactive view of the node connection for any component that shows status. */
export const connection = $state<{ current: ConnectionState }>({
  current: { status: 'connecting' },
});

onConnectionChange((state) => {
  connection.current = state;
});

/** The person here, '' for a visitor. Known before the connection for whoever was signed in last, so a
 * page this device kept shows as theirs at once, not as a visitor's first (ADR 0205). */
export function personHere(): string {
  const { current } = connection;
  if (current.status === 'connected') return current.agent;
  return current.status === 'connecting' ? (rememberedAccount() ?? '') : '';
}
