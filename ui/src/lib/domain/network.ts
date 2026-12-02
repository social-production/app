/** The Network page's numbers (ADR 0132), as `/index/network` sends them. */
export interface NodeCounts {
  everything: number;
  slice: number;
  light: number;
  phones: number;
  seeds: number;
  hosted: number;
}

export interface NetworkServer {
  author: string;
  note: string;
  at: number;
}

export interface NetworkSummary {
  updatedAt: number;
  nodes: NodeCounts;
  fullNodes: number;
  shardAt: number;
  sharding: boolean;
  totalBytes: number;
  fewestCopies: number;
  servers: NetworkServer[];
  desktopsOnline: number;
  readyDesktops: number;
  readyServers: number;
  versions: string[];
}

/** Nodes heard from in the last day, every kind. */
export const nodesOnline = (n: NodeCounts): number =>
  n.everything + n.slice + n.light + n.phones + n.seeds;

/** "412 MB", "1.4 GB": bytes for people. */
export function bytesLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${Math.round(bytes / 1024 ** 2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

/** The copies a public space has: healthy at 3 or more while every full node keeps it all. */
export const copiesHealthy = (s: NetworkSummary): boolean => s.sharding || s.fewestCopies >= 3;

/** A server's address from its announcement (`{"bootstrap":…}`), or its raw note. */
export function serverAddress(note: string): string {
  try {
    const parsed = JSON.parse(note) as { bootstrap?: string; relay?: string };
    return parsed.bootstrap ?? parsed.relay ?? note;
  } catch {
    return note;
  }
}
