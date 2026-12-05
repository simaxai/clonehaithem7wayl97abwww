/**
 * SIMAX X99 — Advanced Clone Features
 *
 * 1. Dry Run   — full pipeline simulation with zero API writes
 * 2. Clone Queue — multi-server sequential clone scheduler
 * 3. Smart Diff  — deep structural comparison (source vs destination)
 * 4. Conflict Detector — find name collisions before the wipe
 * 5. Metric Snapshot — capture guild KPIs for before/after reporting
 */
import type { GuildSnapshot, CloneOptions, Strategy, Speed } from "./cloner";

// ─── TYPES ──────────────────────────────────────────────────────────────────

export interface DryRunResult {
  wouldCreate: { roles: number; channels: number; emojis: number; stickers: number };
  wouldDelete: { roles: number; channels: number; emojis: number; stickers: number };
  warnings: string[];
  estimatedSeconds: number;
}

export interface QueueEntry {
  id: string;
  label: string;
  sourceId: string;
  destId: string;
  options: CloneOptions;
  strategy: Strategy;
  speed: Speed;
  status: "pending" | "running" | "done" | "failed";
  error?: string;
}

export interface DiffSection {
  key: string;
  label: string;
  srcOnly: string[];   // items in source but not destination
  dstOnly: string[];   // items in destination but not source
  both: string[];      // items in both (by name)
  matchPct: number;    // 0–100 similarity
}

export interface GuildDiff {
  roles: DiffSection;
  channels: DiffSection;
  emojis: DiffSection;
  stickers: DiffSection;
  overallMatchPct: number;
}

export interface ConflictReport {
  roleConflicts: string[];
  channelConflicts: string[];
  emojiConflicts: string[];
  total: number;
}

export interface GuildMetrics {
  guildId: string;
  guildName: string;
  capturedAt: string;
  roles: number;
  managedRoles: number;
  textChannels: number;
  voiceChannels: number;
  categories: number;
  forumChannels: number;
  emojis: number;
  animatedEmojis: number;
  stickers: number;
  threads: number;
  webhooks: number;
  boostLevel: number;
}

// ─── DRY RUN ────────────────────────────────────────────────────────────────

export function computeDryRun(
  src: GuildSnapshot,
  dst: GuildSnapshot | null,
  options: CloneOptions,
  strategy: Strategy,
  speed: Speed,
): DryRunResult {
  const speedFactor = speed === "safe" ? 2.0 : speed === "normal" ? 1.0 : speed === "fast" ? 0.6 : 0.2;
  const warnings: string[] = [];

  const srcRoles = src.roles.filter((r) => r.name !== "@everyone" && !r.managed);
  const srcCh = src.channels;
  const srcEmoji = src.emojis.filter((e: any) => !e.managed);
  const srcStickers = src.stickers;

  const dstRoles = strategy === "replace" ? (dst?.roles ?? []).filter((r: any) => r.name !== "@everyone" && !r.managed) : [];
  const dstCh = strategy === "replace" ? (dst?.channels ?? []) : [];
  const dstEmoji = strategy === "replace" ? (dst?.emojis ?? []).filter((e: any) => !e.managed) : [];
  const dstStickers = strategy === "replace" ? (dst?.stickers ?? []) : [];

  // Warn about limits
  if (options.roles && srcRoles.length > 250) warnings.push(`Role count ${srcRoles.length} exceeds limit 250`);
  if (options.channels && srcCh.length > 500) warnings.push(`Channel count ${srcCh.length} exceeds limit 500`);

  // Boost mismatch
  const srcLevel = Number(src.guild.verification_level ?? 0);
  const dstLevel = Number(dst?.guild?.verification_level ?? 0);
  if (options.emojis && srcEmoji.length > 50 && dstLevel < srcLevel) {
    warnings.push(`Emoji mismatch: source has ${srcEmoji.length} but destination may only fit ${[50,100,150,250][dstLevel]}`);
  }

  const totalOps =
    (options.roles ? srcRoles.length + dstRoles.length : 0) +
    (options.channels ? srcCh.length + dstCh.length : 0) +
    (options.emojis ? srcEmoji.length + dstEmoji.length : 0) +
    (options.stickers ? srcStickers.length + dstStickers.length : 0);

  const estimatedSeconds = Math.ceil(totalOps * 0.9 * speedFactor);

  return {
    wouldCreate: {
      roles: options.roles ? srcRoles.length : 0,
      channels: options.channels ? srcCh.length : 0,
      emojis: options.emojis ? Math.min(srcEmoji.length, 50) : 0,
      stickers: options.stickers ? srcStickers.length : 0,
    },
    wouldDelete: {
      roles: strategy === "replace" && options.roles ? dstRoles.length : 0,
      channels: strategy === "replace" && options.channels ? dstCh.length : 0,
      emojis: strategy === "replace" && options.emojis ? dstEmoji.length : 0,
      stickers: strategy === "replace" && options.stickers ? dstStickers.length : 0,
    },
    warnings,
    estimatedSeconds,
  };
}

// ─── SMART DIFF ─────────────────────────────────────────────────────────────

function diffNames(srcNames: string[], dstNames: string[]): DiffSection {
  const srcSet = new Set(srcNames.map((n) => n.toLowerCase()));
  const dstSet = new Set(dstNames.map((n) => n.toLowerCase()));
  const both: string[] = [];
  const srcOnly: string[] = [];
  const dstOnly: string[] = [];
  for (const n of srcSet) {
    if (dstSet.has(n)) both.push(n);
    else srcOnly.push(n);
  }
  for (const n of dstSet) {
    if (!srcSet.has(n)) dstOnly.push(n);
  }
  const total = srcSet.size + dstSet.size;
  const matchPct = total === 0 ? 100 : Math.round((both.length * 2 * 100) / total);
  return { key: "", label: "", srcOnly, dstOnly, both, matchPct };
}

export function computeDiff(src: GuildSnapshot, dst: GuildSnapshot): GuildDiff {
  const roles = {
    ...diffNames(
      src.roles.filter((r: any) => !r.managed).map((r: any) => r.name),
      dst.roles.filter((r: any) => !r.managed).map((r: any) => r.name),
    ),
    key: "roles",
    label: "Roles",
  };
  const channels = {
    ...diffNames(
      src.channels.map((c: any) => c.name),
      dst.channels.map((c: any) => c.name),
    ),
    key: "channels",
    label: "Channels",
  };
  const emojis = {
    ...diffNames(
      src.emojis.map((e: any) => e.name),
      dst.emojis.map((e: any) => e.name),
    ),
    key: "emojis",
    label: "Emojis",
  };
  const stickers = {
    ...diffNames(
      src.stickers.map((s: any) => s.name),
      dst.stickers.map((s: any) => s.name),
    ),
    key: "stickers",
    label: "Stickers",
  };
  const overall = Math.round(
    (roles.matchPct + channels.matchPct + emojis.matchPct + stickers.matchPct) / 4,
  );
  return { roles, channels, emojis, stickers, overallMatchPct: overall };
}

// ─── CONFLICT DETECTOR ──────────────────────────────────────────────────────

export function detectConflicts(src: GuildSnapshot, dst: GuildSnapshot): ConflictReport {
  const srcRoles = new Set(src.roles.map((r: any) => r.name.toLowerCase()));
  const dstRoles = new Set(dst.roles.map((r: any) => r.name.toLowerCase()));
  const roleConflicts = [...srcRoles].filter((r) => dstRoles.has(r));

  const srcCh = new Set(src.channels.map((c: any) => c.name.toLowerCase()));
  const dstCh = new Set(dst.channels.map((c: any) => c.name.toLowerCase()));
  const channelConflicts = [...srcCh].filter((c) => dstCh.has(c));

  const srcEmoji = new Set(src.emojis.map((e: any) => e.name.toLowerCase()));
  const dstEmoji = new Set(dst.emojis.map((e: any) => e.name.toLowerCase()));
  const emojiConflicts = [...srcEmoji].filter((e) => dstEmoji.has(e));

  return {
    roleConflicts,
    channelConflicts,
    emojiConflicts,
    total: roleConflicts.length + channelConflicts.length + emojiConflicts.length,
  };
}

// ─── GUILD METRICS ──────────────────────────────────────────────────────────

export function computeMetrics(snap: GuildSnapshot): GuildMetrics {
  const roles = snap.roles.filter((r: any) => r.name !== "@everyone");
  const managedRoles = roles.filter((r: any) => r.managed).length;
  const ch = snap.channels;
  return {
    guildId: snap.guild.id,
    guildName: snap.guild.name,
    capturedAt: snap.exportedAt,
    roles: roles.length,
    managedRoles,
    textChannels: ch.filter((c: any) => c.type === 0 || c.type === 5).length,
    voiceChannels: ch.filter((c: any) => c.type === 2 || c.type === 13).length,
    categories: ch.filter((c: any) => c.type === 4).length,
    forumChannels: ch.filter((c: any) => c.type === 15 || c.type === 16).length,
    emojis: snap.emojis.filter((e: any) => !e.managed).length,
    animatedEmojis: snap.emojis.filter((e: any) => e.animated && !e.managed).length,
    stickers: snap.stickers.length,
    threads: snap.threads.length,
    webhooks: 0,
    boostLevel: Number((snap.guild as any).premium_tier ?? 0),
  };
}

// ─── CLONE QUEUE ────────────────────────────────────────────────────────────

export function makeQueueEntry(
  sourceId: string,
  destId: string,
  label: string,
  options: CloneOptions,
  strategy: Strategy,
  speed: Speed,
): QueueEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    sourceId,
    destId,
    options,
    strategy,
    speed,
    status: "pending",
  };
}

export function formatEstimate(seconds: number): string {
  if (seconds < 60) return `~${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `~${m}m` : `~${m}m ${s}s`;
}
