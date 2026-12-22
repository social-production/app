import { t } from '#lib/i18n/index.ts';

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
  /** Seeds heard nearly every hour of the last week (missing from older indexes). */
  alwaysOnSeeds?: number;
  /** Desktops keeping everything, heard nearly every hour of the last week. */
  alwaysOnDesktops?: number;
  alwaysOnGoal?: number;
}

/** Computers that keep the data up: always on and keeping everything (owner, 2026-12-02). */
export interface AlwaysOn {
  seeds: number;
  desktops: number;
  total: number;
  goal: number;
  /** Desktops heard in the last day that aren't always on. */
  sometimes: number;
}

export function alwaysOn(s: NetworkSummary): AlwaysOn {
  const seeds = s.alwaysOnSeeds ?? 0;
  const desktops = s.alwaysOnDesktops ?? 0;
  return {
    seeds,
    desktops,
    total: seeds + desktops,
    goal: s.alwaysOnGoal ?? 10,
    sometimes: Math.max(0, s.desktopsOnline - desktops),
  };
}

/** "412 MB", "1.4 GB": bytes for people. */
export function bytesLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return t('{n} KB', { n: Math.max(1, Math.round(bytes / 1024)) });
  if (bytes < 1024 ** 3) return t('{n} MB', { n: Math.round(bytes / 1024 ** 2) });
  return t('{n} GB', { n: (bytes / 1024 ** 3).toFixed(1) });
}

/** A server's address from its announcement (`{"bootstrap":…}`), or its raw note. */
export function serverAddress(note: string): string {
  try {
    const parsed = JSON.parse(note) as { bootstrap?: string; relay?: string };
    return parsed.bootstrap ?? parsed.relay ?? note;
  } catch {
    return note;
  }
}
