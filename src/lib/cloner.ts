/*
 * SIMAX X99 -- Discord Server Cloner
 * Author: SIMAX
 *
 * Known issues & guards:
 * - BOOST LEVEL MISMATCH: Source has more emoji slots than destination.
 *   FIX: Read premium_tier, calculate slots, truncate, skip cleanly.
 * - RATE LIMIT LOOP: 429 retried endlessly.
 *   FIX: Adaptive cooldown + exponential backoff + hard timeouts.
 * - CDN STALL: emoji/sticker/icon fetches hung forever.
 *   FIX: fetchWithTimeout(15-20s) on every CDN download.
 * - DISCORD LIMITS: 250 roles, 500 channels, 250 overwrites per channel.
 *   FIX: Pre-truncate lists before API calls.
 */
import type { Copy } from "../copy";
import { fmt } from "../copy";

// Discord Hard Limits
const LIMITS = {
  ROLES: 250,
  CHANNELS: 500,
  OVERWRITES: 250,
  STICKERS: { 0: 5, 1: 15, 2: 30, 3: 60 },
  BITRATE: { 0: 96000, 1: 128000, 2: 256000, 3: 384000 },
  EMOJIS: { 0: 50, 1: 100, 2: 150, 3: 250 } as Record<number, number>,
};

export type Mode = "live" | "demo";
export type Strategy = "replace" | "merge";
export type Speed = "safe" | "normal" | "fast" | "ultra";
export type LogLevel = "sys" | "info" | "ok" | "warn" | "err";
export type Phase =
  | "idle"
  | "verify"
  | "fetch"
  | "cleanup"
  | "roles"
  | "emojis"
  | "channels"
  | "info"
  | "integrations"
  | "stickers"
  | "threads"
  | "done";

export const PHASE_ORDER: Phase[] = [
  "verify",
  "fetch",
  "cleanup",
  "roles",
  "emojis",
  "channels",
  "info",
  "stickers",
  "integrations",
  "threads",
  "done",
];

export interface CloneOptions {
  info: boolean;
  roles: boolean;
  channels: boolean;
  emojis: boolean;
  stickers: boolean;
  threads: boolean;
  bots: boolean;
  webhooks: boolean;
  automod: boolean;
  bans: boolean;
}

export interface DiscordUser {
  id: string;
  username: string;
  global_name?: string | null;
  discriminator?: string;
  avatar?: string | null;
  bot?: boolean;
}

export interface DiscordGuildSummary {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  canManage: boolean;
}

export interface GuildSnapshot {
  version: number;
  exportedAt: string;
  guild: {
    id: string;
    name: string;
    icon?: string | null;
    iconDataUrl?: string | null;
    description?: string | null;
    verification_level?: number;
    default_message_notifications?: number;
    explicit_content_filter?: number;
  };
  roles: any[];
  channels: any[];
  emojis: any[];
  stickers: any[];
  threads: any[];
}

export interface CloneSummary {
  roles: number;
  channels: number;
  emojis: number;
  stickers: number;
  threads: number;
  webhooks: number;
  bots: number;
  bans: number;
  automod: number;
  deleted: number;
  ping: number;
}

export interface BotInvite {
  id: string;
  name: string;
  avatar: string | null;
  permissions: string;
  scopes: string;
  url: string;
}

export interface Job {
  mode: Mode;
  strategy: Strategy;
  speed: Speed;
  token: string;
  sourceId: string;
  destId: string;
  options: CloneOptions;
  snapshot?: GuildSnapshot | null;
}

export interface LogLine {
  id: number;
  t: string;
  level: LogLevel;
  text: string;
  indent?: number;
}

export interface Hooks {
  t: Copy;
  log: (level: LogLevel, text: string, indent?: number) => void;
  phase: (p: Phase) => void;
  progress: (pct: number, current?: number, total?: number) => void;
  count: (n: number) => void;
  invites: (list: BotInvite[]) => void;
  signal: AbortSignal;
}

const API = "https://discord.com/api/v10";

const SPEED_MULT: Record<Speed, number> = {
  safe: 1.55,
  normal: 1.0,
  fast: 0.55,
  ultra: 0.15,
};

export function cleanToken(raw: string): { value: string; stripped: boolean } {
  const trimmed = raw.trim();
  const strippedVal = trimmed.replace(/^["'`]+|["'`]+$/g, "").trim();
  return { value: strippedVal, stripped: strippedVal !== trimmed };
}

export function guildIconUrl(guildId: string, icon: string | null | undefined, size = 64): string | null {
  if (!icon) return null;
  const ext = icon.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/icons/${guildId}/${icon}.${ext}?size=${size}`;
}

export function userAvatarUrl(user: DiscordUser): string | null {
  if (!user.avatar) return null;
  const ext = user.avatar.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=64`;
}

export function formatUsername(user: DiscordUser): string {
  const tag = user.discriminator && user.discriminator !== "0" ? `#${user.discriminator}` : "";
  const base = `${user.username}${tag}`;
  return user.global_name && user.global_name !== user.username ? `${user.global_name} (@${base})` : base;
}

export function stamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function fmtSec(ms: number): string {
  return (Math.max(0, ms) / 1000).toFixed(1);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("aborted", "AbortError"));

    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(id);
      signal?.removeEventListener("abort", onAbort);
      reject(new DOMException("aborted", "AbortError"));
    };

    const id = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, Math.max(0, ms));

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("FileReader failed"));
    reader.readAsDataURL(blob);
  });
}

/** Rejects after `ms` so no single await can stall the pipeline forever. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = window.setTimeout(() => reject(new DOMException("timeout", "TimeoutError")), ms);
    promise.then(
      (v) => {
        window.clearTimeout(id);
        resolve(v);
      },
      (e) => {
        window.clearTimeout(id);
        reject(e);
      },
    );
  });
}

/**
 * fetch() with a hard deadline. The deadline aborts our own controller, while an
 * abort coming from the caller still surfaces as AbortError so Stop always works.
 */
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  outer?: AbortSignal,
): Promise<Response> {
  if (outer?.aborted) throw new DOMException("aborted", "AbortError");
  const ctrl = new AbortController();
  const timer = window.setTimeout(
    () => ctrl.abort(new DOMException("timeout", "TimeoutError")),
    timeoutMs,
  );
  const onOuterAbort = () => ctrl.abort();
  outer?.addEventListener("abort", onOuterAbort, { once: true });
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
    outer?.removeEventListener("abort", onOuterAbort);
  }
}

async function downloadBlob(
  url: string,
  outer?: AbortSignal,
  timeoutMs = 20000,
): Promise<Blob | null> {
  try {
    const res = await fetchWithTimeout(url, {}, timeoutMs, outer);
    if (!res.ok) return null;
    return await withTimeout(res.blob(), timeoutMs);
  } catch {
    return null;
  }
}

async function downloadDataUrl(
  url: string,
  outer?: AbortSignal,
  timeoutMs = 20000,
): Promise<string | null> {
  const blob = await downloadBlob(url, outer, timeoutMs);
  if (!blob) return null;
  try {
    return await withTimeout(blobToDataUrl(blob), timeoutMs);
  } catch {
    return null;
  }
}

function canManageGuild(owner: boolean, permissions: string | number | undefined): boolean {
  if (owner) return true;
  if (permissions === undefined) return false;
  try {
    const bits = BigInt(permissions);
    return (bits & 0x8n) !== 0n || (bits & 0x20n) !== 0n; // ADMINISTRATOR or MANAGE_GUILD
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Live Token Verification & Guild Auto-Loader                         */
/* ------------------------------------------------------------------ */

export async function verifyTokenAndGuilds(
  rawToken: string,
  mode: Mode,
  signal?: AbortSignal,
): Promise<{ user: DiscordUser; guilds: DiscordGuildSummary[] }> {
  if (mode === "demo") {
    await sleep(360, signal);
    return {
      user: { id: "100000000000000001", username: "cyerox_admin", global_name: "Cyerox Demo" },
      guilds: [
        {
          id: "723948571029384756",
          name: "Cyerox HQ (Source Template)",
          icon: null,
          owner: true,
          permissions: "8",
          canManage: true,
        },
        {
          id: "918472635401928374",
          name: "Staging Server (Destination)",
          icon: null,
          owner: true,
          permissions: "8",
          canManage: true,
        },
        {
          id: "847291038475619203",
          name: "Community Design Hub",
          icon: null,
          owner: false,
          permissions: "104324673",
          canManage: false,
        },
      ],
    };
  }

  const token = cleanToken(rawToken).value;
  if (!token) throw new Error("EMPTY_TOKEN");

  let meRes: Response;
  try {
    meRes = await fetchWithTimeout(
      `${API}/users/@me`,
      { method: "GET", headers: { Authorization: token } },
      25000,
      signal,
    );
  } catch (e) {
    if ((e as Error).name === "AbortError" && signal?.aborted) throw e;
    throw new Error("NETWORK_CORS");
  }

  if (meRes.status === 401) throw new Error("INVALID_TOKEN");
  if (!meRes.ok) {
    const d = await meRes.json().catch(() => null);
    throw new Error(d?.message ? `HTTP ${meRes.status}: ${d.message}` : `HTTP ${meRes.status}`);
  }

  const user = (await withTimeout(meRes.json(), 15000).catch(() => null)) as DiscordUser | null;
  if (!user) throw new Error("NETWORK_CORS");
  let guilds: DiscordGuildSummary[] = [];

  try {
    const gRes = await fetchWithTimeout(
      `${API}/users/@me/guilds?limit=200`,
      { method: "GET", headers: { Authorization: token } },
      25000,
      signal,
    );
    if (gRes.ok) {
      const list: any[] = await withTimeout(gRes.json(), 15000).catch(() => []);
      if (Array.isArray(list)) {
        guilds = list
          .map((g) => ({
            id: String(g.id),
            name: String(g.name),
            icon: g.icon ?? null,
            owner: Boolean(g.owner),
            permissions: String(g.permissions ?? "0"),
            canManage: canManageGuild(Boolean(g.owner), g.permissions),
          }))
          .sort((a, b) => Number(b.canManage) - Number(a.canManage) || a.name.localeCompare(b.name));
      }
    }
  } catch {
    /* guild listing is optional — user can still enter raw IDs */
  }

  return { user, guilds };
}

/* ------------------------------------------------------------------ */
/* Live Inspection & JSON Snapshot Backup / Restore                    */
/* ------------------------------------------------------------------ */

async function quickGet(token: string, endpoint: string, signal?: AbortSignal): Promise<any> {
  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${API}${endpoint}`,
      { method: "GET", headers: { Authorization: token } },
      25000,
      signal,
    );
  } catch (e) {
    if ((e as Error).name === "AbortError" && signal?.aborted) throw e;
    throw new Error("NETWORK_CORS");
  }
  if (res.status === 401) throw new Error("INVALID_TOKEN");
  if (!res.ok) return null;
  return withTimeout(res.json(), 15000).catch(() => null);
}

export async function inspectGuild(
  rawToken: string,
  guildId: string,
  mode: Mode,
  includeIconData = false,
  signal?: AbortSignal,
): Promise<GuildSnapshot> {
  if (mode === "demo") {
    await sleep(300, signal);
    const isDest = guildId === "918472635401928374";
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      guild: {
        id: guildId,
        name: isDest ? "Staging Server" : DEMO_SERVER,
        icon: null,
        verification_level: 2,
        default_message_notifications: 1,
        explicit_content_filter: 2,
      },
      roles: isDest ? DEMO_ROLES.slice(5) : DEMO_ROLES,
      channels: isDest ? DEMO_CHANNELS.slice(0, 4) : DEMO_CHANNELS,
      emojis: isDest ? DEMO_EMOJIS.slice(0, 2) : DEMO_EMOJIS,
      stickers: isDest ? [] : DEMO_STICKERS,
      threads: isDest ? [] : DEMO_THREADS,
    };
  }

  const token = cleanToken(rawToken).value;
  const guild = await quickGet(token, `/guilds/${guildId}`, signal);
  if (!guild) throw new Error(`GUILD_ACCESS:${guildId}`);

  const [roles, channels, emojis, stickers, activeThreads] = await Promise.all([
    quickGet(token, `/guilds/${guildId}/roles`, signal),
    quickGet(token, `/guilds/${guildId}/channels`, signal),
    quickGet(token, `/guilds/${guildId}/emojis`, signal),
    quickGet(token, `/guilds/${guildId}/stickers`, signal),
    quickGet(token, `/guilds/${guildId}/threads/active`, signal),
  ]);

  let iconDataUrl: string | null = null;
  if (includeIconData && guild.icon) {
    const ext = guild.icon.startsWith("a_") ? "gif" : "png";
    iconDataUrl = await downloadDataUrl(
      `https://cdn.discordapp.com/icons/${guildId}/${guild.icon}.${ext}?size=1024`,
      signal,
      20000,
    )
  }

  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    guild: {
      id: String(guild.id),
      name: String(guild.name),
      icon: guild.icon ?? null,
      iconDataUrl,
      description: guild.description ?? null,
      verification_level: guild.verification_level,
      default_message_notifications: guild.default_message_notifications,
      explicit_content_filter: guild.explicit_content_filter,
    },
    roles: Array.isArray(roles) ? roles : [],
    channels: Array.isArray(channels) ? channels : [],
    emojis: Array.isArray(emojis) ? emojis : [],
    stickers: Array.isArray(stickers) ? stickers : [],
    threads: Array.isArray(activeThreads?.threads) ? activeThreads.threads : [],
  };
}

export function downloadSnapshotJson(snap: GuildSnapshot): void {
  const safeName = snap.guild.name.replace(/[^\w\u0600-\u06FF-]+/g, "_").slice(0, 40) || "server";
  const filename = `discord-backup-${safeName}-${snap.guild.id}.json`;
  const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseSnapshotJson(text: string): GuildSnapshot | null {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !parsed.guild || typeof parsed.guild.name !== "string") {
      return null;
    }
    return {
      version: Number(parsed.version ?? 1),
      exportedAt: String(parsed.exportedAt ?? new Date().toISOString()),
      guild: {
        id: String(parsed.guild.id ?? "snapshot"),
        name: String(parsed.guild.name),
        icon: parsed.guild.icon ?? null,
        iconDataUrl: parsed.guild.iconDataUrl ?? null,
        description: parsed.guild.description ?? null,
        verification_level: parsed.guild.verification_level,
        default_message_notifications: parsed.guild.default_message_notifications,
        explicit_content_filter: parsed.guild.explicit_content_filter,
      },
      roles: Array.isArray(parsed.roles) ? parsed.roles : [],
      channels: Array.isArray(parsed.channels) ? parsed.channels : [],
      emojis: Array.isArray(parsed.emojis) ? parsed.emojis : [],
      stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
      threads: Array.isArray(parsed.threads) ? parsed.threads : [],
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Demo Fixtures (identical shape to Discord API v10)                  */
/* ------------------------------------------------------------------ */

const DEMO_SERVER = "Cyerox HQ";

const DEMO_ROLES = [
  { id: "r1", name: "Founder", color: 0xff4a17, permissions: "8", hoist: true, mentionable: true, position: 7, managed: false },
  { id: "r2", name: "Moderator", color: 0x1e2ed8, permissions: "268435456", hoist: true, mentionable: true, position: 6, managed: false },
  { id: "r3", name: "Server Bot", color: 0x8c8578, permissions: "104324608", hoist: true, mentionable: false, position: 5, managed: true },
  { id: "r4", name: "Contributor", color: 0x2b8a3e, permissions: "0", hoist: true, mentionable: false, position: 4, managed: false },
  { id: "r5", name: "Verified", color: 0x131a7a, permissions: "0", hoist: false, mentionable: true, position: 3, managed: false },
  { id: "r6", name: "Muted", color: 0x444444, permissions: "0", hoist: false, mentionable: false, position: 2, managed: false },
  { id: "r7", name: "Member", color: 0x000000, permissions: "0", hoist: false, mentionable: false, position: 1, managed: false },
  { id: "r8", name: "@everyone", color: 0x000000, permissions: "10485760", hoist: false, mentionable: false, position: 0, managed: false },
];

const DEMO_CHANNELS = [
  { id: "c1", name: "INFORMATION", type: 4, position: 0, parent_id: null, permission_overwrites: [] },
  { id: "c2", name: "welcome-and-rules", type: 0, position: 0, parent_id: "c1", topic: "Read first.", rate_limit_per_user: 0, nsfw: false, permission_overwrites: [] },
  { id: "c3", name: "announcements", type: 5, position: 1, parent_id: "c1", topic: "Staff releases", rate_limit_per_user: 0, nsfw: false, permission_overwrites: [] },
  { id: "c4", name: "COMMUNITY", type: 4, position: 1, parent_id: null, permission_overwrites: [] },
  { id: "c5", name: "general", type: 0, position: 0, parent_id: "c4", topic: "Say hi", rate_limit_per_user: 5, nsfw: false, permission_overwrites: [] },
  { id: "c6", name: "showcase", type: 15, position: 1, parent_id: "c4", topic: "Share your builds", rate_limit_per_user: 30, nsfw: false, permission_overwrites: [] },
  { id: "c7", name: "bot-commands", type: 0, position: 2, parent_id: "c4", rate_limit_per_user: 3, nsfw: false, permission_overwrites: [] },
  { id: "c8", name: "VOICE", type: 4, position: 2, parent_id: null, permission_overwrites: [] },
  { id: "c9", name: "Lounge", type: 2, position: 0, parent_id: "c8", bitrate: 64000, user_limit: 0, permission_overwrites: [] },
  { id: "c10", name: "Study Room", type: 2, position: 1, parent_id: "c8", bitrate: 96000, user_limit: 12, permission_overwrites: [] },
  { id: "c11", name: "Town Hall", type: 13, position: 2, parent_id: "c8", bitrate: 64000, permission_overwrites: [] },
];

const DEMO_EMOJIS = [
  { id: "e1", name: "cyerox_stamp", animated: false, managed: false, roles: [] },
  { id: "e2", name: "toner_ok", animated: false, managed: false, roles: [] },
  { id: "e3", name: "copy_spin", animated: true, managed: false, roles: [] },
  { id: "e4", name: "alert_mark", animated: false, managed: false, roles: [] },
  { id: "e5", name: "paper_feed", animated: true, managed: false, roles: [] },
  { id: "e6", name: "verified_ink", animated: false, managed: false, roles: ["r5"] },
];

const DEMO_STICKERS = [
  { id: "s1", name: "STAMP_DONE", description: "Done stamp", tags: "check", format_type: 1 },
  { id: "s2", name: "XEROX_WAVE", description: "Hello", tags: "wave", format_type: 2 },
  { id: "s3", name: "SHIP_IT", description: "Deploy", tags: "rocket", format_type: 1 },
];

const DEMO_THREADS = [
  { id: "th1", name: "v2-changelog-notes", type: 11, parent_id: "c5", thread_metadata: { auto_archive_duration: 1440 } },
  { id: "th2", name: "staff-migration-check", type: 12, parent_id: "c5", invitable: false, thread_metadata: { auto_archive_duration: 4320 } },
  { id: "th3", name: "my-first-template", type: 11, parent_id: "c6", thread_metadata: { auto_archive_duration: 1440 } },
];

/* ------------------------------------------------------------------ */
/* Discord API v10 Client with Bucket Pacing & Safety Fuses            */
/* ------------------------------------------------------------------ */

interface RawResult {
  ok: boolean;
  status: number;
  data: any;
  code: number | null;
  message: string;
}

class FatalCloneError extends Error {
  kind: "auth" | "ban" | "forbidden" | "network" | "rate_limit";
  constructor(kind: "auth" | "ban" | "forbidden" | "network" | "rate_limit", message = "") {
    super(message || kind);
    this.kind = kind;
  }
}

class ApiClient {
  private token: string;
  private hooks: Hooks;
  private speedMult: number;
  private consecutive403 = 0;
  private cooldownMs = 0;
  private rateLimitCount = 0;
  private consecutive429 = 0;
  private heavyCooling = false;
  private requestCount = 0;
  private totalLatencyMs = 0;
  private routeCache = new Map<string, { data: any; ts: number }>();
  private readonly CACHE_TTL = 8000; // 8s read cache for GET requests

  constructor(token: string, speed: Speed, hooks: Hooks) {
    this.token = token;
    this.hooks = hooks;
    this.speedMult = SPEED_MULT[speed];
  }

  async pace(baseMs: number, multiplier = 1.0): Promise<void> {
    if (this.heavyCooling) {
      this.hooks.log("warn", "Heavy cooling active... waiting for session reset", 1);
      await sleep(15000, this.hooks.signal);
      this.heavyCooling = false;
    }
    const jitter = 0.9 + Math.random() * 0.3;
    // Base wait + permanent adaptive cooldown, scaled by phase-specific multiplier and user-selected speed
    const wait = Math.max(
      150,
      Math.round((baseMs + this.cooldownMs) * multiplier * this.speedMult * jitter),
    );
    await sleep(wait, this.hooks.signal);
  }

  private async throttleFromHeaders(res: Response): Promise<void> {
    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining === null || parseInt(remaining, 10) > 0) return;
    const resetAfter = parseFloat(res.headers.get("x-ratelimit-reset-after") ?? "");
    if (Number.isNaN(resetAfter) || resetAfter <= 0) return;
    const waitMs = Math.min(resetAfter * 1000, 12000) + 120;
    this.hooks.log("info", fmt(this.hooks.t.logThrottle, { s: fmtSec(waitMs) }), 1);
    await sleep(waitMs, this.hooks.signal);
  }

  /** Wraps a phase block so if it exceeds 3 minutes it's force-skipped. */
  async phaseGuard<T>(phaseName: string, fn: () => Promise<T>): Promise<T | null> {
    try {
      return await withTimeout(fn(), 180_000);
    } catch (e) {
      if ((e as Error).name === "AbortError" && this.hooks.signal.aborted) throw e;
      this.hooks.log("warn", `Phase "${phaseName}" timed out after 3 minutes — skipping`);
      return null;
    }
  }

  async raw(method: string, endpoint: string, body: unknown = null): Promise<RawResult> {
    const MAX_RETRIES = 7;
    const MAX_WAIT_MS = 30000;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      if (this.hooks.signal.aborted) throw new DOMException("aborted", "AbortError");

      const headers: Record<string, string> = { Authorization: this.token };
      if (method !== "GET") {
        headers["X-Audit-Log-Reason"] = encodeURIComponent("Cloned via DiscordCloner");
      }

      const init: RequestInit = {
        method,
        headers,
        signal: this.hooks.signal,
      };

      if (body !== null && body !== undefined) {
        if (typeof FormData !== "undefined" && body instanceof FormData) {
          init.body = body;
        } else {
          headers["Content-Type"] = "application/json";
          init.body = JSON.stringify(body);
        }
      }

      const t0 = performance.now();
      let res: Response;
      try {
        res = await fetchWithTimeout(`${API}${endpoint}`, init, 30000, this.hooks.signal);
        const lat = Math.round(performance.now() - t0);
        this.requestCount++;
        this.totalLatencyMs += lat;
      } catch (e) {
        if (this.hooks.signal.aborted) throw new DOMException("aborted", "AbortError");
        const err = e as Error;
        if (err.name === "AbortError" || err.name === "TimeoutError") {
          this.hooks.log(
            "warn",
            `Request timed out on ${method} ${endpoint} — retrying (${attempt + 1}/${MAX_RETRIES})...`,
          );
          await sleep(2000, this.hooks.signal);
          continue;
        }
        throw new FatalCloneError("network", err.message);
      }

      if (res.status === 401) throw new FatalCloneError("auth");

      if (res.status === 403) {
        this.consecutive403++;
        if (this.consecutive403 >= 25) throw new FatalCloneError("forbidden");
      } else {
        this.consecutive403 = 0;
      }

      if (res.status === 429) {
        const ct = (res.headers.get("content-type") ?? "").toLowerCase();
        const isGlobal = res.headers.get("x-ratelimit-global") === "true";

        if (!ct.includes("application/json")) throw new FatalCloneError("ban");

        const json = await withTimeout(res.json(), 15000).catch(() => null);
        let retrySec = 1;
        if (json && typeof json.retry_after === "number") {
          retrySec = json.retry_after;
        } else {
          const hdr = parseFloat(res.headers.get("retry-after") ?? "");
          if (!Number.isNaN(hdr)) retrySec = hdr;
        }

        this.rateLimitCount++;
        this.consecutive429++;

        // HEAVY COOLING TRIGGER: If we hit 429 three times in a row, force a long pause.
        if (this.consecutive429 >= 3) {
          this.heavyCooling = true;
          this.consecutive429 = 0;
        }

        // ADAPTIVE SLOWDOWN: Every 429 hit adds a permanent penalty to EVERY pace() delay.
        const penaltyMs = this.speedMult <= 0.2 ? 200 : 1000;
        this.cooldownMs = Math.min(8000, this.rateLimitCount * penaltyMs);

        // EXPONENTIAL BACKOFF: If we keep hitting 429 on the SAME item, wait much longer.
        const backoffFactor = Math.pow(1.5, Math.min(this.consecutive429, 4));
        const extraWait = this.speedMult <= 0.2 ? 200 : 800;
        const waitMs = Math.min(retrySec * 1000 * backoffFactor, MAX_WAIT_MS) + extraWait;

        this.hooks.log(
          "warn",
          fmt(isGlobal ? this.hooks.t.logGlobalRate : this.hooks.t.logRateSec, { s: fmtSec(waitMs) }),
        );
        await sleep(waitMs, this.hooks.signal);
        
        if (attempt === MAX_RETRIES - 1) {
          throw new FatalCloneError("rate_limit");
        }
        continue;
      }

      if (res.status >= 500 && res.status < 600) {
        const backoff = Math.min(1000 * Math.pow(2, attempt), 30000);
        this.hooks.log("warn", `HTTP ${res.status} — retrying in ${fmtSec(backoff)}s`);
        await sleep(backoff, this.hooks.signal);
        continue;
      }

      // Success! Reset backoff and slightly decay the permanent cooldown
      this.consecutive429 = 0;
      this.cooldownMs = Math.max(0, this.cooldownMs - 50);

      let data = null;
      let textContent = "";
      if (res.status !== 204) {
        try {
          textContent = await withTimeout(res.text(), 15000);
          data = JSON.parse(textContent);
        } catch {
          data = null;
        }
      }
      
      await this.throttleFromHeaders(res);

      let messageStr = res.statusText || "";
      if (!res.ok) {
        if (typeof data?.message === "string") messageStr = data.message;
        else if (textContent) messageStr = textContent.slice(0, 100);
      }

      return {
        ok: res.ok,
        status: res.status,
        data: res.ok ? data : null,
        code: !res.ok && typeof data?.code === "number" ? data.code : null,
        message: messageStr,
      };
    }

    throw new FatalCloneError("rate_limit");
  }

  async get(endpoint: string): Promise<any> {
    // Check read cache first to reduce API pressure
    const cached = this.routeCache.get(endpoint);
    if (cached && Date.now() - cached.ts < this.CACHE_TTL) {
      return cached.data;
    }
    const r = await this.raw("GET", endpoint);
    if (r.ok && r.data) {
      this.routeCache.set(endpoint, { data: r.data, ts: Date.now() });
    }
    return r.ok ? r.data : null;
  }

  avgLatency(): number {
    if (!this.requestCount) return 0;
    return Math.round(this.totalLatencyMs / this.requestCount);
  }

  post(endpoint: string, body: unknown): Promise<RawResult> {
    return this.raw("POST", endpoint, body);
  }

  patch(endpoint: string, body: unknown): Promise<RawResult> {
    return this.raw("PATCH", endpoint, body);
  }

  del(endpoint: string): Promise<RawResult> {
    return this.raw("DELETE", endpoint);
  }
}

/* ------------------------------------------------------------------ */
/* Helpers for Overwrites, Channels, Emojis & Stickers                 */
/* ------------------------------------------------------------------ */

function mapOverwrites(
  overwrites: any[] | undefined,
  roleIdMap: Record<string, string>,
  everyoneSourceId: string | null,
  everyoneDestId: string | null,
): any[] {
  if (!Array.isArray(overwrites) || overwrites.length === 0) return [];
  const out: any[] = [];
  for (const ow of overwrites) {
    if (ow.type !== 0) continue; // only role overwrites
    const allow = String(ow.allow ?? "0");
    const deny = String(ow.deny ?? "0");
    if (everyoneSourceId && everyoneDestId && ow.id === everyoneSourceId) {
      out.push({ id: everyoneDestId, type: 0, allow, deny });
    } else if (roleIdMap[ow.id]) {
      out.push({ id: roleIdMap[ow.id], type: 0, allow, deny });
    }
  }
  return out;
}

function buildChannelPayload(
  ch: any,
  catMap: Record<string, string>,
  roleIdMap: Record<string, string>,
  everyoneSourceId: string | null,
  everyoneDestId: string | null,
  emojiIdMap: Record<string, string>,
  mapRoles: boolean,
): Record<string, any> {
  const name = ch.name.length > 100 ? ch.name.slice(0, 97) + "..." : ch.name;
  const maxTopic = ch.type === 15 || ch.type === 16 ? 4096 : 1024;
  const rawTopic = typeof ch.topic === "string" ? ch.topic : "";
  const topic = rawTopic.length > maxTopic ? rawTopic.slice(0, maxTopic - 3) + "..." : rawTopic;

  const payload: Record<string, any> = {
    name,
    type: ch.type,
    position: ch.position ?? 0,
    nsfw: Boolean(ch.nsfw),
  };

  if (ch.type !== 4 && ch.parent_id) {
    if (catMap[ch.parent_id]) {
      payload.parent_id = catMap[ch.parent_id];
    } else {
      payload.parent_id = undefined;
    }
  }

  if (mapRoles) {
    const overwrites = mapOverwrites(ch.permission_overwrites, roleIdMap, everyoneSourceId, everyoneDestId);
    if (overwrites.length > 0) {
      // Discord Hard Limit: 250 overwrites per channel
      payload.permission_overwrites = overwrites.slice(0, LIMITS.OVERWRITES);
    }
  }

  if (ch.type === 0 || ch.type === 5) {
    if (topic) payload.topic = topic;
    if (typeof ch.rate_limit_per_user === "number") payload.rate_limit_per_user = ch.rate_limit_per_user;
    if (typeof ch.default_auto_archive_duration === "number") {
      payload.default_auto_archive_duration = ch.default_auto_archive_duration;
    }
  } else if (ch.type === 2 || ch.type === 13) {
    if (typeof ch.bitrate === "number") payload.bitrate = Math.max(8000, ch.bitrate);
    if (typeof ch.user_limit === "number") payload.user_limit = ch.user_limit;
    if (ch.rtc_region) payload.rtc_region = ch.rtc_region;
    if (typeof ch.video_quality_mode === "number") payload.video_quality_mode = ch.video_quality_mode;
    if (typeof ch.rate_limit_per_user === "number") payload.rate_limit_per_user = ch.rate_limit_per_user;
  } else if (ch.type === 15 || ch.type === 16) {
    if (topic) payload.topic = topic;
    if (typeof ch.rate_limit_per_user === "number") payload.rate_limit_per_user = ch.rate_limit_per_user;
    if (typeof ch.default_thread_rate_limit_per_user === "number") {
      payload.default_thread_rate_limit_per_user = ch.default_thread_rate_limit_per_user;
    }
    if (typeof ch.default_auto_archive_duration === "number") {
      payload.default_auto_archive_duration = ch.default_auto_archive_duration;
    }
    if (typeof ch.default_sort_order === "number") payload.default_sort_order = ch.default_sort_order;
    if (typeof ch.default_forum_layout === "number") payload.default_forum_layout = ch.default_forum_layout;
    if (Array.isArray(ch.available_tags) && ch.available_tags.length > 0) {
      payload.available_tags = ch.available_tags.slice(0, 20).map((tag: any) => ({
        name: String(tag.name ?? "tag").slice(0, 20),
        moderated: Boolean(tag.moderated),
        emoji_id: tag.emoji_id && emojiIdMap[tag.emoji_id] ? emojiIdMap[tag.emoji_id] : null,
        emoji_name: !tag.emoji_id && tag.emoji_name ? tag.emoji_name : null,
      }));
    }
    if (ch.default_reaction_emoji) {
      const mapped = ch.default_reaction_emoji.emoji_id
        ? emojiIdMap[ch.default_reaction_emoji.emoji_id]
        : null;
      if (mapped) payload.default_reaction_emoji = { emoji_id: mapped };
      else if (ch.default_reaction_emoji.emoji_name) {
        payload.default_reaction_emoji = { emoji_name: ch.default_reaction_emoji.emoji_name };
      }
    }
  }

  return payload;
}

async function fetchEmojiDataUrl(emoji: any, size: 128 | 64, signal: AbortSignal): Promise<string | null> {
  const ext = emoji.animated ? "gif" : "png";
  return downloadDataUrl(
    `https://cdn.discordapp.com/emojis/${emoji.id}.${ext}?size=${size}`,
    signal,
    15000,
  );
}

async function fetchStickerFile(
  sticker: any,
  signal: AbortSignal,
): Promise<{ blob: Blob; ext: string } | null> {
  const exts: Record<number, string> = { 1: "png", 2: "apng", 3: "json", 4: "gif" };
  const ext = exts[sticker.format_type] ?? "png";
  const blob = await downloadBlob(
    `https://media.discordapp.net/stickers/${sticker.id}.${ext}?size=320`,
    signal,
    20000,
  );
  return blob ? { blob, ext } : null;
}

function channelPrefix(type: number): string {
  if (type === 4) return ">";
  if (type === 2) return "~";
  if (type === 13) return "o";
  if (type === 5) return "!";
  if (type === 15 || type === 16) return "#";
  return "#";
}

/* ------------------------------------------------------------------ */
/* Bot invite reconstruction — Discord requires an OAuth2 consent, so  */
/* the only faithful way to "re-add" a bot is an exact invite link.    */
/* ------------------------------------------------------------------ */

export function botInviteUrl(
  clientId: string,
  permissions: string,
  guildId: string,
  withCommands = true,
): string {
  const scope = withCommands ? "bot applications.commands" : "bot";
  const params = new URLSearchParams({
    client_id: clientId,
    permissions: permissions || "0",
    guild_id: guildId,
    integration_type: "0",
    scope,
  });
  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export function permissionLabel(bits: string): string {
  try {
    const b = BigInt(bits || "0");
    if (b === 0n) return "0";
    if ((b & 8n) !== 0n) return "Administrator";
    let n = 0;
    let v = b;
    while (v > 0n) {
      n += Number(v & 1n);
      v >>= 1n;
    }
    return `${n} bits`;
  } catch {
    return bits;
  }
}

/* ------------------------------------------------------------------ */
/* Main Cloning Pipeline                                               */
/* ------------------------------------------------------------------ */

export async function runClone(job: Job, hooks: Hooks): Promise<CloneSummary | null> {
  const t = hooks.t;
  const { options, mode, strategy, speed } = job;
  const token = cleanToken(job.token).value;
  const api = mode === "live" ? new ApiClient(token, speed, hooks) : null;
  const demoDelay = async (ms: number) => {
    const mult = SPEED_MULT[speed];
    await sleep(Math.max(25, Math.round(ms * mult * 0.45)), hooks.signal);
  };

  let written = 0;
  let stepDone = 0;
  let stepTotal = 1;

  const bump = (n = 1) => {
    written += n;
    hooks.count(written);
  };
  const tick = (n = 1) => {
    stepDone = Math.min(stepTotal, stepDone + n);
    const pct = Math.min(99, Math.max(2, Math.round((stepDone / stepTotal) * 100)));
    hooks.progress(pct, stepDone, stepTotal);
  };

  const summary: CloneSummary = {
    roles: 0,
    channels: 0,
    emojis: 0,
    stickers: 0,
    threads: 0,
    webhooks: 0,
    bots: 0,
    bans: 0,
    automod: 0,
    deleted: 0,
    ping: 0,
  };

  try {
    /* -------------------- 1. Verify Token -------------------- */
    hooks.phase("verify");
    hooks.progress(2, 0, 1);
    hooks.log("sys", "SIMAX X99 — SYSTEM INITIALIZED");
    hooks.log("sys", t.logStart);
    if (mode === "demo") hooks.log("warn", t.logDemoBanner);
    hooks.log("info", t.logVerify);

    if (api) {
      const me = await api.get("/users/@me");
      if (!me) throw new FatalCloneError("auth");
      hooks.log("ok", fmt(t.logVerified, { user: formatUsername(me) }));
    } else {
      await demoDelay(450);
      hooks.log("ok", fmt(t.logVerified, { user: "Cyerox Demo (@cyerox_admin)" }));
    }

    /* -------------------- 2. Read Source & Dest -------------------- */
    hooks.phase("fetch");
    hooks.progress(6, 0, 1);

    let srcGuild: any;
    let srcRoles: any[] = [];
    let srcChannels: any[] = [];
    let srcEmojis: any[] = [];
    let srcStickers: any[] = [];
    let srcThreads: any[] = [];
    let srcMembers: any[] = [];
    let srcIntegrations: any[] = [];

    let destChannels: any[] = [];
    let destRoles: any[] = [];
    let destEmojis: any[] = [];
    let destStickers: any[] = [];
    let destAutoMod: any[] = [];
    let destInvites: any[] = [];
    let destEvents: any[] = [];
    let destBans: any[] = [];

    if (job.snapshot) {
      srcGuild = job.snapshot.guild;
      hooks.log("info", fmt(t.logSnapshotStart, { serverName: srcGuild.name }));
      srcRoles = options.roles ? job.snapshot.roles : [];
      srcChannels = options.channels ? job.snapshot.channels : [];
      srcEmojis = options.emojis ? job.snapshot.emojis : [];
      srcStickers = options.stickers ? job.snapshot.stickers : [];
      srcThreads = options.threads && options.channels ? job.snapshot.threads : [];
    } else if (api) {
      // ?with_counts=true makes Discord include premium_tier on user-token requests
      srcGuild = await api.get(`/guilds/${job.sourceId}?with_counts=true`);
      if (!srcGuild) {
        hooks.log("err", fmt(t.logAccessError, { id: job.sourceId }));
        return null;
      }
      hooks.log("info", fmt(t.logServerStart, { serverName: srcGuild.name }));

      if (options.roles) srcRoles = (await api.get(`/guilds/${job.sourceId}/roles`)) ?? [];
      if (options.channels) srcChannels = (await api.get(`/guilds/${job.sourceId}/channels`)) ?? [];
      if (options.emojis) srcEmojis = (await api.get(`/guilds/${job.sourceId}/emojis`)) ?? [];
      if (options.stickers) srcStickers = (await api.get(`/guilds/${job.sourceId}/stickers`)) ?? [];
      if (options.threads && options.channels) {
        const active = await api.get(`/guilds/${job.sourceId}/threads/active`);
        srcThreads = Array.isArray(active?.threads) ? active.threads : [];
      }
      if (options.bots) {
        srcMembers = (await api.get(`/guilds/${job.sourceId}/members?limit=1000`)) ?? [];
        srcIntegrations = (await api.get(`/guilds/${job.sourceId}/integrations`)) ?? [];
      }
    } else {
      await demoDelay(450);
      srcGuild = { id: job.sourceId, name: DEMO_SERVER, icon: null };
      hooks.log("info", fmt(t.logServerStart, { serverName: DEMO_SERVER }));
      srcRoles = options.roles ? DEMO_ROLES : [];
      srcChannels = options.channels ? DEMO_CHANNELS : [];
      srcEmojis = options.emojis ? DEMO_EMOJIS : [];
      srcStickers = options.stickers ? DEMO_STICKERS : [];
      srcThreads = options.threads && options.channels ? DEMO_THREADS : [];
    }

    let dstLevel = 0;

    if (api) {
      const destGuild = await api.get(`/guilds/${job.destId}?with_counts=true`);
      if (!destGuild) {
        hooks.log("err", fmt(t.logDestAccessError, { id: job.destId }));
        return null;
      }
      dstLevel = Number(destGuild.premium_tier ?? 0);

      if (strategy === "replace") {
        destChannels = (await api.get(`/guilds/${job.destId}/channels`)) ?? [];
        destRoles = (await api.get(`/guilds/${job.destId}/roles`)) ?? [];
        destEmojis = (await api.get(`/guilds/${job.destId}/emojis`)) ?? [];
        destStickers = (await api.get(`/guilds/${job.destId}/stickers`)) ?? [];
        destAutoMod = (await api.get(`/guilds/${job.destId}/auto-moderation/rules`)) ?? [];
        destInvites = (await api.get(`/guilds/${job.destId}/invites`)) ?? [];
        destEvents =
          (await api.get(`/guilds/${job.destId}/scheduled-events?include_user_count=false`)) ?? [];
        destBans = options.bans ? ((await api.get(`/guilds/${job.destId}/bans?limit=1000`)) ?? []) : [];
      } else {
        if (options.channels) destChannels = (await api.get(`/guilds/${job.destId}/channels`)) ?? [];
        if (options.roles || options.channels) destRoles = (await api.get(`/guilds/${job.destId}/roles`)) ?? [];
        if (options.emojis) destEmojis = (await api.get(`/guilds/${job.destId}/emojis`)) ?? [];
        if (options.stickers) destStickers = (await api.get(`/guilds/${job.destId}/stickers`)) ?? [];
      }
    } else {
      dstLevel = 0;
      destChannels = options.channels ? DEMO_CHANNELS.slice(0, 4) : [];
      destRoles = options.roles ? DEMO_ROLES.slice(5) : [];
      destEmojis = options.emojis ? DEMO_EMOJIS.slice(0, 2) : [];
      destStickers = [];
    }

    const srcUnmanagedRoles = srcRoles.filter((r) => r.name !== "@everyone" && !r.managed);
    const srcUnmanagedEmojis = srcEmojis.filter((e: any) => !e.managed);
    // FULL WIPE: erase everything in the destination first — the server is left
    // completely empty — and only then does the clone start writing.
    const isWipe = strategy === "replace";
    const delRoles = isWipe
      ? destRoles.filter((r) => r.name !== "@everyone" && r.id !== job.destId && !r.managed)
      : [];
    const delChannels = isWipe ? destChannels : [];
    const delEmojis = isWipe && options.emojis ? destEmojis.filter((e: any) => !e.managed) : [];
    const delStickers = isWipe ? destStickers : [];
    const delAutoMod = isWipe ? destAutoMod : [];
    const delInvites = isWipe ? destInvites : [];
    const delEvents = isWipe ? destEvents : [];
    const delBans = isWipe && options.bans ? destBans : [];

    // AUTO-SNAPSHOT: Capture destination state before wipe for Quick Rollback
    if (isWipe && api) {
      hooks.log("sys", t.logAutoSnapshot);
      try {
        const rollbackSnapshot = await inspectGuild(job.token, job.destId, "live", true, hooks.signal);
        // We sneak the snapshot back to the hook for the rollback UI
        (hooks as any).invites(rollbackSnapshot); 
        hooks.log("ok", t.logRollbackReady);
      } catch {
        hooks.log("warn", "Auto-snapshot failed — Rollback will be unavailable", 1);
      }
    }

    stepTotal = Math.max(
      1,
      delChannels.length +
        delRoles.length +
        delEmojis.length +
        delStickers.length +
        (options.roles ? srcUnmanagedRoles.length + 2 : 0) +
        (options.emojis ? srcUnmanagedEmojis.length : 0) +
        (options.channels ? srcChannels.length : 0) +
        (options.info ? 1 : 0) +
        (options.stickers ? srcStickers.length : 0) +
        (options.threads && options.channels ? srcThreads.length : 0) +
        (options.bots ? 6 : 0) +
        (options.webhooks
          ? srcChannels.filter((c) => c.type === 0 || c.type === 5 || c.type === 15 || c.type === 16)
              .length + 5
          : 0) +
        (options.automod ? 6 : 0) +
        (options.bans ? 6 : 0) +
        delEvents.length +
        delAutoMod.length +
        delInvites.length +
        delBans.length,
    );
    hooks.progress(8, 0, stepTotal);

    /* -------------------- 3. Destination Cleanup -------------------- */
    hooks.phase("cleanup");
    if (strategy === "merge") {
      hooks.log("info", t.logCleanupSkip);
    } else {
      hooks.log("info", t.logCleanup);
      let deleted = 0;
      let failed = 0;

      // CONCURRENT BATCH DELETE: Run deletions in controlled parallel batches
      // to cut cleanup time by 3-4x without overwhelming the rate limiter.
      async function batchDelete<T>(
        items: T[],
        delFn: (item: T) => Promise<{ ok: boolean; status: number; message: string }>,
        paceMs: number,
        label: (item: T) => string,
        batchSize = 2,
      ): Promise<{ deleted: number; failed: number }> {
        let d = 0, f = 0;
        for (let i = 0; i < items.length; i += batchSize) {
          const batch = items.slice(i, i + batchSize);
          const results = await Promise.allSettled(batch.map(delFn));
          for (let j = 0; j < batch.length; j++) {
            const r = results[j];
            if (r.status === "fulfilled" && r.value.ok) {
              d++;
              hooks.log("info", `− ${label(batch[j])}`, 1);
            } else {
              f++;
            }
            deleted += (r.status === "fulfilled" && r.value.ok) ? 1 : 0;
            tick();
          }
          if (api) await api.pace(paceMs);
        }
        return { deleted: d, failed: f };
      }

      // Delete auto-mod rules FIRST to avoid orphaned channel references
      for (const rule of delAutoMod) {
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/auto-moderation/rules/${rule.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− automod: ${rule.name}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete auto-mod ${rule.name} (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(90);
          deleted++;
          hooks.log("info", `− automod: ${rule.name}`, 1);
        }
        tick();
      }
      const orderedDelChannels = [...delChannels].sort((a, b) => (a.type === 4 ? 1 : 0) - (b.type === 4 ? 1 : 0));
      for (const ch of orderedDelChannels) {
        if (api) {
          const r = await api.del(`/channels/${ch.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− ${channelPrefix(ch.type)} ${ch.name}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete ${ch.name} (HTTP ${r.status}${r.message ? ` — ${r.message}` : ""})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(120);
          deleted++;
          hooks.log("info", `− ${channelPrefix(ch.type)} ${ch.name}`, 1);
        }
        tick();
      }

      for (const role of delRoles) {
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/roles/${role.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− @${role.name}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete role ${role.name} (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(90);
          deleted++;
          hooks.log("info", `− @${role.name}`, 1);
        }
        tick();
      }

      for (const emoji of delEmojis) {
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/emojis/${emoji.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− :${emoji.name}:`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete emoji :${emoji.name}: (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(80);
          deleted++;
          hooks.log("info", `− :${emoji.name}:`, 1);
        }
        tick();
      }

      for (const sticker of delStickers) {
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/stickers/${sticker.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− sticker:${sticker.name}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete sticker ${sticker.name} (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(80);
          deleted++;
        }
        tick();
      }

      // Scheduled events
      for (const ev of delEvents) {
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/scheduled-events/${ev.id}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− event: ${ev.name}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not delete event ${ev.name} (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(90);
          deleted++;
          hooks.log("info", `− event: ${ev.name}`, 1);
        }
        tick();
      }

      // Invites — batch delete all at once (much faster)
      if (api && delInvites.length > 0) {
        const { deleted: d, failed: f } = await batchDelete(
          delInvites,
          (inv) => api!.del(`/invites/${inv.code}`),
          400,
          (inv) => `invite: discord.gg/${inv.code}`,
          3,
        );
        deleted += d; failed += f;
      } else if (!api) {
        for (const inv of delInvites) {
          await demoDelay(60);
          deleted++;
          hooks.log("info", `− invite: discord.gg/${inv.code}`, 1);
          tick();
        }
      }

      // Bans — emptied so the destination ban list becomes exactly the source's
      for (const b of delBans) {
        const uid = String(b.user?.id ?? "");
        if (!uid) {
          tick();
          continue;
        }
        if (api) {
          const r = await api.del(`/guilds/${job.destId}/bans/${uid}`);
          if (r.ok) {
            deleted++;
            hooks.log("info", `− unbanned: ${b.user?.username ?? uid}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Could not unban ${uid} (HTTP ${r.status})`, 1);
          }
          await api.pace(650);
        } else {
          await demoDelay(80);
          deleted++;
          hooks.log("info", `− unbanned: ${b.user?.username ?? uid}`, 1);
        }
        tick();
      }

      // Webhooks live inside channels — deleting every channel removes them all
      if (delChannels.length > 0) hooks.log("info", t.logWipeWebhooks, 1);

      summary.deleted = deleted;
      hooks.log("ok", fmt(t.logCleanupDone, { deleted, failed }));
      // Global Cooldown between phases to prevent token flag
      if (api) await sleep(2500, hooks.signal);
    }

    /* -------------------- 4. Roles & Hierarchy -------------------- */
    const roleIdMap: Record<string, string> = {};
    const sourceEveryone = srcRoles.find((r) => r.name === "@everyone" || r.id === srcGuild.id);
    const everyoneSourceId: string | null = sourceEveryone ? String(sourceEveryone.id) : String(srcGuild.id);
    let everyoneDestId: string | null =
      destRoles.find((r) => r.name === "@everyone" || r.id === job.destId)?.id ?? job.destId;

    if (options.roles) {
      hooks.phase("roles");
      // Prioritize top 250 roles
      const sortedRoles = [...srcUnmanagedRoles]
        .sort((a, b) => (b.position ?? 0) - (a.position ?? 0))
        .slice(0, LIMITS.ROLES);
        
      const existingRoleByName = new Map(
        (strategy === "merge" ? destRoles : []).map((r) => [String(r.name).toLowerCase(), r]),
      );
      const managedRoles = srcRoles.filter((r) => r.managed);
      if (options.bots && managedRoles.length > 0) {
        hooks.log("info", fmt(t.logManagedSkip, { count: managedRoles.length }), 1);
      }

      hooks.log("info", fmt(t.logRolesStart, { count: sortedRoles.length }));
      let skippedRoles = 0;

      for (const role of sortedRoles) {
        if (summary.roles >= LIMITS.ROLES) {
          hooks.log("warn", fmt(t.logLimitReached, { type: t.inspectRoles, count: LIMITS.ROLES }));
          break;
        }

        if (strategy === "merge") {
          const match = existingRoleByName.get(String(role.name).toLowerCase());
          if (match) {
            roleIdMap[role.id] = match.id;
            skippedRoles++;
            hooks.log("info", `= @${role.name} (kept)`, 1);
            tick();
            continue;
          }
        }

        const payload: Record<string, any> = {
          name: String(role.name).slice(0, 100),
          color: role.color ?? 0,
          hoist: Boolean(role.hoist),
          permissions: String(role.permissions ?? "0"),
          mentionable: Boolean(role.mentionable),
        };
        if (role.unicode_emoji) payload.unicode_emoji = role.unicode_emoji;

        // Role icons are a CDN hash — pull the bytes and re-upload as a data URI
        if (api && role.icon) {
          const roleIcon = await downloadDataUrl(
            `https://cdn.discordapp.net/role-icons/${role.id}/${role.icon}.png?size=64`,
            hooks.signal,
            15000,
          );
          if (roleIcon) payload.icon = roleIcon;
        }

        if (api) {
          let r = await api.post(`/guilds/${job.destId}/roles`, payload);
          if (!r.ok && r.status === 400 && payload.icon) {
            delete payload.icon;
            r = await api.post(`/guilds/${job.destId}/roles`, payload);
          }
          if (r.ok && r.data) {
            roleIdMap[role.id] = r.data.id;
            summary.roles++;
            bump();
            hooks.log("ok", `+ @${r.data.name}`, 1);
          } else {
            skippedRoles++;
            hooks.log(
              r.status === 403 ? "warn" : "err",
              `Failed role @${role.name} (HTTP ${r.status}${r.message ? ` — ${r.message}` : ""})`,
              1,
            );
          }
          await api.pace(800, 1.2);
        } else {
          await demoDelay(220);
          roleIdMap[role.id] = `dest-${role.id}`;
          summary.roles++;
          bump();
          hooks.log("ok", `+ @${role.name}`, 1);
        }
        tick();
      }

      // Apply @everyone server-level permissions
      if (sourceEveryone && everyoneDestId) {
        if (api) {
          const r = await api.patch(`/guilds/${job.destId}/roles/${everyoneDestId}`, {
            permissions: String(sourceEveryone.permissions ?? "0"),
          });
          if (r.ok) hooks.log("ok", "Applied @everyone permissions", 1);
          else hooks.log("warn", `Could not patch @everyone permissions (HTTP ${r.status})`, 1);
        } else {
          await demoDelay(140);
          hooks.log("ok", "Applied @everyone permissions", 1);
        }
      }
      tick();

      // Bulk hierarchy reorder (Discord ignores `position` on single-role PATCH)
      const updates = sortedRoles
        .filter((r) => roleIdMap[r.id])
        .map((r) => ({ id: roleIdMap[r.id], position: r.position ?? 1 }));
      if (updates.length > 0) {
        if (api) {
          const r = await api.patch(`/guilds/${job.destId}/roles`, updates);
          if (r.ok) hooks.log("ok", `Synced ${updates.length} role position(s) via bulk PATCH`, 1);
          else hooks.log("warn", `Bulk role position update skipped (HTTP ${r.status} — hierarchy cap)`, 1);
        } else {
          await demoDelay(180);
          hooks.log("ok", `Synced ${updates.length} role position(s) via bulk PATCH`, 1);
        }
      }
      tick();

      hooks.log("ok", fmt(t.logRolesDone, { cloned: summary.roles, skipped: skippedRoles }));
      if (api) await sleep(2500, hooks.signal);
    }

    /* -------------------- 5. Emojis -------------------- */
    // Step 1: Wipe already deleted ALL old emojis from destination.
    // Step 2: Read how many SLOTS the destination has (based on its Boost Level).
    // Step 3: Copy source emojis up to that limit. Stop cleanly when full.
    const emojiIdMap: Record<string, string> = {};
    if (options.emojis && srcUnmanagedEmojis.length > 0) {
      hooks.phase("emojis");

      // Read destination capacity AFTER the wipe
      // Default to 50 if level fetch failed
      const maxSlots = Math.max(50, LIMITS.EMOJIS[dstLevel] ?? 50);

      // Count what survived the wipe (managed emojis can't be deleted)
      let freshCount = 0;
      if (api) {
        const fresh = (await api.get(`/guilds/${job.destId}/emojis`)) ?? [];
        freshCount = Array.isArray(fresh) ? fresh.filter((e: any) => !e.managed).length : 0;
        hooks.log("info", `Destination: ${freshCount} emojis used, ${maxSlots} total slots available`, 1);
      }
      const available = Math.max(1, maxSlots - freshCount);

      // How many can we actually copy?
      const willCopy = Math.min(srcUnmanagedEmojis.length, available);
      const willSkip = srcUnmanagedEmojis.length - willCopy;

      hooks.log("info", fmt(t.logEmojisStart, { count: srcUnmanagedEmojis.length }));
      if (willSkip > 0) {
        hooks.log("warn",
          `Source has ${srcUnmanagedEmojis.length} emojis but destination only has ${available} free slots. ${willSkip} will be skipped.`
        );
      }

      let copied = 0;
      let failed = 0;

      for (let i = 0; i < srcUnmanagedEmojis.length; i++) {
        const em = srcUnmanagedEmojis[i];

        // Hard stop: no more room
        if (copied >= available) {
          hooks.log("info", `Slots full (${copied}/${available}). Skipping remaining ${srcUnmanagedEmojis.length - i} emojis.`, 1);
          break;
        }

        if (api) {
          const image = await fetchEmojiDataUrl(em, 128, hooks.signal);
          if (!image) {
            // Try 64px
            const small = await fetchEmojiDataUrl(em, 64, hooks.signal);
            if (!small) {
              failed++;
              hooks.log("warn", `Skipped :${em.name}: (download failed)`, 1);
              tick();
              continue;
            }
          }

          const payload: Record<string, any> = { name: em.name, image: image ?? await fetchEmojiDataUrl(em, 64, hooks.signal) };
          if (!payload.image) {
            failed++;
            tick();
            continue;
          }
          if (Array.isArray(em.roles) && em.roles.length > 0 && options.roles) {
            const mapped = em.roles.map((id: string) => roleIdMap[id]).filter(Boolean);
            if (mapped.length > 0) payload.roles = mapped;
          }

          let res = await api.post(`/guilds/${job.destId}/emojis`, payload);

          // Too large? Try 64px
          if (!res.ok && res.code === 50045) {
            const smaller = await fetchEmojiDataUrl(em, 64, hooks.signal);
            if (smaller) {
              res = await api.post(`/guilds/${job.destId}/emojis`, { ...payload, image: smaller });
            }
          }

          if (res.ok && res.data) {
            emojiIdMap[em.id] = res.data.id;
            summary.emojis++;
            copied++;
            bump();
            hooks.log("ok", `+ :${em.name}: (${copied}/${available})`, 1);
          } else if (res.code === 30008 || res.code === 30018) {
            // Slots actually full per API — stop immediately, no more retries
            hooks.log("warn", `Emoji limit reached by API (code ${res.code}). Stopping emoji phase.`);
            break;
          } else if (res.status === 403 || res.code === 50013) {
            hooks.log("err", `No permission to manage emojis (403). Stopping emoji phase.`);
            break;
          } else {
            failed++;
            hooks.log("warn", `Failed :${em.name}: (HTTP ${res.status}${res.message ? ` - ${res.message}` : ""})`, 1);
          }
          await api.pace(2500, 2.0);
        } else {
          // Demo mode
          await demoDelay(140);
          emojiIdMap[em.id] = `dest-${em.id}`;
          summary.emojis++;
          copied++;
          bump();
          hooks.log("ok", `+ :${em.name}: (${copied}/${available})`, 1);
        }
        tick();
      }

      hooks.log("ok", `Emojis done: ${copied} copied, ${failed} failed, ${willSkip} skipped (slot limit)`);
      if (api) await sleep(2500, hooks.signal);
    }

    /* -------------------- 6. Channels & Categories -------------------- */
    const channelIdMap: Record<string, string> = {};
    const parentTypeById = new Map<string, number>();

    if (options.channels) {
      hooks.phase("channels");
      const cats = srcChannels.filter((c) => c.type === 4).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const children = srcChannels
        .filter((c) => c.type !== 4)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
        
      // Keep only up to 500 channels total
      const limitedChannels = [...cats, ...children].slice(0, LIMITS.CHANNELS);

      for (const c of srcChannels) parentTypeById.set(c.id, c.type);

      hooks.log("info", fmt(t.logChannelsStart, { cats: cats.length, channels: children.length }));

      const existingCats = new Map(
        (strategy === "merge" ? destChannels.filter((c) => c.type === 4) : []).map((c) => [
          String(c.name).toLowerCase(),
          c,
        ]),
      );
      const existingCh = new Map(
        (strategy === "merge" ? destChannels.filter((c) => c.type !== 4) : []).map((c) => [
          `${c.type}:${c.parent_id ?? ""}:${String(c.name).toLowerCase()}`,
          c,
        ]),
      );

      let skipped = 0;
      let failed = 0;

      for (const ch of limitedChannels) {

        const mappedParent = ch.parent_id ? channelIdMap[ch.parent_id] ?? "" : "";
        if (strategy === "merge") {
          const match =
            ch.type === 4
              ? existingCats.get(String(ch.name).toLowerCase())
              : existingCh.get(`${ch.type}:${mappedParent}:${String(ch.name).toLowerCase()}`);
          if (match) {
            channelIdMap[ch.id] = match.id;
            skipped++;
            hooks.log("info", `= ${channelPrefix(ch.type)} ${ch.name} (kept)`, 1);
            tick();
            continue;
          }
        }

        const payload = buildChannelPayload(
          ch,
          channelIdMap,
          roleIdMap,
          everyoneSourceId,
          everyoneDestId,
          emojiIdMap,
          options.roles,
        );

        // TIER ADJUSTMENT: Voice bitrates
        if (ch.type === 2 || ch.type === 13) {
          const maxBitrate = (LIMITS.BITRATE as any)[dstLevel] ?? 96000;
          if ((payload.bitrate ?? 0) > maxBitrate) {
            hooks.log("info", fmt(t.logTierAdjust, { type: "bitrate", old: payload.bitrate, new: maxBitrate, level: dstLevel }), 2);
            payload.bitrate = maxBitrate;
          }
        }

        if (api) {
          let res = await api.post(`/guilds/${job.destId}/channels`, payload);

          // Community-only channels (Announcement 5 / Stage 13 / Forum 15 / Media 16) fail with 400 on non-community guilds -> fallback cleanly
          if (!res.ok && res.status === 400 && (ch.type === 5 || ch.type === 15 || ch.type === 16)) {
            const fallback = {
              name: payload.name,
              type: 0,
              position: payload.position,
              parent_id: payload.parent_id,
              nsfw: payload.nsfw,
              topic: typeof payload.topic === "string" ? payload.topic.slice(0, 1024) : undefined,
              rate_limit_per_user: payload.rate_limit_per_user,
              permission_overwrites: payload.permission_overwrites,
            };
            res = await api.post(`/guilds/${job.destId}/channels`, fallback);
            if (res.ok) {
              hooks.log("warn", `Fallback type ${ch.type} → text for #${ch.name} (destination not Community)`, 1);
            }
          } else if (!res.ok && res.status === 400 && ch.type === 13) {
            const fallback = { ...payload, type: 2, bitrate: Math.min(payload.bitrate ?? 64000, 96000) };
            res = await api.post(`/guilds/${job.destId}/channels`, fallback);
          } else if (!res.ok && res.status === 400 && ch.type === 2 && (payload.bitrate ?? 64000) > 96000) {
            // Boost tier bitrate exceeded -> retry at 96kbps
            res = await api.post(`/guilds/${job.destId}/channels`, { ...payload, bitrate: 96000 });
          }

          if (res.ok && res.data) {
            channelIdMap[ch.id] = res.data.id;
            summary.channels++;
            bump();
            hooks.log("ok", `+ ${channelPrefix(ch.type)} ${ch.name}`, ch.type === 4 ? 1 : 2);
          } else {
            failed++;
            hooks.log(
              "warn",
              `Failed ${channelPrefix(ch.type)} ${ch.name} (HTTP ${res.status}${res.message ? ` — ${res.message}` : ""})`,
              1,
            );
          }
          await api.pace(1000, 1.2);
        } else {
          await demoDelay(ch.type === 4 ? 220 : 140);
          channelIdMap[ch.id] = `dest-${ch.id}`;
          summary.channels++;
          bump();
          hooks.log("ok", `+ ${channelPrefix(ch.type)} ${ch.name}`, ch.type === 4 ? 1 : 2);
        }
        tick();
      }

      hooks.log("ok", fmt(t.logChannelsDone, { cloned: summary.channels, skipped, failed }));
      if (api) await sleep(2000, hooks.signal);
    }

    /* -------------------- 7. Server Name, Icon & Settings -------------------- */
    if (options.info) {
      hooks.phase("info");
      hooks.log("info", t.logInfo);

      if (api) {
        let iconDataUrl: string | null = srcGuild.iconDataUrl ?? null;
        let iconExt = "png";
        if (!iconDataUrl && srcGuild.icon) {
          iconExt = srcGuild.icon.startsWith("a_") ? "gif" : "png";
          iconDataUrl = await downloadDataUrl(
            `https://cdn.discordapp.com/icons/${srcGuild.id}/${srcGuild.icon}.${iconExt}?size=1024`,
            hooks.signal,
            20000,
          )
        }

        // Banner is a separate asset from the icon
        let bannerDataUrl: string | null = null;
        if (srcGuild.banner) {
          const bExt = String(srcGuild.banner).startsWith("a_") ? "gif" : "png";
          bannerDataUrl = await downloadDataUrl(
            `https://cdn.discordapp.net/banners/${srcGuild.id}/${srcGuild.banner}.${bExt}?size=1024`,
            hooks.signal,
            20000,
          );
        }

        const fullPatch: Record<string, any> = { name: srcGuild.name };
        if (iconDataUrl) fullPatch.icon = iconDataUrl;
        if (bannerDataUrl) fullPatch.banner = bannerDataUrl;
        if (typeof srcGuild.description === "string") fullPatch.description = srcGuild.description.slice(0, 120);
        if (typeof srcGuild.verification_level === "number") {
          fullPatch.verification_level = srcGuild.verification_level;
        }
        if (typeof srcGuild.default_message_notifications === "number") {
          fullPatch.default_message_notifications = srcGuild.default_message_notifications;
        }
        if (typeof srcGuild.explicit_content_filter === "number") {
          fullPatch.explicit_content_filter = srcGuild.explicit_content_filter;
        }
        if (typeof srcGuild.nsfw_level === "number") fullPatch.nsfw_level = srcGuild.nsfw_level;
        if (typeof srcGuild.afk_timeout === "number") fullPatch.afk_timeout = srcGuild.afk_timeout;
        if (typeof srcGuild.system_channel_flags === "number") {
          // Suppress role subscription flag is Community-only and throws 400 otherwise
          fullPatch.system_channel_flags = srcGuild.system_channel_flags & ~32;
        }
        if (srcGuild.preferred_locale) fullPatch.preferred_locale = srcGuild.preferred_locale;
        if (typeof srcGuild.premium_progress_bar_enabled === "boolean") {
          fullPatch.premium_progress_bar_enabled = srcGuild.premium_progress_bar_enabled;
        }
        if (srcGuild.system_channel_id && channelIdMap[String(srcGuild.system_channel_id)]) {
          fullPatch.system_channel_id = channelIdMap[String(srcGuild.system_channel_id)];
        }
        if (srcGuild.rules_channel_id && channelIdMap[String(srcGuild.rules_channel_id)]) {
          fullPatch.rules_channel_id = channelIdMap[String(srcGuild.rules_channel_id)];
        }
        if (srcGuild.public_updates_channel_id && channelIdMap[String(srcGuild.public_updates_channel_id)]) {
          fullPatch.public_updates_channel_id = channelIdMap[String(srcGuild.public_updates_channel_id)];
        }
        if (srcGuild.afk_channel_id && channelIdMap[String(srcGuild.afk_channel_id)]) {
          fullPatch.afk_channel_id = channelIdMap[String(srcGuild.afk_channel_id)];
        }

        let res = await api.patch(`/guilds/${job.destId}`, fullPatch);
        if (!res.ok && res.status === 400) {
          // Progressive fallback: settings the destination doesn't accept get dropped
          const step2: Record<string, any> = { name: srcGuild.name };
          if (iconDataUrl) step2.icon = iconDataUrl;
          if (bannerDataUrl) step2.banner = bannerDataUrl;
          if (srcGuild.description) step2.description = String(srcGuild.description).slice(0, 120);
          if (typeof srcGuild.verification_level === "number") step2.verification_level = srcGuild.verification_level;
          if (typeof srcGuild.default_message_notifications === "number") {
            step2.default_message_notifications = srcGuild.default_message_notifications;
          }
          if (typeof srcGuild.explicit_content_filter === "number") {
            step2.explicit_content_filter = srcGuild.explicit_content_filter;
          }
          res = await api.patch(`/guilds/${job.destId}`, step2);
        }
        if (!res.ok && res.status === 400) {
          const minPatch: Record<string, any> = { name: srcGuild.name };
          if (iconDataUrl) minPatch.icon = iconDataUrl;
          res = await api.patch(`/guilds/${job.destId}`, minPatch);
        }

        if (res.ok) {
          bump();
          hooks.log("ok", fmt(t.logInfoDone, { serverName: srcGuild.name }), 1);
          if (iconDataUrl) hooks.log("ok", fmt(t.logIconDone, { ext: iconExt.toUpperCase() }), 1);
          if (bannerDataUrl) hooks.log("ok", "Server banner copied (PNG/GIF)", 1);
          hooks.log("ok", t.logSettingsDeep, 1);
        } else {
          hooks.log("warn", `Could not update server info (HTTP ${res.status}${res.message ? ` — ${res.message}` : ""})`, 1);
        }
      } else {
        await demoDelay(380);
        bump();
        hooks.log("ok", fmt(t.logInfoDone, { serverName: srcGuild.name }), 1);
      }
      tick();
    }

    /* -------------------- 8. Stickers (multipart FormData) -------------------- */
    if (options.stickers && srcStickers.length > 0) {
      hooks.phase("stickers");
      hooks.log("info", fmt(t.logStickersStart, { count: srcStickers.length }));

      const existingStickers = new Set(
        (strategy === "merge" ? destStickers : []).map((s) => String(s.name).toLowerCase()),
      );
      const maxStickers = (LIMITS.STICKERS as any)[dstLevel] ?? 5;
      let slotsFull = false;
      let skipped = 0;
      let failed = 0;

      for (const st of srcStickers) {
        if (summary.stickers >= maxStickers) {
          hooks.log("warn", fmt(t.logLimitReached, { type: t.inspectStickers, count: maxStickers }));
          break;
        }
        if (strategy === "merge" && existingStickers.has(String(st.name).toLowerCase())) {
          skipped++;
          hooks.log("info", `= sticker:${st.name} (kept)`, 1);
          tick();
          continue;
        }

        if (slotsFull) {
          skipped++;
          tick();
          continue;
        }

        if (api) {
          const file = await fetchStickerFile(st, hooks.signal);
          if (!file) {
            failed++;
            hooks.log("warn", `Skipped sticker ${st.name} (CDN download failed)`, 1);
            tick();
            continue;
          }

          const form = new FormData();
          form.append("name", String(st.name).slice(0, 30));
          form.append("description", String(st.description ?? "").slice(0, 100));
          form.append("tags", String(st.tags || st.name).slice(0, 200));
          form.append("file", file.blob, `${String(st.name).replace(/[^\w.-]/g, "_")}.${file.ext}`);

          const res = await api.post(`/guilds/${job.destId}/stickers`, form);
          if (res.ok && res.data) {
            summary.stickers++;
            bump();
            hooks.log("ok", `+ sticker:${st.name} (.${file.ext})`, 1);
          } else if (res.code === 30039) {
            slotsFull = true;
            skipped++;
            hooks.log("warn", t.logStickersFull);
          } else {
            failed++;
            hooks.log(
              "warn",
              `Failed sticker ${st.name} (HTTP ${res.status}${res.code ? ` [${res.code}]` : ""}${res.message ? ` — ${res.message}` : ""})`,
              1,
            );
          }
          await api.pace(600);
        } else {
          await demoDelay(180);
          summary.stickers++;
          bump();
          hooks.log("ok", `+ sticker:${st.name}`, 1);
        }
        tick();
      }

      hooks.log("ok", fmt(t.logStickersDone, { cloned: summary.stickers, skipped, failed }));
    }

    /* -------------------- Bots, Webhooks, Auto-Mod & Bans -------------------- */
    if (options.bots || options.webhooks || options.automod || options.bans) {
      hooks.phase("integrations");
      const invites: BotInvite[] = [];

      /* ---- Bots: rebuild as exact OAuth2 invites (API cannot consent for you) ---- */
      if (options.bots) {
        hooks.log("info", t.logIntegrationsStart);

        const rolePerm = new Map<string, bigint>();
        for (const r of srcRoles) {
          try {
            rolePerm.set(String(r.id), BigInt(String(r.permissions ?? "0")));
          } catch {
            rolePerm.set(String(r.id), 0n);
          }
        }
        const permsFromRoles = (roleIds: string[]): string => {
          let bits = 0n;
          for (const id of roleIds ?? []) bits |= rolePerm.get(String(id)) ?? 0n;
          return bits.toString();
        };

        const pushInvite = (
          clientId: string,
          name: string,
          icon: string | null,
          perms: string,
          scopes: string,
        ) => {
          if (!clientId || invites.some((i) => i.id === clientId)) return;
          const withCommands = scopes ? scopes.includes("applications.commands") : true;
          const url = botInviteUrl(clientId, perms, job.destId, withCommands);
          invites.push({ id: clientId, name, avatar: icon, permissions: perms, scopes, url });
          summary.bots++;
          bump();
          hooks.log(
            "ok",
            fmt(t.logBotInvite, { name, perms: `${permissionLabel(perms)} [${perms}]` }),
            1,
          );
          tick();
        };

        if (api) {
          const botMembers: any[] = (Array.isArray(srcMembers) ? srcMembers : []).filter((m) => m?.user?.bot);
          const botIntegrations: any[] = (Array.isArray(srcIntegrations) ? srcIntegrations : []).filter(
            (i) => i?.type === 0,
          );

          for (const it of botIntegrations) {
            const clientId = String(it?.application?.id ?? it?.user?.id ?? "");
            const icon = it?.application?.icon
              ? `https://cdn.discordapp.net/applications/${clientId}/${it.application.icon}.png?size=128`
              : it?.user?.avatar && it?.user?.id
                ? `https://cdn.discordapp.net/avatars/${it.user.id}/${it.user.avatar}.png?size=128`
                : null;
            const member = botMembers.find((m) => String(m.user.id) === (it?.user?.id ?? clientId));
            const perms = it?.permissions ? String(it.permissions) : permsFromRoles(member?.roles ?? []);
            pushInvite(
              clientId,
              String(it?.application?.name ?? it?.user?.username ?? it?.name ?? "bot"),
              icon,
              perms,
              String(it?.scopes ?? "bot applications.commands"),
            );
          }

          for (const m of botMembers) {
            const icon = m.user.avatar
              ? `https://cdn.discordapp.net/avatars/${m.user.id}/${m.user.avatar}.png?size=128`
              : null;
            pushInvite(
              String(m.user.id),
              String(m.user.global_name ?? m.user.username ?? "bot"),
              icon,
              permsFromRoles(m.roles ?? []),
              "bot applications.commands",
            );
          }
        } else {
          const demoBots = [
            { id: "1058483746594785321", name: "Template Bot", perms: "8", scopes: "bot applications.commands" },
            { id: "1599973585875281920", name: "Log Bot", perms: "104324608", scopes: "bot applications.commands" },
            { id: "244230161466478598", name: "Music Bot", perms: "268435456", scopes: "bot" },
          ];
          for (const b of demoBots) {
            await demoDelay(220);
            pushInvite(b.id, b.name, null, b.perms, b.scopes);
          }
        }

        if (invites.length === 0) hooks.log("info", t.logNoBots);
        hooks.invites(invites);
      }

      /* ---- Webhooks: recreated for real inside the matching destination channels ---- */
      if (options.webhooks) {
        const srcText = srcChannels.filter(
          (c) => c.type === 0 || c.type === 5 || c.type === 15 || c.type === 16,
        );
        hooks.log("info", fmt(t.logWebhooksStart, { count: srcText.length }));
        let cloned = 0;
        let failed = 0;

        if (api) {
          for (const ch of srcText) {
            const destChannelId = channelIdMap[ch.id];
            if (!destChannelId) continue;
            const list = (await api.get(`/channels/${ch.id}/webhooks`)) ?? [];
            if (!Array.isArray(list) || list.length === 0) continue;
            const destList = (await api.get(`/channels/${destChannelId}/webhooks`)) ?? [];
            const names = new Set(
              (Array.isArray(destList) ? destList : []).map((w: any) => String(w.name).toLowerCase()),
            );

            for (const w of list) {
              const nm = String(w.name ?? "webhook").slice(0, 80);
              if (names.has(nm.toLowerCase())) {
                hooks.log("info", fmt(t.logWebhooksKept, { name: nm, channel: ch.name }), 1);
                tick();
                continue;
              }
              const payload: Record<string, any> = { name: nm };
              const whOwnerId = String(w.user?.id ?? w.id ?? "");
              if (w.avatar && whOwnerId) {
                const whAvatar = await downloadDataUrl(
                  `https://cdn.discordapp.net/avatars/${whOwnerId}/${w.avatar}.png?size=128`,
                  hooks.signal,
                  15000,
                );
                if (whAvatar) payload.avatar = whAvatar;
              }
              const res = await api.post(`/channels/${destChannelId}/webhooks`, payload);
              if (res.ok) {
                cloned++;
                summary.webhooks++;
                bump();
                hooks.log("ok", fmt(t.logWebhookCreated, { name: nm, channel: ch.name }), 1);
              } else {
                failed++;
                hooks.log(
                  "warn",
                  `Failed webhook ${nm} (HTTP ${res.status}${res.message ? ` — ${res.message}` : ""})`,
                  1,
                );
              }
              names.add(nm.toLowerCase());
              await api.pace(500);
              tick();
            }
          }
        } else {
          const demoHooks = [
            { channel: "announcements", name: "release-feed" },
            { channel: "general", name: "welcome-log" },
            { channel: "showcase", name: "auto-publish" },
          ];
          for (const h of demoHooks) {
            await demoDelay(200);
            cloned++;
            summary.webhooks++;
            bump();
            hooks.log("ok", fmt(t.logWebhookCreated, { name: h.name, channel: h.channel }), 1);
            tick();
          }
        }
        hooks.log("ok", fmt(t.logWebhooksDone, { cloned, failed }));
      }

      /* ---- Auto-moderation rules ---- */
      if (options.automod) {
        if (api) {
          const rules = (await api.get(`/guilds/${job.sourceId}/auto-moderation/rules`)) ?? [];
          const list: any[] = Array.isArray(rules) ? rules : [];
          const destRules = (await api.get(`/guilds/${job.destId}/auto-moderation/rules`)) ?? [];
          const names = new Set(
            (Array.isArray(destRules) ? destRules : []).map((r: any) => String(r.name).toLowerCase()),
          );
          hooks.log("info", fmt(t.logAutoModStart, { count: list.length }));
          let cloned = 0;

          for (const rule of list) {
            const nm = String(rule.name).slice(0, 60);
            if (names.has(nm.toLowerCase())) {
              hooks.log("info", fmt(t.logAutoModKept, { name: nm }), 1);
              tick();
              continue;
            }
            const mappedActions = (rule.actions ?? []).map((act: any) => {
              if (act.metadata?.channel_id && channelIdMap[act.metadata.channel_id]) {
                return {
                  ...act,
                  metadata: { ...act.metadata, channel_id: channelIdMap[act.metadata.channel_id] },
                };
              }
              return act;
            });
            const payload: Record<string, any> = {
              name: nm,
              event_type: rule.event_type,
              trigger_type: rule.trigger_type,
              trigger_metadata: rule.trigger_metadata ?? {},
              actions: mappedActions,
              enabled: rule.enabled !== false,
              exempt_roles: (rule.exempt_roles ?? []).map((id: string) => roleIdMap[id]).filter(Boolean),
              exempt_channels: (rule.exempt_channels ?? []).map((id: string) => channelIdMap[id]).filter(Boolean),
            };
            const res = await api.post(`/guilds/${job.destId}/auto-moderation/rules`, payload);
            if (res.ok) {
              cloned++;
              summary.automod++;
              bump();
              hooks.log("ok", `+ automod: ${nm} (${rule.trigger_type})`, 1);
            } else {
              hooks.log(
                "warn",
                `Failed auto-mod ${nm} (HTTP ${res.status}${res.message ? ` — ${res.message}` : ""})`,
                1,
              );
            }
            await api.pace(500);
            tick();
          }
          hooks.log("ok", fmt(t.logAutoModDone, { cloned, total: list.length }));
        } else {
          hooks.log("info", fmt(t.logAutoModStart, { count: 2 }));
          await demoDelay(320);
          summary.automod = 2;
          bump();
          hooks.log("ok", "+ automod: invite-flood-protection (keyword)", 1);
          tick();
          hooks.log("ok", "+ automod: mention-spam-limit (mention)", 1);
          tick();
          hooks.log("ok", fmt(t.logAutoModDone, { cloned: 2, total: 2 }));
        }
      }

      /* ---- Ban list (added, never removed from destination) ---- */
      if (options.bans) {
        if (api) {
          const bans = (await api.get(`/guilds/${job.sourceId}/bans?limit=1000`)) ?? [];
          const list: any[] = Array.isArray(bans) ? bans : [];
          const destBans = (await api.get(`/guilds/${job.destId}/bans?limit=1000`)) ?? [];
          const already = new Set(
            (Array.isArray(destBans) ? destBans : []).map((b: any) => String(b.user?.id ?? b.user_id ?? "")),
          );
          hooks.log("info", fmt(t.logBansStart, { count: list.length }));
          let cloned = 0;
          let failed = 0;

          for (const b of list) {
            const uid = String(b.user?.id ?? "");
            if (!uid) {
              tick();
              continue;
            }
            if (already.has(uid)) {
              hooks.log("info", fmt(t.logBanKept, { user: b.user?.username ?? uid }), 1);
              tick();
              continue;
            }
            const res = await api.post(
              `/guilds/${job.destId}/bans/${uid}`,
              b.reason ? { reason: String(b.reason).slice(0, 512) } : {},
            );
            if (res.ok) {
              cloned++;
              summary.bans++;
              bump();
              hooks.log("ok", `+ banned: ${b.user?.username ?? uid}`, 1);
            } else {
              failed++;
              hooks.log("warn", `Failed ban ${uid} (HTTP ${res.status})`, 1);
            }
            await api.pace(500);
            tick();
          }
          hooks.log("ok", fmt(t.logBansDone, { cloned, failed }));
        } else {
          hooks.log("info", fmt(t.logBansStart, { count: 3 }));
          await demoDelay(300);
          summary.bans = 3;
          bump();
          hooks.log("ok", "+ banned: spam_account_01", 1);
          tick();
          hooks.log("ok", "+ banned: raid_alt_77", 1);
          tick();
          hooks.log("ok", "+ banned: leak_poster", 1);
          tick();
          hooks.log("ok", fmt(t.logBansDone, { cloned: 3, failed: 0 }));
        }
      }
    }

    /* -------------------- 9. Active Threads -------------------- */
    if (options.threads && options.channels && srcThreads.length > 0) {
      hooks.phase("threads");
      hooks.log("info", fmt(t.logThreadsStart, { count: srcThreads.length }));

      let skipped = 0;
      let failed = 0;

      for (const th of srcThreads) {
        const destParent = channelIdMap[th.parent_id];
        if (!destParent) {
          skipped++;
          tick();
          continue;
        }

        const pType = parentTypeById.get(th.parent_id);
        // Forum & Media posts require an initial message payload — skip cleanly instead of HTTP 400
        if (pType === 15 || pType === 16) {
          skipped++;
          hooks.log("warn", `Skipped forum post: ${th.name} (requires starter message)`, 1);
          tick();
          continue;
        }

        const isPrivate = th.type === 12;
        const payload: Record<string, any> = {
          name: String(th.name).slice(0, 100),
          auto_archive_duration: th.thread_metadata?.auto_archive_duration ?? 1440,
          type: isPrivate ? 12 : 11,
        };
        if (isPrivate) payload.invitable = Boolean(th.invitable ?? th.thread_metadata?.invitable);

        if (api) {
          const res = await api.post(`/channels/${destParent}/threads`, payload);
          if (res.ok && res.data) {
            summary.threads++;
            bump();
            hooks.log("ok", `+ thread:${th.name}${isPrivate ? " [private]" : ""}`, 1);
          } else {
            failed++;
            hooks.log("warn", `Failed thread ${th.name} (HTTP ${res.status}${res.message ? ` — ${res.message}` : ""})`, 1);
          }
          await api.pace(500);
        } else {
          await demoDelay(170);
          summary.threads++;
          bump();
          hooks.log("ok", `+ thread:${th.name}${isPrivate ? " [private]" : ""}`, 1);
        }
        tick();
      }

      hooks.log("ok", fmt(t.logThreadsDone, { cloned: summary.threads, skipped, failed }));
    }

    /* -------------------- 10. Channel Position Sync -------------------- */
    // No other cloner does this: bulk-reorder ALL channels in destination
    // to match the exact source layout (category order + child order inside each).
    if (options.channels && Object.keys(channelIdMap).length > 0) {
      const posUpdates: { id: string; position: number; parent_id?: string | null }[] = [];
      for (const src of srcChannels) {
        const destId = channelIdMap[src.id];
        if (!destId) continue;
        const entry: { id: string; position: number; parent_id?: string | null } = {
          id: destId,
          position: src.position ?? 0,
        };
        if (src.type !== 4 && src.parent_id && channelIdMap[src.parent_id]) {
          entry.parent_id = channelIdMap[src.parent_id];
        }
        posUpdates.push(entry);
      }
      if (posUpdates.length > 0) {
        if (api) {
          const r = await api.patch(`/guilds/${job.destId}/channels`, posUpdates);
          if (r.ok) {
            hooks.log("ok", fmt(t.logChannelPositions, { count: posUpdates.length }));
          } else {
            hooks.log("warn", `Channel position sync failed (HTTP ${r.status}) - layout may differ`, 1);
          }
          await api.pace(800);
        } else {
          await demoDelay(200);
          hooks.log("ok", fmt(t.logChannelPositions, { count: posUpdates.length }));
        }
      }
    }

    /* -------------------- 11. Soundboard Sounds -------------------- */
    // Discord added soundboard in 2024. No cloner copies these.
    // GET /guilds/{id}/soundboard-sounds -> POST /guilds/{id}/soundboard-sounds
    if (api && options.info) {
      try {
        const srcSounds = await api.get(`/guilds/${job.sourceId}/soundboard-sounds`);
        const sounds: any[] = Array.isArray(srcSounds?.items) ? srcSounds.items :
                              Array.isArray(srcSounds) ? srcSounds : [];
        if (sounds.length > 0) {
          hooks.log("info", fmt(t.logSoundboardStart, { count: sounds.length }));
          let sbCloned = 0;
          let sbFailed = 0;
          for (const snd of sounds) {
            if (!snd.sound_id || !snd.name) continue;
            // Download the sound file
            const soundUrl = `https://cdn.discordapp.com/soundboard-sounds/${snd.sound_id}`;
            const soundData = await downloadDataUrl(soundUrl, hooks.signal, 15000);
            if (!soundData) {
              sbFailed++;
              hooks.log("warn", `Skipped sound: ${snd.name} (download failed)`, 1);
              continue;
            }
            const payload: Record<string, any> = {
              name: String(snd.name).slice(0, 32),
              sound: soundData,
              volume: snd.volume ?? 1,
            };
            if (snd.emoji_name) payload.emoji_name = snd.emoji_name;
            const res = await api.post(`/guilds/${job.destId}/soundboard-sounds`, payload);
            if (res.ok) {
              sbCloned++;
              bump();
              hooks.log("ok", `+ sound: ${snd.name}`, 1);
            } else {
              sbFailed++;
              hooks.log("warn", `Failed sound: ${snd.name} (HTTP ${res.status}${res.message ? ` - ${res.message}` : ""})`, 1);
            }
            await api.pace(1200, 1.5);
          }
          hooks.log("ok", fmt(t.logSoundboardDone, { cloned: sbCloned, failed: sbFailed }));
        }
      } catch {
        // Soundboard API may not be available, silently continue
      }
    } else if (!api && options.info) {
      // Demo soundboard
      await demoDelay(200);
      hooks.log("ok", fmt(t.logSoundboardStart, { count: 2 }));
      hooks.log("ok", "+ sound: airhorn", 1);
      hooks.log("ok", "+ sound: quack", 1);
      hooks.log("ok", fmt(t.logSoundboardDone, { cloned: 2, failed: 0 }));
    }

    /* -------------------- 12. Post-Clone Verification -------------------- */
    try {
      hooks.log("sys", t.logVerifyStart);
      if (api) {
        const [vRoles, vChannels, vEmojis, vStickers] = await Promise.all([
          api.get(`/guilds/${job.destId}/roles`),
          api.get(`/guilds/${job.destId}/channels`),
          api.get(`/guilds/${job.destId}/emojis`),
          api.get(`/guilds/${job.destId}/stickers`),
        ]);
        const vr = Array.isArray(vRoles) ? vRoles.filter((r: any) => r.name !== "@everyone" && !r.managed).length : 0;
        const vc = Array.isArray(vChannels) ? vChannels.length : 0;
        const ve = Array.isArray(vEmojis) ? vEmojis.filter((e: any) => !e.managed).length : 0;
        const vs = Array.isArray(vStickers) ? vStickers.length : 0;

        hooks.log("ok", fmt(t.logVerifyResult, { roles: vr, channels: vc, emojis: ve, stickers: vs }));

        const checks: [number, number, string][] = [
          [summary.roles, vr, "roles"],
          [summary.channels, vc, "channels"],
          [summary.emojis, ve, "emojis"],
          [summary.stickers, vs, "stickers"],
        ];
        for (const [expected, actual, type] of checks) {
          if (expected > 0 && Math.abs(expected - actual) > 1) {
            hooks.log("warn", fmt(t.logVerifyMismatch, {
              expected, actual, type, delta: actual - expected,
            }));
          }
        }
      } else {
        await demoDelay(300);
        hooks.log("ok", fmt(t.logVerifyResult, {
          roles: summary.roles,
          channels: summary.channels,
          emojis: summary.emojis,
          stickers: summary.stickers,
        }));
      }
    } catch {
      hooks.log("warn", "Post-clone verification skipped (non-critical)");
    }

    /* -------------------- DONE -------------------- */
    hooks.phase("done");
    hooks.progress(100, stepTotal, stepTotal);
    hooks.log("ok", t.logSuccess);
    hooks.log(
      "info",
      fmt(t.logRoute, { sourceId: job.snapshot ? `JSON:${srcGuild.name}` : job.sourceId, destId: job.destId }),
    );
    if (api) {
      const avgLat = api.avgLatency();
      summary.ping = avgLat;
      hooks.log("info", `Network avg latency: ${avgLat}ms over ${api["requestCount"]} requests`);
    }
    hooks.log("sys", fmt(t.logSummary, { ...summary }));
    hooks.log("sys", fmt(t.logSummaryExtra, { ...summary }));
    return summary;
  } catch (e) {
    const err = e as Error;
    if (err.name === "AbortError") {
      hooks.log("warn", t.logStopped);
      return null;
    }
    if (err instanceof FatalCloneError) {
      if (err.kind === "auth") hooks.log("err", t.logInvalidToken);
      else if (err.kind === "ban") hooks.log("err", t.logCloudflareBan);
      else if (err.kind === "forbidden") hooks.log("err", t.logForbiddenWall);
      else if (err.kind === "rate_limit") hooks.log("err", t.logRateLimitExhausted);
      else hooks.log("err", `${t.logBlocked}${err.message ? ` (${err.message})` : ""}`);
      return null;
    }
    hooks.log("err", `${t.railError}: ${err.message}`);
    return null;
  }
}
