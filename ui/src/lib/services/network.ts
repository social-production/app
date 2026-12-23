/** This device's bootstrap/relay servers, in the desktop app (ADR 0091). */
export {
  checkUpdate,
  deviceStorage,
  helpNetworkState,
  inNativeApp,
  installUpdate,
  updatesByDownload,
  networkServers,
  resetNetworkServer,
  saveNetworkServer,
  setDeviceStorage,
  setHelpNetwork,
  setStartsWithComputer,
  startsWithComputer,
  testReach,
  type DeviceStorage,
  type HelpSettings,
  type HelpState,
  type NetworkServer,
  type NetworkServers,
  type Reach,
  type UpdateState,
} from '#lib/holo/index.ts';

import { networkIndex } from '#lib/holo/index.ts';
import type { NetworkSummary } from '#lib/domain/network.ts';

/** The Network page's numbers (ADR 0132): this desktop's own index first, then a gateway. */
export const networkSummary = (): Promise<NetworkSummary> => networkIndex<NetworkSummary>();
