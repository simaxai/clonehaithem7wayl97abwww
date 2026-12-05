export type Lang = "en" | "ar";

export interface FaqItem {
  q: string;
  a: string;
}

export interface Copy {
  dir: "ltr" | "rtl";
  navHome: string;
  navAbout: string;
  navFaq: string;
  navSupport: string;
  langLabel: string;

  badge: string;
  title: string;
  subtitle: string;
  heroCta: string;
  heroNote: string;

  statServers: string;
  statDaily: string;
  statDailySub: string;

  f1t: string;
  f1d: string;
  f2t: string;
  f2d: string;
  f3t: string;
  f3d: string;
  f4t: string;
  f4d: string;

  ticker: string[];

  formTitle: string;
  modeLabel: string;
  modeLive: string;
  modeDemo: string;
  modeLiveHint: string;
  modeDemoHint: string;

  tokenLabel: string;
  tokenPlaceholder: string;
  tokenHint: string;
  tokenQuotesCleaned: string;
  tokenBotHint: string;
  verifyBtn: string;
  verifying: string;
  verifiedAs: string;
  disconnectBtn: string;
  serversLoaded: string;
  corsTip: string;

  sourceLabel: string;
  sourcePlaceholder: string;
  destLabel: string;
  destPlaceholder: string;
  pickServer: string;
  swapBtn: string;
  ownerTag: string;
  adminTag: string;

  strategyLabel: string;
  strategyReplace: string;
  strategyReplaceHint: string;
  strategyMerge: string;
  strategyMergeHint: string;

  speedLabel: string;
  speedSafe: string;
  speedNormal: string;
  speedFast: string;
  speedUltra: string;

  presetsLabel: string;
  presetFull: string;
  presetStructure: string;
  presetModeration: string;
  presetBots: string;

  optionsTitle: string;
  optionsHint: string;
  optInfo: string;
  optRoles: string;
  optChannels: string;
  optEmojis: string;
  optStickers: string;
  optThreads: string;
  selectAll: string;
  selectNone: string;

  inspectBtn: string;
  inspecting: string;
  inspectTitle: string;
  inspectClose: string;
  inspectRoles: string;
  inspectCats: string;
  inspectChannels: string;
  inspectEmojis: string;
  inspectStickers: string;
  inspectThreads: string;
  inspectBlueprint: string;
  backupSourceBtn: string;
  backupDestBtn: string;
  backupSaved: string;
  draftLoaded: string;
  draftSaved: string;
  importJsonBtn: string;
  importActive: string;
  importClear: string;
  importInvalid: string;

  startBtn: string;
  stopBtn: string;
  progress: string;

  logTitle: string;
  logEmpty: string;
  copyLog: string;
  downloadLog: string;
  clearLog: string;
  logCopied: string;
  filterAll: string;
  filterOk: string;
  filterWarn: string;
  filterErr: string;

  errMissing: string;
  errMissingToken: string;
  errIds: string;
  errDestId: string;
  errSame: string;
  errOptions: string;

  cleanupBadge: string;
  cleanupTitle: string;
  cleanupTitleMerge: string;
  cleanupText: string;
  cleanupTextMerge: string;
  cleanupNone: string;
  cleanupExtra: string;
  cleanupBackupPrompt: string;
  cleanupCancel: string;
  cleanupContinue: string;

  doneTitle: string;
  doneText: string;
  doneStamp: string;
  shareBtn: string;
  shareCopied: string;
  exportReceiptBtn: string;

  readinessTitle: string;
  readyToken: string;
  readySource: string;
  readyDest: string;
  readyOptions: string;
  readyVerified: string;
  riskLow: string;
  riskMedium: string;
  riskHigh: string;

  railStatus: string;
  railIdle: string;
  railRunning: string;
  railDone: string;
  railStopped: string;
  railError: string;
  railPhase: string;
  railItems: string;
  railElapsed: string;
  railMode: string;
  railSteps: string;
  railAccount: string;
  railNoJob: string;

  phaseVerify: string;
  phaseFetch: string;
  phaseCleanup: string;
  phaseRoles: string;
  phaseEmojis: string;
  phaseChannels: string;
  phaseInfo: string;
  phaseStickers: string;
  phaseThreads: string;
  phaseDone: string;

  logDemoBanner: string;
  logStart: string;
  logVerify: string;
  logVerified: string;
  logInvalidToken: string;
  logCloudflareBan: string;
  logForbiddenWall: string;
  logAccessError: string;
  logDestAccessError: string;
  logServerStart: string;
  logSnapshotStart: string;
  logCleanup: string;
  logCleanupSkip: string;
  logCleanupDone: string;
  logWipeWebhooks: string;
  logRolesStart: string;
  logRolesDone: string;
  logRolesError: string;
  logEmojisStart: string;
  logEmojisDone: string;
  logEmojisStaticFull: string;
  logEmojisAnimFull: string;
  logEmojisNoPerm: string;
  logEmojisSlotWarn: string;
  logEmojisSlotInfo: string;
  logEmojisBoostWarn: string;
  logChannelsStart: string;
  logChannelsDone: string;
  logInfo: string;
  logInfoDone: string;
  logIconDone: string;
  logStickersStart: string;
  logStickersDone: string;
  logStickersFull: string;
  logThreadsStart: string;
  logThreadsDone: string;
  logRateSec: string;
  logGlobalRate: string;
  logThrottle: string;
  logRateLimitExhausted: string;
  logBlocked: string;
  logStopped: string;
  logSuccess: string;
  logRoute: string;
  logSummary: string;

  scopeTitle: string;
  scopeP1: string;
  scopeP2: string;
  scopeYes: string;
  scopeNo: string;

  aboutTitle: string;
  aboutP1: string;
  aboutP2: string;
  aboutP3: string;
  preservesTitle: string;
  preserve1: string;
  preserve2: string;
  preserve3: string;
  preserve4: string;
  preserve5: string;

  faqTitle: string;
  faq: FaqItem[];

  footerSupport: string;
  footerJoin: string;
  footerProject: string;
  footerRights: string;
  footerLinks: string;

  optBots: string;
  optWebhooks: string;
  optAutoMod: string;
  optBans: string;

  phaseIntegrations: string;

  botsPanelTitle: string;
  botsPanelHint: string;
  inviteBtn: string;
  copyInvites: string;
  invitesCopied: string;
  noBots: string;

  logIntegrationsStart: string;
  logBotInvite: string;
  logNoBots: string;
  logManagedSkip: string;
  logWebhooksStart: string;
  logWebhookCreated: string;
  logWebhooksKept: string;
  logWebhooksDone: string;
  logAutoModStart: string;
  logAutoModDone: string;
  logAutoModKept: string;
  logBansStart: string;
  logBansDone: string;
  logBanKept: string;
  logSettingsDeep: string;
  logSummaryExtra: string;
  logLimitReached: string;
  logTierAdjust: string;
  logPositionSync: string;
  logFuzzyMatch: string;
  logCleanupAbort: string;
  logChannelPositions: string;
  logVerifyStart: string;
  logVerifyResult: string;
  logVerifyMismatch: string;
  logSoundboardStart: string;
  logSoundboardDone: string;
  logAutoSnapshot: string;
  logRollbackReady: string;
  logRollbackStart: string;

  rollbackBtn: string;
  rollbackTitle: string;
  rollbackConfirm: string;
  logSearchPlaceholder: string;
  treeTitle: string;

  tipRoleLimit: string;
  tipChannelLimit: string;
  tipTier0: string;

  backTop: string;
}

const en: Copy = {
  dir: "ltr",
  navHome: "Home",
  navAbout: "About",
  navFaq: "FAQ",
  navSupport: "Support",
  langLabel: "Language",

  badge: "Discord Utility",
  title: "Discord Server Cloner",
  subtitle:
    "A professional tool for cloning Discord servers directly via Discord API v10 while preserving roles, channels, overrides, emojis, stickers, and active threads.",
  heroCta: "Start cloning",
  heroNote: "Direct browser → Discord API v10 · no proxy · no ads",

  statServers: "Servers Cloned (Global)",
  statDaily: "+100",
  statDailySub: "Daily users",

  f1t: "Direct Token Engine",
  f1d: "Paste your Discord token (auto-strips quotes), verify your account, and pick servers straight from a live list or by Server ID.",
  f2t: "Full Structure & Overrides",
  f2d: "Preserves roles via bulk hierarchy ordering, @everyone perms, categories, text/voice/stage/forum channels, slowmode, and channel overwrites.",
  f3t: "Bucket-Aware Rate Limits",
  f3d: "Reads x-ratelimit headers proactively, handles 429 retries automatically, separates static/animated emoji slots, and guards against IP bans.",
  f4t: "Inspect, Merge & Backup",
  f4d: "Preview source vs. destination before deleting anything, export/restore JSON structure backups, or Smart-Merge without wiping existing items.",

  ticker: [
    "ROLES",
    "CHANNELS",
    "CATEGORIES",
    "PERMISSIONS",
    "EMOJIS",
    "STICKERS",
    "SLOWMODE",
    "ICONS",
    "THREADS",
    "JSON BACKUP",
    "SMART MERGE",
    "OVERRIDES",
  ],

  formTitle: "Start Cloning Process",
  modeLabel: "Mode",
  modeLive: "Live API",
  modeDemo: "Demo",
  modeLiveHint:
    "Live mode: sends requests directly from your browser to discord.com/api/v10 using your token. Nothing passes through any third-party server.",
  modeDemoHint:
    "Sandbox mode: simulates the full cloning pipeline with sample data — no token and no network requests.",

  tokenLabel: "Your Discord Token",
  tokenPlaceholder: "Paste your Discord token here (no quotes needed)...",
  tokenHint:
    "Your token is sent directly from your browser to Discord to make API requests. It is never saved or transmitted to any other server.",
  tokenQuotesCleaned: "Removed surrounding quotes automatically",
  tokenBotHint: "Accepts raw tokens or 'Bot <token>'",
  verifyBtn: "Verify & Load Servers",
  verifying: "Verifying...",
  verifiedAs: "Authenticated",
  disconnectBtn: "Clear",
  serversLoaded: "{n} server(s) found",
  corsTip:
    "Connected directly to discord.com/api/v10 — if your browser blocks cross-origin headers (CORS), check console details or test in Demo mode.",

  sourceLabel: "Source Server ID",
  sourcePlaceholder: "17–20 digit source server ID",
  destLabel: "Destination Server ID",
  destPlaceholder: "17–20 digit destination server ID",
  pickServer: "— Pick from loaded servers —",
  swapBtn: "Swap IDs",
  ownerTag: "OWNER",
  adminTag: "ADMIN",

  strategyLabel: "Write mode",
  strategyReplace: "Full wipe",
  strategyReplaceHint:
    "Empties the destination completely first — every channel, category, role, emoji, sticker, webhook, auto-mod rule, invite, event and ban — then writes an exact copy.",
  strategyMerge: "Smart Merge",
  strategyMergeHint: "Keeps existing destination items and only adds missing ones by name.",

  speedLabel: "Pacing",
  speedSafe: "Safe",
  speedNormal: "Balanced",
  speedFast: "Fast",
  speedUltra: "Ultra Fast",

  presetsLabel: "Presets",
  presetFull: "Full Mirror",
  presetStructure: "Structure Only",
  presetModeration: "Moderation Kit",
  presetBots: "Bots + Hooks",

  optionsTitle: "Choose what to copy",
  optionsHint:
    "In Clean Replace mode, selected channels, roles, emojis, and stickers replace destination items. Channel role overrides map when Roles is checked; Threads requires Channels.",
  optInfo: "Server name, icon & settings",
  optRoles: "Roles & hierarchy permissions",
  optChannels: "Channels, categories & slowmode",
  optEmojis: "Emojis (static & animated)",
  optStickers: "Stickers (multipart upload)",
  optThreads: "Active text threads",
  selectAll: "All",
  selectNone: "None",

  inspectBtn: "Inspect & Compare",
  inspecting: "Reading servers...",
  inspectTitle: "Live Server Blueprint",
  inspectClose: "Close",
  inspectRoles: "Roles",
  inspectCats: "Categories",
  inspectChannels: "Channels",
  inspectEmojis: "Emojis",
  inspectStickers: "Stickers",
  inspectThreads: "Threads",
  inspectBlueprint: "Source channel tree",
  backupSourceBtn: "Backup Source JSON",
  backupDestBtn: "Backup Dest JSON",
  backupSaved: "Backup JSON downloaded",
  draftLoaded: "Draft restored",
  draftSaved: "Draft saved",
  importJsonBtn: "Load Backup JSON",
  importActive: "Cloning from JSON snapshot: {name}",
  importClear: "Use Source ID instead",
  importInvalid: "Invalid backup JSON file.",

  startBtn: "Start Cloning",
  stopBtn: "Stop Process",
  progress: "Progress",

  logTitle: "Operations Log",
  logEmpty: "Ready. Paste your Discord token, enter source & destination IDs, and press Start Cloning.",
  copyLog: "Copy log",
  downloadLog: "Download .txt log",
  clearLog: "Clear log",
  logCopied: "Log copied to clipboard",
  filterAll: "All",
  filterOk: "OK",
  filterWarn: "Warn",
  filterErr: "Err",

  errMissing: "Please fill in your token, source ID, and destination ID.",
  errMissingToken: "Enter your Discord token first.",
  errIds: "Enter valid Discord server IDs (17–20 digits).",
  errDestId: "Enter a valid destination server ID (17–20 digits).",
  errSame: "Source and destination servers must be different.",
  errOptions: "Select at least one item to copy.",

  cleanupBadge: "Confirm Operation",
  cleanupTitle: "Empty the destination completely, then clone?",
  cleanupTitleMerge: "Start Smart Merge into destination?",
  cleanupText:
    "Continuing erases everything currently in the destination server — it becomes completely empty — and only then does the clone start. Nothing from the old server survives.",
  cleanupTextMerge:
    "Smart Merge will NOT delete existing destination items. Missing roles, categories, channels, emojis, stickers, and threads will be appended.",
  cleanupNone: "No destination content will be deleted",
  cleanupExtra: "…plus every invite & scheduled event",
  cleanupBackupPrompt: "Tip: Use 'Backup Dest JSON' first if you want a recoverable snapshot.",
  cleanupCancel: "Cancel",
  cleanupContinue: "Continue Cloning",

  doneTitle: "Cloning Complete",
  doneText: "Your server structure was cloned cleanly. Check the Operations Log for full details or share the tool.",
  doneStamp: "Complete",
  shareBtn: "Share link",
  shareCopied: "Link copied to clipboard!",
  exportReceiptBtn: "Export receipt",

  readinessTitle: "Preflight",
  readyToken: "Token",
  readySource: "Source",
  readyDest: "Destination",
  readyOptions: "Options",
  readyVerified: "Verified",
  riskLow: "Low risk",
  riskMedium: "Medium risk",
  riskHigh: "High risk",

  railStatus: "Status",
  railIdle: "Ready",
  railRunning: "Cloning",
  railDone: "Complete",
  railStopped: "Stopped",
  railError: "Error",
  railPhase: "Pipeline",
  railItems: "Written",
  railElapsed: "Elapsed",
  railMode: "Engine",
  railSteps: "Steps",
  railAccount: "Token",
  railNoJob: "Not verified",

  phaseVerify: "Auth check",
  phaseFetch: "Read source",
  phaseCleanup: "Cleanup dest",
  phaseRoles: "Roles",
  phaseEmojis: "Emojis",
  phaseChannels: "Channels",
  phaseInfo: "Server info",
  phaseStickers: "Stickers",
  phaseThreads: "Threads",
  phaseDone: "Done",

  logDemoBanner: "DEMO MODE — simulated run with sample data (switch to Live API to use your token)",
  logStart: "Starting cloning process...",
  logVerify: "Verifying token directly against discord.com/api/v10...",
  logVerified: "Token valid — signed in as {user}",
  logInvalidToken: "HTTP 401: Invalid or expired token — aborting immediately.",
  logCloudflareBan: "HTTP 429 (non-JSON): Temporary Cloudflare IP block detected — stopping to protect your IP.",
  logForbiddenWall: "25 consecutive HTTP 403 responses — aborting (check Administrator / Manage Server / Roles / Channels).",
  logAccessError: "Cannot access source server ({id}). Check the ID and verify this account is in the server.",
  logDestAccessError: "Cannot access destination server ({id}). Ensure this account has Administrator permissions there.",
  logServerStart: "Reading source server: {serverName}",
  logSnapshotStart: "Loading JSON backup snapshot: {serverName}",
  logCleanup:
    "Emptying destination server completely — channels, roles, emojis, stickers, webhooks, auto-mod, invites, events...",
  logCleanupSkip: "Smart Merge enabled — destination left untouched.",
  logCleanupDone: "Destination is completely empty — {deleted} item(s) removed, {failed} failed",
  logWipeWebhooks: "All webhooks removed together with their channels",
  logRolesStart: "Cloning {count} role(s)...",
  logRolesDone: "Roles complete: {cloned} cloned, {skipped} skipped",
  logRolesError: "Failed to read source roles. Aborting role phase.",
  logEmojisStart: "Cloning {count} emoji(s)...",
  logEmojisDone: "Emojis complete: {cloned}/{total} cloned ({skipped} slot-skipped, {failed} failed)",
  logEmojisStaticFull: "[!] Static emoji slots full (code 30008) — skipping remaining static emojis.",
  logEmojisAnimFull: "[!] Animated emoji slots full (code 30018) — skipping remaining animated emojis.",
  logEmojisNoPerm: "x Missing Manage Expressions permission (403/50013) — skipping remaining emojis.",
  logEmojisSlotWarn:
    "[!] Destination has fewer emoji slots than source! Source: {srcStatic} static / {srcAnim} animated — Destination: {dstStatic} static / {dstAnim} animated (Boost Level {dstLevel}). Only the first {dstStatic} static and {dstAnim} animated emojis will be copied.",
  logEmojisSlotInfo:
    "[i] Emoji slots — Source: {srcStatic}/{srcAnim} (static/animated), Destination: {dstStatic}/{dstAnim} available",
  logEmojisBoostWarn:
    "[!] BOOST LEVEL MISMATCH — The source server '{src}' (Boost Level {srcLevel}) has more emoji slots than your destination server (Boost Level {dstLevel}). Emojis exceeding the destination limit will be skipped automatically.",
  logChannelsStart: "Cloning {cats} categories & {channels} channels...",
  logChannelsDone: "Channels complete: {cloned} created, {skipped} skipped, {failed} failed",
  logInfo: "Updating destination server name, icon & settings...",
  logInfoDone: "Server name & settings updated: {serverName}",
  logIconDone: "Server icon downloaded & uploaded ({ext})",
  logStickersStart: "Cloning {count} sticker(s) via multipart FormData...",
  logStickersDone: "Stickers complete: {cloned} cloned, {skipped} skipped, {failed} failed",
  logStickersFull: "Sticker slots are full (30039) — skipping remaining stickers.",
  logThreadsStart: "Cloning {count} active thread(s)...",
  logThreadsDone: "Threads complete: {cloned} created, {skipped} skipped, {failed} failed",
  logRateSec: "Rate limited (429) — retrying in {s}s...",
  logGlobalRate: "Global rate limit (429) — pausing {s}s...",
  logThrottle: "Bucket depleted — proactive pause {s}s",
  logRateLimitExhausted: "x Rate limit exhausted. Discord has temporarily blocked requests. Aborting to protect your account.",
  logBlocked:
    "Request failed (network/CORS). Discord API calls run directly from your browser — make sure you have internet access and no extension blocking discord.com.",
  logStopped: "Process stopped by user.",
  logSuccess: "Cloning completed successfully!",
  logRoute: "Route: {sourceId} → {destId}",
  logSummary: "Summary: {roles} roles · {channels} channels · {emojis} emojis · {stickers} stickers · {threads} threads",

  scopeTitle: "What does DiscordCloner copy?",
  scopeP1:
    "DiscordCloner recreates a server's structure in another server: roles and hierarchy permission settings, @everyone defaults, channels and categories (text, announcement, voice, stage, forum), slowmode, NSFW, server name and icon, static & animated emojis, stickers, and active text threads.",
  scopeP2:
    "Messages and message history are not copied. Clean Replace clears existing selected channels, unmanaged roles, emojis, and stickers in the destination (or switch to Smart Merge to keep them). Only clone servers you administer, and download a JSON backup first.",
  scopeYes: "Copied",
  scopeNo: "Not copied",

  aboutTitle: "About DiscordCloner",
  aboutP1:
    "DiscordCloner is a direct browser-based utility built to duplicate Discord server structures cleanly, transparently, and without ad popups. It expands on the Cyerox workflow with live server fetching, structure inspection, Smart Merge, and one-click JSON backup/restore.",
  aboutP2:
    "Powered by Discord's official API v10, with proactive x-ratelimit bucket pacing, automatic retry on 429/5xx, multipart FormData sticker uploads, bulk role-position syncing, and emoji auto-downscaling when GIFs hit 50045.",
  aboutP3:
    "Your token never leaves your browser — every request goes directly from your machine to discord.com/api/v10 with zero third-party proxies or storage.",
  preservesTitle: "Our engine preserves",
  preserve1: "Categories, text, announcement, voice, stage, and forum channels",
  preserve2: "Roles, colors, hoist, mentionable, icons, @everyone & bulk hierarchy positions",
  preserve3: "Exact channel-specific role permission overwrites & slowmode",
  preserve4: "Server name, animated/PNG icon & emoji role restrictions (auto 128→64px retry)",
  preserve5: "Stickers (PNG/APNG/GIF/Lottie FormData) & active public/private threads",

  faqTitle: "Frequently Asked Questions",
  faq: [
    {
      q: "How do I get my Discord token?",
      a: "Open Discord in your browser, press Ctrl+Shift+I, go to Application → Local Storage → https://discord.com (or inspect the Authorization header on a request in the Network tab) to copy your token. For bot tokens, copy from the Discord Developer Portal and prefix with 'Bot '. Never share your token with anyone you don't trust.",
    },
    {
      q: "My token is not working!",
      a: "Our input automatically strips accidental quotes around pasted tokens. Make sure it hasn't expired (changing your Discord password resets your token). If using a bot token, prefix it with 'Bot ' (e.g., Bot MTIz...). Click 'Verify & Load Servers' to test your token before starting.",
    },
    {
      q: "Is my token safe here?",
      a: "Yes. Everything runs 100% client-side inside your browser tab. Your token is only kept in memory (never written to localStorage or sent to our servers) and is attached exclusively to direct HTTPS calls to discord.com/api/v10.",
    },
    {
      q: "What if cloning hits rate limits or fails?",
      a: "We inspect Discord's x-ratelimit-remaining and x-ratelimit-reset-after headers proactively and retry HTTP 429 up to 5 times automatically. If a non-JSON Cloudflare 429 occurs, or HTTP 401 returns, the process aborts immediately to protect your account and IP.",
    },
    {
      q: "Does it clone messages? How is Full wipe different?",
      a: "No — message history is never cloned. Full wipe empties the destination completely first: every channel, category, role, emoji, sticker, webhook, auto-mod rule, invite, scheduled event and ban is deleted, leaving a blank server — and only then does the clone start. Smart Merge, by contrast, touches nothing and only appends what is missing by name.",
    },
    {
      q: "How do I get my bots back?",
      a: "Discord's API has no way to install a bot without a human approving the OAuth2 screen, so DiscordCloner reads every bot on the source server (integrations + members) and rebuilds it as an exact invite link carrying the bot's original permissions and scopes. Click 'Open invite', approve once, and it lands in the destination with the same access — Discord then recreates its managed role automatically. Webhooks are copied for real, straight into the matching destination channels.",
    },
  ],

  footerSupport: "For support and help, join our Discord server.",
  footerJoin: "Join the support server",
  footerProject: "A Cyerox-style Discord API v10 Utility",
  footerRights: "All Rights Reserved",
  footerLinks: "Pages",

  optBots: "Bots & exact invite links",
  optWebhooks: "Webhooks",
  optAutoMod: "Auto-moderation rules",
  optBans: "Ban list",

  phaseIntegrations: "Bots & hooks",

  botsPanelTitle: "Bots restored as invite links",
  botsPanelHint:
    "Discord's API cannot install a bot without your consent, so every bot found on the source server is rebuilt as an exact OAuth2 invite carrying its original permissions and scopes — one click puts it back into the destination.",
  inviteBtn: "Open invite",
  copyInvites: "Copy all links",
  invitesCopied: "All invite links copied",
  noBots: "No bots found on the source server",

  logIntegrationsStart: "Reading bots, integrations, webhooks, auto-moderation & bans...",
  logBotInvite: "Prepared invite: {name} ({perms} permissions)",
  logNoBots: "No bots or integrations found on the source server",
  logManagedSkip: "Skipped {count} managed bot role(s) — Discord recreates them the moment each bot is invited",
  logWebhooksStart: "Copying webhooks from {count} text channel(s)...",
  logWebhookCreated: "Webhook copied: {name} → #{channel}",
  logWebhooksKept: "Webhook kept: {name} → #{channel}",
  logWebhooksDone: "Webhooks complete: {cloned} copied, {failed} failed",
  logAutoModStart: "Copying {count} auto-moderation rule(s)...",
  logAutoModDone: "Auto-moderation complete: {cloned}/{total} copied",
  logAutoModKept: "Auto-moderation kept: {name}",
  logBansStart: "Copying {count} ban(s)...",
  logBansDone: "Bans applied: {cloned} added, {failed} failed",
  logBanKept: "Already banned: {user}",
  logSettingsDeep:
    "Applied full guild settings: banner, description, locale, system / rules / public-updates & AFK channels",
  logSummaryExtra: "Extras: {webhooks} webhooks · {bans} bans · {automod} auto-mod rules · {bots} bot invites",
  logLimitReached: "[!] Discord limit reached for {type}: {count}. Skipping remaining items.",
  logTierAdjust: "[i] Tier restriction — Auto-adjusted {type} from {old} to {new} for Boost Level {level}",
  logPositionSync: "OK Synchronized {count} {type} positions across {parents} groups",
  logFuzzyMatch: "[i] Found similar existing {type}: {name} (deduplicated)",
  logCleanupAbort: "x Destination wipe interrupted: {reason}. Aborting clone for safety.",
  logChannelPositions: "Synchronized {count} channel positions to match source layout",
  logVerifyStart: "VERIFICATION -- Re-reading destination to confirm accuracy...",
  logVerifyResult: "VERIFIED: {roles} roles, {channels} channels, {emojis} emojis, {stickers} stickers",
  logVerifyMismatch: "WARNING: Expected {expected} {type} but found {actual}. Delta: {delta}",
  logSoundboardStart: "Cloning {count} soundboard sound(s)...",
  logSoundboardDone: "Soundboard: {cloned} copied, {failed} failed",
  logAutoSnapshot: "AUTO-SNAPSHOT: Captured destination state before wipe",
  logRollbackReady: "ROLLBACK READY: You can restore the pre-clone state if needed",
  logRollbackStart: "ROLLBACK: Restoring original server structure...",

  rollbackBtn: "Quick Rollback",
  rollbackTitle: "Restore original state?",
  rollbackConfirm: "This will wipe the current clone and bring back the server exactly as it was before you started.",
  logSearchPlaceholder: "Search logs...",
  treeTitle: "Live Structure Tree",

  tipRoleLimit: "Discord allows max 250 roles. SIMAX X99 will prioritize the top 250.",
  tipChannelLimit: "Discord allows max 500 channels. Excess will be ignored.",
  tipTier0: "Non-boosted guilds are limited to 96kbps audio and basic thread archival.",

  backTop: "Back to top",
};

const ar: Copy = {
  dir: "rtl",
  navHome: "الرئيسية",
  navAbout: "حول",
  navFaq: "الأسئلة الشائعة",
  navSupport: "الدعم",
  langLabel: "اللغة",

  badge: "أداة ديسكورد",
  title: "استنساخ سيرفرات ديسكورد",
  subtitle:
    "أداة احترافية لاستنساخ سيرفرات ديسكورد مباشرة عبر التوكن وواجهة Discord API v10 مع الحفاظ على الرتب والقنوات والصلاحيات والإيموجي والستيكرز والثريدات النشطة.",
  heroCta: "ابدأ الاستنساخ",
  heroNote: "مباشرة من متصفحك ← Discord API v10 · بلا وسيط · بلا إعلانات",

  statServers: "سيرفرات مُستنسخة (عالميًا)",
  statDaily: "+100",
  statDailySub: "مستخدم يوميًا",

  f1t: "تشغيل مباشر بالتوكن",
  f1d: "الصق توكن ديسكورد مباشرة (يحذف علامات التنصيص تلقائيًا)، تحقّق من حسابك، واختر السيرفرات من القائمة الحية أو عبر معرف السيرفر ID.",
  f2t: "نسخ الهيكل والصلاحيات بدقة",
  f2d: "يحفظ الرتب وترتيبها الدقيق دفعة واحدة، صلاحيات @everyone، الفئات، قنوات النص والصوت والمسرح والمنتديات، الوضع البطيء، وصلاحيات القنوات.",
  f3t: "إدارة ذكية لتقييد الطلبات",
  f3d: "يقرأ ترويسات x-ratelimit مسبقًا، يعيد المحاولة تلقائيًا عند 429، يفصل خانات الإيموجي الثابت والمتحرك، ويوقف العملية فورًا لحماية الـ IP.",
  f4t: "فحص ودمج ونسخ احتياطي JSON",
  f4d: "عاين السيرفر المصدر والوجهة قبل الحذف، صدّر أو استعد نسخة احتياطية JSON بضغطة واحدة، أو استخدم الدمج الذكي دون مسح الموجود.",

  ticker: [
    "الرتب",
    "القنوات",
    "الفئات",
    "الصلاحيات",
    "الإيموجي",
    "الستيكرز",
    "الوضع البطيء",
    "الأيقونات",
    "الثريدات",
    "نسخ احتياطي JSON",
    "دمج ذكي",
    "الصلاحيات المخصصة",
  ],

  formTitle: "ابدأ عملية الاستنساخ",
  modeLabel: "الوضع",
  modeLive: "مباشر بالتوكن",
  modeDemo: "تجريبي",
  modeLiveHint:
    "الوضع المباشر: تُرسل الطلبات مباشرة من متصفحك إلى discord.com/api/v10 باستخدام التوكن الخاص بك — لا يمر التوكن بأي خادم خارجي.",
  modeDemoHint:
    "الوضع التجريبي: يحاكي خطوات الاستنساخ كاملة على بيانات نموذجية — بدون توكن وبدون أي طلبات للشبكة.",

  tokenLabel: "توكن ديسكورد الخاص بك (Token)",
  tokenPlaceholder: "الصق التوكن هنا (MTk... أو Bot ...)",
  tokenHint:
    "يُرسل التوكن مباشرة من متصفحك إلى ديسكورد لإجراء طلبات API الرسمية فقط. لا يُحفظ ولا يُرسل لأي جهة أخرى أبدًا.",
  tokenQuotesCleaned: "تم حذف علامات التنصيص حول التوكن تلقائيًا",
  tokenBotHint: "يدعم التوكن المباشر أو Bot <token>",
  verifyBtn: "تحقق وجلب السيرفرات",
  verifying: "جارٍ التحقق...",
  verifiedAs: "تم التحقق",
  disconnectBtn: "مسح",
  serversLoaded: "تم العثور على {n} سيرفر",
  corsTip:
    "الاتصال مباشر مع discord.com/api/v10 — إن منع المتصفح الطلب بسبب CORS راجع رسالة السجل أدناه.",

  sourceLabel: "معرف السيرفر المصدر (Source ID)",
  sourcePlaceholder: "معرف السيرفر المراد نسخه (17–20 رقمًا)",
  destLabel: "معرف السيرفر الوجهة (Destination ID)",
  destPlaceholder: "معرف السيرفر الهدف (17–20 رقمًا)",
  pickServer: "— اختر من سيرفراتك —",
  swapBtn: "تبديل المعرفات",
  ownerTag: "مالك",
  adminTag: "أدمن",

  strategyLabel: "طريقة النسخ",
  strategyReplace: "تفريغ كامل",
  strategyReplaceHint:
    "يفرغ الوجهة بالكامل أولًا — كل قناة وفئة ورتبة وإيموجي وستيكر وويبهوك وقاعدة تلقائية ورابط دعوة وفعالية وحظر — ثم يكتب نسخة مطابقة تمامًا.",
  strategyMerge: "دمج ذكي",
  strategyMergeHint: "يُبقي محتوى الوجهة كما هو ويضيف فقط العناصر الناقصة حسب الاسم.",

  speedLabel: "السرعة",
  speedSafe: "آمنة",
  speedNormal: "متوازنة",
  speedFast: "سريعة",
  speedUltra: "فائق السرعة",

  presetsLabel: "إعدادات جاهزة",
  presetFull: "نسخة كاملة",
  presetStructure: "الهيكل فقط",
  presetModeration: "حزمة الإشراف",
  presetBots: "البوتات والويبهوكس",

  optionsTitle: "اختر ما تريد نسخه",
  optionsHint:
    "في وضع الاستبدال الكامل، العناصر المحددة تستبدل ما يوجد في الوجهة وما عداها يُحفظ. صلاحيات القنوات تُربط عند تحديد الرتب، والثريدات تتطلب تحديد القنوات.",
  optInfo: "اسم السيرفر وأيقونته وإعداداته",
  optRoles: "الرتب والترتيب والصلاحيات",
  optChannels: "القنوات والفئات والوضع البطيء",
  optEmojis: "الإيموجي (ثابت ومتحرك)",
  optStickers: "الستيكرز (رفع multipart)",
  optThreads: "الثريدات النشطة",
  selectAll: "تحديد الكل",
  selectNone: "إلغاء الكل",

  inspectBtn: "فحص ومقارنة السيرفرين",
  inspecting: "جارٍ القراءة...",
  inspectTitle: "مخطط السيرفر المباشر",
  inspectClose: "إغلاق",
  inspectRoles: "رتب",
  inspectCats: "فئات",
  inspectChannels: "قنوات",
  inspectEmojis: "إيموجي",
  inspectStickers: "ستيكرز",
  inspectThreads: "ثريدات",
  inspectBlueprint: "شجرة قنوات المصدر",
  backupSourceBtn: "نسخة احتياطية للمصدر JSON",
  backupDestBtn: "نسخة احتياطية للوجهة JSON",
  backupSaved: "تم تحميل ملف النسخة الاحتياطية JSON",
  draftLoaded: "تمت استعادة المسودة",
  draftSaved: "تم حفظ المسودة",
  importJsonBtn: "استيراد ملف JSON",
  importActive: "النسخ من ملف نسخة احتياطية: {name}",
  importClear: "العودة لمعرف السيرفر المصدر",
  importInvalid: "ملف النسخة الاحتياطية JSON غير صالح.",

  startBtn: "ابدأ الاستنساخ",
  stopBtn: "إيقاف العملية",
  progress: "التقدم",

  logTitle: "سجل العمليات",
  logEmpty: "جاهز. الصق توكن ديسكورد وأدخل معرف السيرفر المصدر والوجهة ثم اضغط «ابدأ الاستنساخ».",
  copyLog: "نسخ السجل",
  downloadLog: "تحميل السجل .txt",
  clearLog: "مسح السجل",
  logCopied: "تم نسخ السجل إلى الحافظة",
  filterAll: "الكل",
  filterOk: "نجح",
  filterWarn: "تحذير",
  filterErr: "خطأ",

  errMissing: "يرجى إدخال التوكن ومعرف السيرفر المصدر ومعرف السيرفر الوجهة.",
  errMissingToken: "أدخل توكن ديسكورد أولًا.",
  errIds: "أدخل معرفات سيرفرات ديسكورد صحيحة (17–20 رقمًا).",
  errDestId: "أدخل معرف سيرفر وجهة صحيح (17–20 رقمًا).",
  errSame: "يجب أن يكون السيرفر المصدر والوجهة مختلفين.",
  errOptions: "حدد عنصرًا واحدًا على الأقل للنسخ.",

  cleanupBadge: "تأكيد العملية",
  cleanupTitle: "تفريغ الوجهة بالكامل ثم النسخ؟",
  cleanupTitleMerge: "بدء الدمج الذكي في السيرفر الوجهة؟",
  cleanupText:
    "المتابعة ستمسح كل ما في السيرفر الوجهة حاليًا ليصبح فارغًا تمامًا، ثم تبدأ عملية النسخ — لا يبقى أي شيء من السيرفر القديم.",
  cleanupTextMerge:
    "الدمج الذكي لن يحذف أي محتوى حالي في السيرفر الوجهة، بل سيضيف فقط الرتب والفئات والقنوات والإيموجي والستيكرز الناقصة.",
  cleanupNone: "لن يُحذف أي محتوى من السيرفر الوجهة",
  cleanupExtra: "…وكل روابط الدعوة والفعاليات المجدولة",
  cleanupBackupPrompt: "نصيحة: اضغط «نسخة احتياطية للوجهة JSON» أولًا للاحتفاظ بنسخة قابلة للاسترجاع.",
  cleanupCancel: "إلغاء",
  cleanupContinue: "متابعة الاستنساخ",

  doneTitle: "اكتمل الاستنساخ",
  doneText: "تم استنساخ هيكل سيرفرك بنجاح. راجع سجل العمليات للتفاصيل الكاملة أو شارك الموقع.",
  doneStamp: "اكتمل",
  shareBtn: "مشاركة الرابط",
  shareCopied: "تم نسخ الرابط!",
  exportReceiptBtn: "تصدير التقرير",

  readinessTitle: "فحص قبل التشغيل",
  readyToken: "التوكن",
  readySource: "المصدر",
  readyDest: "الوجهة",
  readyOptions: "الخيارات",
  readyVerified: "التحقق",
  riskLow: "خطر منخفض",
  riskMedium: "خطر متوسط",
  riskHigh: "خطر مرتفع",

  railStatus: "الحالة",
  railIdle: "جاهز",
  railRunning: "قيد النسخ",
  railDone: "اكتمل",
  railStopped: "متوقف",
  railError: "خطأ",
  railPhase: "المراحل",
  railItems: "تم تنفيذه",
  railElapsed: "الوقت",
  railMode: "المحرك",
  railSteps: "الخطوات",
  railAccount: "التوكن",
  railNoJob: "غير متحقق",

  phaseVerify: "التحقق",
  phaseFetch: "قراءة المصدر",
  phaseCleanup: "تنظيف الوجهة",
  phaseRoles: "الرتب",
  phaseEmojis: "الإيموجي",
  phaseChannels: "القنوات",
  phaseInfo: "بيانات السيرفر",
  phaseStickers: "الستيكرز",
  phaseThreads: "الثريدات",
  phaseDone: "تم",

  logDemoBanner: "وضع تجريبي — محاكاة ببيانات نموذجية (انتقل إلى «مباشر بالتوكن» لاستخدام التوكن الفعلي)",
  logStart: "بدء عملية الاستنساخ...",
  logVerify: "التحقق من التوكن مباشرة عبر discord.com/api/v10...",
  logVerified: "التوكن صالح — تم الدخول بحساب {user}",
  logInvalidToken: "خطأ 401: التوكن غير صالح أو منتهي — تم إيقاف العملية فورًا.",
  logCloudflareBan: "خطأ 429 (Cloudflare): تم رصد حظر مؤقت للـ IP — تم الإيقاف لحماية اتصالك.",
  logForbiddenWall: "25 خطأ 403 متتالي — تم الإيقاف (تأكد من صلاحيات Administrator / Manage Server).",
  logAccessError: "لا يمكن الوصول للسيرفر المصدر ({id}). تأكد من المعرف ووجود الحساب في السيرفر.",
  logDestAccessError: "لا يمكن الوصول للسيرفر الوجهة ({id}). تأكد أن الحساب يملك صلاحية الأدمن فيه.",
  logServerStart: "قراءة السيرفر المصدر: {serverName}",
  logSnapshotStart: "تحميل نسخة JSON الاحتياطية: {serverName}",
  logCleanup:
    "تفريغ الوجهة بالكامل — القنوات والرتب والإيموجي والستيكرز والويبهوكس والقواعد التلقائية والدعوات والفعاليات...",
  logCleanupSkip: "الدمج الذكي مفعّل — الوجهة تُترك كما هي.",
  logCleanupDone: "أصبحت الوجهة فارغة تمامًا — تم حذف {deleted} عنصر، وفشل {failed}",
  logWipeWebhooks: "تم حذف كل الويبهوكس مع قنواتها",
  logRolesStart: "استنساخ {count} رتبة...",
  logRolesDone: "اكتملت الرتب: {cloned} منسوخة، {skipped} متخطاة",
  logRolesError: "فشلت قراءة رتب المصدر. تم تخطي مرحلة الرتب.",
  logEmojisStart: "استنساخ {count} إيموجي...",
  logEmojisDone: "اكتمل الإيموجي: {cloned}/{total} ({skipped} ممتلئ، {failed} فشل)",
  logEmojisStaticFull: "[!] خانات الإيموجي الثابت ممتلئة (30008) — تم تخطي الباقي.",
  logEmojisAnimFull: "[!] خانات الإيموجي المتحرك ممتلئة (30018) — تم تخطي الباقي.",
  logEmojisNoPerm: "x لا توجد صلاحية إدارة الإيموجي (403/50013) — تم تخطي الباقي.",
  logEmojisSlotWarn:
    "[!] الوجهة لديها خانات إيموجي أقل من المصدر! المصدر: {srcStatic} ثابت / {srcAnim} متحرك — الوجهة: {dstStatic} ثابت / {dstAnim} متحرك (Boost Level {dstLevel}). سيتم نسخ أول {dstStatic} ثابت و{dstAnim} متحرك فقط.",
  logEmojisSlotInfo:
    "[i] خانات الإيموجي — المصدر: {srcStatic}/{srcAnim} (ثابت/متحرك)، المتاح في الوجهة: {dstStatic}/{dstAnim}",
  logEmojisBoostWarn:
    "[!] فرق مستوى البوست — سيرفر المصدر '{src}' (Boost Level {srcLevel}) لديه خانات إيموجي أكثر من سيرفر الوجهة (Boost Level {dstLevel}). الإيموجي التي تتجاوز حد الوجهة ستُتخطى تلقائيًا.",
  logChannelsStart: "استنساخ {cats} فئة و {channels} قناة...",
  logChannelsDone: "اكتملت القنوات: {cloned} أُنشئت، {skipped} متخطاة، {failed} فشلت",
  logInfo: "تحديث اسم السيرفر الوجهة وأيقونته وإعداداته...",
  logInfoDone: "تم تحديث اسم وإعدادات السيرفر: {serverName}",
  logIconDone: "تم تحميل ورفع أيقونة السيرفر ({ext})",
  logStickersStart: "استنساخ {count} ستيكر عبر FormData...",
  logStickersDone: "اكتملت الستيكرز: {cloned} منسوخة، {skipped} متخطاة، {failed} فشلت",
  logStickersFull: "خانات الستيكرز ممتلئة (30039) — تم تخطي الباقي.",
  logThreadsStart: "استنساخ {count} ثريد نشط...",
  logThreadsDone: "اكتملت الثريدات: {cloned} أُنشئت، {skipped} متخطاة، {failed} فشلت",
  logRateSec: "تقييد طلبات (429) — إعادة المحاولة خلال {s}ث...",
  logGlobalRate: "تقييد عام (429) — انتظار {s}ث...",
  logThrottle: "انتهى حد الحزمة — انتظار وقائي {s}ث",
  logRateLimitExhausted: "x تم استنفاد محاولات التخطي. ديسكورد يحظر الطلبات حالياً، تم الإيقاف لحماية حسابك.",
  logBlocked:
    "فشل الاتصال (شبكة/CORS). الطلبات تذهب مباشرة من متصفحك إلى ديسكورد — تأكد من الإنترنت وعدم وجود إضافة تحظر discord.com.",
  logStopped: "تم إيقاف العملية من قِبل المستخدم.",
  logSuccess: "اكتمل الاستنساخ بنجاح!",
  logRoute: "المسار: {sourceId} ← {destId}",
  logSummary: "الملخص: {roles} رتبة · {channels} قناة · {emojis} إيموجي · {stickers} ستيكر · {threads} ثريد",

  scopeTitle: "ماذا ينسخ DiscordCloner؟",
  scopeP1:
    "يعيد DiscordCloner بناء هيكل السيرفر داخل سيرفر آخر بدقة: الرتب وترتيبها وصلاحياتها، إعدادات @everyone، القنوات والفئات (نصية، إعلانات، صوتية، مسرح، منتديات)، الوضع البطيء، NSFW، اسم السيرفر وأيقونته، الإيموجي الثابت والمتحرك، الستيكرز، والثريدات النصية النشطة.",
  scopeP2:
    "لا تُنسخ الرسائل أو سجل الرسائل. وضع «استبدال كامل» يمسح العناصر المحددة في السيرفر الوجهة أولًا (أو استخدم «دمج ذكي» للاحتفاظ بالموجود). انسخ السيرفرات التي تديرها فقط واحفظ نسخة احتياطية JSON قبل البدء.",
  scopeYes: "يُنسخ",
  scopeNo: "لا يُنسخ",

  aboutTitle: "حول DiscordCloner",
  aboutP1:
    "DiscordCloner أداة تعمل مباشرة داخل المتصفح لنسخ هياكل سيرفرات ديسكورد بسرعة وشفافية وبدون أي نوافذ إعلانية مزعجة، مع ميزات متقدمة تشمل جلب السيرفرات التلقائي وفحص الهيكل والدمج الذكي والنسخ الاحتياطي JSON.",
  aboutP2:
    "مبنية على واجهة Discord API v10 الرسمية مع تنظيم استباقي لحزم الطلبات x-ratelimit، إعادة المحاولة التلقائية عند 429/5xx، رفع الستيكرز بصيغة multipart FormData، ترتيب الرتب دفعة واحدة، وتصغير الإيموجي المتحرك تلقائيًا عند خطأ 50045.",
  aboutP3:
    "التوكن لا يغادر متصفحك أبدًا — جميع الطلبات تخرج مباشرةً من جهازك إلى discord.com/api/v10 بلا أي وسيط أو تخزين.",
  preservesTitle: "الأداة تحافظ على",
  preserve1: "الفئات وقنوات النص والإعلانات والصوت والمسرح والمنتديات",
  preserve2: "الرتب وألوانها وإظهارها المنفصل وصلاحيات @everyone وترتيبها الهرمي",
  preserve3: "صلاحيات القنوات المخصصة لكل رتبة والوضع البطيء وNSFW",
  preserve4: "اسم السيرفر والأيقونة (PNG/GIF) وتقييد رتب الإيموجي مع تصغير تلقائي 128←64px",
  preserve5: "الستيكرز (PNG/APNG/GIF/Lottie) والثريدات النشطة العامة والخاصة",

  faqTitle: "الأسئلة الشائعة",
  faq: [
    {
      q: "كيف أحصل على التوكن؟",
      a: "افتح ديسكورد في المتصفح واضغط Ctrl+Shift+I، ثم اذهب إلى Application ← Local Storage ← https://discord.com (أو تبويب Network وترويسة Authorization) وانسخ التوكن. لتوكنات البوت انسخها من بوابة المطورين واكتب قبلها 'Bot '. لا تشارك التوكن مع أي شخص لا تثق به.",
    },
    {
      q: "التوكن لا يعمل!",
      a: "تقوم الأداة بحذف علامات التنصيص المحيطة بالتوكن تلقائيًا عند اللصق. تأكد أن التوكن غير منتهي (تغيير كلمة المرور يجدده). إذا كنت تستخدم توكن بوت أضف 'Bot ' في البداية. اضغط «تحقق وجلب السيرفرات» لاختباره قبل البدء.",
    },
    {
      q: "هل التوكن آمن هنا؟",
      a: "نعم. كل شيء يعمل داخل متصفحك 100%. يبقى التوكن في ذاكرة الصفحة فقط (لا يُخزَّن في localStorage ولا يُرسل لأي خادم لنا) ويُستخدم فقط في اتصالات HTTPS المباشرة إلى discord.com/api/v10.",
    },
    {
      q: "ماذا يحدث عند تقييد الطلبات أو حدوث خطأ؟",
      a: "نقرأ ترويسات x-ratelimit-remaining و x-ratelimit-reset-after استباقيًا ونعيد المحاولة عند 429 حتى 5 مرات تلقائيًا. وفي حال خطأ 401 أو حظر Cloudflare غير JSON تتوقف العملية فورًا لحماية حسابك واتصالك.",
    },
    {
      q: "هل تنسخ الرسائل؟ وما الفرق في «تفريغ كامل»؟",
      a: "لا، سجل الرسائل لا يُنسخ أبدًا. وضع «تفريغ كامل» يفرغ الوجهة أولًا تمامًا: تُحذف كل قناة وفئة ورتبة وإيموجي وستيكر وويبهوك وقاعدة تلقائية ورابط دعوة وفعالية مجدولة وحظر، فيبقى سيرفر فارغًا — ثم تبدأ عملية النسخ. أما «الدمج الذكي» فلا يحذف أي شيء ويضيف فقط ما ينقص بالاسم.",
    },
    {
      q: "كيف أستعيد البوتات؟",
      a: "واجهة ديسكورد لا تسمح بتثبيت بوت دون موافقة بشرية على شاشة OAuth2، لذلك تقرأ الأداة كل بوت في السيرفر المصدر (التكاملات والأعضاء) وتبنيه كرابط دعوة بنفس الصلاحيات والنطاقات الأصلية. اضغط «افتح الدعوة» ووافق مرة واحدة فقط ليصل البوت إلى سيرفر الوجهة بنفس الصلاحيات، ثم تنشئ ديسكورد رتبته تلقائيًا. أما الويبهوكس فتُنسخ فعليًا إلى قنوات الوجهة المقابلة.",
    },
  ],

  footerSupport: "للدعم والمساعدة، انضم إلى سيرفرنا على ديسكورد.",
  footerJoin: "انضم إلى سيرفر الدعم",
  footerProject: "أداة نسخ سيرفرات مباشرة عبر Discord API v10",
  footerRights: "جميع الحقوق محفوظة",
  footerLinks: "صفحات",

  optBots: "البوتات وروابط الدعوة الدقيقة",
  optWebhooks: "الويبهوكس",
  optAutoMod: "قواعد الإشراف التلقائي",
  optBans: "قائمة الحظر",

  phaseIntegrations: "بوتات وويبهوكس",

  botsPanelTitle: "البوتات جاهزة كروابط دعوة",
  botsPanelHint:
    "واجهة ديسكورد لا تسمح بتثبيت بوت دون موافقتك، لذلك تُعاد بناء كل بوت موجود في السيرفر المصدر كرابط دعوة OAuth2 بنفس الصلاحيات والنطاقات الأصلية — بنقرة واحدة يعود إلى سيرفر الوجهة.",
  inviteBtn: "افتح الدعوة",
  copyInvites: "نسخ كل الروابط",
  invitesCopied: "تم نسخ جميع روابط الدعوة",
  noBots: "لا توجد بوتات في السيرفر المصدر",

  logIntegrationsStart: "قراءة البوتات والتكاملات والويبهوكس والإشراف التلقائي وقائمة الحظر...",
  logBotInvite: "تم تجهيز دعوة: {name} ({perms} صلاحية)",
  logNoBots: "لم يُعثر على بوتات أو تكاملات في السيرفر المصدر",
  logManagedSkip: "تم تخطي {count} رتبة بوت مُدارة — ستنشئها ديسكورد فور دعوة كل بوت",
  logWebhooksStart: "نسخ الويبهوكس من {count} قناة نصية...",
  logWebhookCreated: "تم نسخ الويبهوك: {name} ← #{channel}",
  logWebhooksKept: "تم الإبقاء على الويبهوك: {name} ← #{channel}",
  logWebhooksDone: "اكتمل الويبهوكس: {cloned} مُنسوخ، {failed} فشل",
  logAutoModStart: "نسخ {count} قاعدة إشراف تلقائي...",
  logAutoModDone: "اكتمل الإشراف التلقائي: {cloned}/{total} مُنسخ",
  logAutoModKept: "تم الإبقاء على القاعدة: {name}",
  logBansStart: "نسخ {count} حالة حظر...",
  logBansDone: "تم تطبيق الحظر: {cloned} أُضيف، {failed} فشل",
  logBanKept: "محظور مسبقًا: {user}",
  logSettingsDeep: "تم تطبيق إعدادات السيرفر كاملة: البانر والوصف واللغة وقنوات النظام والتحديثات العامة وAFK",
  logSummaryExtra: "إضافات: {webhooks} ويبهوك · {bans} حظر · {automod} قاعدة تلقائية · {bots} دعوة بوت",
  logLimitReached: "[!] تم الوصول للحد الأقصى لـ {type}: {count}. يتم تخطي الباقي.",
  logTierAdjust: "[i] قيود المستوى — تم تعديل {type} من {old} إلى {new} لمستوى البوست {level}",
  logPositionSync: "OK تم مزامنة ترتيب {count} {type} عبر {parents} مجموعة",
  logFuzzyMatch: "[i] عُثر على {type} مشابه: {name} (تم منع التكرار)",
  logCleanupAbort: "x توقف تفريغ الوجهة: {reason}. تم إلغاء النسخ للأمان.",
  logChannelPositions: "تم مزامنة ترتيب {count} قناة لمطابقة تخطيط المصدر",
  logVerifyStart: "تحقق -- إعادة قراءة الوجهة للتأكد من الدقة...",
  logVerifyResult: "تم التحقق: {roles} رتبة، {channels} قناة، {emojis} إيموجي، {stickers} ستيكر",
  logVerifyMismatch: "تنبيه: المتوقع {expected} {type} لكن الموجود {actual}. الفرق: {delta}",
  logSoundboardStart: "نسخ {count} صوت من لوحة الأصوات...",
  logSoundboardDone: "لوحة الأصوات: {cloned} منسوخ، {failed} فشل",
  logAutoSnapshot: "نسخة تلقائية: تم التقاط حالة الوجهة قبل المسح",
  logRollbackReady: "جاهزية الاستعادة: يمكنك العودة للحالة السابقة إذا أردت",
  logRollbackStart: "استعادة: جارٍ استرجاع هيكل السيرفر الأصلي...",

  rollbackBtn: "استعادة سريعة",
  rollbackTitle: "استعادة الحالة الأصلية؟",
  rollbackConfirm: "هذا سيمسح النسخة الحالية ويعيد السيرفر كما كان قبل بدء العمل بالضبط.",
  logSearchPlaceholder: "بحث في السجلات...",
  treeTitle: "شجرة الهيكل الحية",

  tipRoleLimit: "يسمح ديسكورد بـ 250 رتبة كحد أقصى. SIMAX X99 سيعطي الأولوية لأهم 250.",
  tipChannelLimit: "يسمح ديسكورد بـ 500 قناة كحد أقصى. سيتم تجاهل الزيادة.",
  tipTier0: "السيرفرات بدون بوست محدودة بـ 96kbps للصوت وأرشفة ثريدات بسيطة.",

  backTop: "العودة إلى الأعلى",
};

export const COPY: Record<Lang, Copy> = { en, ar };

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export interface Micro {
  capTitle: string;
  secOp: string;
  secCap: string;
  secScope: string;
  secAbout: string;
  secFaq: string;
  secSupport: string;
  stat3a: string;
  stat3b: string;
  scopeExtra: string;
  scopeNo1: string;
  scopeNo2: string;
  scopeNo3: string;
  scopeCaption: string;
  footNote: string;
  gen: string;
}

const MICRO: Record<Lang, Micro> = {
  en: {
    capTitle: "What makes it better",
    secOp: "02 / token engine",
    secCap: "01 / capabilities",
    secScope: "03 / scope",
    secAbout: "04 / about",
    secFaq: "05 / questions",
    secSupport: "06 / support",
    stat3a: "Direct Token → API v10 · 0 server storage",
    stat3b: "Architecture",
    scopeExtra: "Slowmode, NSFW, forum tags & overwrites",
    scopeNo1: "Messages & message history",
    scopeNo2: "Bans, webhooks & integrations",
    scopeNo3: "Members & invite links",
    scopeCaption: "replace or smart-merge · json snapshots",
    footNote: "Direct browser API v10 · no ads · zero token storage",
    gen: "Gen. 2 · API v10",
  },
  ar: {
    capTitle: "ما يميّز هذه الأداة",
    secOp: "02 / محرك التوكن",
    secCap: "01 / القدرات",
    secScope: "03 / النطاق",
    secAbout: "04 / حول",
    secFaq: "05 / الأسئلة",
    secSupport: "06 / الدعم",
    stat3a: "توكن مباشر ← API v10 · صفر تخزين خارجي",
    stat3b: "البنية الأمنية",
    scopeExtra: "الوضع البطيء وNSFW ووسوم المنتدى والصلاحيات",
    scopeNo1: "الرسائل وسجل المحادثات",
    scopeNo2: "الحظر وويبهوكس والتكاملات",
    scopeNo3: "الأعضاء وروابط الدعوة",
    scopeCaption: "استبدال أو دمج ذكي · نسخ احتياطي JSON",
    footNote: "اتصال مباشر بواجهة API v10 · بلا إعلانات · بلا تخزين للتوكن",
    gen: "الجيل الثاني · API v10",
  },
};

export function micro(t: Copy): Micro {
  const lang = (Object.keys(COPY) as Lang[]).find((k) => COPY[k] === t) ?? "en";
  return MICRO[lang];
}
