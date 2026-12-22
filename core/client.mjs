import { VOLUME_MAX } from "./player-tuning.mjs";
import { UsagePulse } from "./usage.mjs";
import { FirstRun } from "./onboarding.mjs";
import {
  CINEMETA,
  DEFAULT_SETTINGS,
  keyFor,
  normalizeAddon,
  validateManifest,
  accepts,
  resourceUrl,
  catalogExtras,
  mergeAddons,
  retireLineless,
  safeSettings,
  webUrl,
} from "./protocol.mjs";
import {
  BUILT_REFUSED,
  STREMBOXD_SITE,
  builtByRiwaq,
  onStremboxd,
  retireBuiltLinks,
  stremboxdAddress,
  stremboxdRequest,
} from "./stremboxd.mjs";
import { analyzeStreams, sizeLabel } from "./stream-engine.mjs";
import {
  applyStreamPrefs,
  removeFilter,
  restoreFilter,
} from "./stream-prefs.mjs";
import { discoverCinemetaUrl, discoverPlan, discoverRow } from "./discover.mjs";
import {
  forgetSeries,
  preferRemembered,
  rememberSeries,
  sourceIdentity,
} from "./series-memory.mjs";
import { cleanBadgeRules, importBadgePack, ruleBadges } from "./badges.mjs";
import {
  LOOK_SUPERSEDED,
  chooseFrStyle,
  frStyleUrl,
  isFrRule,
} from "./badge-look.mjs";
import { ServicesHub } from "./services-hub.mjs";
import { AiSearch } from "./ai-hub.mjs";
import { SpotifyHub } from "./spotify.mjs";
import {
  deezerUrl,
  fromDeezer,
  fromItunes,
  deezerAlbumUrl,
  fromSpotify,
  fromSpotifyAlbum,
  itunesAlbumUrl,
  itunesUrl,
  officialMusicQuery,
  parseOfficialMusic,
  pickOfficialTrack,
  pickThemeSong,
  themeNames,
  themeQueries,
} from "./theme-song.mjs";
import { editTaste } from "./taste.mjs";
import { onlineSegments } from "./skip-online.mjs";
import { parseReleaseDates } from "./countdown.mjs";
import {
  fillOverviews,
  needsEnglish,
  parseSeason,
  seasonRequest,
} from "./season-details.mjs";
import {
  fanartRequest,
  mergeArtwork,
  metaArtwork,
  parseFanart,
  parseTmdbImages,
  tmdbImagesRequest,
} from "./artwork.mjs";
import {
  logoFindRequest,
  logoImagesRequest,
  parseLogoFind,
  pickLogos,
} from "./logos.mjs";
import { isAdultAddon, withoutAdult } from "./adult.mjs";
import { DataHub } from "./data-hub.mjs";
import { Credits } from "./credits.mjs";
import { Integrations } from "./integrations.mjs";
import { AccountHub } from "./account.mjs";
import { LiveHub } from "./live-hub.mjs";
import { Profiles } from "./profiles.mjs";
import { Notifier } from "./notify.mjs";
import { Announcements } from "./announcements.mjs";
import { Updates } from "./updates.mjs";
import { cleanMedia, editQueue, isCompleted } from "./library.mjs";
import {
  availableCatalogs,
  editCollections,
  fromNuvio,
  applyTemplate,
  importCollections,
  mergeCollections,
  resolveCatalog,
} from "./collections.mjs";
import { presetCollection } from "./collection-presets.mjs";
import { ART_GRACE_MS, artId, referencedArt } from "./collection-art.mjs";
import { nuvioProfile } from "./nuvio.mjs";
import {
  FEED_PREFIX,
  chartRequest,
  cinemetaUrl,
  feedPlan,
  feedRow,
} from "./feed.mjs";
import {
  sourceLabel,
  tmdbGenreNames,
  tmdbItems,
  tmdbRequest,
  traktMetas,
  traktRequest,
} from "./collection-sources.mjs";
import {
  addonSignature,
  gatherSources,
  pruneRuns,
  reusableRun,
} from "./source-wait.mjs";
import { followedSeries, upNextList, calendarEntries } from "./episodes.mjs";
import { cleanResumeSource } from "./resume.mjs";
import { fields } from "./undo.mjs";
import { HOTKEY_ACTIONS, publicHotkeys, validBinding } from "./hotkeys.mjs";
import {
  collectBackup,
  encryptBackup,
  decryptBackup,
  restoreState,
  summarizeBackup,
} from "./backup.mjs";

/** A readable name for an addon subtitle; never the URL. */
function subtitleLabel(s) {
  for (const value of [s.label, s.name, s.title, s.id]) {
    const text = typeof value === "string" ? value.trim() : "";
    if (text && !/^https?:/i.test(text) && !/^\d+$/.test(text))
      return text.replace(/[_]+/g, " ").slice(0, 120);
  }
  return "";
}
function subtitleFormat(url) {
  const ext = String(url)
    .split(/[?#]/)[0]
    .match(/\.(srt|vtt|ass|ssa|sub)$/i);
  return ext ? ext[1].toUpperCase() : "";
}
/**
 * Sets a key on a map that must not grow for the whole session: re-setting
 * moves it to the newest end, and the oldest entries beyond `limit` go.
 */
/** The viewer's answers for older-file collections: "match" or "copy". */
function legacyChoices(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [id, choice] of Object.entries(input).slice(0, 200))
    if (typeof id === "string" && (choice === "match" || choice === "copy"))
      out[id] = choice;
  return out;
}
/**
 * A Nuvio import whose profile parts were not written (refused, or the
 * write failed and was rolled back) after some addons were installed: the
 * viewer is told exactly what stayed (third review, N2).
 */
function nuvioPartial(error, addons) {
  if (!addons) return error;
  const kept = `لم يُحفظ ما اخترته من نوفيو لهذا الملف الشخصي وبقي كما كان، أما الإضافات المثبّتة (${addons}) فمحفوظة`;
  const out = new Error(
    [String(error?.message || error || ""), kept].filter(Boolean).join(" · "),
  );
  out.cause = error;
  out.installedAddons = addons;
  return out;
}
function boundedSet(map, key, value, limit) {
  map.delete(key);
  map.set(key, value);
  while (map.size > limit) map.delete(map.keys().next().value);
}
/** What makes two offers the same source, across addons. */
// A position alone reaches the encrypted file at most this often (see
// persistProgress); anything else is written at once.
export const PROGRESS_SAVE_MS = 20000;
// How long account sync and a backup wait for a commit still being written
// before they give up for now (Client.atRest).
const AT_REST_WAIT = 15000;
export const STILL_SAVING =
  "تغيير على هذا الجهاز ما زال يُحفظ؛ أعد المحاولة بعد لحظات";
// The parts of the state each profile owns (core/profiles.mjs apply).
const PROFILE_KEYS = new Set([
  "favorites",
  "progress",
  "queue",
  "connectedLists",
  "collections",
  "settings",
]);
/** Said when work for one profile finishes after another became active. */
export const PROFILE_CHANGED =
  "تغيّر الملف الشخصي قبل اكتمال هذا التغيير؛ لم يُحفظ شيء";
/** Said when a newer choice of the same setting arrived first (R3). */
export const SUPERSEDED = LOOK_SUPERSEDED;
const streamIdentity = (stream) =>
  JSON.stringify([
    stream.url,
    stream.infoHash,
    stream.fileIdx,
    stream.externalUrl,
    stream.ytId,
    stream.behaviorHints?.proxyHeaders,
  ]);
/**
 * The `error` word of an OAuth-style JSON error body ("authorization_pending",
 * "invalid_client"…), or "". Only that word is kept, never the body.
 */
export function errorCode(text) {
  try {
    const code = JSON.parse(String(text).slice(0, 65536))?.error;
    return typeof code === "string" && /^[a-z_]{1,64}$/.test(code) ? code : "";
  } catch {
    return "";
  }
}
export async function fetchJson(url, init = {}) {
  const { timeout = 16000, ...rest } = init;
  try {
    const response = await fetch(url, {
      ...rest,
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) {
      const code = errorCode(await response.text().catch(() => ""));
      throw Object.assign(new Error(`HTTP ${response.status}`), {
        status: response.status,
        code,
      });
    }
    const text = await response.text();
    if (text.length > 20_000_000) throw new Error("Response too large");
    // A 204 or an empty body (Trakt's deletes) is a success with nothing in it.
    if (!text.trim()) return null;
    return JSON.parse(text);
  } catch (error) {
    // URLs may contain addon credentials. Never include them in errors or logs.
    if (error.message?.startsWith("HTTP "))
      throw Object.assign(new Error(error.message), {
        status: error.status,
        code: error.code || "",
      });
    throw new Error("تعذّر الاتصال بالمصدر. تحقق من الإنترنت ثم أعد المحاولة.");
  }
}
/** Playlists and XMLTV guides are text, and large: fetched separately from JSON. */
export async function fetchText(url, init = {}) {
  const { timeout = 45000, ...rest } = init;
  try {
    const response = await fetch(url, {
      ...rest,
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > 120_000_000) throw new Error("Response too large");
    return text;
  } catch (error) {
    throw new Error(
      error.message?.startsWith("HTTP ")
        ? error.message
        : "تعذّر تحميل الملف من المصدر. تحقق من الرابط والاتصال.",
    );
  }
}
export async function stremioCall(method, payload) {
  const response = await fetchJson(`https://api.strem.io/api/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (response.error || response.result === undefined)
    throw new Error("تعذّر إكمال الطلب من ستريميو. جرّب تسجيل الدخول مجدداً.");
  return response.result;
}
export class Client {
  constructor({
    load,
    save,
    request = fetchJson,
    requestText = fetchText,
    api = stremioCall,
    spotifyRequest,
    spotifyRedirect,
    accountServer,
    accountRequest,
    announcementRequest,
    announcementPlatform = "desktop",
    version = "",
  }) {
    this.version = version;
    this.saveData = save;
    this.request = async (url, init) =>
      request(url, onStremboxd(url) ? stremboxdRequest(url, init) : init);
    this.requestText = requestText;
    this.api = api;
    // Stremio sign-in/sign-out and import generations (seventh pass, W3).
    this.stremioAuthEpoch = 0;
    this.stremioSyncs = 0;
    const loaded = load();
    // Issue #170: Stremboxd addresses Riwaq built from a Letterboxd user name
    // are retired before anything can request one (core/stremboxd.mjs). In
    // memory only; the next save writes it, and a load before then retires
    // them again.
    this.state = retireBuiltLinks({
      addons: [],
      favorites: [],
      progress: {},
      settings: { ...DEFAULT_SETTINGS },
      auth: null,
      lastSync: null,
      ...loaded,
    });
    this.onboarding = new FirstRun(this, loaded);
    this.state.settings = retireLineless({
      ...DEFAULT_SETTINGS,
      ...this.state.settings,
    });
    this.streams = new Map();
    this.subtitles = new Map();
    this.subtitleInfo = new Map();
    // Issue #157 (Codex's final acceptance): which configured addon supplied
    // each subtitle key, by its address; saving one asks again whether that
    // addon is still installed and enabled (subtitleOrigin).
    this.subtitleOrigins = new Map();
    this.subtitleLists = new Map();
    this.metas = new Map();
    this.cache = new Map();
    this.dataHub = new DataHub(this);
    this.services = new ServicesHub(this);
    this.ai = new AiSearch(this);
    this.credits = new Credits(this);
    this.integrations = new Integrations(this);
    // Spotify Connect, with the viewer's own Client ID (core/spotify.mjs).
    this.spotify = new SpotifyHub({
      bag: () => ((this.state.integrations ||= {}).spotify ||= {}),
      save: () => this.persist(),
      ...(spotifyRequest ? { request: spotifyRequest } : {}),
      ...(spotifyRedirect ? { redirect: spotifyRedirect } : {}),
    });
    this.live = new LiveHub(this);
    // Optional Riwaq accounts (core/account.mjs); idle until one signs in.
    this.account = new AccountHub(this, {
      ...(accountServer !== undefined ? { server: accountServer } : {}),
      ...(accountRequest ? { request: accountRequest } : {}),
    });
    this.profiles = new Profiles(this);
    // Deleted stream filters waiting for Undo, by profile (streamFilterEdit).
    this.filterUndo = new Map();
    // Pictures picked from this computer, not yet in a folder (canReadArt).
    this.artPicks = new Map();
    this.notifier = new Notifier(this);
    this.announcements = new Announcements(this, {
      platform: announcementPlatform,
      ...(announcementRequest ? { request: announcementRequest } : {}),
    });
    this.usage = new UsagePulse(this, {
      platform: announcementPlatform,
      ...(accountServer !== undefined ? { server: accountServer } : {}),
    });
    this.updates = new Updates(this);
    // The active profile owns favorites, progress, lists and settings, so the
    // client state has to point at its bucket before anything reads them.
    this.profiles.ensure();
  }
  /**
   * Writes the whole state. The desktop's store writes synchronously and
   * throws on failure; the web's (web/store.js over core/durable.mjs)
   * answers with a promise that settles when the browser has committed the
   * write, and takes `undo` to roll a commit back when it did not (PR #155
   * third review, N1). Returns that promise, or nothing.
   */
  persist(undo) {
    clearTimeout(this.progressTimer);
    this.progressTimer = null;
    this.progressSaved = Date.now();
    this.profiles.capture();
    this.writes = (this.writes || 0) + 1;
    const written = this.saveData(this.state, undo);
    const later = !!written && typeof written.then === "function";
    if (later) {
      this.lastWrite = written;
      // A commit whose write is still out (fifth pass, Q7): until it
      // settles, the live state holds a change that may yet be undone, so
      // account sync and a backup wait for it (atRest).
      if (typeof undo === "function") {
        const out = (this.commitsOut ||= new Set());
        out.add(written);
        const done = () => out.delete(written);
        written.then(done, done);
      }
    }
    this.account?.touch();
    return later ? written : undefined;
  }
  /**
   * Runs `step`, which must not wait, at a moment when no commit's write is
   * still out (fifth pass, Q7), and answers what it returns. The live state
   * then holds only what is durable, or kept on purpose (a plain save, such
   * as a position or a token a provider already rotated, is never undone):
   * whatever `step` reads from it can leave the device. The check and
   * `step` run in the same turn, so no commit can start between them. A
   * commit's write settles on its own (the desktop's at once, the
   * browser's when IndexedDB answers), so this never waits for anything
   * that waits for it; one that is still out after `wait` ms makes this
   * throw instead of reading it.
   */
  async atRest(step, { wait = AT_REST_WAIT } = {}) {
    let expired = false;
    let timer;
    const late = new Promise((resolve) => {
      // Not unref'd: it lives only while a commit is out, and is cleared.
      timer = setTimeout(() => {
        expired = true;
        resolve();
      }, wait);
    });
    try {
      for (;;) {
        if (!this.commitsOut?.size) return step();
        if (expired) throw new Error(STILL_SAVING);
        await Promise.race([Promise.allSettled([...this.commitsOut]), late]);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  /**
   * Settles when the last write asked for is durable, and rejects when it
   * was not (only the web's store writes later than it is asked).
   */
  durable() {
    return this.lastWrite || Promise.resolve();
  }
  /**
   * Seventh pass, W2: an opt-in still being written opens no network. A
   * store that answers later (the web's) holds a new choice in memory
   * before it is durable, and a refused write turns it off again; a timer
   * or a queue reading the flag meanwhile would send under a choice that
   * was never kept. `holdOptIn(key, written)` marks the consent `key`
   * (`usage`, `trakt:trackHistory`, …) until that write settles; every
   * send that needs it asks `optInPending(key)`. Turning a choice off
   * needs no hold: the flag is off in memory at once, so nothing new goes.
   */
  holdOptIn(key, written) {
    if (!written || typeof written.then !== "function") return;
    const out = (this.optInsOut ||= new Map());
    const held = out.get(key) || new Set();
    out.set(key, held);
    held.add(written);
    const done = () => {
      held.delete(written);
      if (!held.size && out.get(key) === held) out.delete(key);
    };
    written.then(done, done);
  }
  optInPending(key) {
    return !!this.optInsOut?.has(key);
  }
  /**
   * A viewing records its position every 5 s. Writing the whole encrypted
   * state each time (megabytes for a large library) stalls main, and with
   * it the player controls, so a position alone is written at most every
   * PROGRESS_SAVE_MS; any other change, the end of a viewing and quitting
   * write it at once (persist).
   */
  persistProgress() {
    const since = Date.now() - (this.progressSaved || 0);
    if (since >= PROGRESS_SAVE_MS) return this.persist();
    if (this.progressTimer) return;
    this.progressTimer = setTimeout(() => {
      this.progressTimer = null;
      this.persist();
    }, PROGRESS_SAVE_MS - since);
    this.progressTimer.unref?.();
  }
  /** Writes a position still waiting (a viewing ended, the app closes). */
  flushProgress() {
    if (this.progressTimer) this.persist();
  }
  async init() {
    if (!this.state.addons.length) {
      try {
        await this.install(CINEMETA);
      } catch {
        // Kept beside anything installed while Cinemeta was being asked
        // (a slow network): replacing the list once dropped those addons.
        this.state.addons = mergeAddons(this.state.addons, [
          {
            transportUrl: CINEMETA,
            enabled: true,
            manifest: {
              id: "com.linvo.cinemeta",
              name: "Cinemeta",
              version: "3.0.0",
              resources: ["catalog", "meta"],
              types: ["movie", "series"],
              idPrefixes: ["tt"],
              catalogs: ["movie", "series"].flatMap((type) =>
                ["top", "year"].map((id) => ({
                  type,
                  id,
                  name: id === "top" ? "الأكثر شعبية" : "إصدارات حديثة",
                  extra: [{ name: "search" }, { name: "skip" }],
                })),
              ),
            },
          },
        ]);
        this.persist();
      }
    }
    return this.publicState();
  }
  publicState() {
    const { settings, favorites, progress, lastSync, auth } = this.state;
    return {
      settings,
      favorites,
      progress,
      queue: this.state.queue || [],
      collections: this.state.collections || [],
      // Plugin repository addresses stay in main, like addon URLs.
      nuvioPlugins: (this.state.nuvioPlugins || []).map((p) => ({
        key: keyFor(p.url),
        name: p.name,
        host: new URL(p.url).host,
        scrapers: p.scrapers,
      })),
      lastSync,
      providers: this.dataHub.publicState(),
      services: this.services.publicState(),
      aiSearch: this.ai.publicState(),
      integrations: this.integrations.publicState(),
      spotify: this.spotify.publicState(),
      account: this.account.publicState(),
      live: this.live.publicState(),
      profiles: this.profiles.publicState(),
      notify: this.notifier.publicState(),
      announcements: this.announcements.publicState(),
      onboarding: this.onboarding.publicState(),
      hotkeys: publicHotkeys(this.state.hotkeys),
      update: this.updates.publicState(this.version),
      connectedLists: this.state.connectedLists || [],
      user: auth ? { email: auth.email, name: auth.name } : null,
      addons: this.state.addons.map((a) => ({
        key: keyFor(a.transportUrl),
        id: String(a.manifest.id || "").slice(0, 200),
        enabled: a.enabled !== false,
        name: a.manifest.name,
        version: a.manifest.version,
        description: a.manifest.description,
        logo: a.manifest.logo,
        host: new URL(a.transportUrl).host,
        resources: (a.manifest.resources || []).map((r) =>
          typeof r === "string" ? r : r.name,
        ),
        catalogs: a.manifest.catalogs?.length || 0,
        configurable: !!a.manifest.behaviorHints?.configurable,
      })),
    };
  }
  /** Hotkeys belong to the installation rather than to one profile. */
  setHotkey({ id, binding }) {
    if (!HOTKEY_ACTIONS.some((action) => action.id === id))
      throw new Error("إجراء غير معروف");
    if (
      binding !== null &&
      binding !== "" &&
      binding !== undefined &&
      !validBinding(binding)
    )
      throw new Error(
        "اختصار غير صالح. استخدم مفتاحاً واحداً مع Ctrl أو Shift أو Alt.",
      );
    this.commit(["hotkeys"], () => {
      const store = (this.state.hotkeys ||= {});
      if (binding === null || binding === "" || binding === undefined)
        delete store[id];
      else store[id] = binding;
    });
    return this.publicState();
  }
  resetHotkeys() {
    this.commit(["hotkeys"], () => {
      this.state.hotkeys = {};
    });
    return this.publicState();
  }
  enabled() {
    return this.state.addons.filter(
      (a) =>
        a.enabled !== false && !a.manifest.behaviorHints?.configurationRequired,
    );
  }
  addon(key) {
    const addon = this.state.addons.find((a) => keyFor(a.transportUrl) === key);
    if (!addon) throw new Error("الإضافة غير موجودة");
    return addon;
  }
  /**
   * Installs an addon from its manifest. Answered once the list is durable
   * (on the web, once the browser committed it; third review, N2), so an
   * addon counted as installed is one that stays. `enabled: false` keeps a
   * new addon switched off, in the same write.
   */
  async install(input, { enabled } = {}) {
    const normalized = normalizeAddon(input);
    const stremboxd = onStremboxd(normalized);
    const transportUrl = stremboxd ? stremboxdAddress(normalized) : normalized;
    const ticket = stremboxd ? this.claim() : null;
    if (ticket) this.holds(ticket, "addons");
    // Only stremboxd.com issues Stremboxd addresses (issue #170).
    if (builtByRiwaq(transportUrl)) throw new Error(BUILT_REFUSED);
    const manifest = validateManifest(await this.request(transportUrl));
    if (manifest.behaviorHints?.configurationRequired)
      throw new Error(
        "أكمل إعداد الإضافة في موقعها أولاً ثم الصق رابط التثبيت المهيأ",
      );
    await this.commitAsync(
      stremboxd ? ["addons", "stremboxdRelink"] : ["addons"],
      () => {
        if (ticket) this.holds(ticket, "addons");
        const known = this.state.addons.some(
          (a) => a.transportUrl === transportUrl,
        );
        this.state.addons = mergeAddons(this.state.addons, [
          { transportUrl, manifest },
        ]);
        if (!known && enabled === false) {
          const added = this.state.addons.find(
            (a) => a.transportUrl === transportUrl,
          );
          if (added) added.enabled = false;
        }
        if (stremboxd && this.state.stremboxdRelink)
          this.state.stremboxdRelink = false;
      },
    );
    this.cache.clear();
    return this.publicState();
  }
  updateAddon({ key, action }) {
    this.addon(key);
    this.commit(["addons"], () => {
      const addon = this.addon(key);
      const index = this.state.addons.indexOf(addon);
      if (action === "toggle") addon.enabled = addon.enabled === false;
      else if (action === "remove") this.state.addons.splice(index, 1);
      else if (action === "up" && index > 0)
        [this.state.addons[index - 1], this.state.addons[index]] = [
          addon,
          this.state.addons[index - 1],
        ];
      else if (action === "down" && index < this.state.addons.length - 1)
        [this.state.addons[index + 1], this.state.addons[index]] = [
          addon,
          this.state.addons[index + 1],
        ];
    });
    this.cache.clear();
    return this.publicState();
  }
  /**
   * Removes several addons at once (the Addons page's "remove the ones that
   * stopped"), by their opaque keys. Behind the addons room lock.
   */
  removeAddons({ keys } = {}) {
    this.profiles.gate("addons");
    const drop = new Set(Array.isArray(keys) ? keys.map(String) : []);
    if (!drop.size) return this.publicState();
    // Stored addons carry no key: they are named by keyFor(transportUrl),
    // as publicState and addonsHealth give them to the interface.
    this.commit(["addons"], () => {
      this.state.addons = this.state.addons.filter(
        (a) => !drop.has(keyFor(a.transportUrl)),
      );
    });
    this.cache.clear();
    return this.publicState();
  }
  async authenticate(authKey) {
    if (
      typeof authKey !== "string" ||
      authKey.length < 8 ||
      authKey.length > 4096
    )
      throw new Error("بيانات تسجيل الدخول غير صالحة");
    // Seventh pass, W3: a sign-in, a sign-out or a newer import that
    // happened while this one waited for Stremio wins; this one writes
    // nothing (a sign-out during the request never comes back signed in).
    const signIn = ++this.stremioAuthEpoch;
    const user = await this.api("getUser", { authKey });
    if (signIn !== this.stremioAuthEpoch)
      throw new Error(
        "تغيّر تسجيل الدخول إلى ستريميو أثناء العملية؛ لم يتغير شيء",
      );
    // A commit (sixth pass, V2): refused, the previous sign-in stays.
    await this.transact(() => {
      const seal = fields(this.state, ["auth"]);
      this.state.auth = {
        authKey,
        email: user.email || "",
        name: user.fullname || "",
      };
      return seal();
    });
    return this.publicState();
  }
  /**
   * Imports the Stremio account's addons and library. Seventh pass, W3:
   * what this import may write is decided by what held when it was asked,
   * captured before its first request: the profile activation (library
   * and positions go only to that one, never to a later activation of the
   * same profile, A → B → A), the Stremio sign-in (a sign-out, a different
   * account or a newer import makes this one write nothing) and this run.
   * Addons are shared by every profile and are still imported when only
   * the activation ended; the library is then neither asked for nor
   * written, and the answer says so (`libraryWarning`, `profileChanged`).
   */
  async sync() {
    const authKey = this.state.auth?.authKey;
    if (!authKey) throw new Error("سجّل الدخول إلى ستريميو أولاً");
    const ticket = this.profiles.ticket();
    const signIn = this.stremioAuthEpoch;
    const run = ++this.stremioSyncs;
    const stale = () => {
      if (
        signIn !== this.stremioAuthEpoch ||
        run !== this.stremioSyncs ||
        this.state.auth?.authKey !== authKey
      )
        throw new Error(
          "تغيّر تسجيل الدخول إلى ستريميو أو بدأت مزامنة أحدث؛ لم تكتب هذه المزامنة شيئًا",
        );
    };
    const result = await this.api("addonCollectionGet", {
      authKey,
      type: "user",
      update: false,
    });
    stale();
    if (!Array.isArray(result?.addons))
      throw new Error("استجابة الإضافات غير صالحة. لم تتغير إضافاتك.");
    const compatible = [],
      skipped = [];
    for (const addon of result.addons) {
      try {
        if (
          !/^(https?:|stremio:)/i.test(addon.transportUrl) ||
          !/\/manifest\.json(?:\?|$)/i.test(addon.transportUrl)
        )
          throw new Error("unsupported");
        const transportUrl = normalizeAddon(addon.transportUrl);
        // A Stremboxd address Riwaq built is never taken back (issue #170).
        if (builtByRiwaq(transportUrl)) throw new Error("retired");
        compatible.push({
          transportUrl,
          manifest: validateManifest(addon.manifest),
        });
      } catch {
        skipped.push(addon.manifest?.name || "إضافة غير مدعومة");
      }
    }
    // Gathered first and written as one commit at the end (sixth pass,
    // V2): nothing of the import sits in the state across the requests
    // below, and a refused write leaves addons, library and positions as
    // they were.
    const favorites = [];
    const progress = new Map();
    let libraryWarning = false;
    // An activation that ended stops the library's requests too: no new
    // work starts for a profile that is no longer the one that asked.
    const ended = () => !this.profiles.holds(ticket);
    try {
      if (ended()) throw new Error("activation ended");
      const ids = await this.api("datastoreMeta", {
        authKey,
        collection: "libraryItem",
      });
      stale();
      if (!Array.isArray(ids)) throw new Error("invalid library");
      for (let offset = 0; offset < ids.length; offset += 100) {
        if (ended()) throw new Error("activation ended");
        const items = await this.api("datastoreGet", {
          authKey,
          collection: "libraryItem",
          ids: ids.slice(offset, offset + 100).map(([id]) => id),
          all: false,
        });
        stale();
        if (!Array.isArray(items)) throw new Error("invalid library");
        for (const item of items) {
          if (item.removed && !item.temp) continue;
          const meta = {
            id: item._id,
            type: item.type,
            name: item.name,
            poster: item.poster,
            background: item.background,
          };
          if (
            !item.temp &&
            !item.removed &&
            !favorites.some((m) => m.id === meta.id && m.type === meta.type)
          )
            favorites.push(meta);
          const videoId = item.state?.video_id || item._id;
          const key = `${item.type}:${videoId}`;
          const updated = Date.parse(item._mtime) || 0;
          if (
            item.state?.timeOffset > 0 &&
            !(progress.get(key)?.updated >= updated)
          )
            progress.set(key, {
              meta,
              videoId,
              position: item.state.timeOffset / 1000,
              duration: (item.state.duration || 0) / 1000,
              updated,
            });
        }
      }
    } catch {
      // A changed sign-in or a newer import writes nothing at all.
      stale();
      libraryWarning = true;
    }
    // Library items belong to the profile that asked; after a switch or a
    // re-lock they are not written anywhere (the viewer can sync again).
    const library = this.profiles.holds(ticket);
    if (!library) libraryWarning = true;
    stale();
    await this.transact(() => {
      const owner = this.profiles.store.active;
      const seal = fields(this.state, ["addons", "lastSync"]);
      this.state.addons = mergeAddons(this.state.addons, compatible);
      this.state.lastSync = Date.now();
      const added = [];
      const replaced = [];
      if (library) {
        for (const meta of favorites)
          if (
            !this.state.favorites.some(
              (m) => m.id === meta.id && m.type === meta.type,
            )
          ) {
            this.state.favorites.push(meta);
            added.push(meta);
          }
        for (const [key, record] of progress) {
          const had = Object.hasOwn(this.state.progress, key);
          const was = this.state.progress[key];
          if (was && !(was.updated < record.updated)) continue;
          this.state.progress[key] = record;
          replaced.push([key, had, was, JSON.stringify(record)]);
        }
      }
      this.cache.clear();
      const undoShared = seal();
      return () => {
        undoShared();
        const list = this.ownerPart(owner, "favorites");
        if (Array.isArray(list))
          for (const meta of added) {
            const text = JSON.stringify(meta);
            const at = list.findIndex((m) => JSON.stringify(m) === text);
            if (at >= 0) list.splice(at, 1);
          }
        const records = this.ownerPart(owner, "progress");
        if (records)
          for (const [key, had, was, text] of replaced) {
            if (JSON.stringify(records[key]) !== text) continue;
            if (had) records[key] = was;
            else delete records[key];
          }
        this.cache.clear();
      };
    });
    return {
      state: this.publicState(),
      imported: compatible.length,
      skipped,
      libraryWarning,
      ...(library ? {} : { profileChanged: true }),
    };
  }
  logout() {
    // An import or sign-in still waiting for Stremio writes nothing now.
    this.stremioAuthEpoch++;
    // A commit (sixth pass, V2): refused, the sign-in stays.
    this.transact(() => {
      const seal = fields(this.state, ["auth"]);
      this.state.auth = null;
      return seal();
    });
    return this.publicState();
  }
  /**
   * Work the interface started for one profile and finishes later (an
   * Undo, a download, a delayed save) names that profile; main refuses it
   * once another profile is active, so it can never land in the wrong one
   * (PR #155 review, F2). The check sits here, where the state is
   * written, not only in React.
   *
   * A profile ID alone is not enough (second review, F2): A → B → A, or a
   * re-lock and unlock, makes A active again, and a late write from A's
   * earlier activation must still be refused. `profileSession` (the
   * interface's copy of `profiles.session`) names the activation; where
   * it is given it must match exactly. Returns a ticket for work that
   * awaits before it writes, checked again with `holds`.
   */
  claim(input) {
    const named = input && typeof input === "object" ? input : {};
    if (named.profileSession !== undefined) {
      if (String(named.profileSession ?? "") !== this.profiles.session())
        throw new Error(PROFILE_CHANGED);
    } else if (
      named.profileId !== undefined &&
      String(named.profileId ?? "") !== this.profiles.store.active
    )
      throw new Error(PROFILE_CHANGED);
    return this.profiles.ticket();
  }
  /**
   * Refuses unless `ticket`'s activation is still the active one and, for
   * a locked `room`, its PIN is still entered: called after every await,
   * right before the write.
   */
  holds(ticket, room) {
    if (!this.profiles.holds(ticket)) throw new Error(PROFILE_CHANGED);
    if (room) this.profiles.gate(room);
  }
  /**
   * The strict claim the interface's calls go through (third review, N12):
   * the activation must be named. A profile ID alone cannot tell A from A
   * after A → B → A, and a missing one would silently become whichever
   * activation is current when the call lands, so both are refused.
   */
  claimSession(input) {
    const session = input?.profileSession;
    if (typeof session !== "string" || !session)
      throw new Error(PROFILE_CHANGED);
    return this.claim({ profileSession: session });
  }
  sameProfile(profileId, profileSession) {
    if (profileId === undefined && profileSession === undefined) return;
    this.claim({ profileId, profileSession });
  }
  /**
   * Changes the active profile's state and writes it as one step (PR #155
   * second review, R10): when the write fails, the parts named in `keys`
   * go back to what they were before, in memory and in the profile's
   * bucket, and the error is thrown on. A later, unrelated save can then
   * never write a change the viewer was told had failed.
   */
  commit(keys, change) {
    return this.commitWith(keys, change).out;
  }
  /**
   * The same, for work that must know the write is durable before it goes
   * on (an addon counted as installed, a Nuvio import's report): on the
   * web, waits for the browser's commit and throws, already rolled back,
   * when it failed (third review, N1/N2).
   */
  async commitAsync(keys, change) {
    const { out, written } = this.commitWith(keys, change);
    if (written) await written;
    return out;
  }
  commitWith(keys, change) {
    // The profile whose bucket the change lands in: an undo that arrives
    // after a switch puts that profile's parts back in its own bucket,
    // never in the profile now active.
    const owner = this.profiles.store.active;
    const before = keys.map((key) => [
      key,
      this.state[key] === undefined
        ? undefined
        : structuredClone(this.state[key]),
    ]);
    const undo = () => this.restoreKeys(owner, before);
    let out;
    try {
      out = change();
    } catch (error) {
      undo();
      throw error;
    }
    let written;
    try {
      written = this.persist(undo);
    } catch (error) {
      undo();
      throw error;
    }
    return { out, written };
  }
  /**
   * A reversible change that brings its own undo (PR #155 sixth pass, V2),
   * for changes a whole-key commit would undo too broadly: a plain save
   * may touch the same key meanwhile (a token rotated in the same
   * integration, a source's refresh time), and that must never be rolled
   * back. `change` changes the state and returns the undo of exactly what
   * it changed (core/undo.mjs). The write is a commit: refused, the undo
   * runs before any later snapshot (at once on the desktop, when the
   * browser answers on the web), and until it settles account sync and
   * backups wait (atRest). Returns the write: a promise on the web, which
   * rejects already undone, or nothing.
   */
  transact(change) {
    const undo = change();
    if (typeof undo !== "function")
      throw new TypeError("a change returns its undo");
    try {
      return this.persist(undo);
    } catch (error) {
      undo();
      throw error;
    }
  }
  /**
   * The part of the state `key` names for profile `owner`: the live one
   * while it is active, its bucket otherwise (an undo that runs after a
   * switch writes into the profile the change was made in).
   */
  ownerPart(owner, key) {
    const store = this.profiles.store;
    if (store.active === owner) return this.state[key];
    return store.data[owner]?.[key];
  }
  /** Puts `before`'s keys back for `owner` (Client.commit's undo). */
  restoreKeys(owner, before) {
    const store = this.profiles.store;
    const live = store.active === owner;
    // Live references written back first, so apply() below changes only
    // what is put back here.
    if (live) this.profiles.capture();
    const bucket = store.data[owner];
    for (const [key, value] of before) {
      if (PROFILE_KEYS.has(key)) {
        if (bucket) {
          if (value === undefined) delete bucket[key];
          else bucket[key] = value;
        }
        if (live) this.state[key] = value;
        continue;
      }
      if (value === undefined) delete this.state[key];
      else this.state[key] = value;
    }
    // The live references follow the bucket again (apply fills defaults).
    if (live && bucket) this.profiles.apply();
  }
  settings(input, playback) {
    if (
      input &&
      typeof input === "object" &&
      ("profileId" in input || "profileSession" in input)
    ) {
      const { profileId, profileSession, ...rest } = input;
      this.claim({
        profileId: "profileId" in input ? String(profileId ?? "") : undefined,
        profileSession,
      });
      input = rest;
    }
    // A badge look chosen here (Riwaq's, Liquid Glass, Off) is newer than
    // any FR style still downloading, which then may not land (R3).
    if (input && ("badgeLook" in input || "badgesOn" in input))
      this.badgeChoice = (this.badgeChoice || 0) + 1;
    // Remembered source filters are saved a moment after each change; one
    // that arrives after Remember was turned off is stale and is dropped.
    if (
      input &&
      "sourceFacets" in input &&
      !("sourceFacetsRemember" in input) &&
      !this.state.settings.sourceFacetsRemember
    ) {
      const { sourceFacets, ...rest } = input;
      input = rest;
    }
    if (
      input?.rememberVolume === true &&
      !this.state.settings.rememberVolume &&
      playback?.active &&
      Number.isFinite(playback.volume)
    )
      input = { ...input, lastVolume: playback.volume };
    this.commit(["settings"], () => {
      this.state.settings = safeSettings(input, this.state.settings);
    });
    return this.publicState();
  }
  /**
   * Deleting a saved stream filter and its Undo (issue #153, PR #155 review
   * F2), both worked out on the profile's list as it is now, not on a copy
   * the page held. The deleted filter waits here, per profile, for Undo;
   * an Undo for another profile, or one already used, changes nothing.
   */
  streamFilterEdit({ profileId, profileSession, action, id } = {}) {
    this.claim({ profileId: String(profileId ?? ""), profileSession });
    const settings = this.state.settings;
    // Kept per activation: an Undo from before a switch back, or before a
    // re-lock, finds nothing (second review, F2).
    const key = `${this.profiles.session()}|${String(id || "")}`;
    if (action === "remove") {
      const plan = removeFilter(
        settings.streamFilters,
        settings.activeFilter,
        String(id || ""),
      );
      if (!plan) throw new Error("المرشح غير موجود");
      this.settings({ streamFilters: plan.filters, activeFilter: plan.active });
      this.filterUndo.set(key, plan.undo);
      // Only the last few deletions can come back.
      while (this.filterUndo.size > 8)
        this.filterUndo.delete(this.filterUndo.keys().next().value);
      return { state: this.publicState(), removed: true };
    }
    if (action === "restore") {
      const undo = this.filterUndo.get(key);
      this.filterUndo.delete(key);
      const back = undo
        ? restoreFilter(settings.streamFilters, settings.activeFilter, undo)
        : null;
      if (back)
        this.settings({
          streamFilters: back.filters,
          activeFilter: back.active,
        });
      return { state: this.publicState(), restored: !!back };
    }
    throw new Error("إجراء غير معروف");
  }
  /**
   * Choosing an FR-Badges style (core/badge-look.mjs): its pinned file is
   * fetched by the caller's `fetchText` (main or the web bridge), and the
   * badges are added to the settings of the profile that asked, worked out
   * from that profile's rules as they are when the file arrives. A switch
   * to another profile during the download leaves both untouched (F2).
   */
  /**
   * The last choice wins (second review, R3): every choice of a look,
   * here or through `settings` (Riwaq's, Liquid Glass, Off), takes the
   * next number, and a download that finishes after a newer choice, in
   * any order and even after the Settings page was closed and opened
   * again, is dropped with SUPERSEDED instead of bringing its style back.
   */
  async applyBadgeStyle({ look, profileId, profileSession } = {}, fetchText) {
    const ticket = this.claim({
      profileId: profileId === undefined ? undefined : String(profileId),
      profileSession,
    });
    const url = frStyleUrl(String(look || ""));
    if (!url) throw new Error("نمط غير معروف");
    const choice = (this.badgeChoice = (this.badgeChoice || 0) + 1);
    const text = await fetchText(url);
    this.holds(ticket);
    if (this.badgeChoice !== choice) throw new Error(SUPERSEDED);
    const pack = importBadgePack(text, undefined, { name: look });
    const { patch, report } = chooseFrStyle(this.state.settings, pack, look);
    this.commit(["settings"], () => {
      this.state.settings = safeSettings(patch, this.state.settings);
    });
    return { state: this.publicState(), report };
  }
  /** Only actual player volume changes are saved; coalesce drag/key bursts. */
  recordVolume(volume) {
    if (!this.state.settings.rememberVolume || !Number.isFinite(volume)) return;
    const value = Math.max(
      0,
      Math.min(Math.max(...VOLUME_MAX), Math.round(volume)),
    );
    if (this.state.settings.lastVolume === value) return;
    this.state.settings.lastVolume = value;
    this.persistProgress();
  }
  tasteEdit(input) {
    this.profiles.gate("library");
    if (input?.profileId !== this.profiles.store.active)
      throw new Error("تغير الملف الشخصي؛ أعد اختيار ذوقك في الملف الحالي");
    this.commit(["settings"], () => {
      this.state.settings.taste = editTaste(this.state.settings.taste, input);
    });
    return this.publicState();
  }
  favorite(meta) {
    if (!meta?.id || !meta?.type || !meta?.name)
      throw new Error("بيانات العنوان غير صالحة");
    this.commit(["favorites"], () => {
      const index = this.state.favorites.findIndex(
        (m) => m.id === meta.id && m.type === meta.type,
      );
      if (index >= 0) this.state.favorites.splice(index, 1);
      else
        this.state.favorites.push({
          id: meta.id,
          type: meta.type,
          name: meta.name,
          poster: meta.poster,
          background: meta.background,
          description: meta.description,
        });
    });
    return this.publicState();
  }
  /**
   * The source a viewing started with, kept with its progress so Continue
   * watching can play it again (core/resume.mjs): the opaque stream key and
   * its loose identity, never the link.
   */
  rememberResume(meta, videoId, source) {
    const clean = cleanResumeSource(source);
    if (!clean || !meta?.type || typeof videoId !== "string") return;
    const key = `${meta.type}:${videoId}`;
    (this.resumeSources ||= new Map()).delete(key);
    this.resumeSources.set(key, clean);
    while (this.resumeSources.size > 100)
      this.resumeSources.delete(this.resumeSources.keys().next().value);
    const record = this.state.progress[key];
    if (record) {
      record.source = clean;
      this.persist();
    }
  }
  recordProgress(meta, videoId, position, duration) {
    if (!meta?.id || !Number.isFinite(position) || position < 0) return;
    const key = `${meta.type}:${videoId}`;
    const source =
      this.resumeSources?.get(key) || this.state.progress[key]?.source;
    this.state.progress[key] = {
      meta: {
        id: meta.id,
        type: meta.type,
        name: meta.name,
        poster: meta.poster,
        background: meta.background,
      },
      videoId,
      position,
      duration: Number.isFinite(duration) ? duration : 0,
      updated: Date.now(),
      ...(source ? { source } : {}),
    };
    this.persistProgress();
  }
  /**
   * Resume points from a tracker (Simkl's paused sessions, issue #92) join
   * this profile's "continue watching" only where nothing local is newer:
   * a record saved or marked after the pause wins, and so does one at the
   * same place (Riwaq's own pause, sent to Simkl and read back). A point
   * keeps the exact percentage for the player (`startPercent`); its seconds
   * come from an estimated runtime, so only their ratio is meaningful. A
   * title hidden from the row stays hidden until a newer viewing.
   */
  importResume(points = []) {
    let added = 0;
    for (const point of Array.isArray(points) ? points.slice(0, 200) : []) {
      if (!point?.meta?.id || !(point.percent > 0 && point.percent < 95))
        continue;
      const keys = [point, ...(point.alternates || [])].map(
        (p) => `${p.meta.type}:${p.videoId}`,
      );
      // An anime saved under its anime addon's ID keeps that key.
      const key = keys.find((k) => this.state.progress[k]) || keys[0];
      const target =
        key === keys[0] ? point : point.alternates[keys.indexOf(key) - 1];
      const local = this.state.progress[key];
      if (local) {
        if (Math.max(local.updated || 0, local.markedAt || 0) >= point.pausedAt)
          continue;
        const percent =
          local.duration > 0 ? (local.position / local.duration) * 100 : null;
        if (percent !== null && Math.abs(percent - point.percent) < 2) continue;
      }
      this.state.progress[key] = {
        meta: target.meta,
        videoId: target.videoId,
        position: Math.round((point.duration * point.percent) / 100),
        duration: point.duration,
        updated: point.pausedAt,
        startPercent: point.percent,
        ...(local?.source ? { source: local.source } : {}),
        ...(Number.isFinite(local?.hiddenAt)
          ? { hiddenAt: local.hiddenAt }
          : {}),
      };
      added++;
    }
    if (added) this.persist();
    return added;
  }
  /** Every profile's collections, for the local pictures' sweep. */
  allCollections() {
    const buckets = Object.values(this.profiles?.store?.data || {});
    return [
      ...(this.state.collections || []),
      ...buckets.flatMap((b) =>
        Array.isArray(b?.collections) ? b.collections : [],
      ),
    ];
  }
  /**
   * Pictures chosen from this computer (core/collection-art.mjs) are read
   * only by a profile whose collections name them, or that picked one a
   * moment ago and has not saved it into a folder yet: knowing an ID is
   * not enough (PR #155 review, security). Picks are kept per profile for
   * the store's grace period.
   */
  notePickedArt(ref, ticket = this.profiles.ticket()) {
    const id = artId(ref);
    if (!id) return;
    // The activation that picked it (second review, artwork ownership):
    // granted at the commit point, after every await, never to whichever
    // profile happens to be active when the file finished writing.
    this.holds(ticket, "library");
    this.artPicks.set(id, {
      profile: ticket.id,
      epoch: ticket.epoch,
      at: Date.now(),
    });
    while (this.artPicks.size > 50)
      this.artPicks.delete(this.artPicks.keys().next().value);
  }
  canReadArt(ref) {
    const id = artId(ref);
    if (!id) return false;
    if (referencedArt(this.state.collections || []).has(id)) return true;
    const pick = this.artPicks.get(id);
    return (
      !!pick &&
      this.profiles.holds({ id: pick.profile, epoch: pick.epoch }) &&
      Date.now() - pick.at < ART_GRACE_MS
    );
  }
  collectionsEdit(input) {
    this.profiles.gate("library");
    // An edit started before a profile switch (a picture picked while the
    // dialog was open) names its profile and is refused after it (F2).
    if (input && ("profileId" in input || "profileSession" in input))
      this.claim({
        profileId:
          "profileId" in input ? String(input.profileId ?? "") : undefined,
        profileSession: input.profileSession,
      });
    // A Riwaq template (core/collection-presets.mjs): added, or updated in
    // place when it is already here (its IDs are stable), never copied.
    // The viewer's edits to it are kept (applyTemplate); at the collection
    // limit it is refused, so the interface never says it was added.
    this.commit(["collections"], () => {
      this.state.collections =
        input?.action === "preset"
          ? applyTemplate(
              this.state.collections || [],
              presetCollection(String(input.preset || "")),
            ).collections
          : editCollections(this.state.collections || [], input);
    });
    return this.publicState();
  }
  /**
   * Imports what the viewer chose from one Nuvio profile. Addons are
   * installed through the normal manifest check, so a dead or unconfigured
   * addon is reported rather than stored; collections join the active
   * profile's; library titles join its library; plugin repositories are
   * listed, never run.
   */
  async importNuvio(stores, { profile, parts = {}, ticket: given } = {}) {
    this.profiles.gate("settings");
    // Addons install with awaits; what belongs to a profile (collections,
    // library, plugins, the key) is written only if the activation that
    // started the import is still the active one, with Settings still
    // open (PR #155 review, F2; second review: A → B → A and re-locks).
    // A preview names the activation it was read under (third review,
    // N12): an import from it after a switch, even back, is refused before
    // anything is installed.
    const ticket = given || this.profiles.ticket();
    this.holds(ticket, "settings");
    const index = Number(profile);
    if (!Number.isInteger(index) || index < 1)
      throw new Error("اختر ملف نوفيو");
    const data = nuvioProfile(stores, index);
    const result = {
      addons: 0,
      addonFailures: [],
      collections: 0,
      skippedSources: 0,
      library: 0,
      plugins: 0,
      tmdbKey: "",
    };
    if (parts.addons) {
      for (const addon of data.addons.slice(0, 100)) {
        // Before each addon (fifth pass, Q10), not only before the loop and
        // after it: once the activation that started the import is over
        // (a switch, even back, a re-lock, a restore) no further addon is
        // started. One already installed stays (the household's shared
        // list) and the report says how many.
        try {
          this.holds(ticket, "settings");
        } catch (error) {
          throw nuvioPartial(error, result.addons);
        }
        let key;
        try {
          key = keyFor(normalizeAddon(addon.url));
        } catch {
          result.addonFailures.push(new URL(addon.url).host);
          continue;
        }
        if (this.state.addons.some((a) => keyFor(a.transportUrl) === key))
          continue;
        // Each addon is its own durable write (the household's list, shared
        // by every profile): one counted here stays, one whose write failed
        // is rolled back and named (third review, N2).
        try {
          await this.install(addon.url, { enabled: addon.enabled !== false });
          result.addons++;
        } catch {
          result.addonFailures.push(new URL(addon.url).host);
        }
      }
    }
    // The profile's parts and the TMDB key go in ONE write: all of them, or
    // none, and the report says which addons stayed either way.
    try {
      this.holds(ticket, "settings");
      await this.commitAsync(
        ["collections", "favorites", "nuvioPlugins", "providers"],
        () => {
          this.importNuvioParts(data, parts, result);
          if (parts.tmdbKey && data.tmdbKey) {
            // The viewer's key in Riwaq wins; Nuvio's only fills an empty slot.
            if (this.state.providers?.tmdb?.key) result.tmdbKey = "kept";
            else {
              this.dataHub.stage({
                id: "tmdb",
                key: data.tmdbKey,
                enabled: true,
              });
              result.tmdbKey = "imported";
            }
          }
        },
      );
    } catch (error) {
      throw nuvioPartial(error, result.addons);
    } finally {
      this.cache.clear();
      this.dataHub.changed();
    }
    return { result, state: this.publicState() };
  }
  /** The profile's own parts of a Nuvio import, all in one write. */
  importNuvioParts(data, parts, result) {
    if (parts.collections) {
      const merged = mergeCollections(
        this.state.collections || [],
        data.collections.collections,
      );
      this.state.collections = merged.collections;
      result.collections = merged.added;
      result.skippedSources = data.collections.skipped;
    }
    if (parts.library) {
      for (const media of data.library) {
        if (
          this.state.favorites.some(
            (m) => m.id === media.id && m.type === media.type,
          )
        )
          continue;
        this.state.favorites.unshift(media);
        result.library++;
      }
    }
    if (parts.plugins) {
      const list = (this.state.nuvioPlugins ||= []);
      for (const repo of data.plugins) {
        if (list.some((p) => p.url === repo.url)) continue;
        list.push({ ...repo, added: Date.now() });
        result.plugins++;
      }
    }
  }
  removeNuvioPlugin({ key }) {
    this.commit(["nuvioPlugins"], () => {
      this.state.nuvioPlugins = (this.state.nuvioPlugins || []).filter(
        (p) => keyFor(p.url) !== key,
      );
    });
    return this.publicState();
  }
  /**
   * Nuvio's collections JSON pasted from any Nuvio app (phone, TV, desktop),
   * into this profile: merged by ID (the default), added as copies, or in
   * place of every collection, for all of the file's collections or the
   * ones the viewer picked. The report says what was imported, updated,
   * replaced, left at a limit and which sources Riwaq cannot read yet.
   */
  importNuvioCollections({
    text,
    mode,
    only,
    legacy,
    profileId,
    profileSession,
  } = {}) {
    this.profiles.gate("library");
    // The preview belongs to the activation that pasted it (second
    // review, F2): Replace from another profile, or after a switch back,
    // is refused before anything changes.
    this.claim({ profileId, profileSession });
    if (typeof text !== "string" || !text.trim() || text.length > 4_000_000)
      throw new Error("الصق نص مجموعات نوفيو أولاً");
    const converted = fromNuvio(text);
    // The IDs the preview showed (the same reading, so the same IDs); an
    // import that would bring nothing, or a choice the file no longer
    // holds, throws before the state is touched (PR #155 review, F1).
    const pick = Array.isArray(only)
      ? only.filter((id) => typeof id === "string").slice(0, 200)
      : undefined;
    // Written as one step: a failed save leaves the collections as they
    // were in memory too, so nothing writes the rejected Replace later
    // (second review, R10).
    const done = this.commit(["collections"], () => {
      const result = importCollections(
        this.state.collections || [],
        converted.collections,
        {
          mode,
          only: pick,
          // A collection from an older Riwaq file that may be one of the
          // viewer's: their answer, per collection (third review, N3).
          aliases: converted.report.aliases,
          legacy: legacyChoices(legacy),
        },
      );
      this.state.collections = result.collections;
      return result;
    });
    const written = new Set(done.report.written);
    // The report covers only the collections chosen, and what was kept
    // after the limits, not everything the file held (F7).
    const chosen = new Set(
      converted.collections
        .filter((c) => !pick || pick.includes(c.id))
        .map((c) => c.id),
    );
    const over = { collections: 0, folders: 0, sources: 0 };
    for (const id of chosen) {
      const part = converted.report.byCollection[id];
      if (!part) continue;
      over.folders += part.over.folders;
      over.sources += part.over.sources;
    }
    if (!pick) over.collections = converted.report.over.collections;
    return {
      result: {
        collections: done.report.added + done.report.updated,
        added: done.report.added,
        updated: done.report.updated,
        replaced: done.report.replaced,
        skipped: done.report.skipped,
        folders: done.report.folders,
        skippedSources: done.report.unsupported,
        // Only sources of folders actually written: a folder left out at
        // the limit is not described as kept (R6).
        unsupported: converted.report.unsupported
          .filter(
            (u) =>
              chosen.has(u.collectionId) &&
              written.has(`${u.collectionId}/${u.folderId}`),
          )
          .slice(0, 50),
        repeated: converted.report.repeated,
        over,
        duplicates: converted.report.duplicates,
      },
      state: this.publicState(),
    };
  }
  collectionCatalogs() {
    return availableCatalogs(this.enabled());
  }
  /**
   * One folder's content: the hand-picked titles in the viewer's order, then
   * one row per catalog as the addons answer. Sources whose addon is gone are
   * named so the interface can say what is missing.
   */
  /**
   * One folder's content: the hand-picked titles in the viewer's order, then
   * one row per source. Every source answers with a row, even an empty one,
   * carrying a `note` that says why (addon not installed, no answer, needs a
   * key, nothing matched), so a folder never looks empty without a reason.
   */
  async collectionFolder({ collectionId, folderId, skip = 0 } = {}) {
    this.profiles.gate("library");
    const collection = (this.state.collections || []).find(
      (c) => c.id === collectionId,
    );
    const folder = collection?.folders.find((f) => f.id === folderId);
    if (!folder) throw new Error("المجلد غير موجود");
    const addons = this.enabled();
    const offset = Math.max(0, Math.min(100000, Number(skip) || 0));
    const tasks = [
      ...folder.catalogs.map((source, i) => ({
        key: `c${i}`,
        run: () => this.catalogRow(addons, source, offset),
      })),
      ...(folder.tmdb || []).map((source, i) => ({
        key: `t${i}`,
        run: () => this.tmdbRow(source, addons),
      })),
      ...(folder.trakt || []).map((source, i) => ({
        key: `k${i}`,
        run: () => this.traktRow(source),
      })),
    ];
    const rows = new Array(tasks.length).fill(null);
    let next = 0;
    const worker = async () => {
      while (next < tasks.length) {
        const index = next++;
        const row = await tasks[index]
          .run()
          .catch(() => ({ name: "", provider: "", metas: [], note: "failed" }));
        rows[index] = { type: "movie", ...row, index: tasks[index].key };
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(4, tasks.length) }, worker),
    );
    for (const [i, u] of (folder.unsupported || []).entries())
      rows.push({
        index: `u${i}`,
        name: u.title || u.provider,
        provider: u.provider,
        type: "movie",
        metas: [],
        note: "unsupported",
      });
    const needs = new Set(
      rows
        .filter((r) => r.note === "needs-tmdb" || r.note === "needs-trakt")
        .map((r) => r.note.slice(6)),
    );
    return { titles: folder.titles, rows, needs: [...needs] };
  }
  async catalogRow(addons, source, skip) {
    const found = resolveCatalog(addons, source);
    if (!found)
      return {
        name: source.catalog,
        provider: source.addon,
        type: source.type,
        metas: [],
        note: "missing",
      };
    const name =
      (found.cat.name || found.cat.id) +
      (source.genre ? ` · ${source.genre}` : "");
    const base = {
      name,
      provider: found.addon.manifest.name,
      type: found.cat.type,
    };
    const extras = catalogExtras(found.cat, "", source.genre || "", skip);
    if (!extras) return { ...base, metas: [], note: "input" };
    try {
      const data = await this.cached(
        resourceUrl(
          found.addon.transportUrl,
          "catalog",
          found.cat.type,
          found.cat.id,
          extras,
        ),
        { ttl: 600000, failFor: 120000, timeout: 10000 },
      );
      const metas = this.adultFilter(
        (data.metas || [])
          .filter((m) => m?.id && m.name)
          .map((m) => ({ ...m, type: m.type || found.cat.type })),
      );
      // A catalog that takes "skip" can be read further on the folder page.
      const pages = (found.cat.extra || []).some((e) => e?.name === "skip");
      return {
        ...base,
        metas,
        ...(metas.length ? {} : { note: "empty" }),
        more: pages && metas.length > 0,
      };
    } catch {
      return { ...base, metas: [], note: "failed" };
    }
  }
  /**
   * A further page of one folder source, for the folder page's "more":
   * an addon catalog by `skip`, TMDB and Trakt by page number.
   */
  async collectionSource({
    collectionId,
    folderId,
    index,
    skip = 0,
    page = 2,
  }) {
    this.profiles.gate("library");
    const collection = (this.state.collections || []).find(
      (c) => c.id === collectionId,
    );
    const folder = collection?.folders.find((f) => f.id === folderId);
    if (!folder) throw new Error("المجلد غير موجود");
    const m = /^([ctk])(\d{1,3})$/.exec(String(index || ""));
    if (!m) throw new Error("المصدر غير موجود");
    const i = Number(m[2]);
    const offset = Math.max(0, Math.min(100000, Number(skip) || 0));
    const number = Math.max(1, Math.min(500, Math.floor(Number(page)) || 1));
    let row;
    if (m[1] === "c") {
      const source = folder.catalogs[i];
      if (!source) throw new Error("المصدر غير موجود");
      row = await this.catalogRow(this.enabled(), source, offset);
    } else if (m[1] === "t") {
      const source = folder.tmdb?.[i];
      if (!source) throw new Error("المصدر غير موجود");
      row = await this.tmdbRow(source, this.enabled(), number);
    } else {
      const source = folder.trakt?.[i];
      if (!source) throw new Error("المصدر غير موجود");
      row = await this.traktRow(source, number);
    }
    return { type: "movie", ...row, index: m[0], page: number };
  }
  /**
   * TMDB with the viewer's key, at most four requests at a time across the
   * whole folder and one retry, so a folder of many TMDB sources does not
   * trip TMDB's rate limit and silently lose titles.
   */
  async tmdbCall(path, params) {
    const gate = (this.tmdbGate ||= { running: 0, waiting: [] });
    if (gate.running >= 4)
      await new Promise((resolve) => gate.waiting.push(resolve));
    gate.running++;
    try {
      try {
        return await this.dataHub.request("tmdb", path, params);
      } catch (error) {
        if (/أضف مفتاح|لم تقبل/.test(error.message)) throw error;
        await new Promise((r) => setTimeout(r, this.tmdbRetryMs ?? 1200));
        return await this.dataHub.request("tmdb", path, params);
      }
    } finally {
      gate.running--;
      gate.waiting.shift()?.();
    }
  }
  /**
   * A TMDB source. Each result is matched to an IMDb ID (cached), because
   * most addons open titles by IMDb ID. A title without one is kept when an
   * enabled addon opens TMDB IDs itself (TMDB Addon, AIOMetadata...).
   */
  async tmdbRow(source, addons = this.enabled(), page = 1) {
    const base = {
      name: sourceLabel(source),
      provider: "TMDB",
      type: source.media === "tv" ? "series" : "movie",
    };
    const entry = this.state.providers?.tmdb;
    if (!entry?.key || entry.enabled === false)
      return { ...base, metas: [], note: "needs-tmdb" };
    let items;
    let more = false;
    try {
      const language = this.state.settings.metadataLanguage || "ar-SA";
      // Riwaq's own rows (core/feed.mjs) also read TMDB's charts and trending.
      const { path, params } = ["chart", "trending"].includes(source.kind)
        ? chartRequest(source, {
            page,
            language,
            region: this.state.settings.region || "SA",
          })
        : tmdbRequest(source, { language, page });
      // Ten minutes per TMDB page, so opening a folder again is instant.
      const pages = (this.tmdbPages ||= new Map());
      const key = `${path}?${new URLSearchParams(params)}`;
      let body = pages.get(key);
      if (!body || Date.now() - body.at > 600000) {
        body = { at: Date.now(), data: await this.tmdbCall(path, params) };
        if (pages.size > 200) pages.delete(pages.keys().next().value);
        pages.set(key, body);
      }
      items = tmdbItems(body.data, source).slice(0, 40);
      // Lists and discover queries are paged; a film series or a filmography
      // arrives whole.
      more = "page" in params && Number(body.data?.total_pages) > Number(page);
    } catch {
      return { ...base, metas: [], note: "failed" };
    }
    if (!items.length) return { ...base, metas: [], note: "empty" };
    const cache = (this.tmdbImdb ||= new Map());
    await Promise.all(
      items.map(async (item) => {
        const key = `${item.kind}:${item.tmdb}`;
        if (!cache.has(key)) {
          try {
            const ids = await this.tmdbCall(
              `${item.kind}/${item.tmdb}/external_ids`,
            );
            if (cache.size > 5000) cache.delete(cache.keys().next().value);
            cache.set(
              key,
              /^tt\d{5,12}$/.test(ids?.imdb_id || "") ? ids.imdb_id : "",
            );
          } catch {
            /* Unmatched this time; asked again next time. */
          }
        }
        item.imdb = cache.get(key) || "";
      }),
    );
    const opensTmdb = (kind) =>
      addons.some((a) =>
        accepts(
          a.manifest,
          "meta",
          kind === "tv" ? "series" : "movie",
          "tmdb:1",
        ),
      );
    const genreLanguage = this.state.settings.metadataLanguage || "ar-SA";
    const metas = items
      .map((item) => {
        const id =
          item.imdb || (opensTmdb(item.kind) ? `tmdb:${item.tmdb}` : "");
        if (!id) return null;
        return {
          id,
          type: item.kind === "tv" ? "series" : "movie",
          name: item.name,
          poster: item.poster
            ? `https://image.tmdb.org/t/p/w342${item.poster}`
            : item.imdb
              ? `https://images.metahub.space/poster/medium/${item.imdb}/img`
              : undefined,
          ...(item.backdrop
            ? { background: `https://image.tmdb.org/t/p/w1280${item.backdrop}` }
            : {}),
          ...(item.released
            ? {
                releaseInfo: item.released.slice(0, 4),
                // The full date, so "not out yet" checks see this year's
                // upcoming films (the taste shelf, countdowns).
                released: item.released,
              }
            : {}),
          ...(item.rating ? { imdbRating: item.rating.toFixed(1) } : {}),
          ...(item.genres?.length
            ? { genres: tmdbGenreNames(item.genres, genreLanguage) }
            : {}),
        };
      })
      .filter(Boolean);
    return {
      ...base,
      metas,
      ...(metas.length ? {} : { note: "unmatched" }),
      ...(metas.length < items.length
        ? { hidden: items.length - metas.length }
        : {}),
      more,
    };
  }
  /** A Trakt public list with the viewer's Trakt client ID (no sign-in needed). */
  async traktRow(source, page = 1) {
    const base = {
      name: sourceLabel(source, true),
      provider: "Trakt",
      type: source.media === "tv" ? "series" : "movie",
    };
    const clientId = this.state.integrations?.trakt?.clientId;
    if (!clientId) return { ...base, metas: [], note: "needs-trakt" };
    try {
      const body = await this.cached(traktRequest(source, { page }), {
        ttl: 600000,
        failFor: 120000,
        timeout: 12000,
        headers: {
          "trakt-api-version": "2",
          "trakt-api-key": clientId,
        },
      });
      const metas = traktMetas(body, source);
      return {
        ...base,
        metas,
        ...(metas.length ? {} : { note: "empty" }),
        // Trakt pages hold 50 items; a full page may have another behind it.
        more: Array.isArray(body) && body.length >= 50,
      };
    } catch {
      return { ...base, metas: [], note: "failed" };
    }
  }
  queueEdit(input) {
    this.profiles.gate("library");
    if (
      input.profileId !== undefined &&
      input.profileId !== this.profiles.store.active
    )
      throw new Error("تغير الملف الشخصي؛ أعد إضافة الجلسة من الملف المطلوب");
    this.commit(["queue"], () => {
      this.state.queue = editQueue(this.state.queue || [], input);
    });
    return this.publicState();
  }
  historyEdit(input) {
    this.profiles.gate("library");
    // Written as one commit (third review, N1): a write the browser
    // refuses leaves the history as it was.
    return this.commit(["progress"], () => this.historyChange(input));
  }
  historyChange({ action, meta, videoId, videoIds }) {
    const media = cleanMedia(meta);
    const validId = (value) =>
      typeof value === "string" && !!value && value.length <= 1000;
    if (action === "completeThrough") {
      // "I watched up to here": the viewer saw earlier episodes somewhere else
      // and wants up-next to start after this one.
      if (
        !Array.isArray(videoIds) ||
        !videoIds.length ||
        videoIds.length > 2000 ||
        !videoIds.every(validId)
      )
        throw new Error("قائمة الحلقات غير صالحة");
      for (const id of videoIds) {
        const key = `${media.type}:${id}`;
        const existing = this.state.progress[key];
        if (isCompleted(existing)) continue;
        this.state.progress[key] = {
          meta: media,
          videoId: id,
          position: 0,
          duration: 0,
          completed: true,
          updated: existing?.updated || 0,
          markedAt: Date.now(),
        };
      }
      return this.publicState();
    }
    if (action === "dismiss") {
      // Off continue watching, progress kept (issue #82): every record of
      // the title is stamped, and the next viewing (a newer `updated`)
      // brings it back.
      const at = Date.now();
      for (const record of Object.values(this.state.progress))
        if (record?.meta?.type === media.type && record.meta.id === media.id)
          record.hiddenAt = at;
      return this.publicState();
    }
    if (!validId(videoId)) throw new Error("معرّف المشاهدة غير صالح");
    const key = `${media.type}:${videoId}`;
    if (action === "remove") delete this.state.progress[key];
    else if (action === "complete")
      this.state.progress[key] = {
        meta: media,
        videoId,
        position: 0,
        duration: 0,
        completed: true,
        // Continue watching picks each title's most recent playback. A manual
        // mark is not playback: stamping it "now" would let ticking off an
        // earlier episode hide the one the viewer is halfway through.
        updated: this.state.progress[key]?.updated || 0,
        markedAt: Date.now(),
      };
    else throw new Error("إجراء السجل غير صالح");
    // Manual history changes stay local; they never submit tracker history.
    return this.publicState();
  }
  /** Seals the installation into backup text. File dialogs live in main. */
  exportBackup({ passphrase, includeSecrets = false, app = "" }) {
    // Backups live in Settings. When a parent locks Settings the lock has to
    // hold here too, not only in the interface: a full backup carries keys.
    this.profiles.gate("settings");
    this.profiles.capture();
    const { payload, left } = collectBackup(this.state, {
      includeSecrets: includeSecrets === true,
    });
    const text = encryptBackup(payload, passphrase, {
      app,
      includesSecrets: includeSecrets === true,
    });
    return { text, left };
  }
  inspectBackup({ text, passphrase }) {
    this.profiles.gate("settings");
    const { header, payload } = decryptBackup(text, passphrase);
    return summarizeBackup(header, payload);
  }
  restoreBackup({ text, passphrase }) {
    // A restore replaces every profile. Behind a locked Settings room it would
    // let anyone holding an older backup strip the parental PINs.
    this.profiles.gate("settings");
    const { payload } = decryptBackup(text, passphrase);
    this.profiles.capture();
    // The whole state as it was, for a write the store refuses (third
    // review, N1): the restore is then undone, never half kept.
    const previous = structuredClone(this.state);
    this.state = restoreState(this.state, payload);
    this.afterRestore();
    const undo = () => {
      this.state = previous;
      this.afterRestore();
    };
    try {
      this.persist(undo);
    } catch (error) {
      undo();
      throw error;
    }
    return this.publicState();
  }
  /** What a replaced state needs (a restore, or its undo). */
  afterRestore() {
    // A restored profile starts locked, and nothing derived from the old
    // state may survive: stream keys, metadata and live listings all reset.
    this.profiles.unlocked = false;
    this.profiles.ensure();
    // Every profile was replaced: work started before belongs to none.
    this.profiles.renew();
    this.streams.clear();
    this.subtitles.clear();
    this.subtitleInfo.clear();
    this.subtitleOrigins.clear();
    this.subtitleLists.clear();
    this.metas.clear();
    this.cache.clear();
    this.live.loaded.clear();
    this.dataHub.cache.clear();
    this.dataHub.generation++;
    this.integrations.devices.clear();
  }
  /** Addon metadata without provider enrichment: episode lists are enough here. */
  async rawMeta({ type, id }) {
    for (const addon of this.enabled().filter((a) =>
      accepts(a.manifest, "meta", type, id),
    )) {
      try {
        const result = await this.cached(
          resourceUrl(addon.transportUrl, "meta", type, id),
        );
        if (result.meta?.id) return result.meta;
      } catch {
        /* Try the next addon that serves this title. */
      }
    }
    return null;
  }
  /**
   * Up next and the calendar for the series this viewer follows. A series
   * whose metadata fails is left out rather than failing the whole view:
   * providers are optional and this is a convenience, not playback.
   */
  async episodes({ days = 30, pastDays = 7 } = {}) {
    const follow = followedSeries(this.state, 40);
    const metas = [];
    for (let offset = 0; offset < follow.length; offset += 4) {
      const batch = await Promise.all(
        follow
          .slice(offset, offset + 4)
          .map((meta) => this.rawMeta(meta).catch(() => null)),
      );
      metas.push(...batch.filter((meta) => meta?.videos?.length));
    }
    const now = Date.now();
    return {
      followed: follow.length,
      loaded: metas.length,
      upNext: upNextList(metas, this.state.progress, { now }),
      calendar: calendarEntries(metas, this.state.progress, {
        now,
        days: Math.max(1, Math.min(90, Number(days) || 30)),
        pastDays: Math.max(0, Math.min(30, Number(pastDays) || 0)),
      }),
    };
  }
  /**
   * A failure can be remembered for a while (failFor), so one dead addon does
   * not cost its full timeout again on every screen that lists catalogs.
   */
  async cached(
    url,
    { ttl = 180000, failFor = 0, timeout, headers, retryFailed = false } = {},
  ) {
    const cached = this.cache.get(url);
    if (
      cached?.failed &&
      !retryFailed &&
      Date.now() - cached.at < cached.failFor
    )
      throw new Error(cached.message);
    if (cached && !cached.failed && Date.now() - cached.at < ttl)
      return cached.data;
    let data;
    try {
      // A request carrying a credential header never follows a redirect.
      data = await this.request(
        url,
        headers
          ? { timeout, headers, redirect: "error" }
          : timeout
            ? { timeout }
            : undefined,
      );
    } catch (error) {
      if (failFor)
        this.remember(url, {
          at: Date.now(),
          failed: true,
          failFor,
          message: error.message,
        });
      throw error;
    }
    this.remember(url, { at: Date.now(), data });
    return data;
  }
  remember(url, entry) {
    this.cache.delete(url);
    if (this.cache.size >= 800)
      this.cache.delete(this.cache.keys().next().value);
    this.cache.set(url, entry);
  }
  /** Whether the active profile hides adult addons and titles. */
  hidesAdult() {
    return !!this.profiles?.active?.()?.hideAdult;
  }
  adultFilter(metas) {
    return this.hidesAdult() ? withoutAdult(metas) : metas;
  }
  /** The catalogs a listing would request, in the viewer's addon order. */
  catalogTasks({
    type = "",
    search = "",
    genre = "",
    catalogKey = "",
    skip = 0,
    filters = {},
  } = {}) {
    const hideAdult = this.hidesAdult();
    return this.enabled()
      .filter((addon) => !(hideAdult && isAdultAddon(addon.manifest)))
      .flatMap((addon) =>
        (addon.manifest.catalogs || [])
          .filter(
            (c) => c.type !== "addon_catalog" && (!type || c.type === type),
          )
          .map((cat) => ({
            addon,
            cat,
            key: keyFor(`${addon.transportUrl}|${cat.type}|${cat.id}`),
          })),
      )
      .filter((item) => !catalogKey || item.key === catalogKey)
      .map((item) => ({
        ...item,
        extras: catalogExtras(item.cat, search, genre, skip, filters),
      }))
      .filter((item) => item.extras !== null);
  }
  /**
   * What the interface needs to load a listing one catalog at a time and show
   * rows as they arrive: opaque keys and labels, never addon URLs.
   */
  catalogPlan(args = {}) {
    const addons = this.catalogTasks(args).map(({ addon, cat, key }) => ({
      key,
      name: cat.name || cat.id,
      provider: addon.manifest.name,
      type: cat.type,
      filters: (cat.extra || [])
        .filter(
          (e) => !["search", "skip"].includes(e.name) && e.options?.length,
        )
        .map((e) => ({
          name: e.name,
          required: !!e.isRequired,
          options: e.options,
        })),
    }));
    // One of Riwaq's own rows opened on its full page.
    if (String(args.catalogKey || "").startsWith(FEED_PREFIX)) {
      const tmdb = this.tmdbActive();
      const own = discoverRow(args.catalogKey, { tmdb });
      return own
        ? discoverPlan({ tmdb, tab: own.tab }).filter(
            (r) => r.key === args.catalogKey,
          )
        : feedPlan({ tmdb }).filter((r) => r.key === args.catalogKey);
    }
    // Discover asks for one of Riwaq's sections, then the addons' catalogs,
    // which the page folds into its sections (core/discover.mjs).
    if (typeof args.discover === "string" && !args.search && !args.catalogKey)
      return [
        ...discoverPlan({ tmdb: this.tmdbActive(), tab: args.discover }),
        ...addons,
      ];
    // Home asks for Riwaq's own rows first (core/feed.mjs).
    if (args.feed !== true || args.search || args.catalogKey) return addons;
    return [
      ...feedPlan({
        tmdb: this.tmdbActive(),
        hidden: this.state.settings.feedHidden || [],
      }),
      ...addons,
    ];
  }
  /** Whether the viewer's TMDB key is present and switched on. */
  tmdbActive() {
    const entry = this.state.providers?.tmdb;
    return !!entry?.key && entry.enabled !== false;
  }
  /**
   * One of Riwaq's own rows: a TMDB chart or discover query matched to IMDb
   * IDs with the viewer's key, or a Cinemeta catalog without one.
   */
  async feedCatalog(key, { page = 1, skip = 0, retryFailed = false } = {}) {
    const tmdb = this.tmdbActive();
    const row = feedRow(key, { tmdb }) || discoverRow(key, { tmdb });
    if (!row) return { rows: [], failures: [] };
    const base = {
      key,
      name: row.name,
      provider: "رِواق",
      type: row.type,
      feed: true,
      page,
      ...(row.tab ? { tab: row.tab } : {}),
    };
    if (tmdb) {
      const result = await this.tmdbRow(row.source, this.enabled(), page);
      const metas = this.adultFilter(result.metas || []);
      return {
        rows: metas.length ? [{ ...base, metas, hasMore: !!result.more }] : [],
        failures: result.note === "failed" ? ["TMDB"] : [],
      };
    }
    try {
      const url = row.tab
        ? discoverCinemetaUrl(row, skip)
        : cinemetaUrl(row, skip);
      const data = await this.cached(url, {
        ttl: 600000,
        failFor: 120000,
        timeout: 10000,
        retryFailed,
      });
      const metas = this.adultFilter(
        (data.metas || [])
          .filter((m) => m?.id && m.name)
          .map((m) => ({ ...m, type: m.type || row.type })),
      );
      return {
        rows: metas.length
          ? [{ ...base, metas, hasMore: metas.length > 0 }]
          : [],
        failures: [],
      };
    } catch {
      return { rows: [], failures: ["Cinemeta"] };
    }
  }
  async catalog(args = {}) {
    if (String(args.catalogKey || "").startsWith(FEED_PREFIX))
      return this.feedCatalog(args.catalogKey, {
        page: Number.isInteger(args.page) && args.page > 0 ? args.page : 1,
        skip: Number(args.skip) || 0,
        retryFailed: args.retryFailed === true,
      });
    const tasks = this.catalogTasks(args);
    const results = new Array(tasks.length),
      failures = [];
    const load = async ({ addon, cat, key, extras }) => {
      try {
        const data = await this.cached(
          resourceUrl(addon.transportUrl, "catalog", cat.type, cat.id, extras),
          {
            ttl: 600000,
            failFor: 120000,
            timeout: 10000,
            retryFailed: args.retryFailed === true,
          },
        );
        const metas = this.adultFilter(
          (data.metas || [])
            .filter((m) => m?.id && m.name)
            .map((m) => ({ ...m, type: m.type || cat.type })),
        );
        return {
          key,
          name: cat.name || cat.id,
          provider: addon.manifest.name,
          type: cat.type,
          metas,
          genres:
            (cat.extra || []).find((e) => e.name === "genre")?.options || [],
          hasMore:
            (cat.extra || []).some((e) => e.name === "skip") &&
            metas.length > 0,
        };
      } catch {
        failures.push(addon.manifest.name);
        return null;
      }
    };
    // A pool rather than lockstep batches: one slow addon holds up only its
    // own slot, never the seven requests that happened to share its batch.
    let next = 0;
    const worker = async () => {
      while (next < tasks.length) {
        const index = next++;
        results[index] = await load(tasks[index]);
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(10, tasks.length) }, worker),
    );
    return {
      rows: results.filter(Boolean),
      failures: [...new Set(failures)],
    };
  }
  async metadata({ type, id, flexible = false }) {
    try {
      return await this.metadataOf(type, id);
    } catch (error) {
      // A title opened from credits carries a film/series kind read from
      // Wikidata, which is sometimes wrong; try the other kind once.
      if (
        flexible !== true ||
        !/^tt\d+$/.test(id) ||
        !["movie", "series"].includes(type)
      )
        throw error;
      return this.metadataOf(type === "movie" ? "series" : "movie", id);
    }
  }
  /**
   * A title's artwork gallery (core/artwork.mjs): the addon's images and
   * metahub's always, TMDB's with the viewer's key, Fanart.tv's with theirs.
   * A failing source is named in `failed` and never blocks the others.
   */
  async artwork({ type, id }) {
    if (!["movie", "series"].includes(type) || typeof id !== "string")
      throw new Error("العنوان غير صالح");
    const cacheKey = `${type}:${id}`;
    const hit = (this.artworkCache ||= new Map()).get(cacheKey);
    if (hit && Date.now() - hit.at < 1800000) return hit.value;
    const meta =
      this.metas.get(cacheKey) ||
      (await this.metadataOf(type, id).catch(() => ({ id, type })));
    const active = (p) => {
      const entry = this.state.providers?.[p];
      return !!entry?.key && entry.enabled !== false;
    };
    const parts = [metaArtwork(meta)];
    const failed = [];
    const needs = [];
    const imdb = /^tt\d{5,12}$/.test(meta.id || "") ? meta.id : "";
    let tmdbId = meta.tmdbId;
    let tvdbId = meta.tvdbId || meta.tvdb_id;
    if (active("tmdb")) {
      try {
        if (!tmdbId && imdb) {
          const found = await this.tmdbCall(`find/${imdb}`, {
            external_source: "imdb_id",
          });
          tmdbId =
            found?.[type === "series" ? "tv_results" : "movie_results"]?.[0]
              ?.id;
        }
        const request = tmdbImagesRequest(type, tmdbId);
        if (request) {
          parts.push(
            parseTmdbImages(await this.tmdbCall(request.path, request.params)),
          );
          if (type === "series" && !tvdbId) {
            const ids = await this.tmdbCall(`tv/${tmdbId}/external_ids`).catch(
              () => null,
            );
            tvdbId = ids?.tvdb_id;
          }
        }
      } catch {
        failed.push("TMDB");
      }
    } else needs.push("tmdb");
    if (active("fanart")) {
      const path = fanartRequest(type, { imdb, tmdbId, tvdbId });
      if (path)
        try {
          parts.push(parseFanart(await this.dataHub.request("fanart", path)));
        } catch (error) {
          // Fanart.tv answers 404 for a title it has no art for.
          if (!/HTTP 404/.test(error.message)) failed.push("Fanart.tv");
        }
    } else needs.push("fanart");
    const value = { ...mergeArtwork(...parts), needs, failed };
    if (!failed.length) {
      if (this.artworkCache.size > 200)
        this.artworkCache.delete(this.artworkCache.keys().next().value);
      this.artworkCache.set(cacheKey, { at: Date.now(), value });
    }
    return value;
  }
  /**
   * TMDB's details for one season (core/season-details.mjs), in the viewer's
   * metadata language with English filling missing descriptions. Without a
   * TMDB key the page uses the addon's episode fields alone.
   */
  async seasonDetails({ id, season }) {
    const entry = this.state.providers?.tmdb;
    if (!entry?.key || entry.enabled === false)
      return { needs: ["tmdb"], episodes: {} };
    const imdb = String(id || "").split(":")[0];
    if (!/^tt\d{5,12}$/.test(imdb) || !Number.isInteger(season))
      throw new Error("العنوان غير صالح");
    const language = this.state.settings.metadataLanguage || "ar-SA";
    const meta = this.metas.get(`series:${imdb}`);
    const cache = (this.seasonCache ||= new Map());
    const tvIds = (this.tvIds ||= new Map());
    let tmdbId = meta?.tmdbId || tvIds.get(imdb);
    if (!tmdbId) {
      const found = await this.tmdbCall(`find/${imdb}`, {
        external_source: "imdb_id",
      });
      tmdbId = found?.tv_results?.[0]?.id;
      if (tmdbId) tvIds.set(imdb, tmdbId);
    }
    const request = seasonRequest(tmdbId, season, language);
    if (!request) return { needs: [], episodes: {} };
    const key = `${tmdbId}:${season}:${language}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 86400000) return hit.value;
    let episodes = parseSeason(
      await this.tmdbCall(request.path, request.params),
    );
    if (language !== "en-US" && needsEnglish(episodes)) {
      const english = await this.tmdbCall(request.path, {
        language: "en-US",
      }).catch(() => null);
      if (english) episodes = fillOverviews(episodes, parseSeason(english));
    }
    const value = { needs: [], episodes };
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    cache.set(key, { at: Date.now(), value });
    return value;
  }
  /**
   * A film's release date in the viewer's region from TMDB (Saudi cinemas by
   * default), for its countdown. Without a TMDB key there is none.
   */
  async releaseDates({ id }) {
    const entry = this.state.providers?.tmdb;
    if (!entry?.key || entry.enabled === false) return null;
    if (!/^tt\d{5,12}$/.test(id || "")) return null;
    const region = /^[A-Z]{2}$/.test(this.state.settings.region || "")
      ? this.state.settings.region
      : "SA";
    let tmdbId = this.metas.get(`movie:${id}`)?.tmdbId;
    if (!tmdbId) {
      const found = await this.tmdbCall(`find/${id}`, {
        external_source: "imdb_id",
      });
      tmdbId = found?.movie_results?.[0]?.id;
    }
    if (!tmdbId) return null;
    return parseReleaseDates(
      await this.tmdbCall(`movie/${tmdbId}/release_dates`),
      region,
    );
  }
  /**
   * A title's logos from TMDB in the viewer's order (core/logos.mjs), for
   * the hero and the title page. Without a TMDB key the page uses the
   * addon's logo and metahub's, so the answer is empty and names the need.
   */
  async titleLogos({ type, id }) {
    if (!["movie", "series"].includes(type) || typeof id !== "string")
      throw new Error("العنوان غير صالح");
    const mode = this.state.settings.titleLogos || "arabic";
    if (mode === "text") return { logos: [], needs: [] };
    const entry = this.state.providers?.tmdb;
    if (!entry?.key || entry.enabled === false)
      return { logos: [], needs: ["tmdb"] };
    const imdb = id.split(":")[0];
    const cache = (this.logoCache ||= new Map());
    const cacheKey = `${type}:${imdb}:${mode}`;
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < 43200000) return hit.value;
    let found = null;
    const tmdbMatch = /^tmdb:(\d{1,10})$/.exec(id);
    if (tmdbMatch) {
      const details = await this.tmdbCall(
        `${type === "series" ? "tv" : "movie"}/${tmdbMatch[1]}`,
      );
      found = parseLogoFind(
        { [type === "series" ? "tv_results" : "movie_results"]: [details] },
        type,
      );
    } else {
      const request = logoFindRequest(imdb);
      if (!request) return { logos: [], needs: [] };
      found = parseLogoFind(
        await this.tmdbCall(request.path, request.params),
        type,
      );
    }
    const images = found
      ? logoImagesRequest(type, found.tmdbId, found.original)
      : null;
    const logos = images
      ? pickLogos(
          await this.tmdbCall(images.path, images.params),
          mode,
          found.original,
        )
      : [];
    const value = { logos, needs: [] };
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { at: Date.now(), value });
    return value;
  }
  async metadataOf(type, id) {
    for (const addon of this.enabled().filter((a) =>
      accepts(a.manifest, "meta", type, id),
    )) {
      try {
        const result = await this.cached(
          resourceUrl(addon.transportUrl, "meta", type, id),
        );
        if (result.meta?.id) {
          // The addon's own name stays beside a translated one: theme songs
          // are searched by it (albums carry the English or original name).
          const meta = {
            ...(await this.dataHub.enrich(result.meta)),
            addonName: String(result.meta.name || "").slice(0, 200),
          };
          boundedSet(this.metas, `${type}:${id}`, meta, 400);
          return meta;
        }
      } catch {
        /* Try the next matching provider. */
      }
    }
    throw new Error("تفاصيل العنوان غير متاحة الآن");
  }
  /**
   * Requested season, episode and runtime let the stream engine reject offers
   * that cannot be the episode the viewer asked for.
   */
  requestContext(type, id) {
    const parts = String(id).split(":");
    const requested = {};
    if (parts.length >= 3) {
      const season = Number(parts[1]);
      const episode = Number(parts[2]);
      if (Number.isInteger(season)) requested.season = season;
      if (Number.isInteger(episode)) requested.episode = episode;
    }
    const meta =
      this.metas.get(`${type}:${id}`) || this.metas.get(`${type}:${parts[0]}`);
    const runtime = Number(String(meta?.runtime || "").match(/\d+/)?.[0]);
    if (Number.isFinite(runtime) && runtime > 0) requested.runtime = runtime;
    return { requested };
  }
  /**
   * The series an episode ID belongs to: the title's own ID when the caller
   * names it and the episode sits under it, otherwise IMDb-style
   * "tt…:season:episode" without its numbers. "" for films.
   */
  seriesOf(type, id, seriesId) {
    if (type !== "series" || typeof id !== "string") return "";
    if (
      typeof seriesId === "string" &&
      /^[\w:.-]{1,120}$/.test(seriesId) &&
      id.startsWith(`${seriesId}:`)
    )
      return seriesId;
    const m = id.match(/^(tt\d{1,12}):\d+:\d+$/);
    return m ? m[1] : "";
  }
  /** A series' remembered choice, or null when remembering is off. */
  seriesChoice(seriesId) {
    const settings = this.state.settings;
    if (!seriesId || settings.rememberSeries === false) return null;
    return settings.seriesMemory?.[seriesId] || null;
  }
  /** Stores what the viewer chose for a series (identities, never links). */
  rememberSeries(seriesId, patch) {
    const settings = this.state.settings;
    if (!seriesId || settings.rememberSeries === false) return false;
    settings.seriesMemory = rememberSeries(
      settings.seriesMemory,
      seriesId,
      patch,
    );
    this.persist();
    return true;
  }
  /** Forgets one series' choices, or every series' when none is named. */
  forgetSeries(seriesId) {
    this.commit(["settings"], () => {
      this.state.settings.seriesMemory = forgetSeries(
        this.state.settings.seriesMemory,
        typeof seriesId === "string" ? seriesId : "",
      );
    });
    return this.publicState();
  }
  async getStreams({ type, id, seriesId, again = false }) {
    const addons = this.enabled().filter((a) =>
      accepts(a.manifest, "stream", type, id),
    );
    // Addons are asked at once and the list does not wait for the slowest
    // (core/source-wait.mjs). Late answers fill the same run; asking again
    // within five minutes shows them without a new request.
    const runs = (this.sourceRuns ||= new Map());
    const runKey = `${type}:${id}`;
    const signature = addonSignature(addons);
    let run = again ? reusableRun(runs, runKey, Date.now(), signature) : null;
    if (run) await run.ready;
    else {
      const { ready, done, answers } = gatherSources(
        addons,
        async (addon) => {
          const response = await this.request(
            resourceUrl(addon.transportUrl, "stream", type, id),
          );
          return (response?.streams || [])
            .filter((s) => s && typeof s === "object")
            .map((s) => ({
              ...s,
              provider: addon.manifest.name,
              addonId: addon.manifest.id,
              addonKey: keyFor(addon.transportUrl),
            }));
        },
        { ...this.sourceWait, keyOf: (addon) => addon.transportUrl },
      );
      // The live answers go on the run at once, so a request that reuses it
      // while it is still out waits on `ready` and never sees an empty run.
      run = { at: Date.now(), addons, signature, answers, ready };
      pruneRuns(runs);
      runs.delete(runKey);
      if (runs.size >= 20) runs.delete(runs.keys().next().value);
      runs.set(runKey, run);
      const first = await ready;
      if (first.late.length)
        done.then((all) => {
          if (runs.get(runKey) !== run) return;
          const lateKeys = new Set(first.late.map((a) => a.transportUrl));
          // Count only what the list will gain: sources not already shown
          // under another addon, and not rejected by the stream engine.
          const seen = new Set();
          for (const [key, streams] of all)
            if (!lateKeys.has(key))
              for (const stream of streams || [])
                seen.add(streamIdentity(stream));
          const fresh = [];
          const failed = [];
          for (const addon of first.late) {
            const streams = all.get(addon.transportUrl);
            if (!streams) failed.push(addon.manifest.name);
            for (const stream of streams || []) {
              const identity = streamIdentity(stream);
              if (seen.has(identity)) continue;
              seen.add(identity);
              fresh.push(stream);
            }
          }
          let found = 0;
          try {
            found = fresh.length
              ? analyzeStreams(
                  fresh,
                  this.state.settings,
                  this.requestContext(type, id),
                ).kept.length
              : 0;
          } catch {
            found = fresh.length;
          }
          this.onLateSources?.({ type, id, found, failed });
        });
    }
    const failures = [];
    const late = [];
    const results = [];
    for (const addon of run.addons) {
      const answer = run.answers.get(addon.transportUrl);
      if (answer === undefined) late.push(addon.manifest.name);
      else if (answer === null) failures.push(addon.manifest.name);
      else results.push(answer);
    }
    const seen = new Set();
    const unique = [];
    for (const stream of results.flat()) {
      const identity = streamIdentity(stream);
      if (seen.has(identity)) continue;
      seen.add(identity);
      unique.push({ stream, identity });
    }
    const analysis = analyzeStreams(
      unique.map((entry) => entry.stream),
      this.state.settings,
      this.requestContext(type, id),
    );
    const ranked = analysis.kept.map((entry) => {
      const { stream, parsed } = entry;
      const key = keyFor(unique[entry.index].identity);
      // Bounded: a long session lists many titles. Every list re-sets its
      // own keys, so the sources on screen and the one playing stay.
      boundedSet(this.streams, key, { ...stream, type, videoId: id }, 4000);
      const supported = !!(
        (typeof stream.url === "string" && /^https?:\/\//i.test(stream.url)) ||
        (typeof stream.infoHash === "string" &&
          /^[a-f\d]{40}$/i.test(stream.infoHash)) ||
        (typeof stream.externalUrl === "string" &&
          /^https?:\/\//i.test(stream.externalUrl)) ||
        (typeof stream.ytId === "string" && !!stream.ytId)
      );
      return {
        key,
        downloadable:
          !!stream.infoHash ||
          (!!stream.url && !/\.(m3u8|mpd)([?#]|$)/i.test(stream.url)),
        name: stream.name || stream.provider,
        title: stream.title || stream.description || "",
        // An addon may describe a source in a field of its own beside the
        // title (TrueHD, English subtitles): kept, so the filters, search
        // and badges read it too (PR #155 review, F5).
        ...(stream.title &&
        typeof stream.description === "string" &&
        stream.description.trim() &&
        stream.description !== stream.title
          ? { description: stream.description.slice(0, 600) }
          : {}),
        provider: stream.provider,
        tier: entry.tier,
        score: entry.score,
        reasons: entry.reasons.slice(0, 5),
        resolution: parsed.resolution,
        resolutionLabel: parsed.resolutionLabel,
        hdr: parsed.hdr,
        codec: parsed.codec,
        audio: parsed.audio,
        channels: parsed.channels,
        source: parsed.source,
        group: parsed.group,
        trustedGroup: parsed.trustedGroup,
        size: parsed.size,
        sizeLabel: sizeLabel(parsed.size),
        seeders: parsed.seeders,
        cached: parsed.cached,
        uncached: parsed.uncached,
        debrid: parsed.debrid,
        arabicSub: parsed.arabic.sub,
        arabicDub: parsed.arabic.dub,
        languages: parsed.languages,
        cam: ["CAM", "TS", "TC"].includes(parsed.source),
        arabic: parsed.languages.includes("ar"),
        torrent: !!stream.infoHash,
        external: !!(stream.externalUrl || stream.ytId),
        supported,
        addonId: stream.addonId,
        addonKey: stream.addonKey,
        // Its place in the replies as the addons sent them, for addon order.
        order: entry.index,
      };
    });
    // What a played source is remembered by, kept beside its link in main.
    for (const r of ranked) {
      const raw = this.streams.get(r.key);
      if (raw) raw.memory = sourceIdentity(r);
    }
    // The viewer's source mode, saved filter and order, then their badges.
    const settings = this.state.settings;
    const prefs = applyStreamPrefs(
      ranked,
      settings,
      this.enabled().map((a) => ({
        id: a.manifest.id,
        key: keyFor(a.transportUrl),
      })),
    );
    // The source this series was last watched from comes first (inside the
    // filter), so the next episode keeps the same release.
    const series = this.seriesOf(type, id, seriesId);
    const remembered = preferRemembered(
      prefs.streams,
      this.seriesChoice(series)?.source,
    );
    // Badge matching gets a time budget so no stream title can hold up the
    // picker.
    // With badges off, an FR-Badges style's rules are not even tried; the
    // viewer's own still are (PR #155 review, F6).
    const rules = cleanBadgeRules(settings.badgeRules).filter(
      (r) => settings.badgesOn !== false || !isFrRule(r),
    );
    const badgeDeadline = Date.now() + 1500;
    // The viewer's own copies on their home servers come first.
    const home = (
      await this.services.homeStreams({ type, id }).catch(() => [])
    ).map((copy) => {
      const key = keyFor(`home|${copy.server.id}|${copy.itemId}`);
      boundedSet(
        this.streams,
        key,
        { url: copy.url, type, videoId: id, home: true },
        4000,
      );
      const resolution = Number.parseInt(copy.label.resolution) || 0;
      return {
        key,
        name: copy.server.name,
        title: `نسختك على ${copy.server.name}${copy.label.container ? ` · ${copy.label.container}` : ""}`,
        provider: copy.server.name,
        tier:
          resolution >= 2160
            ? "4K"
            : resolution >= 1080
              ? "1080p"
              : resolution >= 720
                ? "720p"
                : "SD",
        score: 1000,
        reasons: [
          { code: "home", label: "نسختك على خادمك المنزلي", points: 1000 },
        ],
        resolution,
        resolutionLabel: copy.label.resolution || "",
        codec: copy.label.codec,
        size: copy.label.size || null,
        sizeLabel: sizeLabel(copy.label.size || 0),
        home: true,
        supported: true,
        matches: true,
        badges: [{ label: "نسختك", color: "#4ADE80" }],
      };
    });
    const streams = [
      ...home,
      ...remembered.streams.map((s) => {
        const badges = ruleBadges(s, rules, badgeDeadline);
        return badges.length ? { ...s, badges } : s;
      }),
    ];
    const dropped = analysis.dropped.map((entry) => ({
      name: entry.stream.name || entry.stream.provider || "مصدر",
      provider: entry.stream.provider,
      reasons: entry.rejections,
    }));
    return {
      streams,
      groups: analysis.groups.map((group) => ({
        tier: group.tier,
        label: group.label,
        count: group.items.length,
      })),
      dropped,
      failures,
      late,
      providers: run.addons.length,
      safety: analysis.safety,
      mode: prefs.mode,
      modeFallback: prefs.modeFallback,
      filter: prefs.filter,
      order: settings.streamOrder === "addon" ? "addon" : "riwaq",
      remembered: remembered.remembered,
    };
  }
  /**
   * Addon subtitles for what is playing, labelled for the interface. The URL
   * stays in main behind an opaque key; the list is kept for ten minutes so
   * reopening the panel does not ask every addon again.
   */
  async getSubtitles({ type, id, streamKey }) {
    const cacheKey = JSON.stringify([type, id, streamKey || ""]);
    const hit = this.subtitleLists.get(cacheKey);
    if (hit && Date.now() - hit.at < 600000) return hit.list;
    const selected = this.streams.get(streamKey);
    const extras = { videoID: id };
    if (selected?.behaviorHints?.videoHash)
      extras.videoHash = selected.behaviorHints.videoHash;
    if (selected?.behaviorHints?.videoSize)
      extras.videoSize = selected.behaviorHints.videoSize;
    // Addons use the release filename to match the cut, not just the title.
    // Never derive it from a signed playback URL or forward a local directory.
    const filename = selected?.behaviorHints?.filename;
    if (
      typeof filename === "string" &&
      filename.length <= 512 &&
      !/[\u0000-\u001f\u007f]|^[a-z][a-z\d+.-]*:\/\//i.test(filename.trim())
    ) {
      const basename = filename.trim().split(/[\\/]/).at(-1);
      if (basename && basename !== "." && basename !== "..")
        extras.filename = basename;
    }
    const providers = this.enabled().filter((a) =>
      accepts(a.manifest, "subtitles", type, id),
    );
    let answered = 0;
    const results = await Promise.all(
      providers.map(async (a) => {
        try {
          const found =
            (
              await this.request(
                resourceUrl(a.transportUrl, "subtitles", type, id, extras),
                { timeout: 10000 },
              )
            ).subtitles || [];
          answered++;
          return found.map((s) => ({
            ...s,
            provider: a.manifest.name,
            origin: a.transportUrl,
          }));
        } catch {
          return [];
        }
      }),
    );
    const seen = new Set();
    // A stream's own subtitles belong to the addon that sent the stream.
    const streamAddon = selected?.addonKey
      ? (this.state.addons || []).find(
          (a) => keyFor(a.transportUrl) === selected.addonKey,
        )
      : null;
    const list = [
      ...(selected?.subtitles || []).map((s) => ({
        ...s,
        provider: "المصدر",
        origin: streamAddon?.transportUrl || "",
      })),
      ...results.flat(),
    ]
      .filter((s) => typeof s?.url === "string" && /^https?:\/\//i.test(s.url))
      .filter((s) => !seen.has(s.url) && seen.add(s.url))
      .map((s) => {
        const key = keyFor(s.url);
        const label = subtitleLabel(s);
        boundedSet(this.subtitles, key, s.url, 3000);
        boundedSet(this.subtitleOrigins, key, s.origin || "", 3000);
        boundedSet(
          this.subtitleInfo,
          key,
          { lang: s.lang || "und", label },
          3000,
        );
        return {
          key,
          lang: s.lang || "und",
          label,
          provider: String(s.provider || "").slice(0, 60),
          format: subtitleFormat(s.url),
        };
      });
    // A list is kept for ten minutes only when some addon answered: when
    // every one failed (a cold start, a network blip), the next ask retries.
    if (answered > 0 || !providers.length) {
      if (this.subtitleLists.size > 20)
        this.subtitleLists.delete(this.subtitleLists.keys().next().value);
      this.subtitleLists.set(cacheKey, { at: Date.now(), list });
    }
    return list;
  }

  /**
   * Main-process only (issue #157): the address of the configured addon that
   * supplied a subtitle key, while that addon is still installed and
   * enabled; "" otherwise. Saving a subtitle trusts a local origin only
   * through this, never because the subtitle's own address names one.
   */
  subtitleOrigin(key) {
    const origin = this.subtitleOrigins.get(key);
    if (!origin) return "";
    const addon = (this.state.addons || []).find(
      (a) => a.transportUrl === origin,
    );
    return addon && addon.enabled !== false ? origin : "";
  }

  /**
   * A title's theme song (core/theme-song.mjs): from main's own copy of the
   * title, a 30-second preview from iTunes or Deezer that clearly belongs to
   * it, or null. Kept a day per title, including "none"; a search that
   * failed everywhere is asked again next time.
   */
  /**
   * Intro, recap and credits times from TheIntroDB, or AniSkip for anime
   * (core/skip-online.mjs), only when the viewer turned it on. TheIntroDB's
   * key, when saved, stays in the encrypted provider store. Cached per
   * episode a day, answers of none too.
   */
  async skipTimes(videoId, { duration = 0 } = {}) {
    if (!this.state.settings.skipOnline) return [];
    const cache = (this.skipCache ||= new Map());
    const hit = cache.get(videoId);
    if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return hit.segments;
    const provider = this.state.providers?.theintrodb;
    const introDbKey = provider?.enabled !== false ? provider?.key || "" : "";
    // A failure is not remembered, so the next viewing asks again.
    const segments = await onlineSegments(videoId, {
      introDbKey,
      duration,
      fetchJson: (url, headers = {}) =>
        fetchJson(url, {
          timeout: 6000,
          redirect: "error",
          headers: {
            "User-Agent": `Riwaq/${String(this.version || "dev").replace(/[^\w.-]/g, "") || "dev"}`,
            ...headers,
          },
        }),
    });
    boundedSet(cache, videoId, { at: Date.now(), segments }, 300);
    return segments;
  }
  async themeSong({ type, id }) {
    const key = `${type}:${id}`;
    const meta = this.metas.get(key);
    if (!meta?.name) return null;
    const linked = this.spotify.publicState().connected;
    const trust = this.state.settings.themeSongTrust || "official";
    const cache = (this.themeSongs ||= new Map());
    const cacheKey = `${key}|${linked ? "s" : "-"}|${trust}`;
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < 86400000) return hit.song;
    let failed = 0;
    let asked = 0;
    const ask = (load, read) => {
      asked++;
      return load()
        .then(read)
        .catch((error) => {
          failed++;
          // Main logs it for the full diagnostic (never with an address).
          this.onThemeError?.(error?.message || String(error));
          return [];
        });
    };
    const get = (url) => () =>
      this.request(url, { timeout: 7000, redirect: "error" });
    const names = themeNames(meta);
    const named = { ...meta, name: names[0] || meta.name };
    // The official soundtrack and composers (Wikidata, keyless; TMDB's
    // composers come with the viewer's key).
    const official = officialMusicQuery(id)
      ? await this.credits
          .sparql(officialMusicQuery(id))
          .then(parseOfficialMusic)
          .catch((error) => {
            this.onThemeError?.(error?.message || String(error));
            return null;
          })
      : null;
    const composers = [
      ...new Set([...(meta.composers || []), ...(official?.composers || [])]),
    ].slice(0, 6);
    let preview = null;
    let full = null;
    // 1. A track from the title's own soundtrack album.
    if (official) {
      if (linked && official.spotify[0])
        full = pickOfficialTrack(
          await ask(
            () => this.spotify.albumTracks(official.spotify[0]),
            fromSpotifyAlbum,
          ),
          named,
        );
      if (official.apple[0])
        preview = pickOfficialTrack(
          await ask(get(itunesAlbumUrl(official.apple[0])), fromItunes),
          named,
        );
      if (!preview && official.deezer[0])
        preview = pickOfficialTrack(
          await ask(get(deezerAlbumUrl(official.deezer[0])), fromDeezer),
          named,
        );
    }
    // 2. A search, by the addon's or original name first (a translated name
    //    finds nothing), keeping only the composers' songs in official trust.
    const options = { composers, trust };
    for (const name of names) {
      if (preview && (full || !linked)) break;
      const each = { ...meta, name };
      for (const query of themeQueries(each)) {
        const [spotify, itunes, deezer] = await Promise.all([
          linked && !full
            ? ask(() => this.spotify.searchTracks(query), fromSpotify)
            : [],
          preview ? [] : ask(get(itunesUrl(query)), fromItunes),
          preview ? [] : ask(get(deezerUrl(query)), fromDeezer),
        ]);
        full ||= pickThemeSong(spotify, each, options);
        preview ||= pickThemeSong([...itunes, ...deezer], each, options);
        if (preview && (full || !linked)) break;
      }
    }
    // A preview Riwaq plays itself, and the full track when Spotify can.
    const song =
      preview || full
        ? {
            ...(preview || full),
            official: !!(preview || full).official,
            composer: composers[0] || "",
            ...(full
              ? {
                  spotifyUri: full.spotifyUri,
                  spotifyTrack: full.track,
                  spotifyArtist: full.artist,
                  spotifyOfficial: !!full.official,
                }
              : {}),
          }
        : null;
    if (song || failed < asked)
      boundedSet(cache, cacheKey, { at: Date.now(), song }, 300);
    return song;
  }

  configureUrl(key) {
    const url = webUrl(this.addon(key).transportUrl);
    if (onStremboxd(url)) return STREMBOXD_SITE;
    url.pathname = url.pathname.replace(/\/manifest\.json$/, "/configure");
    return url.toString();
  }
  /** Shareable addon list. Stremboxd addresses belong in encrypted backups. */
  exportAddonUrls() {
    return this.state.addons
      .map((addon) => addon.transportUrl)
      .filter((url) => !onStremboxd(url));
  }
}
