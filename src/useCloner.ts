import { useCallback, useEffect, useRef, useState } from "react";
import { COPY, fmt, type Lang } from "./copy";
import {
  computeDryRun, makeQueueEntry, type DryRunResult, type QueueEntry,
} from "./lib/features";
import {
  cleanToken,
  downloadSnapshotJson,
  inspectGuild,
  parseSnapshotJson,
  runClone,
  stamp,
  verifyTokenAndGuilds,
  type BotInvite,
  type CloneOptions,
  type CloneSummary,
  type DiscordGuildSummary,
  type DiscordUser,
  type GuildSnapshot,
  type Job,
  type LogLevel,
  type LogLine,
  type Mode,
  type Phase,
  type Speed,
  type Strategy,
} from "./lib/cloner";

export type Status = "idle" | "running" | "done" | "stopped" | "error";
export type LogFilter = "all" | "ok" | "warn" | "err";

export interface CloneHistoryEntry {
  id: string;
  date: string;
  sourceId: string;
  destId: string;
  mode: string;
  strategy: string;
  duration: number;
  summary: { roles: number; channels: number; emojis: number; stickers: number } | null;
}

const HISTORY_KEY = "simax-x99-history-v1";
const MAX_HISTORY = 20;
const DEMO_SRC = "723948571029384756";
const DEMO_DST = "918472635401928374";

const DEFAULT_OPTIONS: CloneOptions = {
  info: true,
  roles: true,
  channels: true,
  emojis: true,
  stickers: true,
  threads: true,
  bots: true,
  webhooks: true,
  automod: true,
  bans: true,
};

export function useCloner(lang: Lang) {
  const t = COPY[lang];

  // Live API mode is DEFAULT so the user's Discord Token works immediately like cyerox.fun
  const [mode, setModeState] = useState<Mode>("live");
  const [strategy, setStrategy] = useState<Strategy>("replace");
  const [speed, setSpeed] = useState<Speed>("normal");

  const [token, setTokenRaw] = useState("");
  const [quotesCleaned, setQuotesCleaned] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const [account, setAccount] = useState<DiscordUser | null>(null);
  const [guilds, setGuilds] = useState<DiscordGuildSummary[]>([]);
  const [verifying, setVerifying] = useState(false);

  const [sourceId, setSourceId] = useState("");
  const [destId, setDestId] = useState("");
  const [options, setOptions] = useState<CloneOptions>(DEFAULT_OPTIONS);

  const [importedSnapshot, setImportedSnapshot] = useState<GuildSnapshot | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [inspection, setInspection] = useState<{
    source: GuildSnapshot | null;
    dest: GuildSnapshot | null;
  } | null>(null);

  const [invites, setInvites] = useState<BotInvite[]>([]);
  const [rollbackSnapshot, setRollbackSnapshot] = useState<GuildSnapshot | null>(null);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [logFilter, setLogFilter] = useState<LogFilter>("all");
  const [logSearch, setLogSearch] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [steps, setSteps] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [count, setCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [summary, setSummary] = useState<CloneSummary | null>(null);
  const [completedRuns, setCompletedRuns] = useState(0);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<DryRunResult | null>(null);
  const [showDryRun, setShowDryRun] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [queueRunning, setQueueRunning] = useState(false);
  const [history, setHistory] = useState<CloneHistoryEntry[]>(() => {
    try {
      const raw = window.localStorage?.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [frozen, setFrozen] = useState(false);
  const [toast, setToast] = useState("");

  const idRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const startedRef = useRef(0);
  const toastTimer = useRef<number | null>(null);
  const quoteTimer = useRef<number | null>(null);
  const lastProgressRef = useRef({ pct: 0, t: Date.now() });

  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  }, []);

  const push = useCallback((level: LogLevel, text: string, indent = 0) => {
    setLogs((prev) => [...prev, { id: ++idRef.current, t: stamp(), level, text, indent }]);
  }, []);

  const setToken = useCallback((raw: string) => {
    const cleaned = cleanToken(raw);
    setTokenRaw(cleaned.value);
    setAccount(null);
    setGuilds([]);
    setError("");
    if (cleaned.stripped) {
      setQuotesCleaned(true);
      if (quoteTimer.current) window.clearTimeout(quoteTimer.current);
      quoteTimer.current = window.setTimeout(() => setQuotesCleaned(false), 3500);
    }
  }, []);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    setError("");
    setInspection(null);
    setAccount(null);
    setGuilds([]);
    if (next === "demo") {
      setSourceId((cur) => cur || DEMO_SRC);
      setDestId((cur) => cur || DEMO_DST);
    } else {
      setSourceId((cur) => (cur === DEMO_SRC ? "" : cur));
      setDestId((cur) => (cur === DEMO_DST ? "" : cur));
    }
  }, []);

  // Freeze detection: if progress doesn't change for 3 minutes while running, flag it
  useEffect(() => {
    if (status !== "running") { setFrozen(false); return; }
    const id = window.setInterval(() => {
      const now = Date.now();
      if (progress !== lastProgressRef.current.pct) {
        lastProgressRef.current = { pct: progress, t: now };
        setFrozen(false);
      } else if (now - lastProgressRef.current.t > 180_000) {
        setFrozen(true);
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [status, progress]);

  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const running = status === "running";

  const verifyAccount = useCallback(async () => {
    if (mode === "live" && !cleanToken(token).value) {
      setError(t.errMissingToken);
      return;
    }
    setError("");
    setVerifying(true);
    try {
      const res = await verifyTokenAndGuilds(token, mode);
      setAccount(res.user);
      setGuilds(res.guilds);
      push("ok", fmt(t.logVerified, { user: res.user.username }));
      if (res.guilds.length > 0) {
        flash(fmt(t.serversLoaded, { n: res.guilds.length }));
      }
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === "INVALID_TOKEN") {
        setError(t.logInvalidToken);
        push("err", t.logInvalidToken);
      } else if (msg === "NETWORK_CORS") {
        setError(t.logBlocked);
        push("err", t.logBlocked);
      } else {
        setError(msg);
        push("err", msg);
      }
      setAccount(null);
      setGuilds([]);
    } finally {
      setVerifying(false);
    }
  }, [flash, mode, push, t, token]);

  const disconnectAccount = useCallback(() => {
    setTokenRaw("");
    setAccount(null);
    setGuilds([]);
    setInspection(null);
    setError("");
  }, []);

  const swapIds = useCallback(() => {
    setSourceId(destId);
    setDestId(sourceId);
    setError("");
  }, [destId, sourceId]);

  const inspectServers = useCallback(async () => {
    const cleanTok = cleanToken(token).value;
    if (mode === "live" && !cleanTok) return setError(t.errMissingToken);
    const hasSrc = Boolean(importedSnapshot) || /^\d{17,20}$/.test(sourceId.trim());
    const hasDst = /^\d{17,20}$/.test(destId.trim());
    if (!hasSrc && !hasDst) return setError(t.errIds);

    setError("");
    setInspecting(true);
    try {
      const [srcSnap, dstSnap] = await Promise.all([
        importedSnapshot
          ? Promise.resolve(importedSnapshot)
          : hasSrc
            ? inspectGuild(cleanTok, sourceId.trim(), mode, false)
            : Promise.resolve(null),
        hasDst ? inspectGuild(cleanTok, destId.trim(), mode, false) : Promise.resolve(null),
      ]);
      setInspection({ source: srcSnap, dest: dstSnap });
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === "INVALID_TOKEN") setError(t.logInvalidToken);
      else if (msg === "NETWORK_CORS") setError(t.logBlocked);
      else if (msg.startsWith("GUILD_ACCESS:")) {
        setError(fmt(t.logAccessError, { id: msg.split(":")[1] }));
      } else setError(msg);
    } finally {
      setInspecting(false);
    }
  }, [destId, importedSnapshot, mode, sourceId, t, token]);

  const backupGuild = useCallback(
    async (which: "source" | "dest") => {
      const cleanTok = cleanToken(token).value;
      if (which === "source" && importedSnapshot) {
        downloadSnapshotJson(importedSnapshot);
        flash(t.backupSaved);
        return;
      }
      const targetId = (which === "source" ? sourceId : destId).trim();
      if (mode === "live" && !cleanTok) return setError(t.errMissingToken);
      if (!/^\d{17,20}$/.test(targetId)) {
        return setError(which === "dest" ? t.errDestId : t.errIds);
      }
      setError("");
      setInspecting(true);
      try {
        const snap = await inspectGuild(cleanTok, targetId, mode, true);
        downloadSnapshotJson(snap);
        flash(t.backupSaved);
        push("ok", `${t.backupSaved}: ${snap.guild.name} (${snap.roles.length} roles, ${snap.channels.length} channels)`);
      } catch (e) {
        const msg = (e as Error).message;
        if (msg === "INVALID_TOKEN") setError(t.logInvalidToken);
        else if (msg === "NETWORK_CORS") setError(t.logBlocked);
        else if (msg.startsWith("GUILD_ACCESS:")) {
          setError(fmt(t.logAccessError, { id: msg.split(":")[1] }));
        } else setError(msg);
      } finally {
        setInspecting(false);
      }
    },
    [destId, flash, importedSnapshot, mode, push, sourceId, t, token],
  );

  const importBackupFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = parseSnapshotJson(text);
      if (!parsed) {
        setError(t.importInvalid);
        return;
      }
      setError("");
      setImportedSnapshot(parsed);
      push("ok", fmt(t.importActive, { name: parsed.guild.name }));
    },
    [push, t],
  );

  const execute = useCallback(
    async (job: Job) => {
      const controller = new AbortController();
      abortRef.current = controller;
      startedRef.current = Date.now();
      setLogs([]);
      setInvites([]);
      setLogFilter("all");
      setSummary(null);
      setError("");
      setStatus("running");
      setPhase("verify");
      setProgress(0);
      setSteps({ done: 0, total: 0 });
      setCount(0);
      setElapsed(0);

      const result = await runClone(job, {
        t,
        signal: controller.signal,
        log: push,
        phase: setPhase,
        progress: (pct, done, total) => {
          setProgress(pct);
          if (done !== undefined && total !== undefined) setSteps({ done, total });
        },
        count: setCount,
        invites: (data: any) => {
          if (Array.isArray(data)) setInvites(data);
          else if (data && data.guild) setRollbackSnapshot(data);
        },
      });

      if (result) {
        setSummary(result);
        setStatus("done");
        setPhase("done");
        setCompletedRuns((n) => n + 1);
        // Save to history
        try {
          const entry: CloneHistoryEntry = {
            id: Date.now().toString(),
            date: new Date().toLocaleString(),
            sourceId: job.sourceId,
            destId: job.destId,
            mode: job.mode,
            strategy: job.strategy,
            duration: Math.floor((Date.now() - startedRef.current) / 1000),
            summary: result ? { roles: result.roles, channels: result.channels, emojis: result.emojis, stickers: result.stickers } : null,
          };
          setHistory(prev => {
            const next = [entry, ...prev].slice(0, MAX_HISTORY);
            try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* */ }
            return next;
          });
        } catch { /* */ }
      } else if (controller.signal.aborted) {
        setStatus("stopped");
        setPhase("idle");
      } else {
        setStatus("error");
      }
      return result;
    },
    [push, t],
  );

  const start = useCallback(() => {
    const anyOpt = Object.values(options).some(Boolean);
    if (!anyOpt) return setError(t.errOptions);

    const tok = cleanToken(token).value;
    const src = sourceId.trim();
    const dst = destId.trim();

    if (mode === "live" && !tok) {
      return setError(importedSnapshot ? t.errMissingToken : t.errMissing);
    }

    if (importedSnapshot) {
      if (!/^\d{17,20}$/.test(dst)) return setError(t.errDestId);
    } else {
      if (!src || !dst) return setError(t.errMissing);
      if (!/^\d{17,20}$/.test(src) || !/^\d{17,20}$/.test(dst)) return setError(t.errIds);
      if (src === dst) return setError(t.errSame);
    }

    setError("");
    setConfirmOpen(true);
  }, [destId, importedSnapshot, mode, options, sourceId, t, token]);

  const confirm = useCallback(() => {
    setConfirmOpen(false);
    void execute({
      mode,
      strategy,
      speed,
      token: cleanToken(token).value,
      sourceId: sourceId.trim(),
      destId: destId.trim(),
      options,
      snapshot: importedSnapshot,
    });
  }, [destId, execute, importedSnapshot, mode, options, sourceId, speed, strategy, token]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearLog = useCallback(() => setLogs([]), []);

  const copyLog = useCallback(() => {
    const text = logs.map((l) => `[${l.t}] ${"  ".repeat(l.indent ?? 0)}${l.text}`).join("\n");
    navigator.clipboard?.writeText(text).then(
      () => flash(t.logCopied),
      () => flash(t.logCopied),
    );
  }, [flash, logs, t]);

  const downloadLog = useCallback(() => {
    const text = logs.map((l) => `[${l.t}] [${l.level.toUpperCase()}] ${"  ".repeat(l.indent ?? 0)}${l.text}`).join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `discordcloner-log-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [logs]);

  const shareSite = useCallback(() => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url).then(
      () => flash(t.shareCopied),
      () => flash(t.shareCopied),
    );
  }, [flash, t]);

  const toggleOption = useCallback((key: keyof CloneOptions) => {
    setOptions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === "channels" && !next.channels) next.threads = false;
      if (key === "threads" && next.threads) next.channels = true;
      return next;
    });
  }, []);

  const selectAllOptions = useCallback((val: boolean) => {
    setOptions({
      info: val,
      roles: val,
      channels: val,
      emojis: val,
      stickers: val,
      threads: val,
      bots: val,
      webhooks: val,
      automod: val,
      bans: val,
    });
  }, []);

  const copyInvites = useCallback(() => {
    const text = invites.map((i) => `${i.name} — ${i.url}`).join("\n");
    navigator.clipboard?.writeText(text).then(
      () => flash(t.invitesCopied),
      () => flash(t.invitesCopied),
    );
  }, [flash, invites, t]);

  const applyPreset = useCallback(
    (preset: "full" | "structure" | "moderation" | "bots") => {
      if (preset === "full") {
        setStrategy("replace");
        setSpeed("normal");
        setOptions({
          info: true, roles: true, channels: true, emojis: true, stickers: true,
          threads: true, bots: true, webhooks: true, automod: true, bans: true,
        });
      } else if (preset === "structure") {
        setStrategy("replace");
        setSpeed("fast");
        setOptions({
          info: true, roles: true, channels: true, emojis: false, stickers: false,
          threads: false, bots: false, webhooks: false, automod: false, bans: false,
        });
      } else if (preset === "moderation") {
        setStrategy("merge");
        setSpeed("normal");
        setOptions({
          info: false, roles: true, channels: true, emojis: false, stickers: false,
          threads: false, bots: false, webhooks: true, automod: true, bans: true,
        });
      } else {
        setStrategy("merge");
        setSpeed("fast");
        setOptions({
          info: false, roles: false, channels: false, emojis: false, stickers: false,
          threads: false, bots: true, webhooks: true, automod: false, bans: false,
        });
      }
    },
    [],
  );

  const runDryRun = useCallback(() => {
    if (!inspection?.source) return;
    const result = computeDryRun(
      inspection.source,
      inspection.dest ?? null,
      options,
      strategy,
      speed,
    );
    setDryRunResult(result);
    setShowDryRun(true);
  }, [inspection, options, speed, strategy]);

  const addToQueue = useCallback(() => {
    if (!sourceId.trim() || !destId.trim()) return;
    const src = sourceId.trim();
    const dst = destId.trim();
    const entry = makeQueueEntry(
      src,
      dst,
      `${src} → ${dst}`,
      options,
      strategy,
      speed,
    );
    setQueue((prev) => [...prev, entry]);
    flash(t.draftSaved);
  }, [destId, flash, options, sourceId, speed, strategy, t.draftSaved]);

  const removeFromQueue = useCallback((id: string) => {
    setQueue((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearQueue = useCallback(() => setQueue([]), []);

  const runQueue = useCallback(async () => {
    if (queueRunning || running || queue.length === 0) return;
    setQueueRunning(true);
    try {
      for (const item of queue) {
        setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, status: "running" } : q)));
        const result = await execute({
          mode,
          strategy: item.strategy,
          speed: item.speed,
          token: cleanToken(token).value,
          sourceId: item.sourceId,
          destId: item.destId,
          options: item.options,
          snapshot: null,
        });
        const ok = Boolean(result);
        setQueue((prev) => prev.map((q) => (
          q.id === item.id
            ? { ...q, status: ok ? "done" : "failed", error: ok ? undefined : "failed" }
            : q
        )));
        if (!ok) break;
      }
    } finally {
      setQueueRunning(false);
    }
  }, [execute, mode, queue, queueRunning, running, token]);

  const rollback = useCallback(async () => {
    if (!rollbackSnapshot || running) return;
    const ok = window.confirm(t.rollbackConfirm);
    if (!ok) return;

    push("sys", t.logRollbackStart);
    void execute({
      mode,
      strategy: "replace",
      speed: "fast",
      token: cleanToken(token).value,
      sourceId: rollbackSnapshot.guild.id,
      destId: rollbackSnapshot.guild.id,
      options: DEFAULT_OPTIONS,
      snapshot: rollbackSnapshot,
    });
    setRollbackSnapshot(null);
  }, [execute, mode, push, rollbackSnapshot, running, t.rollbackConfirm, t.logRollbackStart, token]);

  const exportReceipt = useCallback(() => {
    const receipt = {
      app: "SIMAX X99",
      generatedAt: new Date().toISOString(),
      mode,
      strategy,
      speed,
      sourceId,
      destId,
      importedSnapshot: importedSnapshot?.guild?.name ?? null,
      status,
      elapsed,
      count,
      progress,
      options,
      summary,
      warnings: logs.filter((l) => l.level === "warn").length,
      errors: logs.filter((l) => l.level === "err").length,
      logs,
    };
    const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `simax-x99-receipt-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash(t.exportReceiptBtn);
  }, [count, destId, elapsed, flash, importedSnapshot, logs, mode, options, progress, sourceId, speed, status, strategy, summary, t.exportReceiptBtn]);

  const statusLabel =
    status === "running"
      ? t.railRunning
      : status === "done"
        ? t.railDone
        : status === "stopped"
          ? t.railStopped
          : status === "error"
            ? t.railError
            : t.railIdle;

  const cleanupTargets = (() => {
    if (strategy === "merge") return [];
    const items: string[] = [
      t.optChannels,
      t.optRoles,
      t.optEmojis,
      t.optStickers,
      t.optWebhooks,
      t.optAutoMod,
    ];
    if (options.bans) items.push(t.optBans);
    return items;
  })();

  const readiness = {
    token: mode === "demo" ? true : Boolean(cleanToken(token).value),
    source: Boolean(importedSnapshot) || /^\d{17,20}$/.test(sourceId.trim()),
    dest: /^\d{17,20}$/.test(destId.trim()),
    options: Object.values(options).some(Boolean),
    verified: mode === "demo" ? true : Boolean(account),
  };

  const risk: "low" | "medium" | "high" =
    !readiness.dest || !readiness.options
      ? "high"
      : strategy === "replace" && mode === "live"
        ? readiness.verified
          ? "medium"
          : "high"
        : "low";

  return {
    t,
    mode,
    setMode,
    strategy,
    setStrategy,
    speed,
    setSpeed,
    token,
    setToken,
    quotesCleaned,
    showToken,
    setShowToken,
    account,
    guilds,
    verifying,
    verifyAccount,
    disconnectAccount,
    sourceId,
    setSourceId,
    destId,
    setDestId,
    swapIds,
    options,
    toggleOption,
    selectAllOptions,
    applyPreset,
    importedSnapshot,
    setImportedSnapshot,
    importBackupFile,
    inspecting,
    inspection,
    setInspection,
    inspectServers,
    backupGuild,
    logs,
    logFilter,
    setLogFilter,
    logSearch,
    setLogSearch,
    status,
    statusLabel,
    phase,
    progress,
    steps,
    count,
    elapsed,
    summary,
    completedRuns,
    error,
    confirmOpen,
    setConfirmOpen,
    cleanupTargets,
    running,
    start,
    confirm,
    stop,
    clearLog,
    copyLog,
    downloadLog,
    shareSite,
    exportReceipt,
    runDryRun,
    dryRunResult,
    showDryRun,
    setShowDryRun,
    showQueue,
    setShowQueue,
    queue,
    queueRunning,
    addToQueue,
    removeFromQueue,
    clearQueue,
    runQueue,
    rollback,
    rollbackSnapshot,
    history,
    invites,
    copyInvites,
    readiness,
    risk,
    frozen,
    toast,
    flash,
  };
}

export type ClonerCtl = ReturnType<typeof useCloner>;
