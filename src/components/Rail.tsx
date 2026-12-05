import { useEffect, useRef } from "react";
import type { ClonerCtl, LogFilter } from "../useCloner";
import { PHASE_ORDER, formatUsername, userAvatarUrl } from "../lib/cloner";

const PL = (t: ClonerCtl["t"], p: string) =>
  ({
    verify: t.phaseVerify,
    fetch: t.phaseFetch,
    cleanup: t.phaseCleanup,
    roles: t.phaseRoles,
    emojis: t.phaseEmojis,
    channels: t.phaseChannels,
    info: t.phaseInfo,
    integrations: t.phaseIntegrations,
    stickers: t.phaseStickers,
    threads: t.phaseThreads,
    done: t.phaseDone,
  })[p] ?? p;

const pad = (n: number) => String(n).padStart(2, "0");

export function Rail({ ctl }: { ctl: ClonerCtl }) {
  const { t, status, statusLabel, phase, progress, count, elapsed, mode, strategy, account, logs } = ctl;
  const idx = PHASE_ORDER.indexOf(phase);
  const av = account ? userAvatarUrl(account) : null;

  const isCooled = logs.some(l => l.level === "warn" && l.text.toLowerCase().includes("cooling"));

  const dot =
    status === "running"
      ? isCooled ? "bg-gold animate-pulse" : "bg-mark animate-pulse"
      : status === "done"
        ? "bg-green"
        : account
          ? "bg-copy"
          : "bg-taupe";

  return (
    <div className="thin-scroll flex h-full flex-col gap-4 overflow-y-auto p-4 text-xs">
      <div className="rounded-lg bg-gradient-to-r from-copy/20 to-mark/20 p-2.5 text-center border border-copy/30">
        <span className="text-sm font-black tracking-widest text-toner">SIMAX X99</span>
        <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-widest text-taupe">Discord Clone Engine v3</div>
      </div>
      {/* Status */}
      <div>
        <div className="mb-1 text-[10px] uppercase tracking-wider text-taupe">{t.railStatus}</div>
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
          <span className="font-semibold text-toner">{statusLabel}</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-paper3 shadow-inner">
          <div
            className="h-full rounded-full bg-copy transition-[width] duration-500 ease-in-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-taupe">
          <span>{ctl.steps.total > 0 ? `${ctl.steps.done}/${ctl.steps.total}` : t.progress}</span>
          <span className="text-toner">{progress}%</span>
        </div>
      </div>

      {/* Account */}
      {account && (
        <div className="flex items-center gap-2 rounded bg-paper3 p-2">
          {av ? (
            <img src={av} alt="" className="h-6 w-6 rounded-full" />
          ) : (
            <span className="grid h-6 w-6 place-items-center rounded-full bg-copy text-[10px] font-bold text-white">
              {account.username[0]?.toUpperCase()}
            </span>
          )}
          <span className="truncate text-[11px] font-medium text-toner">
            {formatUsername(account)}
          </span>
        </div>
      )}

      {/* Mode / Stats */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded bg-paper3 p-2">
          <div className="text-[10px] uppercase text-taupe">{t.railMode}</div>
          <div className="mt-0.5 text-[11px] font-semibold text-toner">
            {mode === "live" ? "API" : t.modeDemo}
          </div>
        </div>
        <div className="rounded bg-paper3 p-2">
          <div className="text-[10px] uppercase text-taupe">{strategy === "merge" ? t.strategyMerge : t.strategyReplace}</div>
        </div>
        <div className="rounded bg-paper3 p-2">
          <div className="text-[10px] uppercase text-taupe">{t.railItems}</div>
          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-toner">{count}</div>
        </div>
        <div className="rounded bg-paper3 p-2">
          <div className="text-[10px] uppercase text-taupe">{t.railElapsed}</div>
          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-toner">
            {pad(Math.floor(elapsed / 60))}:{pad(elapsed % 60)}
          </div>
        </div>
        {/* Live speed + ping */}
        {status === "running" && elapsed > 2 && count > 0 && (
          <>
            <div className="rounded bg-copy/10 p-2">
              <div className="text-[10px] uppercase text-copy">Speed</div>
              <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-copy">
                {(count / elapsed).toFixed(1)}/s
              </div>
            </div>
            <div className={`rounded p-2 ${ctl.summary?.ping && ctl.summary.ping > 800 ? "bg-mark/15" : "bg-green/10"}`}>
              <div className="text-[10px] uppercase text-taupe">Ping</div>
              <div className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${ctl.summary?.ping && ctl.summary.ping > 800 ? "text-mark" : "text-green"}`}>
                {ctl.summary?.ping ? `${ctl.summary.ping}ms` : "—"}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Phases */}
      <div>
        <div className="mb-1.5 text-[10px] uppercase tracking-wider text-taupe">{t.railPhase}</div>
        <ol className="space-y-0.5">
          {PHASE_ORDER.map((p, i) => {
            const st = phase === "idle" ? "off" : i < idx ? "done" : i === idx ? "now" : "off";
            return (
              <li
                key={p}
                className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] ${
                  st === "now"
                    ? "bg-copy/15 font-semibold text-copy"
                    : st === "done"
                      ? "text-green"
                      : "text-taupe"
                }`}
              >
                <span className="w-3 text-center text-[10px]">
                  {st === "done" ? "OK" : st === "now" ? ">" : "·"}
                </span>
                {PL(t, p)}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function MobileStatus({ ctl }: { ctl: ClonerCtl }) {
  const { t, status, statusLabel, progress, phase, mode, frozen } = ctl;
  const idx = PHASE_ORDER.indexOf(phase);
  return (
    <div className={`sticky top-12 z-30 flex items-center gap-3 border-b px-4 py-1.5 text-[10px] uppercase tracking-wider lg:hidden ${frozen ? "border-gold/40 bg-gold/10" : "border-paper3 bg-paper2"}`}>
      <span className="flex items-center gap-1.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            frozen ? "bg-gold animate-pulse" :
            status === "running" ? "bg-mark animate-pulse" : status === "done" ? "bg-green" : "bg-taupe"
          }`}
        />
        <span className={`font-semibold ${frozen ? "text-gold" : ""}`}>
          {frozen ? "FROZEN" : statusLabel}
        </span>
      </span>
      {!frozen && <span className="text-taupe">{mode === "live" ? "API" : t.modeDemo}</span>}
      {!frozen && <span className="text-taupe">{idx >= 0 ? PL(t, PHASE_ORDER[idx]) : "—"}</span>}
      {frozen && <span className="text-gold text-[9px]">No progress for 3min — click Stop</span>}
      <span className="ms-auto font-mono font-semibold tabular-nums">{progress}%</span>
    </div>
  );
}

export function LogConsole({ ctl }: { ctl: ClonerCtl }) {
  const { t, logs, logFilter, setLogFilter, logSearch, setLogSearch, status, progress, copyLog, downloadLog, clearLog, running } = ctl;
  const ref = useRef<HTMLDivElement>(null);

  const visible = logs.filter((l) => {
    const searchMatch = !logSearch || l.text.toLowerCase().includes(logSearch.toLowerCase());
    if (!searchMatch) return false;
    if (logFilter === "all") return true;
    if (logFilter === "ok") return l.level === "ok" || l.level === "sys";
    if (logFilter === "warn") return l.level === "warn";
    return l.level === "err";
  });

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [visible.length]);

  const color = (lv: string) =>
    lv === "err"
      ? "text-mark font-semibold"
      : lv === "warn"
        ? "text-gold"
        : lv === "ok"
          ? "text-green"
          : lv === "sys"
            ? "text-copy font-semibold"
            : "text-toner2";

  const filters: { id: LogFilter; label: string }[] = [
    { id: "all", label: t.filterAll },
    { id: "ok", label: t.filterOk },
    { id: "warn", label: t.filterWarn },
    { id: "err", label: t.filterErr },
  ];

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-paper3 bg-paper2">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-paper3 px-3 py-2 bg-paper2/50">
        <div className="flex items-center gap-2">
          <span className="text-copy animate-pulse">*</span>
          <span className="text-xs font-bold uppercase tracking-wide text-toner">{t.logTitle}</span>
          <span className="rounded bg-taupe/20 px-1.5 py-0.5 text-[8px] font-black text-taupe">SIMAX X99</span>
        </div>
        <div className="flex gap-1">
          <Btn onClick={copyLog} disabled={!logs.length} label={t.copyLog}>
            <path d="M9 9h12v12H9z M5 15V5a2 2 0 0 1 2-2h10" />
          </Btn>
          <Btn onClick={downloadLog} disabled={!logs.length} label={t.downloadLog}>
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
          </Btn>
          <Btn onClick={clearLog} disabled={!logs.length || running} label={t.clearLog}>
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
          </Btn>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-paper3 bg-paper px-3 py-1.5">
        <div className="flex gap-1">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setLogFilter(f.id)}
              className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
                logFilter === f.id ? "bg-copy text-white" : "text-taupe hover:text-toner"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-2">
          <input
            type="text"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder={t.logSearchPlaceholder}
            className="rounded bg-paper2 px-2 py-0.5 text-[10px] outline-none border border-paper3 focus:border-copy"
          />
          {progress > 0 && (
            <span className="text-[10px] font-bold tabular-nums text-taupe">{progress}%</span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {progress > 0 && (
        <div className="h-0.5 bg-paper3">
          <div
            className={`h-full transition-[width] duration-200 ${
              status === "done" ? "bg-green" : status === "error" ? "bg-mark" : "bg-copy"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Log body */}
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        className="thin-scroll min-h-[300px] max-h-[520px] flex-1 overflow-y-auto p-3 font-mono text-[11.5px] leading-relaxed"
      >
        {visible.length === 0 ? (
          <p className="text-taupe">
            {t.logEmpty}
            <span className="caret ml-1 inline-block h-3 w-1.5 bg-toner2 align-middle" />
          </p>
        ) : (
          visible.map((l) => (
            <p
              key={l.id}
              className="linein flex gap-2"
              style={l.indent ? { paddingInlineStart: `${l.indent * 14}px` } : undefined}
            >
              <span className="shrink-0 select-none tabular-nums text-taupe">{l.t}</span>
              <span className={color(l.level)}>{l.text}</span>
            </p>
          ))
        )}
        {running && (
          <p className="mt-1">
            <span className="caret inline-block h-3 w-1.5 bg-copy" />
          </p>
        )}
        {status === "done" && (
          <p className="mt-3 text-sm font-bold text-green">OK {t.doneTitle}</p>
        )}
      </div>
    </div>
  );
}

function Btn({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-6 w-6 place-items-center rounded text-toner2 transition hover:bg-paper3 hover:text-toner disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
        {children}
      </svg>
    </button>
  );
}
