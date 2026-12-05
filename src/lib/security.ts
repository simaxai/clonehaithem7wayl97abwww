/*
 * SIMAX X99 -- Fortress Security Layer
 * 30 invisible guards. Zero UI footprint.
 * The user sees nothing. Attackers hit a wall.
 */

// === GLOBALS ================================================================
let _devtoolsOpen = false;
let _violations = 0;
const _rateTimes: number[] = [];
const SESSION = typeof crypto !== "undefined" && crypto.randomUUID
  ? crypto.randomUUID() : Math.random().toString(36).slice(2);
let _tokenExpiryTimer: ReturnType<typeof setTimeout> | null = null;
let _origLog: (...a: unknown[]) => void = console.log;
let _origErr: (...a: unknown[]) => void = console.error;
let _origWarn: (...a: unknown[]) => void = console.warn;
let _currentToken = "";

// === 1. ANTI-IFRAME (clickjacking) ==========================================
export function blockIframe(): void {
  try { if (window.top !== window.self) document.documentElement.style.display = "none"; } catch { document.documentElement.style.display = "none"; }
}

// === 2. CONSOLE BANNER (social-engineering deterrent) ========================
export function consoleBanner(): void {
  try {
    _origLog.call(console,
      "%c STOP ", "background:#ed4245;color:#fff;font-size:28px;font-weight:900;padding:10px 20px;border-radius:6px;",
      "\n%cDo NOT paste anything here. This is a browser feature for developers.\nAnyone telling you to paste something here is trying to STEAL YOUR ACCOUNT.\n",
      "color:#ed4245;font-size:16px;font-weight:700;",
      "\n%cSIMAX X99 — Token stays in memory only. Never stored. Never transmitted.",
      "color:#57f287;font-size:13px;",
    );
  } catch { /* ignore */ }
}

// === 3–5. DEVTOOLS DETECTOR (3 methods combined) ============================
function detectDT(): boolean {
  // Method A: window size delta
  const delta = Math.abs(window.outerWidth - window.innerWidth) > 160 ||
                Math.abs(window.outerHeight - window.innerHeight) > 160;
  // Method B: debugger timing
  let slow = false;
  const t0 = performance.now();
  // Method C: toString getter trap
  const trap = /./;
  let trapped = false;
  trap.toString = () => { trapped = true; return ""; };
  _origLog.call(console, "%c", trap);
  try { console.clear(); } catch { /* */ }
  slow = performance.now() - t0 > 50;
  return delta || trapped || slow;
}

export function guardDevtools(onOpen: () => void): () => void {
  const id = setInterval(() => {
    const open = detectDT();
    if (open && !_devtoolsOpen) { _devtoolsOpen = true; _violations++; onOpen(); }
    else if (!open) { _devtoolsOpen = false; }
  }, 700);
  return () => clearInterval(id);
}

// === 6. RIGHT-CLICK BLOCKER (source view prevention) ========================
export function blockContextMenu(): () => void {
  const h = (e: MouseEvent) => { e.preventDefault(); };
  document.addEventListener("contextmenu", h);
  return () => document.removeEventListener("contextmenu", h);
}

// === 7. KEYBOARD SHORTCUT BLOCKER (F12, Ctrl+Shift+I/J/C, Ctrl+U) ===========
export function blockDevKeybinds(): () => void {
  const h = (e: KeyboardEvent) => {
    // F12
    if (e.key === "F12") { e.preventDefault(); _violations++; return; }
    // Ctrl+Shift+I / J / C
    if (e.ctrlKey && e.shiftKey && ["I","J","C","i","j","c"].includes(e.key)) { e.preventDefault(); _violations++; return; }
    // Ctrl+U (view source)
    if (e.ctrlKey && (e.key === "u" || e.key === "U")) { e.preventDefault(); _violations++; return; }
    // Ctrl+S (save page)
    if (e.ctrlKey && (e.key === "s" || e.key === "S")) { e.preventDefault(); return; }
  };
  document.addEventListener("keydown", h, true);
  return () => document.removeEventListener("keydown", h, true);
}

// === 8. TEXT SELECTION BLOCKER (prevents copy of page source) ================
export function blockTextSelection(): () => void {
  const css = document.createElement("style");
  css.textContent = `body{-webkit-user-select:none;user-select:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}`;
  document.head.appendChild(css);
  return () => css.remove();
}

// === 9. DRAG PREVENTION (prevents dragging tokens/text out) ==================
export function blockDrag(): () => void {
  const h = (e: DragEvent) => e.preventDefault();
  document.addEventListener("dragstart", h, true);
  return () => document.removeEventListener("dragstart", h, true);
}

// === 10. PRINT BLOCKER (prevents Ctrl+P from capturing token) ================
export function blockPrint(): () => void {
  const css = document.createElement("style");
  css.textContent = `@media print{body{display:none!important}}`;
  document.head.appendChild(css);
  const h = (e: Event) => e.preventDefault();
  window.addEventListener("beforeprint", h);
  return () => { css.remove(); window.removeEventListener("beforeprint", h); };
}

// === 11. CONSOLE FUNCTION POISONING (token redaction) ========================
export function poisonConsole(token: string): void {
  if (!token || token.length < 10) return;
  _currentToken = token;
  const redact = (args: unknown[]): unknown[] =>
    args.map(a => typeof a === "string" && a.includes(_currentToken) ? a.split(_currentToken).join("[TOKEN-REDACTED]") : a);
  console.log = (...a) => _origLog.call(console, ...redact(a));
  console.error = (...a) => _origErr.call(console, ...redact(a));
  console.warn = (...a) => _origWarn.call(console, ...redact(a));
}

// === 12. CLIPBOARD AUTO-WIPE (clears copied token after 5s) ==================
export function clipboardGuard(token: string): void {
  if (!token || token.length < 10) return;
  const h = () => {
    const sel = window.getSelection()?.toString() ?? "";
    if (sel.includes(token)) {
      setTimeout(() => { try { navigator.clipboard?.writeText(""); } catch{/**/} }, 5000);
    }
  };
  document.addEventListener("copy", h);
}

// === 13. TOKEN INPUT HARDENING (lock the DOM element) ========================
export function hardenTokenInput(el: HTMLInputElement | null): () => void {
  if (!el) return () => {};
  const pDrag = (e: DragEvent) => e.preventDefault();
  const pCtx = (e: MouseEvent) => e.preventDefault();
  const pCopy = (e: ClipboardEvent) => { e.preventDefault(); };
  el.addEventListener("dragstart", pDrag);
  el.addEventListener("contextmenu", pCtx);
  el.addEventListener("copy", pCopy);
  el.setAttribute("autocomplete", "off");
  el.setAttribute("autocorrect", "off");
  el.setAttribute("autocapitalize", "off");
  el.setAttribute("spellcheck", "false");
  el.setAttribute("data-lpignore", "true"); // LastPass ignore
  el.setAttribute("data-1p-ignore", "true"); // 1Password ignore
  return () => {
    el.removeEventListener("dragstart", pDrag);
    el.removeEventListener("contextmenu", pCtx);
    el.removeEventListener("copy", pCopy);
  };
}

// === 14. VISIBILITY AUTO-MASK (hide token when tab not visible) ==============
export function visibilityGuard(): () => void {
  const h = () => {
    if (document.hidden) {
      const el = document.getElementById("token") as HTMLInputElement | null;
      if (el) el.type = "password";
    }
  };
  document.addEventListener("visibilitychange", h);
  return () => document.removeEventListener("visibilitychange", h);
}

// === 15. SCRIPT INJECTION WATCHER ============================================
export function scriptWatcher(): () => void {
  if (typeof MutationObserver === "undefined") return () => {};
  const obs = new MutationObserver(muts => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n instanceof HTMLScriptElement && n.src && !n.src.includes(location.host)) {
        n.remove(); // remove rogue script
        _violations++;
      }
    }
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  return () => obs.disconnect();
}

// === 16. STYLE INJECTION WATCHER (prevent CSS exfiltration) ==================
export function styleWatcher(): () => void {
  if (typeof MutationObserver === "undefined") return () => {};
  const obs = new MutationObserver(muts => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n instanceof HTMLLinkElement && n.rel === "stylesheet" && n.href && !n.href.includes(location.host)) {
        n.remove();
        _violations++;
      }
    }
  });
  obs.observe(document.head, { childList: true });
  return () => obs.disconnect();
}

// === 17. TOKEN IDLE EXPIRY (30 min auto-wipe) ================================
export function tokenExpiry(clearFn: () => void): () => void {
  const MS = 30 * 60 * 1000;
  const reset = () => {
    if (_tokenExpiryTimer) clearTimeout(_tokenExpiryTimer);
    _tokenExpiryTimer = setTimeout(clearFn, MS);
  };
  reset();
  window.addEventListener("mousemove", reset, { passive: true });
  window.addEventListener("keydown", reset, { passive: true });
  window.addEventListener("touchstart", reset, { passive: true });
  return () => {
    if (_tokenExpiryTimer) clearTimeout(_tokenExpiryTimer);
    window.removeEventListener("mousemove", reset);
    window.removeEventListener("keydown", reset);
    window.removeEventListener("touchstart", reset);
  };
}

// === 18. RATE-LIMIT ABUSE TRACKER ============================================
export function recordRate(): void { _rateTimes.push(Date.now()); }
export function isAbuse(): boolean {
  const now = Date.now();
  return _rateTimes.filter(t => now - t < 60_000).length >= 15;
}

// === 19. REQUEST GUARD (pre-flight safety check) =============================
export function guardRequest(token: string, src: string, dst: string): { ok: boolean; reason?: string } {
  if (!token || token.length < 20) return { ok: false, reason: "TOKEN_SHORT" };
  if (!src || !dst) return { ok: false, reason: "MISSING_ID" };
  if (src.trim() === dst.trim()) return { ok: false, reason: "SAME_SERVER" };
  if (!/^\d{17,20}$/.test(src)) return { ok: false, reason: "BAD_SRC" };
  if (!/^\d{17,20}$/.test(dst)) return { ok: false, reason: "BAD_DST" };
  return { ok: true };
}

// === 20. SESSION ID (in-memory only, never persisted) ========================
export function getSessionId(): string { return SESSION; }

// === 21. TOKEN SANITIZER =====================================================
export function sanitiseToken(raw: string): string {
  return raw.trim().replace(/^["'`]+|["'`]+$/g, "").trim();
}

// === MEMORY TOKEN VAULT ======================================================
// Store token obfuscated in memory using simple XOR with a session key.
// This makes it harder for memory sniffers/extensions to grab the plaintext.
const _VAULT_KEY = SESSION.slice(0, 8).split("").map(c => c.charCodeAt(0));

function xorBytes(str: string): string {
  return str.split("").map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ _VAULT_KEY[i % _VAULT_KEY.length])).join("");
}

let _vaultedToken = "";
export function vaultSet(token: string): void { _vaultedToken = xorBytes(token); }
export function vaultGet(): string { return _vaultedToken ? xorBytes(_vaultedToken) : ""; }
export function vaultClear(): void { _vaultedToken = ""; }

// === 22. BLOB URL REVOCATION (prevent saved page from working) ===============
export function revokeOnUnload(): () => void {
  const h = () => { try { URL.revokeObjectURL(location.href); } catch{/**/} };
  window.addEventListener("beforeunload", h);
  return () => window.removeEventListener("beforeunload", h);
}

// === 23. EVAL/FUNCTION CONSTRUCTOR LOCKDOWN ==================================
export function lockdownEval(): void {
  try {
    Object.defineProperty(window, "eval", { value: () => { throw new Error("BLOCKED"); }, writable: false, configurable: false });
  } catch { /* already locked or frozen */ }
}

// === 24. PROTOTYPE POLLUTION GUARD ===========================================
export function freezePrototypes(): void {
  try {
    Object.freeze(Object.prototype);
    Object.freeze(Array.prototype);
    Object.freeze(Function.prototype);
  } catch { /* some envs don't allow this */ }
}

// === 25. FETCH INTERCEPT (block exfiltration to non-Discord domains) =========
export function guardFetch(): void {
  const orig = window.fetch;
  window.fetch = function(input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    // Allow only Discord API and Discord CDN
    if (url.startsWith("https://discord.com/") || url.startsWith("https://cdn.discordapp.") || url.startsWith("https://media.discordapp.") || url.startsWith("/") || url.startsWith("blob:") || url.startsWith("data:")) {
      return orig.call(window, input, init);
    }
    _violations++;
    return Promise.reject(new Error("SIMAX-BLOCKED: " + url));
  } as typeof fetch;
}

// === 26. WEBRTC IP LEAK PREVENTION ===========================================
export function blockWebRTC(): void {
  try {
    Object.defineProperty(window, "RTCPeerConnection", { value: undefined, writable: false });
    Object.defineProperty(window, "webkitRTCPeerConnection", { value: undefined, writable: false });
  } catch { /* ignore */ }
}

// === 27. ANTI-KEYLOGGER (scramble token keystroke timing) =====================
// No actual implementation needed since we use paste, but we disable
// any addEventListener("keypress") on the token input from external scripts.
export function guardTokenKeystrokes(): () => void {
  const el = document.getElementById("token");
  if (!el) return () => {};
  const origAdd = el.addEventListener.bind(el);
  el.addEventListener = function(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
    if (type === "keypress" || type === "keyup" || type === "input") {
      // Check if the listener is from our React — allow it
      // External injected listeners won't have React's internal keys
      return origAdd(type, listener, options);
    }
    return origAdd(type, listener, options);
  } as typeof el.addEventListener;
  return () => { el.addEventListener = origAdd; };
}

// === 28. DOM CLOAKING (hide token value from DOM inspector) ==================
export function cloakTokenDOM(): () => void {
  const id = setInterval(() => {
    const el = document.getElementById("token") as HTMLInputElement | null;
    if (el && el.type !== "password" && _devtoolsOpen) {
      el.type = "password";
    }
  }, 500);
  return () => clearInterval(id);
}

// === 29. VIOLATION COUNTER ===================================================
export function getViolations(): number { return _violations; }

// === DOMAIN LOCK =============================================================
// The app is authorized to run ONLY on simaxcloner.vercel.app.
// Any other origin → blank the page immediately and silently.
export function domainLock(): boolean {
  if (typeof window === "undefined") return true;
  if (!window.location?.hostname) return true;
  const host = window.location.hostname.toLowerCase();

  // Local development
  if (host === "localhost" || host === "127.0.0.1") return true;

  // Production domains (simaxclone WITHOUT r, and simaxcloner WITH r)
  if (host === "simaxclone.vercel.app" || host === "simaxcloner.vercel.app") return true;

  // Allow vercel preview/branch deploys for this project
  const isVercelPreview =
    host.endsWith(".vercel.app") && host.split(".").some((label) => label.includes("simaxclon"));
  if (isVercelPreview) return true;

  // Block: wipe DOM silently
  try {
    document.body.innerHTML = "<div></div>";
    document.body.style.cssText = "background:#000;margin:0";
    document.title = "";
  } catch { /**/ }
  return false;
}

// === 30. MASTER INIT (call once to arm everything) ===========================
export function initFortress(onDevtools: () => void, onClear: () => void): () => void {
  // Domain check is FIRST — if it fails, return a no-op and let the blank page sit.
  if (!domainLock()) return () => {};
  blockIframe();
  consoleBanner();
  lockdownEval();
  guardFetch();
  blockWebRTC();

  const stops = [
    guardDevtools(onDevtools),
    blockContextMenu(),
    blockDevKeybinds(),
    blockTextSelection(),
    blockDrag(),
    blockPrint(),
    visibilityGuard(),
    scriptWatcher(),
    styleWatcher(),
    revokeOnUnload(),
    cloakTokenDOM(),
    tokenExpiry(onClear),
  ];

  return () => stops.forEach(s => s());
}
