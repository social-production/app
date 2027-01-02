/**
 * The other side hung up, as the sound's own connection tells it: within a moment, where the signal
 * that says so may take seconds (7 on the owner's computer, 1 Jan 2027). A browser's own states only
 * change 7 s later. Null while there is no connection yet, and in the Linux app, whose engine doesn't
 * tell: there the signal ends the call.
 */
export function onHungUp(peer: RTCPeerConnection, then: () => void): (() => void) | null {
  const line = peer.getSenders?.()[0]?.transport;
  if (!line) return null;
  const look = (): void => void (line.state === 'closed' && then());
  line.addEventListener('statechange', look);
  return () => line.removeEventListener('statechange', look);
}
