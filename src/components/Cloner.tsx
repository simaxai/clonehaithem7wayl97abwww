import { useRef } from "react";
import type { ClonerCtl } from "../useCloner";
import { fmt } from "../copy";
import { LogConsole } from "./Rail";
import { DryRunPanel, DiffPanel, QueuePanel } from "./Features";
import { ErrorRecovery, HealthCheck, StatsDashboard, HistoryPanel } from "./StatusPanels";
import { type GuildSnapshot } from "../lib/cloner";
import {
  formatUsername,
  permissionLabel,
  userAvatarUrl,
  type CloneOptions,
  type Speed,
  type Strategy,
} from "../lib/cloner";

const OPTS: { key: keyof CloneOptions; label: (t: ClonerCtl["t"]) => string }[] = [
  { key: "info", label: (t) => t.optInfo },
  { key: "roles", label: (t) => t.optRoles },
  { key: "channels", label: (t) => t.optChannels },
  { key: "emojis", label: (t) => t.optEmojis },
  { key: "stickers", label: (t) => t.optStickers },
  { key: "threads", label: (t) => t.optThreads },
  { key: "bots", label: (t) => t.optBots },
  { key: "webhooks", label: (t) => t.optWebhooks },
  { key: "automod", label: (t) => t.optAutoMod },
  { key: "bans", label: (t) => t.optBans },
];

const inp =
  "w-full rounded-md border border-paper3 bg-paper px-3 py-2 text-sm text-toner outline-none transition placeholder:text-taupe focus:border-copy focus:ring-1 focus:ring-copy";

export function Cloner({ ctl }: { ctl: ClonerCtl }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    t, mode, setMode, strategy, setStrategy, speed, setSpeed,
    token, setToken, quotesCleaned, showToken, setShowToken,
    account, guilds, verifying, verifyAccount, disconnectAccount,
    sourceId, setSourceId, destId, setDestId, swapIds,
    options, toggleOption, selectAllOptions, applyPreset,
    importedSnapshot, setImportedSnapshot, importBackupFile,
    inspecting, backupGuild,
    error, running, start, stop, status, summary, shareSite, exportReceipt,
    invites, copyInvites, steps, readiness, risk,
    runDryRun, dryRunResult, showDryRun, setShowDryRun,
    showQueue, setShowQueue, queue, queueRunning, addToQueue, removeFromQueue, clearQueue, runQueue,
    rollback, rollbackSnapshot, history, frozen,
  } = ctl;

  void rollback;
  void rollbackSnapshot;

  const showTree = running || status === "done";

  const estRemaining = steps.total > 0 && steps.done > 0 
    ? Math.round(((ctl.elapsed / steps.done) * (steps.total - steps.done)))
    : 0;
  const av = account ? userAvatarUrl(account) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        {/* ——— Left: Form ——— */}
        <div className="space-y-3 rounded-lg border border-paper3 bg-paper2 p-4 shadow-sm sm:p-5">
          {/* Title + mode */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-paper3 pb-2">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-copy" />
              <h2 className="text-sm font-bold uppercase tracking-wide text-toner">{t.formTitle}</h2>
            </div>
            <Pills
              items={[
                { id: "live", label: t.modeLive, color: "mark" },
                { id: "demo", label: t.modeDemo, color: "copy" },
              ]}
              value={mode}
              onChange={(v) => setMode(v as any)}
              disabled={running}
            />
          </div>

          <p className={`rounded-md px-3 py-2 text-xs leading-relaxed ${
            mode === "live" ? "bg-mark/10 text-mark" : "bg-copy/10 text-copyl"
          }`}>
            {mode === "live" ? t.modeLiveHint : t.modeDemoHint}
          </p>

          {/* Token */}
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-taupe">
              {t.tokenLabel}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="token"
                  type={showToken ? "text" : "password"}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder={t.tokenPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  dir="ltr"
                  disabled={running || mode === "demo"}
                  className={`${inp} pe-10 disabled:opacity-40`}
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  disabled={mode === "demo"}
                  className="absolute inset-y-0 end-0 grid w-9 place-items-center text-taupe hover:text-toner disabled:opacity-30"
                >
                  {showToken ? "Hide" : "Show"}
                </button>
              </div>
              <button
                onClick={verifyAccount}
                disabled={running || verifying || (mode === "live" && !token.trim())}
                className="shrink-0 rounded-md bg-copy px-3 py-2 text-xs font-semibold text-white transition hover:bg-copyd disabled:opacity-40"
              >
                {verifying ? "..." : t.verifyBtn}
              </button>
            </div>
            {quotesCleaned && <p className="mt-1 text-[10px] text-green">OK {t.tokenQuotesCleaned}</p>}
            {/* Token strength indicator */}
            {token && !account && (
              <div className="mt-1.5 flex items-center gap-1.5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
                    i === 0 ? (token.length >= 20 ? "bg-green" : "bg-mark") :
                    i === 1 ? (token.length >= 50 ? "bg-green" : "bg-gold") :
                    i === 2 ? (token.length >= 60 ? "bg-green" : "bg-paper3") :
                    (token.includes(".") ? "bg-green" : "bg-paper3")
                  }`} />
                ))}
                <span className="text-[9px] text-taupe">
                  {token.length < 20 ? "Too short" : token.length < 50 ? "Partial" : token.includes(".") ? "Valid format" : "Check format"}
                </span>
              </div>
            )}
            {account && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-md bg-green/10 px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-medium text-green">
                  {av ? <img src={av} className="h-5 w-5 rounded-full" alt="" /> : null}
                  OK {formatUsername(account)} · {fmt(t.serversLoaded, { n: guilds.length })}
                </div>
                <button
                  onClick={disconnectAccount}
                  disabled={running}
                  className="text-[10px] text-toner2 hover:text-mark"
                >
                  {t.disconnectBtn}
                </button>
              </div>
            )}
          </div>

          <p className="rounded-md bg-paper3 px-3 py-2 text-[10.5px] text-toner2">
            [!] {t.tokenHint}
          </p>

          {/* Imported JSON banner */}
          {importedSnapshot && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-copy/10 px-3 py-2 text-xs text-copyl">
              <span># {fmt(t.importActive, { name: importedSnapshot.guild.name })}</span>
              <button onClick={() => setImportedSnapshot(null)} disabled={running} className="text-toner2 hover:text-mark">
                x {t.importClear}
              </button>
            </div>
          )}

          {/* Source / Dest IDs */}
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {t.sourceLabel}
              </label>
              <input
                inputMode="numeric"
                dir="ltr"
                value={sourceId}
                disabled={running || !!importedSnapshot}
                onChange={(e) => setSourceId(e.target.value.replace(/\D/g, "").slice(0, 20))}
                placeholder={t.sourcePlaceholder}
                className={`${inp} disabled:opacity-40`}
              />
              {guilds.length > 0 && !importedSnapshot && (
                <select
                  value={guilds.some((g) => g.id === sourceId) ? sourceId : ""}
                  onChange={(e) => e.target.value && setSourceId(e.target.value)}
                  disabled={running}
                  className="mt-1 w-full rounded border border-paper3 bg-paper px-2 py-1 text-xs text-toner"
                >
                  <option value="">{t.pickServer}</option>
                  {guilds.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.owner ? `[${t.ownerTag}]` : g.canManage ? `[${t.adminTag}]` : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button
              onClick={swapIds}
              disabled={running || !!importedSnapshot}
              title={t.swapBtn}
              className="mx-auto grid h-8 w-8 place-items-center rounded-full bg-paper3 text-sm font-bold text-toner transition hover:bg-copy hover:text-white disabled:opacity-30 sm:mb-1"
            >
              {"<>"}
            </button>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {t.destLabel}
              </label>
              <input
                inputMode="numeric"
                dir="ltr"
                value={destId}
                disabled={running}
                onChange={(e) => setDestId(e.target.value.replace(/\D/g, "").slice(0, 20))}
                placeholder={t.destPlaceholder}
                className={inp}
              />
              {guilds.length > 0 && (
                <select
                  value={guilds.some((g) => g.id === destId) ? destId : ""}
                  onChange={(e) => e.target.value && setDestId(e.target.value)}
                  disabled={running}
                  className="mt-1 w-full rounded border border-paper3 bg-paper px-2 py-1 text-xs text-toner"
                >
                  <option value="">{t.pickServer}</option>
                  {guilds.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.owner ? `[${t.ownerTag}]` : g.canManage ? `[${t.adminTag}]` : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Strategy + Speed */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {t.strategyLabel}
              </label>
              <Pills
                items={[
                  { id: "replace", label: t.strategyReplace },
                  { id: "merge", label: t.strategyMerge },
                ]}
                value={strategy}
                onChange={(v) => setStrategy(v as Strategy)}
                disabled={running}
              />
              <p className="mt-1 text-[10px] text-taupe">
                {strategy === "replace" ? t.strategyReplaceHint : t.strategyMergeHint}
              </p>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {t.speedLabel}
              </label>
              <Pills
                items={[
                  { id: "safe", label: t.speedSafe },
                  { id: "normal", label: t.speedNormal },
                  { id: "fast", label: t.speedFast },
                  { id: "ultra", label: t.speedUltra, color: "mark" },
                ]}
                value={speed}
                onChange={(v) => setSpeed(v as Speed)}
                disabled={running}
              />
            </div>
          </div>

          {/* Options grid */}
          <fieldset className="rounded-lg border border-paper3 p-3">
            <div className="mb-2 flex items-center justify-between">
              <legend className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {t.optionsTitle}
              </legend>
              <div className="flex gap-1 text-[10px]">
                <button onClick={() => selectAllOptions(true)} disabled={running} className="text-copy hover:underline">{t.selectAll}</button>
                <span className="text-taupe">/</span>
                <button onClick={() => selectAllOptions(false)} disabled={running} className="text-copy hover:underline">{t.selectNone}</button>
              </div>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {OPTS.map(({ key, label }) => (
                <label
                  key={key}
                  className={`flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition ${
                    options[key]
                      ? "bg-copy/15 font-medium text-toner"
                      : "text-toner2 hover:bg-paper3"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={options[key]}
                    disabled={running}
                    onChange={() => toggleOption(key)}
                    className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-copy"
                  />
                  {label(t)}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Utility buttons */}
          <div className="flex flex-wrap gap-1.5 text-[10.5px]">
            <UBtn onClick={() => backupGuild("source")} disabled={running || inspecting}>
              v {t.backupSourceBtn}
            </UBtn>
            <UBtn onClick={() => backupGuild("dest")} disabled={running || inspecting}>
              v {t.backupDestBtn}
            </UBtn>
            <UBtn onClick={() => fileRef.current?.click()} disabled={running}>
              ^ {t.importJsonBtn}
            </UBtn>
            <UBtn onClick={runDryRun} disabled={running || !ctl.inspection?.source}>
              Dry Run
            </UBtn>
            <UBtn onClick={() => setShowQueue(true)} disabled={false}>
              Queue {queue.length > 0 ? `(${queue.length})` : ""}
            </UBtn>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackupFile(f); e.target.value = ""; }}
            />
          </div>

          <div className="rounded-lg border border-paper3 bg-paper p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-taupe">{t.readinessTitle}</span>
              <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                risk === "low" ? "bg-green/15 text-green" : risk === "medium" ? "bg-copy/15 text-copy" : "bg-mark/15 text-mark"
              }`}>
                {risk === "low" ? t.riskLow : risk === "medium" ? t.riskMedium : t.riskHigh}
              </span>
            </div>
            <div className="grid gap-1 sm:grid-cols-3">
              {[
                [t.readyToken, readiness.token],
                [t.readySource, readiness.source],
                [t.readyDest, readiness.dest],
                [t.readyOptions, readiness.options],
                [t.readyVerified, readiness.verified],
              ].map(([label, ok]) => (
                <div key={String(label)} className="flex items-center justify-between rounded bg-paper2 px-2 py-1 text-xs">
                  <span className="text-toner2">{label}</span>
                  <span className={ok ? "font-bold text-green" : "font-bold text-mark"}>{ok ? "OK" : "--"}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-1">
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-taupe">{t.presetsLabel}</label>
            <div className="flex flex-wrap gap-1.5">
              <UBtn onClick={() => applyPreset("full")} disabled={running}>{t.presetFull}</UBtn>
              <UBtn onClick={() => applyPreset("structure")} disabled={running}>{t.presetStructure}</UBtn>
              <UBtn onClick={() => applyPreset("moderation")} disabled={running}>{t.presetModeration}</UBtn>
              <UBtn onClick={() => applyPreset("bots")} disabled={running}>{t.presetBots}</UBtn>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="rounded-md bg-mark/10 px-3 py-2 text-xs font-semibold text-mark">x {error}</p>
          )}

          {/* Start / Stop */}
          <div className="flex items-center gap-4 border-t border-paper3 pt-3">
            {!running ? (
              <button
                id="startButton"
                onClick={start}
                className="flex items-center gap-2 rounded-md bg-copy px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-copyd active:scale-[.97]"
              >
                {t.startBtn}
              </button>
            ) : (
              <button
                id="stopButton"
                onClick={stop}
                className="flex items-center gap-2 rounded-md bg-mark px-5 py-2.5 text-sm font-bold text-white transition hover:bg-mark/80"
              >
                {t.stopBtn}
              </button>
            )}
            <div className="flex flex-col">
              <span className="font-mono text-[10px] uppercase tracking-wider text-taupe">
                {status === "done" ? t.doneTitle : t.heroNote}
              </span>
              {running && estRemaining > 0 && (
                <span className="font-mono text-[9px] font-bold uppercase text-copy">
                  ~{Math.floor(estRemaining / 60)}m {estRemaining % 60}s remaining
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ——— Right: Console ——— */}
        <div className="space-y-3">
          <LogConsole ctl={ctl} />

          {status === "done" && summary && (
            <div className="rounded-lg border border-green/30 bg-green/5 p-4">
              <p className="text-sm font-bold text-green">OK {t.doneTitle}</p>
              <p className="mt-1 text-xs text-toner2">{t.doneText}</p>
              <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-6">
                {[
                  [summary.roles, t.inspectRoles],
                  [summary.channels, t.inspectChannels],
                  [summary.emojis, t.inspectEmojis],
                  [summary.stickers, t.inspectStickers],
                  [summary.webhooks, t.optWebhooks],
                  [summary.bans, t.optBans],
                ].map(([v, l]) => (
                  <div key={String(l)} className="rounded bg-paper3 p-2 text-center">
                    <div className="text-sm font-bold tabular-nums text-green">{v}</div>
                    <div className="truncate text-[9px] uppercase text-taupe">{l}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={shareSite} className="rounded bg-paper3 px-3 py-1.5 text-[10.5px] font-semibold text-toner transition hover:bg-copy hover:text-white">
                  {t.shareBtn}
                </button>
                <button onClick={exportReceipt} className="rounded bg-paper3 px-3 py-1.5 text-[10.5px] font-semibold text-toner transition hover:bg-copy hover:text-white">
                  {t.exportReceiptBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bot invite links */}
      {invites.length > 0 && (
        <div className="rounded-lg border border-paper3 bg-paper2 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-toner">{t.botsPanelTitle}</h3>
            <button onClick={copyInvites} className="rounded bg-copy px-3 py-1 text-[10px] font-semibold text-white">
              {t.copyInvites}
            </button>
          </div>
          <p className="mt-1 text-xs text-toner2">{t.botsPanelHint}</p>
          <ul className="mt-3 space-y-1.5">
            {invites.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-md bg-paper3 p-2.5">
                {b.avatar ? (
                  <img src={b.avatar} className="h-8 w-8 rounded-full" alt="" />
                ) : (
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-copy text-xs font-bold text-white">
                    {b.name[0]?.toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-toner">{b.name}</div>
                  <div className="text-[10px] text-taupe">{permissionLabel(b.permissions)}</div>
                </div>
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded bg-copy px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-copyd"
                >
                  {t.inviteBtn} {"->"}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog ctl={ctl} />

      {showDryRun && dryRunResult && ctl.inspection?.source && (
        <DryRunPanel
          src={ctl.inspection.source}
          dst={ctl.inspection.dest ?? null}
          options={ctl.options}
          strategy={ctl.strategy}
          speed={ctl.speed}
          onClose={() => setShowDryRun(false)}
          onConfirm={() => { setShowDryRun(false); ctl.start(); }}
          t={t}
        />
      )}

      {showQueue && (
        <QueuePanel
          queue={queue}
          onAdd={addToQueue}
          onRemove={removeFromQueue}
          onClear={clearQueue}
          onRun={runQueue}
          onClose={() => setShowQueue(false)}
          running={running}
          queueRunning={queueRunning}
        />
      )}

      {ctl.inspection?.source && ctl.inspection?.dest && !showDryRun && !showQueue && (
        <DiffPanel
          src={ctl.inspection.source}
          dst={ctl.inspection.dest}
          onClose={() => ctl.setInspection(null)}
        />
      )}

      {showTree && ctl.inspection?.source && (
        <section className="feed sheet sheet-blue bg-paper p-5">
          <div className="mb-3 flex items-center justify-between border-b border-paper3 pb-2">
            <h3 className="text-sm font-bold uppercase text-toner">{t.treeTitle}</h3>
            <span className="text-[10px] text-taupe">Real-time sync status</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
             <div className="col-span-full">
               <TreeDisplay snap={ctl.inspection.source} logs={ctl.logs} />
             </div>
          </div>
        </section>
      )}

      {/* Freeze Warning Banner */}
      {frozen && running && (
        <div className="rounded-lg border border-gold/30 bg-gold/10 p-3 flex items-center justify-between gap-3">
          <div>
            <span className="text-sm font-bold text-gold">Process may be frozen</span>
            <p className="text-xs text-gold/80 mt-0.5">No progress detected for 3 minutes. Discord may be rate-limiting heavily.</p>
          </div>
          <button onClick={stop} className="shrink-0 rounded-md bg-gold px-3 py-1.5 text-xs font-bold text-paper hover:opacity-90">
            Force Stop
          </button>
        </div>
      )}

      {/* Stats Dashboard on completion */}
      {status === "done" && summary && (
        <StatsDashboard summary={summary} elapsed={ctl.elapsed} />
      )}

      {/* Error Recovery Panel */}
      <ErrorRecovery ctl={ctl} />

      {/* Clone History */}
      <HistoryPanel
        history={history}
        onReuse={(e) => {
          ctl.setSourceId(e.sourceId);
          ctl.setDestId(e.destId);
        }}
      />

      {/* Health Check */}
      <HealthCheck />

      <div className="flex items-center justify-between border-t border-paper3 pt-4 font-mono text-[9px] uppercase tracking-widest text-taupe">
        <span>SIMAX X99 v3.0</span>
        <span className="text-copy">SECURE DIRECT CHANNEL</span>
      </div>
    </div>
  );
}

function ConfirmDialog({ ctl }: { ctl: ClonerCtl }) {
  const { t, confirmOpen, setConfirmOpen, confirm, cleanupTargets, mode, strategy, backupGuild, destId, speed } = ctl;
  if (!confirmOpen) return null;
  const isMerge = strategy === "merge";
  const isUltra = speed === "ultra";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl bg-paper2 p-6 shadow-2xl">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-toner">
            {isMerge ? t.cleanupTitleMerge : t.cleanupTitle}
          </h3>
          {isUltra && !isMerge && (
            <span className="rounded bg-mark px-2 py-0.5 text-[10px] font-black uppercase text-white animate-pulse">
              Ultra Fast
            </span>
          )}
        </div>
        {!isMerge && mode === "live" && (
          <div className="mt-2 rounded bg-mark/15 px-3 py-2 text-[11px] text-mark font-semibold">
            Destination server {destId.slice(-6)} will be completely wiped. This cannot be undone unless you created a JSON backup.
          </div>
        )}
        <p className="mt-2 text-sm text-toner2">
          {isMerge ? t.cleanupTextMerge : t.cleanupText}
        </p>

        {!isMerge && cleanupTargets.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cleanupTargets.map((c) => (
              <span key={c} className="rounded bg-mark/15 px-2 py-1 text-[10.5px] font-semibold text-mark">
                x {c}
              </span>
            ))}
          </div>
        )}

        {!isMerge && (
          <p className="mt-2 text-[10.5px] text-gold">[!] {t.cleanupExtra}</p>
        )}

        {mode === "live" && !isMerge && (
          <div className="mt-3 flex items-center justify-between rounded-md bg-paper3 px-3 py-2">
            <span className="text-[10.5px] text-toner2">{t.cleanupBackupPrompt}</span>
            <button
              onClick={() => void backupGuild("dest")}
              className="text-[10px] font-semibold text-copy hover:underline"
            >
              v {t.backupDestBtn}
            </button>
          </div>
        )}

        <div className="mt-5 flex gap-3">
          <button
            onClick={confirm}
            className="rounded-md bg-copy px-4 py-2 text-sm font-bold text-white transition hover:bg-copyd"
          >
            {t.cleanupContinue}
          </button>
          <button
            onClick={() => setConfirmOpen(false)}
            className="rounded-md bg-paper3 px-4 py-2 text-sm font-semibold text-toner transition hover:bg-paper"
          >
            {t.cleanupCancel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pills<T extends string>({
  items,
  value,
  onChange,
  disabled,
}: {
  items: { id: T; label: string; color?: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-0.5 rounded-md bg-paper3 p-0.5">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          disabled={disabled}
          onClick={() => onChange(it.id)}
          className={`rounded px-2.5 py-1 text-[11px] font-semibold transition ${
            value === it.id
              ? it.color === "mark"
                ? "bg-mark text-white"
                : "bg-copy text-white"
              : "text-toner2 hover:text-toner"
          } disabled:opacity-40`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function UBtn({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded border border-paper3 bg-paper px-2.5 py-1 font-semibold text-toner2 transition hover:bg-paper3 hover:text-toner disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function TreeDisplay({ snap, logs }: { snap: GuildSnapshot, logs: any[] }) {
  const cats = snap.channels.filter((c: any) => c.type === 4).sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  const nonCats = snap.channels.filter((c: any) => c.type !== 4).sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  const isCreated = (name: string) => logs.some(l => l.level === "ok" && (l.text.includes(`+ `) || l.text.includes(`v `)) && l.text.includes(name));
  return (
    <div className="rounded border border-paper3 bg-paper p-3 font-mono text-[10px] space-y-2 max-h-[300px] overflow-y-auto thin-scroll">
      {cats.map((cat: any) => (
        <div key={cat.id}>
           <div className={`uppercase ${isCreated(cat.name) ? 'text-green font-bold' : 'text-taupe'}`}>
             {isCreated(cat.name) ? "v" : ">"} {cat.name}
           </div>
           <div className="ps-4 space-y-1">
             {nonCats.filter((c: any) => c.parent_id === cat.id).map((ch: any) => (
               <div key={ch.id} className={isCreated(ch.name) ? 'text-green font-bold' : 'text-taupe/60'}>
                 {isCreated(ch.name) ? "v" : "#"} {ch.name}
               </div>
             ))}
           </div>
        </div>
      ))}
    </div>
  );
}
