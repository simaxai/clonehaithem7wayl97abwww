import type { ClonerCtl } from "../useCloner";

// --- Loading Skeleton (shows while page initializes) ---
export function LoadingSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="h-10 w-48 animate-pulse rounded-lg bg-paper3" />
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-3 rounded-lg border border-paper3 bg-paper2 p-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-md bg-paper3" />
          ))}
        </div>
        <div className="rounded-lg border border-paper3 bg-paper2 p-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="mb-2 h-4 animate-pulse rounded bg-paper3" style={{ width: `${60 + Math.random() * 40}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Error Recovery Panel ---
export function ErrorRecovery({ ctl }: { ctl: ClonerCtl }) {
  const { status, error, logs, start, clearLog } = ctl;
  if (status !== "error") return null;

  const lastErr = [...logs].reverse().find((l) => l.level === "err");
  const warnCount = logs.filter((l) => l.level === "warn").length;

  return (
    <div className="rounded-lg border border-mark/30 bg-mark/5 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 h-3 w-3 shrink-0 rounded-full bg-mark" />
        <div className="flex-1">
          <h3 className="text-sm font-bold text-mark">Clone stopped with error</h3>
          {error && <p className="mt-1 text-xs text-mark/80">{error}</p>}
          {lastErr && <p className="mt-1 font-mono text-[11px] text-toner2">{lastErr.text}</p>}
          <p className="mt-1 text-[10px] text-taupe">{warnCount} warning(s) logged during this session</p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={start}
              className="rounded-md bg-copy px-3 py-1.5 text-xs font-semibold text-white hover:bg-copyd"
            >
              Retry
            </button>
            <button
              onClick={clearLog}
              className="rounded-md bg-paper3 px-3 py-1.5 text-xs font-semibold text-toner hover:bg-paper"
            >
              Clear and reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Health Self-Check ---
export function HealthCheck() {
  const checks = [
    { name: "Browser", ok: typeof window !== "undefined" },
    { name: "Fetch API", ok: typeof fetch === "function" },
    { name: "Clipboard API", ok: typeof navigator !== "undefined" && typeof navigator?.clipboard?.writeText === "function" },
    { name: "AbortController", ok: typeof AbortController === "function" },
    { name: "Crypto UUID", ok: typeof crypto?.randomUUID === "function" },
    { name: "FormData", ok: typeof FormData === "function" },
    { name: "FileReader", ok: typeof FileReader === "function" },
    { name: "WebSocket", ok: typeof WebSocket === "function" },
  ];

  const allOk = checks.every((c) => c.ok);

  return (
    <div className={`rounded-lg border p-3 ${allOk ? "border-green/20 bg-green/5" : "border-gold/20 bg-gold/5"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-taupe">System Health</span>
        <span className={`text-[10px] font-bold ${allOk ? "text-green" : "text-gold"}`}>
          {checks.filter((c) => c.ok).length}/{checks.length}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {checks.map((c) => (
          <div key={c.name} className="flex items-center gap-1.5 text-[10px]">
            <span className={`h-1.5 w-1.5 rounded-full ${c.ok ? "bg-green" : "bg-gold"}`} />
            <span className="text-toner2">{c.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Clone Duration Display ---
export function CloneDuration({ elapsed, running }: { elapsed: number; running: boolean }) {
  if (!running && elapsed === 0) return null;
  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  return (
    <span className="font-mono text-[10px] tabular-nums text-taupe">
      {m > 0 ? `${m}m ` : ""}{s}s
    </span>
  );
}

// --- Stats Dashboard ---
import type { CloneSummary } from "../lib/cloner";
import type { CloneHistoryEntry } from "../useCloner";

export function HistoryPanel({ history, onReuse }: { history: CloneHistoryEntry[]; onReuse: (e: CloneHistoryEntry) => void }) {
  if (history.length === 0) return null;
  return (
    <div className="rounded-lg border border-paper3 bg-paper2 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-taupe">Clone History</span>
        <span className="text-[10px] text-taupe">{history.length} operations</span>
      </div>
      <div className="max-h-[280px] space-y-2 overflow-y-auto thin-scroll">
        {history.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded border border-paper3 bg-paper p-2.5">
            <div className={`h-2 w-2 shrink-0 rounded-full ${e.strategy === "replace" ? "bg-mark" : "bg-copy"}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[10px]">
                <span className="font-mono text-toner">{e.sourceId.slice(-5)}</span>
                <span className="text-taupe">→</span>
                <span className="font-mono text-toner">{e.destId.slice(-5)}</span>
                <span className={`rounded px-1.5 py-0.5 font-bold uppercase ${e.mode === "live" ? "bg-mark/15 text-mark" : "bg-copy/15 text-copy"}`}>{e.mode}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-2 text-[9px] text-taupe">
                <span>{e.date}</span>
                <span>{Math.floor(e.duration / 60)}m {e.duration % 60}s</span>
                {e.summary && <span className="text-green">{e.summary.roles}R · {e.summary.channels}C · {e.summary.emojis}E</span>}
              </div>
            </div>
            <button
              onClick={() => onReuse(e)}
              className="shrink-0 rounded bg-paper3 px-2 py-1 text-[10px] font-semibold text-toner hover:bg-copy hover:text-white"
            >
              Reuse
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatsDashboard({ summary, elapsed }: { summary: CloneSummary; elapsed: number }) {
  const stats = [
    { label: "Roles", value: summary.roles, color: "text-copy" },
    { label: "Channels", value: summary.channels, color: "text-copy" },
    { label: "Emojis", value: summary.emojis, color: "text-green" },
    { label: "Stickers", value: summary.stickers, color: "text-green" },
    { label: "Webhooks", value: summary.webhooks, color: "text-gold" },
    { label: "Bots", value: summary.bots, color: "text-gold" },
    { label: "Bans", value: summary.bans, color: "text-mark" },
    { label: "AutoMod", value: summary.automod, color: "text-taupe" },
    { label: "Deleted", value: summary.deleted, color: "text-mark" },
    { label: "Avg Ping", value: summary.ping ? `${summary.ping}ms` : "—", color: summary.ping > 800 ? "text-mark" : "text-green" },
  ];
  const totalItems = summary.roles + summary.channels + summary.emojis + summary.stickers + summary.webhooks + summary.bots + summary.bans + summary.automod;
  const itemsPerSec = elapsed > 0 ? (totalItems / elapsed).toFixed(2) : "0.00";
  return (
    <div className="rounded-lg border border-green/20 bg-green/5 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-bold text-green">Clone Report</span>
        <span className="font-mono text-xs text-taupe">{itemsPerSec} items/sec avg</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stats.map(s => (
          <div key={s.label} className="rounded bg-paper3 p-2 text-center">
            <div className={`text-sm font-bold tabular-nums ${s.color}`}>{s.value}</div>
            <div className="text-[9px] uppercase text-taupe">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
