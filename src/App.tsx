import { useEffect, useRef, useState } from "react";
import { COPY, type Lang } from "./copy";
import { useCloner } from "./useCloner";
import { MobileStatus, Rail } from "./components/Rail";
import { Cloner } from "./components/Cloner";
import { initFortress, poisonConsole, clipboardGuard, hardenTokenInput, domainLock } from "./lib/security";

function Logo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.2.4a12.4 12.4 0 0 1 3.7 1.9 15.6 15.6 0 0 0-13.4 0A12.4 12.4 0 0 1 9 4.4L8.8 4A16.6 16.6 0 0 0 4.7 5.3C2.1 9.2 1.4 13 1.7 16.7a16.7 16.7 0 0 0 5.1 2.6l.9-1.5a10.9 10.9 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 10.1 0l.4.3a10.9 10.9 0 0 1-1.7.8l.9 1.5a16.7 16.7 0 0 0 5.1-2.6c.4-4.3-.7-8.1-2.8-11.4zM8.5 14.4c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm7 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" />
    </svg>
  );
}

export default function App() {
  const [locked] = useState(() => !domainLock());
  const [lang, setLang] = useState<Lang>(() =>
    typeof navigator !== "undefined" && navigator.language?.startsWith("ar") ? "ar" : "en",
  );
  const t = COPY[lang];
  const ctl = useCloner(lang);
  const fortressRef = useRef(false);

  if (locked) return null; // Renders nothing — blank page on unauthorized domains

  // === FORTRESS: arm all 30 guards once on mount ===
  useEffect(() => {
    if (fortressRef.current) return;
    fortressRef.current = true;
    const stop = initFortress(
      () => {
        // DevTools opened: mask token
        const el = document.getElementById("token") as HTMLInputElement | null;
        if (el) el.type = "password";
      },
      () => ctl.disconnectAccount(), // token expired
    );
    return stop;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // === TOKEN-AWARE GUARDS: re-arm on every token change ===
  useEffect(() => {
    const tok = ctl.token;
    if (!tok) return;
    poisonConsole(tok);
    clipboardGuard(tok);
    const el = document.getElementById("token") as HTMLInputElement | null;
    return hardenTokenInput(el);
  }, [ctl.token]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    document.title = "SIMAX X99 — Discord Server Cloner";
  }, [lang, t]);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-toner">
      <header className="sticky top-0 z-40 flex h-12 items-center justify-between border-b border-paper3 bg-paper/95 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Logo className="h-5 w-5 text-copy" />
            <span className="text-sm font-black tracking-tighter text-toner">SIMAX X99</span>
          </div>
          <span className="hidden h-4 w-[1px] bg-paper3 sm:block" />
          <span className="hidden text-[10px] font-bold uppercase tracking-[0.2em] text-copy sm:block">
            Discord Clone Engine
          </span>
          {ctl.account && (
            <span className="hidden rounded-full bg-green/20 px-2.5 py-0.5 text-[10px] font-semibold text-green sm:flex sm:items-center sm:gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green" />
              {ctl.account.username}
            </span>
          )}
          {ctl.frozen && ctl.running && (
            <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-gold animate-pulse">
              Frozen
            </span>
          )}
        </div>
        <div className="flex gap-0.5 rounded bg-paper3 p-0.5">
          {(["en", "ar"] as Lang[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`rounded px-2.5 py-1 text-xs font-semibold uppercase transition ${
                lang === l ? "bg-copy text-white" : "text-toner2 hover:text-toner"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </header>

      <MobileStatus ctl={ctl} />

      <div className="flex flex-1">
        <aside className="sticky top-12 hidden h-[calc(100vh-48px)] w-[220px] shrink-0 border-e border-paper3 bg-paper2 lg:block">
          <Rail ctl={ctl} />
        </aside>
        <main className="flex-1 p-4 sm:p-6">
          <Cloner ctl={ctl} />
        </main>
      </div>

      {ctl.toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-green px-4 py-2 text-xs font-semibold text-paper shadow-lg">
          {ctl.toast}
        </div>
      )}
    </div>
  );
}
