// SIMAX X99 — Advanced Feature Panels
import {
  computeDryRun,
  computeDiff,
  detectConflicts,
  computeMetrics,
  formatEstimate,
  type DryRunResult,
  type GuildDiff,
  type ConflictReport,
  type GuildMetrics,
} from "../lib/features";
import type { GuildSnapshot, CloneOptions, Strategy, Speed } from "../lib/cloner";

// ─── DRY RUN PANEL ──────────────────────────────────────────────────────────

interface DryRunPanelProps {
  src: GuildSnapshot;
  dst: GuildSnapshot | null;
  options: CloneOptions;
  strategy: Strategy;
  speed: Speed;
  onClose: () => void;
  onConfirm: () => void;
  t: {
    cleanupContinue: string;
    cleanupCancel: string;
    readinessTitle: string;
  };
}

export function DryRunPanel({ src, dst, options, strategy, speed, onClose, onConfirm, t }: DryRunPanelProps) {
  const result: DryRunResult = computeDryRun(src, dst, options, strategy, speed);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl bg-paper2 p-6 shadow-2xl">
        <h3 className="text-base font-bold text-toner">Dry Run Report</h3>
        <p className="mt-1 text-xs text-toner2">
          No changes will be made. This is what a live clone would do.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {Object.entries(result.wouldCreate).map(([k, v]) => (
            <div key={k} className="rounded bg-green/10 p-2.5">
              <div className="text-[10px] uppercase text-toner2">Create {k}</div>
              <div className="mt-0.5 text-lg font-bold text-green tabular-nums">{v}</div>
            </div>
          ))}
          {Object.entries(result.wouldDelete).map(([k, v]) => (
            <div key={k} className={`rounded p-2.5 ${v > 0 ? "bg-mark/10" : "bg-paper3"}`}>
              <div className="text-[10px] uppercase text-toner2">Delete {k}</div>
              <div className={`mt-0.5 text-lg font-bold tabular-nums ${v > 0 ? "text-mark" : "text-toner"}`}>{v}</div>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded bg-copy/10 p-3">
          <div className="text-[10px] uppercase text-toner2">Estimated time</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-copy">
            {formatEstimate(result.estimatedSeconds)}
          </div>
        </div>

        {result.warnings.length > 0 && (
          <ul className="mt-3 space-y-1">
            {result.warnings.map((w, i) => (
              <li key={i} className="rounded bg-mark/10 px-3 py-1.5 text-xs text-mark">
                ! {w}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex gap-3">
          <button
            onClick={onConfirm}
            className="rounded-md bg-copy px-4 py-2 text-sm font-bold text-white hover:bg-copyd"
          >
            {t.cleanupContinue}
          </button>
          <button
            onClick={onClose}
            className="rounded-md bg-paper3 px-4 py-2 text-sm font-semibold text-toner hover:bg-paper"
          >
            {t.cleanupCancel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── SMART DIFF PANEL ───────────────────────────────────────────────────────

interface DiffPanelProps {
  src: GuildSnapshot;
  dst: GuildSnapshot;
  onClose: () => void;
}

export function DiffPanel({ src, dst, onClose }: DiffPanelProps) {
  const diff: GuildDiff = computeDiff(src, dst);
  const conflicts: ConflictReport = detectConflicts(src, dst);
  const srcM: GuildMetrics = computeMetrics(src);
  const dstM: GuildMetrics = computeMetrics(dst);

  const sections = [diff.roles, diff.channels, diff.emojis, diff.stickers];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4">
      <div className="mx-auto my-4 w-full max-w-2xl rounded-xl bg-paper2 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-toner">Smart Diff</h3>
            <p className="text-xs text-toner2">
              {src.guild.name} vs {dst.guild.name} — {diff.overallMatchPct}% match
            </p>
          </div>
          <button onClick={onClose} className="text-taupe hover:text-mark">x</button>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-paper3">
          <div
            className={`h-full rounded-full ${diff.overallMatchPct > 70 ? "bg-green" : diff.overallMatchPct > 40 ? "bg-copy" : "bg-mark"}`}
            style={{ width: `${diff.overallMatchPct}%` }}
          />
        </div>

        {conflicts.total > 0 && (
          <div className="mt-3 rounded bg-mark/10 p-3">
            <div className="text-[10px] font-bold uppercase text-mark">
              {conflicts.total} name conflict(s) detected
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {[...conflicts.roleConflicts.slice(0, 4).map(n => `@${n}`),
                ...conflicts.channelConflicts.slice(0, 4).map(n => `#${n}`),
                ...conflicts.emojiConflicts.slice(0, 4).map(n => `:${n}:`)].map((n) => (
                <span key={n} className="rounded bg-mark/20 px-2 py-0.5 text-[10px] text-mark">{n}</span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {sections.map((s) => (
            <div key={s.key} className="rounded border border-paper3 bg-paper p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-toner">{s.label}</span>
                <span className={`text-[10px] font-bold ${s.matchPct > 70 ? "text-green" : s.matchPct > 40 ? "text-copy" : "text-mark"}`}>
                  {s.matchPct}% match
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
                <div>
                  <div className="mb-1 text-green">+ Source only ({s.srcOnly.length})</div>
                  {s.srcOnly.slice(0, 4).map((n) => (
                    <div key={n} className="truncate text-green/80">{n}</div>
                  ))}
                  {s.srcOnly.length > 4 && <div className="text-taupe">+{s.srcOnly.length - 4} more</div>}
                </div>
                <div>
                  <div className="mb-1 text-mark">- Dest only ({s.dstOnly.length})</div>
                  {s.dstOnly.slice(0, 4).map((n) => (
                    <div key={n} className="truncate text-mark/80">{n}</div>
                  ))}
                  {s.dstOnly.length > 4 && <div className="text-taupe">+{s.dstOnly.length - 4} more</div>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {([["Source", srcM], ["Destination", dstM]] as const).map(([label, m]) => (
            <div key={label} className="rounded border border-paper3 bg-paper p-3">
              <div className="mb-2 text-[10px] font-bold uppercase text-toner">{label}</div>
              <div className="space-y-1 font-mono text-[10px] text-toner2">
                <div className="flex justify-between"><span>Roles</span><span className="text-toner">{m.roles}</span></div>
                <div className="flex justify-between"><span>Text channels</span><span className="text-toner">{m.textChannels}</span></div>
                <div className="flex justify-between"><span>Voice channels</span><span className="text-toner">{m.voiceChannels}</span></div>
                <div className="flex justify-between"><span>Emojis</span><span className="text-toner">{m.emojis} ({m.animatedEmojis} animated)</span></div>
                <div className="flex justify-between"><span>Boost Level</span><span className="text-copy">{m.boostLevel}</span></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── QUEUE PANEL ────────────────────────────────────────────────────────────

import type { QueueEntry } from "../lib/features";

interface QueuePanelProps {
  queue: QueueEntry[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onRun: () => void | Promise<void>;
  onClose: () => void;
  running: boolean;
  queueRunning: boolean;
}

export function QueuePanel({ queue, onAdd, onRemove, onClear, onRun, onClose, running, queueRunning }: QueuePanelProps) {
  const counts = {
    pending: queue.filter((e) => e.status === "pending").length,
    done: queue.filter((e) => e.status === "done").length,
    failed: queue.filter((e) => e.status === "failed").length,
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl bg-paper2 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-toner">Clone Queue</h3>
            <p className="text-xs text-toner2">
              {counts.pending} pending · {counts.done} done · {counts.failed} failed
            </p>
          </div>
          <button onClick={onClose} className="text-taupe hover:text-mark text-sm">x</button>
        </div>

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
          {queue.length === 0 ? (
            <p className="text-center text-sm text-taupe py-6">Queue is empty. Add entries below.</p>
          ) : (
            queue.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 rounded border border-paper3 bg-paper px-3 py-2">
                <div
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    entry.status === "done" ? "bg-green" :
                    entry.status === "failed" ? "bg-mark" :
                    entry.status === "running" ? "bg-copy animate-pulse" : "bg-taupe"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-toner">{entry.label}</div>
                  <div className="font-mono text-[10px] text-toner2">{entry.sourceId} → {entry.destId}</div>
                </div>
                {entry.status === "pending" && !running && (
                  <button onClick={() => onRemove(entry.id)} className="text-[10px] text-taupe hover:text-mark">rm</button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={onAdd}
            disabled={running || queueRunning}
            className="rounded bg-copy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-copyd"
          >
            + Add current
          </button>
          <button
            onClick={onRun}
            disabled={running || queueRunning || queue.length === 0}
            className="rounded bg-green px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-40 hover:opacity-90"
          >
            {queueRunning ? 'Running...' : 'Run Queue'}
          </button>
          <button
            onClick={onClear}
            disabled={running || queueRunning || queue.length === 0}
            className="rounded bg-paper3 px-3 py-1.5 text-xs font-semibold text-toner disabled:opacity-40 hover:bg-paper"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
