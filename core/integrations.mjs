import { fields } from "./undo.mjs";
import { onStremboxd, stremboxdAddress } from "./stremboxd.mjs";
import {
  ANILIST_API,
  LISTS_QUERY,
  MEDIA_QUERY,
  SAVE_ENTRY,
  VIEWER_QUERY,
  anilistAuthorize,
  anilistClientId,
  anilistLists,
  anilistProblem,
  anilistTarget,
  anilistToken,
  armAnilist,
  armLookup,
  nextListEntry,
  validTarget,
} from "./anime.mjs";
import {
  simklLists,
  simklPlaybackMark,
  simklPlaybacks,
  simklScrobbleBody,
} from "./simkl.mjs";

const SERVICES = ["trakt", "letterboxd", "simkl", "anilist"];

const POST = (body, headers = {}) => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
  redirect: "error",
});
const TRAKT_ACTIVATE = "https://trakt.tv/activate";
/**
 * Simkl (docs: api.simkl.org). AUTH V2 (2026-09) is an OAuth 2.0 device flow
 * with a public client ID and no secret; apps registered before it keep the
 * V1 PIN until Simkl retires it (announced for about April 2027). A V2
 * client ID asked for a PIN answers 400 "unauthorized_client", and a V1 one
 * asked for a device code 401 "invalid_client". Every request names the app
 * in `client_id`, `app-name` and `app-version` (required since 2026-04).
 */
const SIMKL_API = "https://api.simkl.com";
export const SIMKL_SCOPE = "media:read media:write";
export const SIMKL_DEVICE_GRANT =
  "urn:ietf:params:oauth:grant-type:device_code";
const SIMKL_PIN = "https://simkl.com/pin/";
const FORM = (fields, headers = {}) => ({
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
    ...headers,
  },
  body: new URLSearchParams(fields).toString(),
  redirect: "error",
});
/** Simkl's own activation page from its reply, or the usual one. */
function simklActivation(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (url.hostname === "simkl.com" || url.hostname.endsWith(".simkl.com"))
      ? url.toString()
      : SIMKL_PIN;
  } catch {
    return SIMKL_PIN;
  }
}
/** Simkl's refusals in words the viewer can act on; `status` stays. */
export function simklProblem(error) {
  const code = Number(/^HTTP (\d{3})$/.exec(error?.message || "")?.[1]);
  if (!code) return error;
  const said = (message) =>
    Object.assign(new Error(message), { status: code, code: error.code });
  if (error.code === "unauthorized_client" || error.code === "invalid_client")
    return said(
      `رفض Simkl معرّف التطبيق (${code}). تأكد من Client ID في إعدادات Simkl.`,
    );
  const text = {
    401: "انتهت جلسة Simkl أو أُلغيت (401). افصل الحساب واربطه من جديد.",
    403: "رفض Simkl الطلب (403). أعد ربط الحساب ليعطي رِواق صلاحية القراءة والكتابة.",
    429: "وصلت لحدّ طلبات Simkl اليومي أو طلبات كثيرة (429). جرّب لاحقاً.",
  }[code];
  return said(
    text ||
      (code >= 500
        ? `خوادم Simkl لا تستجيب الآن (${code}). جرّب بعد قليل.`
        : `ردّ Simkl برمز ${code}.`),
  );
}
/** Trakt's own activation page from its reply, or the usual one. */
function traktActivation(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (url.hostname === "trakt.tv" || url.hostname.endsWith(".trakt.tv"))
      ? url.toString()
      : TRAKT_ACTIVATE;
  } catch {
    return TRAKT_ACTIVATE;
  }
}
/**
 * Trakt's answers in words the viewer can act on. Without this an English
 * "HTTP 403" became the app's generic "could not complete" message. The
 * status stays on the error (`status`) for code that acts on it.
 */
export function traktProblem(error, stage = "api") {
  const code = Number(/^HTTP (\d{3})$/.exec(error?.message || "")?.[1]);
  if (!code) return error;
  const said = (message) => Object.assign(new Error(message), { status: code });
  if (stage === "connect" && (code === 401 || code === 403))
    return said(
      `رفض تراكت بيانات التطبيق (${code}). تحقق من Client ID وClient Secret في إعدادات تراكت، وأن التطبيق ما زال موجوداً في حسابك.`,
    );
  const text = {
    401: "انتهت جلسة تراكت أو أُلغيت (401). افصل الحساب واربطه من جديد.",
    403: "رفض تراكت الطلب (403). تحقق من Client ID في إعدادات تراكت، أو افصل الحساب واربطه من جديد.",
    404: "لم يجد تراكت ما طُلب (404).",
    420: "وصل حسابك في تراكت لحدّ الحساب المجاني (420).",
    423: "حساب تراكت مقفل أو موقوف (423). راجع حسابك على موقع تراكت.",
    426: "هذه الميزة تحتاج حساب VIP في تراكت (426).",
    429: "طلبات كثيرة على تراكت (429). انتظر دقيقة ثم أعد المحاولة.",
  }[code];
  return said(
    text ||
      (code >= 500
        ? `خوادم تراكت لا تستجيب الآن (${code}). جرّب بعد قليل.`
        : `ردّ تراكت برمز ${code}.`),
  );
}
const poster = (id) =>
  /^tt\d+$/.test(id || "")
    ? `https://images.metahub.space/poster/medium/${id}/img`
    : undefined;
function metaFrom(item, type) {
  const m = item.movie || item.show || item.anime || item;
  if (!/^tt\d+$/.test(m.ids?.imdb || "")) return null;
  return {
    id: m.ids.imdb,
    type,
    name: m.title || m.name,
    releaseInfo: String(m.year || ""),
    poster: poster(m.ids.imdb),
  };
}
/** A /sync/history body for one movie or episode, or null for other ids. */
export function historyBody(
  meta,
  videoId,
  watched_at = new Date().toISOString(),
) {
  if (!/^tt\d+$/.test(meta?.id || "")) return null;
  if (meta.type === "movie")
    return { movies: [{ ids: { imdb: meta.id }, watched_at }] };
  const match = String(videoId).match(/^tt\d+:(\d+):(\d+)$/);
  if (!match) return null;
  return {
    shows: [
      {
        ids: { imdb: meta.id },
        seasons: [
          {
            number: Number(match[1]),
            episodes: [{ number: Number(match[2]), watched_at }],
          },
        ],
      },
    ],
  };
}
/** A /scrobble body: movie, or show plus season/episode, with percent progress. */
export function scrobbleBody(meta, videoId, progress) {
  if (!/^tt\d+$/.test(meta?.id || "")) return null;
  const percent =
    Math.round(Math.min(100, Math.max(0, Number(progress) || 0)) * 100) / 100;
  if (meta.type === "movie")
    return { movie: { ids: { imdb: meta.id } }, progress: percent };
  const match = String(videoId).match(/^tt\d+:(\d+):(\d+)$/);
  if (!match) return null;
  return {
    show: { ids: { imdb: meta.id } },
    episode: { season: Number(match[1]), number: Number(match[2]) },
    progress: percent,
  };
}
// Trakt records a play when a stop arrives at or above this percentage.
export const SCROBBLE_WATCHED = 80;
// A write-ahead history entry is held while its scrobble is in flight. A hold
// older than this belonged to a session that never answered, so it is sent.
const HOLD_MS = 60000;
export function parseCsv(text) {
  if (typeof text !== "string" || text.length > 5_000_000)
    throw new Error("ملف CSV كبير جداً");
  const rows = [];
  let row = [],
    field = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw new Error("ملف CSV غير مكتمل");
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const headers = rows.shift() || [];
  if (!headers.includes("Name"))
    throw new Error(
      "اختر ملف watchlist.csv أو watched.csv أو diary.csv من تصدير Letterboxd",
    );
  return rows.map((r) =>
    Object.fromEntries(headers.map((h, i) => [h, r[i] || ""])),
  );
}
export class Integrations {
  constructor(client) {
    this.client = client;
    this.devices = new Map();
    this.refreshing = null;
    this.flushing = null;
    this.session = null;
    this.simklGeneration = 0;
    this.inflight = new Set();
  }
  publicState() {
    // Letterboxd (issue #170) is the Stremboxd addon the viewer pasted from
    // stremboxd.com: linked while one is installed, whoever installed it.
    const stremboxd = (this.client.state.addons || []).some((a) =>
      onStremboxd(a.transportUrl),
    );
    return SERVICES.map((id) => {
      const s = this.client.state.integrations?.[id] || {};
      const letterboxd = id === "letterboxd";
      return {
        id,
        configured: !letterboxd && !!(s.clientId || s.username),
        hasSecret: !!s.clientSecret,
        connected: letterboxd ? stremboxd : !!s.token?.access_token,
        username: letterboxd ? "" : s.username || "",
        lastSync: s.lastSync || null,
        trackHistory: !!s.trackHistory,
        scrobble: !!s.scrobble,
        pending: (s.pending || []).length,
        ...(id === "simkl"
          ? { trackingError: s.trackingError || "", resume: !!s.resume }
          : {}),
        // A link Riwaq built was retired (core/stremboxd.mjs): ask the
        // viewer to install the address from stremboxd.com, until one is.
        ...(letterboxd ? { relink: !!s.relink && !stremboxd } : {}),
        ...(id === "anilist"
          ? {
              expiresAt: s.token?.expiresAt || null,
              unmatched: s.unmatched || 0,
            }
          : {}),
      };
    });
  }
  get(id) {
    if (!SERVICES.includes(id)) throw new Error("منصة غير معروفة");
    return ((this.client.state.integrations ||= {})[id] ||= {});
  }
  /** True while `s` is the stored session for `id` (no entry is created). */
  current(id, s) {
    return this.client.state.integrations?.[id] === s;
  }
  save({
    id,
    clientId,
    clientSecret,
    username,
    trackHistory,
    scrobble,
    resume,
    relink,
  }) {
    // Issue #170: a Letterboxd user name was only ever kept to build a
    // Stremboxd address, which only stremboxd.com may issue. None is taken.
    if (username !== undefined)
      throw new Error(
        "رِواق لا يطلب اسم مستخدم Letterboxd. احصل على رابط إضافتك من stremboxd.com والصقه.",
      );
    if (id === "letterboxd") return this.dismissRelink(relink);
    let s = this.get(id);
    for (const value of [clientId, clientSecret])
      if (
        value !== undefined &&
        (typeof value !== "string" ||
          value.length > 4096 ||
          /[\r\n]/.test(value))
      )
        throw new Error("بيانات التطبيق غير صالحة");
    if (id === "anilist" && clientId?.trim() && !anilistClientId(clientId))
      throw new Error("Client ID في AniList أرقام فقط");
    const changed =
      (clientId?.trim() && s.clientId !== clientId.trim()) ||
      (clientSecret?.trim() && s.clientSecret !== clientSecret.trim());
    // One commit (sixth pass, V2): Codex saw a refused opt-in stay in
    // memory and reach a secrets backup and a later save. Refused, the
    // fields this changed go back (a token a provider rotated meanwhile is
    // kept), and so does an account the new credentials disconnected; that
    // account's remote revoke waits until the write is durable.
    let revoke;
    const was = {
      trackHistory: !!s.trackHistory,
      scrobble: !!s.scrobble,
      resume: !!s.resume,
    };
    const written = this.client.transact(() => {
      if (changed) {
        // New credentials end the old account: refused, the old one comes
        // back in place of the entry made here, unless that was changed.
        const saved = { clientId: s.clientId, clientSecret: s.clientSecret };
        const out = this.detach(id);
        revoke = out.revoke;
        s = this.get(id);
        Object.assign(s, saved);
        this.configure(s, id, {
          clientId,
          clientSecret,
          trackHistory,
          scrobble,
          resume,
        });
        const made = s;
        const after = JSON.stringify(made);
        return () => {
          const bag = this.client.state.integrations || {};
          if (bag[id] !== made || JSON.stringify(made) !== after) return;
          delete bag[id];
          out.undo();
        };
      }
      const seal = fields(s, [
        "clientId",
        "clientSecret",
        "trackHistory",
        "scrobble",
        "resume",
        "pending",
        "playbackSeen",
        "trackingError",
      ]);
      this.configure(s, id, {
        clientId,
        clientSecret,
        trackHistory,
        scrobble,
        resume,
      });
      const undo = seal();
      return () => {
        undo();
        // Tracking that is off again holds no queue (configure's rule).
        if (!s.trackHistory && s.pending?.length) s.pending = [];
      };
    });
    this.afterWrite(written, revoke);
    // Seventh pass, W2: a tracking choice turned on here sends nothing
    // until it is durable (a refused write turns it off again).
    const now = this.client.state.integrations?.[id];
    for (const flag of ["trackHistory", "scrobble", "resume"])
      if (now?.[flag] && (changed || !was[flag]))
        this.client.holdOptIn?.(`${id}:${flag}`, written);
    return this.client.publicState();
  }
  /**
   * True when `s` (the `id` integration) has opted in to `flag` and that
   * choice is durable (W2). Every tracking request asks this, not the
   * flag alone.
   */
  allows(id, s, flag = "trackHistory") {
    if (!s?.[flag] || this.client.optInPending?.(`${id}:${flag}`)) return false;
    // Scrobbling is a mode of history tracking: both choices must be kept.
    return flag !== "scrobble" || this.allows(id, s, "trackHistory");
  }
  /** The preference part of save(), on the integration `s`. */
  configure(s, id, { clientId, clientSecret, trackHistory, scrobble, resume }) {
    if (clientId?.trim()) s.clientId = clientId.trim();
    if (clientSecret?.trim()) s.clientSecret = clientSecret.trim();
    if (id === "trakt" && typeof trackHistory === "boolean") {
      s.trackHistory = trackHistory;
      if (!trackHistory) {
        s.pending = [];
        s.scrobble = false;
        this.session = null;
      }
    }
    // AniList progress is opt-in too; turning it off drops what is queued.
    if (id === "anilist" && typeof trackHistory === "boolean") {
      s.trackHistory = trackHistory && !!s.token;
      if (!s.trackHistory) s.pending = [];
    }
    if (id === "simkl" && typeof trackHistory === "boolean") {
      s.trackHistory = trackHistory && !!s.token?.access_token;
      if (!s.trackHistory) {
        this.simklGeneration++;
        this.simklSession = null;
        s.pending = [];
        s.trackingError = "";
      }
    }
    // Resume points read from Simkl join "continue watching": their own
    // consent, since they bring activity from elsewhere into this profile.
    if (id === "simkl" && typeof resume === "boolean") {
      s.resume = resume && !!s.token?.access_token;
      s.playbackSeen = {};
    }
    // Live scrobbling is a mode of history tracking, never a way around it.
    if (id === "trakt" && typeof scrobble === "boolean") {
      s.scrobble = scrobble && !!s.trackHistory;
      if (!s.scrobble) this.session = null;
    }
  }
  disconnect(id) {
    // A commit (sixth pass, V2): refused, the account comes back as it
    // was, and nothing was revoked: Simkl's revoke waits for the write.
    let revoke;
    const written = this.client.transact(() => {
      const out = this.detach(id);
      revoke = out.revoke;
      return out.undo;
    });
    this.afterWrite(written, revoke);
    return this.client.publicState();
  }
  /**
   * Letterboxd through Stremboxd (issue #170): installs the address the
   * viewer pasted from stremboxd.com through the normal addon install.
   * Riwaq never makes the address; it checks it (core/stremboxd.mjs),
   * reads its manifest like any addon's, and keeps it with the other
   * configured addons (main only, never on a page or in a plain backup).
   */
  async linkStremboxd(input) {
    this.client.profiles.gate("addons");
    const address = stremboxdAddress(input);
    await this.client.install(address);
    // The address from the site answers the notice for good.
    if (this.client.state.integrations?.letterboxd?.relink)
      this.dismissRelink(false);
    return this.client.publicState();
  }
  /** Closes the notice asking to install the address from stremboxd.com. */
  dismissRelink(relink) {
    if (relink !== false) throw new Error("لا يوجد ما يُحفظ لـ Letterboxd");
    if (this.client.state.integrations?.letterboxd?.relink)
      this.client.commit(["integrations"], () => {
        delete this.client.state.integrations.letterboxd.relink;
      });
    return this.client.publicState();
  }
  /**
   * Letterboxd's disconnect (issue #170): removes every Stremboxd addon, as
   * the Addons page would, and the notice. Imported CSV lists stay: they
   * are the viewer's own, not part of the addon.
   */
  detachStremboxd() {
    this.client.profiles.gate("addons");
    const state = this.client.state;
    const before = state.addons || [];
    const removed = before.filter((a) => onStremboxd(a.transportUrl));
    const entry = state.integrations?.letterboxd;
    state.addons = before.filter((a) => !onStremboxd(a.transportUrl));
    if (state.integrations) delete state.integrations.letterboxd;
    this.client.cache.clear();
    const undo = () => {
      const now = this.client.state;
      for (const addon of removed)
        if (!now.addons.some((a) => a.transportUrl === addon.transportUrl))
          now.addons.splice(
            Math.min(before.indexOf(addon), now.addons.length),
            0,
            addon,
          );
      const bag = (now.integrations ||= {});
      if (entry && !bag.letterboxd) bag.letterboxd = entry;
      this.client.cache.clear();
    };
    return { undo, revoke: undefined };
  }
  /** Runs `then` (an external effect) once `written` is durable. */
  afterWrite(written, then) {
    if (typeof then !== "function") return;
    Promise.resolve(written)
      .then(then, () => {})
      .catch(() => {});
  }
  /**
   * The local part of a disconnect, returning its undo and the remote
   * revoke to send once the write is durable (sixth pass, V2).
   */
  detach(id) {
    if (id === "letterboxd") return this.detachStremboxd();
    const s = this.get(id);
    const state = this.client.state;
    const owner = this.client.profiles.store.active;
    this.devices.delete(id);
    if (id === "simkl") {
      this.simklGeneration++;
      this.simklSession = null;
    }
    // Seventh pass, W5: the token revoked is the one the provider honours
    // when the disconnect is written. A refresh still out for this session
    // finishes first, since it retires the token this session had.
    const revoke =
      id === "simkl" && s.token?.v2 && s.token.access_token
        ? async () => {
            if (this.simklRefreshing?.session === s)
              await this.simklRefreshing.promise.catch(() => {});
            const access = s.token?.access_token;
            if (!access) return;
            await this.client
              .request(
                this.simklUrl("/oauth2/revoke", s),
                FORM(
                  { token: access, client_id: s.clientId },
                  this.simklHeaders(s),
                ),
              )
              .catch(() => {});
          }
        : undefined;
    const tokenAtDetach = s.token;
    if (id === "trakt") {
      this.session = null;
      // Disconnecting forgets the account's suggestions too.
      this.suggestions?.clear();
    }
    delete state.integrations[id];
    const lists = (state.connectedLists || []).filter((l) => l.service === id);
    state.connectedLists = (state.connectedLists || []).filter(
      (l) => l.service !== id,
    );
    this.client.cache.clear();
    const undo = () => {
      const now = this.client.state;
      const bag = (now.integrations ||= {});
      // Back, unless the service was connected again since (an empty
      // entry is only what get() leaves).
      if (bag[id] && Object.keys(bag[id]).length) return;
      bag[id] = s;
      // A refresh that answered while this disconnect was written left its
      // token on `s` (the provider retired the old one), or ended the
      // session. The session put back carries that, and is written again
      // on its own (a plain save), never the spent token (W5).
      if (s.token !== tokenAtDetach)
        queueMicrotask(() => {
          if (this.current(id, s))
            try {
              this.client.persist();
            } catch {
              // Written with the next save.
            }
        });
      const kept = this.client.ownerPart(owner, "connectedLists");
      if (Array.isArray(kept))
        for (const list of lists)
          if (!kept.some((l) => l.key === list.key && l.service === id))
            kept.push(list);
      this.client.cache.clear();
    };
    return { undo, revoke };
  }
  async begin(id = "trakt") {
    if (!["trakt", "simkl"].includes(id)) throw new Error("المنصة غير مدعومة");
    const s = this.get(id);
    if (!s.clientId || (id === "trakt" && !s.clientSecret))
      throw new Error("احفظ بيانات تطبيق المنصة أولاً");
    const data =
      id === "trakt"
        ? await this.client
            .request(
              "https://auth.trakt.tv/oauth/device/code",
              POST({ client_id: s.clientId }, this.traktHeaders(s)),
            )
            .catch((error) => {
              throw traktProblem(error, "connect");
            })
        : await this.simklDevice(s);
    if (!data.user_code) throw new Error("تعذّر الحصول على رمز الربط");
    const interval = Math.max(5, Number(data.interval) || 5);
    this.devices.set(id, {
      ...data,
      session: s,
      interval,
      expires:
        Date.now() + Math.min(Number(data.expires_in) || 600, 1800) * 1000,
      next: Date.now() + interval * 1000,
    });
    return {
      id,
      code: data.user_code,
      interval,
      url:
        id === "trakt"
          ? traktActivation(data.verification_url)
          : data.v2
            ? simklActivation(
                data.verification_uri_complete || data.verification_uri,
              )
            : SIMKL_PIN,
      expiresIn: data.expires_in || 600,
    };
  }
  async poll(id = "trakt") {
    const d = this.devices.get(id),
      s = this.get(id);
    if (!d || d.session !== s || Date.now() > d.expires) {
      this.devices.delete(id);
      throw new Error("انتهت صلاحية رمز الربط. ابدأ من جديد.");
    }
    if (d.busy || Date.now() < d.next)
      return { pending: true, interval: d.interval };
    d.busy = true;
    d.next = Date.now() + d.interval * 1000;
    try {
      const token =
        id === "trakt"
          ? await this.client.request(
              "https://auth.trakt.tv/oauth/device/token",
              POST(
                {
                  code: d.device_code,
                  client_id: s.clientId,
                  client_secret: s.clientSecret,
                },
                this.traktHeaders(s),
              ),
            )
          : d.v2
            ? await this.client.request(
                this.simklUrl("/oauth2/token", s),
                FORM(
                  {
                    grant_type: SIMKL_DEVICE_GRANT,
                    device_code: d.device_code,
                    client_id: s.clientId,
                  },
                  this.simklHeaders(s),
                ),
              )
            : await this.simkl(
                `/oauth/pin/${encodeURIComponent(d.user_code)}`,
                false,
              );
      if (!token?.access_token) return { pending: true, interval: d.interval };
      if (this.get(id) !== s || this.devices.get(id) !== d)
        return { cancelled: true };
      if (id === "simkl") {
        // A fresh interactive grant may belong to a different person even
        // with the same app ID. Old activity and consent cannot follow it.
        this.simklGeneration++;
        this.simklSession = null;
        s.trackHistory = false;
        s.resume = false;
        s.playbackSeen = {};
        s.pending = [];
        s.trackingError = "";
        this.client.state.connectedLists = (
          this.client.state.connectedLists || []
        ).filter((l) => l.service !== id);
      }
      s.token = {
        ...token,
        created_at: token.created_at || Math.floor(Date.now() / 1000),
        ...(d.v2 ? { v2: true } : {}),
      };
      this.devices.delete(id);
      this.client.persist();
      return { connected: true, state: this.client.publicState() };
    } catch (error) {
      // RFC 8628 answers (Simkl V2): wait, wait longer, or start again.
      if (error.code === "slow_down") {
        d.interval += 5;
        d.next = Date.now() + d.interval * 1000;
        return { pending: true, interval: d.interval };
      }
      if (error.code === "expired_token") {
        this.devices.delete(id);
        throw new Error("انتهت صلاحية رمز الربط. ابدأ من جديد.");
      }
      if (error.code === "access_denied") {
        this.devices.delete(id);
        throw new Error(
          "رُفض الربط من صفحة Simkl. ابدأ من جديد إذا كان ذلك بالخطأ.",
        );
      }
      if (
        error.message === "HTTP 400" &&
        (!error.code || error.code === "authorization_pending")
      )
        return { pending: true, interval: d.interval };
      if (error.message === "HTTP 429") {
        d.interval += 5;
        d.next = Date.now() + d.interval * 1000;
        return { pending: true, interval: d.interval };
      }
      this.devices.delete(id);
      // Trakt's device answers: 404 unknown code, 409 already used, 410
      // expired, 418 denied by the viewer.
      const why = {
        "HTTP 404": "لم يتعرف تراكت على رمز الربط. ابدأ من جديد.",
        "HTTP 409": "استُخدم رمز الربط من قبل. ابدأ من جديد.",
        "HTTP 410": "انتهت صلاحية رمز الربط. ابدأ من جديد.",
        "HTTP 418":
          "رُفض الربط من صفحة تراكت. ابدأ من جديد إذا كان ذلك بالخطأ.",
      }[error.message];
      if (why) throw new Error(why);
      if (/^HTTP \d{3}$/.test(error.message))
        throw id === "simkl"
          ? simklProblem(error)
          : traktProblem(error, "connect");
      throw new Error("تعذّر الربط أو تم رفضه. ابدأ من جديد.");
    } finally {
      d.busy = false;
    }
  }
  async trakt(path, body, method) {
    const s = this.get("trakt");
    if (!s.token) throw new Error("اربط حساب Trakt أولاً");
    if (
      s.token.expires_in &&
      (s.token.created_at + s.token.expires_in) * 1000 < Date.now() + 60000
    ) {
      if (!this.refreshing)
        this.refreshing = (async () => {
          const used = s.token.refresh_token;
          const token = await this.client
            .request(
              "https://auth.trakt.tv/oauth/token",
              POST(
                {
                  refresh_token: s.token.refresh_token,
                  client_id: s.clientId,
                  client_secret: s.clientSecret,
                  redirect_uri: "urn:ietf:wg:oauth:2.0:oob",
                  grant_type: "refresh_token",
                },
                this.traktHeaders(s),
              ),
            )
            .catch((error) => {
              throw traktProblem(error);
            });
          if (!token.access_token || !token.refresh_token)
            throw new Error("أعد ربط Trakt");
          // Seventh pass, W5: Trakt's refresh token is single use, so the
          // new pair belongs to this session object even when a disconnect
          // is being written (a refused one then puts back a working pair).
          // Another refresh or a new sign-in since keeps its own.
          if (s.token?.refresh_token !== used)
            throw new Error("تغير الحساب أثناء الطلب");
          s.token = {
            ...token,
            created_at: token.created_at || Math.floor(Date.now() / 1000),
          };
          if (!this.current("trakt", s))
            throw new Error("تغير الحساب أثناء الطلب");
          this.client.persist();
        })().finally(() => {
          this.refreshing = null;
        });
      await this.refreshing;
    }
    const options =
      method === "DELETE"
        ? { method: "DELETE", redirect: "error" }
        : body
          ? POST(body)
          : { redirect: "error" };
    return this.client
      .request("https://api.trakt.tv" + path, {
        ...options,
        headers: {
          ...options.headers,
          ...this.traktHeaders(s),
          Authorization: `Bearer ${s.token.access_token}`,
        },
      })
      .catch((error) => {
        throw traktProblem(error);
      });
  }
  /**
   * Trakt sits behind Cloudflare, which answers 403 to requests without a
   * User-Agent naming the app. Every Trakt request carries one.
   */
  traktHeaders(s = this.get("trakt")) {
    return {
      "User-Agent": `Riwaq/${String(this.client.version || "dev").replace(/[^\w.-]/g, "")} (+https://github.com/ABADIOSA/riwaq)`,
      "trakt-api-version": "2",
      "trakt-api-key": s.clientId,
    };
  }
  /**
   * Trakt's suggestions for the signed-in viewer, films or series. Read
   * only, never sent anywhere, and kept for 30 minutes per account. Titles
   * without an IMDb ID are dropped, since addons open titles by it.
   */
  async recommendations(kind = "movies", { force = false } = {}) {
    if (!["movies", "shows"].includes(kind))
      throw new Error("نوع الاقتراحات غير معروف");
    const s = this.get("trakt");
    if (!s.token?.access_token) return { connected: false, metas: [] };
    const cache = (this.suggestions ||= new Map());
    const key = `${s.username || ""}:${kind}`;
    const hit = cache.get(key);
    if (!force && hit && Date.now() - hit.at < 1800000) return hit.value;
    const result = await this.trakt(
      `/recommendations/${kind}?ignore_collected=true&ignore_watchlisted=false&limit=40`,
    );
    // A reply may only fill the account that asked for it.
    if (this.get("trakt") !== s) throw new Error("تغير الحساب أثناء الطلب");
    if (!Array.isArray(result)) throw new Error("استجابة Trakt غير صالحة");
    const type = kind === "movies" ? "movie" : "series";
    const value = {
      connected: true,
      username: s.username || "",
      metas: this.client.adultFilter(
        result.map((e) => metaFrom(e, type)).filter(Boolean),
      ),
    };
    cache.set(key, { at: Date.now(), value });
    return value;
  }
  /** "Not interested": Trakt stops suggesting the title to this account. */
  async hideRecommendation(kind, id) {
    if (!["movies", "shows"].includes(kind) || !/^tt\d{5,12}$/.test(id || ""))
      throw new Error("العنوان غير صالح");
    const s = this.get("trakt");
    if (!s.token?.access_token) throw new Error("اربط حساب Trakt أولاً");
    await this.trakt(`/recommendations/${kind}/${id}`, null, "DELETE");
    if (this.get("trakt") !== s) throw new Error("تغير الحساب أثناء الطلب");
    const hit = this.suggestions?.get(`${s.username || ""}:${kind}`);
    if (hit)
      hit.value = {
        ...hit.value,
        metas: hit.value.metas.filter((m) => m.id !== id),
      };
    return true;
  }
  /** A Simkl API address naming the app, as Simkl requires on every call. */
  simklUrl(path, s = this.get("simkl")) {
    const url = new URL(path, SIMKL_API);
    url.searchParams.set("client_id", s.clientId || "");
    url.searchParams.set("app-name", "riwaq");
    url.searchParams.set(
      "app-version",
      String(this.client.version || "dev").replace(/[^\w.-]/g, ""),
    );
    return url.toString();
  }
  simklHeaders(s = this.get("simkl")) {
    return {
      "User-Agent": this.traktHeaders(s)["User-Agent"],
      "simkl-api-key": s.clientId || "",
    };
  }
  /**
   * A device code: AUTH V2 first; a client registered for V1 is refused
   * there with 401 and gets its PIN instead.
   */
  async simklDevice(s) {
    try {
      const data = await this.client.request(
        this.simklUrl("/oauth2/device", s),
        FORM(
          { client_id: s.clientId, scope: SIMKL_SCOPE },
          this.simklHeaders(s),
        ),
      );
      return { ...data, v2: true };
    } catch (error) {
      if (error.status !== 401 && error.code !== "invalid_client")
        throw simklProblem(error);
      return this.simkl("/oauth/pin", false);
    }
  }
  /**
   * A fresh V2 access token (they last seven days); one refresh at a time,
   * since a refresh retires the previous token. A refused refresh ends the
   * session: the token goes, the client ID stays.
   */
  simklRefresh(s) {
    if (this.simklRefreshing?.session === s)
      return this.simklRefreshing.promise;
    const job = { session: s };
    const used = s.token?.refresh_token;
    job.promise = (async () => {
      try {
        const token = await this.client.request(
          this.simklUrl("/oauth2/token", s),
          FORM(
            {
              grant_type: "refresh_token",
              refresh_token: s.token.refresh_token,
              client_id: s.clientId,
            },
            this.simklHeaders(s),
          ),
        );
        if (!token?.access_token) throw new Error("HTTP 401");
        // Seventh pass, W5: by now Simkl has retired the token this
        // session had. The new one is kept on the session object whatever
        // happened locally meanwhile: a disconnect being written puts it
        // back with a working token if refused, and revokes this one if
        // written. Only the current session is written now.
        if (!s.token || s.token.refresh_token !== used) return;
        s.token = {
          ...s.token,
          ...token,
          refresh_token: token.refresh_token || s.token.refresh_token,
          created_at: Math.floor(Date.now() / 1000),
          v2: true,
        };
        if (this.current("simkl", s)) this.client.persist();
      } catch (error) {
        if (
          [400, 401].includes(error.status) &&
          s.token &&
          s.token.refresh_token === used
        ) {
          // Refused: this session is over wherever it is (a disconnect
          // refused later puts it back without a token, asking to link).
          delete s.token;
          if (this.current("simkl", s)) this.client.persist();
          throw new Error("انتهت جلسة Simkl. اربط الحساب من جديد.");
        }
        throw simklProblem(error);
      } finally {
        if (this.simklRefreshing === job) this.simklRefreshing = null;
      }
    })();
    this.simklRefreshing = job;
    return job.promise;
  }
  async simkl(
    path,
    authed = true,
    retried = false,
    body,
    account = this.get("simkl"),
    allowed = () => true,
  ) {
    const s = account;
    if (authed && !s.token) throw new Error("اربط حساب Simkl أولاً");
    const expires =
      (Number(s.token?.created_at) || 0) + (Number(s.token?.expires_in) || 0);
    if (
      authed &&
      s.token.v2 &&
      s.token.refresh_token &&
      s.token.expires_in &&
      Date.now() / 1000 > expires - 300
    )
      await this.simklRefresh(s);
    if (this.client.state.integrations?.simkl !== s || !allowed())
      throw new Error("تغير الحساب أثناء المزامنة");
    try {
      const headers = {
        ...this.simklHeaders(s),
        ...(authed ? { Authorization: `Bearer ${s.token.access_token}` } : {}),
      };
      return await this.client.request(
        this.simklUrl(path, s),
        body === undefined
          ? {
              redirect: "error",
              headers,
            }
          : POST(body, headers),
      );
    } catch (error) {
      if (
        authed &&
        !retried &&
        error.status === 401 &&
        s.token?.v2 &&
        s.token.refresh_token
      ) {
        await this.simklRefresh(s);
        return this.simkl(path, authed, true, body, s, allowed);
      }
      throw simklProblem(error);
    }
  }
  async sync(id) {
    // Issue #170: nothing to sync for Letterboxd. The Stremboxd addon the
    // viewer pasted serves its own lists; Riwaq never builds an address
    // and sends nothing to Stremboxd here.
    if (id === "letterboxd")
      throw new Error(
        "قوائم Letterboxd تأتي من إضافة Stremboxd نفسها. لتغييرها احصل على رابط جديد من stremboxd.com والصقه.",
      );
    const s = this.get(id);
    const owner = this.client.profiles.store.active;
    let lists = [];
    let resume = null;
    if (id === "trakt") {
      const profile = await this.trakt("/users/settings");
      s.username = profile.user?.username || profile.user?.name || "Trakt";
      for (const kind of ["movies", "shows"]) {
        let entries = [];
        for (let page = 1; page <= 10; page++) {
          const result = await this.trakt(
            `/sync/watchlist/${kind}?page=${page}&limit=100`,
          );
          if (!Array.isArray(result))
            throw new Error("استجابة مكتبة Trakt غير صالحة");
          entries.push(...result);
          if (result.length < 100) break;
        }
        lists.push({
          key: `trakt-${kind}`,
          service: id,
          name: `Trakt · ${kind === "movies" ? "أفلام للمشاهدة" : "مسلسلات للمشاهدة"}`,
          metas: entries
            .map((e) => metaFrom(e, kind === "movies" ? "movie" : "series"))
            .filter(Boolean),
        });
      }
      await this.flushHistory().catch(() => {});
    } else if (id === "anilist") {
      if (!s.token?.access_token) throw new Error("اربط حساب AniList أولاً");
      const viewer = await this.anilist(VIEWER_QUERY);
      s.username = String(viewer?.Viewer?.name || s.username || "AniList");
      s.userId = Number(viewer?.Viewer?.id) || s.userId;
      const data = await this.anilist(LISTS_QUERY, { userId: s.userId });
      if (!Array.isArray(data?.MediaListCollection?.lists))
        throw new Error("استجابة مكتبة AniList غير صالحة");
      lists = anilistLists(data?.MediaListCollection);
      await this.flushAnilist().catch(() => {});
    } else if (id === "simkl") {
      lists = simklLists(await this.simkl("/sync/all-items"));
      await this.flushSimkl();
      if (this.allows("simkl", s, "resume"))
        resume = await this.simklPlayback(s, owner);
    }
    if (this.get(id) !== s) throw new Error("تغير الحساب أثناء المزامنة");
    if (this.client.profiles.store.active !== owner)
      throw new Error(
        "تغير الملف الشخصي أثناء المزامنة؛ أعد المحاولة من الملف المطلوب",
      );
    // Written only now: the same account, and the profile that asked.
    if (resume && this.allows("simkl", s, "resume")) {
      this.client.importResume(resume.points);
      s.playbackSeen = {
        ...Object.fromEntries(Object.entries(s.playbackSeen || {}).slice(-19)),
        [owner]: resume.mark,
      };
    }
    this.client.state.connectedLists = [
      ...(this.client.state.connectedLists || []).filter(
        (l) => l.service !== id,
      ),
      ...lists,
    ];
    s.lastSync = Date.now();
    this.client.persist();
    return this.client.publicState();
  }
  /**
   * Simkl's paused sessions (issue #92), read only when its activities say
   * playback changed since this profile last read them, as Simkl asks.
   */
  async simklPlayback(s, owner) {
    const mark = simklPlaybackMark(
      await this.simkl("/sync/activities", true, false, undefined, s),
    );
    if (mark && s.playbackSeen?.[owner] === mark) return null;
    const points = simklPlaybacks(
      await this.simkl("/sync/playback", true, false, undefined, s),
    );
    return { mark, points };
  }
  queueHistory(meta, videoId, position, duration) {
    this.queueAnilist(meta, videoId, position, duration);
    const s = this.get("trakt");
    if (
      !s.token ||
      !this.allows("trakt", s) ||
      duration < 30 ||
      position / duration < 0.9 ||
      !/^tt\d+$/.test(meta.id)
    )
      return;
    // In scrobble mode the stop event records the play. Queuing it here too
    // would give the viewer two plays for one viewing.
    if (s.scrobble) return;
    const body = historyBody(meta, videoId);
    if (body) this.enqueueHistory(`${meta.type}:${videoId}`, body);
  }
  enqueueHistory(key, body, { hold = false, flush = true } = {}) {
    const s = this.get("trakt");
    if (s.sent?.includes(key) || s.pending?.some((e) => e.key === key))
      return null;
    const entry = { key, body };
    if (hold) entry.heldAt = Date.now();
    s.pending = [...(s.pending || []), entry].slice(-500);
    this.client.persist();
    if (flush) this.flushHistory().catch(() => {});
    return entry;
  }
  /**
   * Follows the player and turns its state into scrobble start, pause and
   * stop. Called on every player update, so it only acts on transitions.
   */
  observePlayback(player) {
    this.observeSimkl(player);
    // Read, never create: this runs on every player frame.
    const s = this.client.state.integrations?.trakt;
    if (!s?.token || !this.allows("trakt", s, "scrobble")) {
      this.session = null;
      return;
    }
    const meta = player?.meta;
    const eligible =
      !!meta &&
      !player.live &&
      ["movie", "series"].includes(meta.type) &&
      !!scrobbleBody(meta, player.videoId, 0);
    const key = eligible ? `${meta.type}:${player.videoId}` : null;
    const progress =
      player?.duration > 0 ? (player.position / player.duration) * 100 : 0;
    if (this.session && this.session.key !== key) {
      if (this.session.state === "playing" || this.session.state === "paused")
        this.sendScrobble("stop", { ...this.session });
      this.session = null;
    }
    if (!key) return;
    if (!this.session)
      this.session = {
        key,
        meta,
        videoId: player.videoId,
        state: "idle",
        progress: 0,
      };
    // The player keeps its last position when it stops, and that final frame
    // is the one that says how far the viewer got. Skipping to the end and
    // closing straight away must still count as watched.
    if (player.duration > 0) this.session.progress = progress;
    const want = !player.active
      ? "stopped"
      : player.loading || !(player.duration > 0)
        ? null
        : player.pause
          ? "paused"
          : "playing";
    if (!want || want === this.session.state) return;
    if (want === "stopped" && this.session.state === "idle") {
      // Playback that never started has nothing to stop.
      this.session.state = "stopped";
      return;
    }
    if (want === "paused" && this.session.state === "idle") return;
    this.session.state = want;
    this.sendScrobble(
      want === "playing" ? "start" : want === "paused" ? "pause" : "stop",
      { ...this.session },
    );
  }
  /** Simkl receives actions, never heartbeats; its server advances playback. */
  observeSimkl(player) {
    const s = this.client.state.integrations?.simkl;
    if (!s?.token?.access_token || !this.allows("simkl", s)) {
      this.simklSession = null;
      return;
    }
    const progress =
      player?.duration > 0 ? (player.position / player.duration) * 100 : 0;
    const eligible =
      !player?.live &&
      simklScrobbleBody(player?.meta, player?.videoId, progress);
    const key = eligible ? `${player.meta.type}:${player.videoId}` : null;
    let session = this.simklSession;
    if (session && session.key !== key) {
      if (["playing", "paused"].includes(session.state))
        this.sendSimkl("stop", session);
      session = this.simklSession = null;
    }
    if (!key) return;
    session ||= this.simklSession = {
      key,
      meta: { id: player.meta.id, type: player.meta.type },
      videoId: player.videoId,
      state: "idle",
      progress: 0,
    };
    if (player.duration > 0) session.progress = progress;
    const want = !player.active
      ? "stopped"
      : player.loading || !(player.duration > 0)
        ? null
        : player.pause
          ? "paused"
          : "playing";
    if (
      !want ||
      want === session.state ||
      (want === "paused" && session.state === "idle")
    )
      return;
    const wasIdle = session.state === "idle";
    session.state = want;
    if (want === "stopped" && wasIdle) return;
    this.sendSimkl(
      want === "playing" ? "start" : want === "paused" ? "pause" : "stop",
      { ...session },
    );
  }
  sendSimkl(event, session) {
    const account = this.client.state.integrations?.simkl;
    const generation = this.simklGeneration;
    const allowed = () =>
      this.client.state.integrations?.simkl === account &&
      this.allows("simkl", account) &&
      this.simklGeneration === generation;
    const body = simklScrobbleBody(
      session.meta,
      session.videoId,
      session.progress,
    );
    if (!body || !allowed()) return Promise.resolve();
    // Serializing prevents an older start from overtaking pause/stop.
    const job = (this.simklTail || Promise.resolve()).then(async () => {
      if (!allowed()) return;
      try {
        await this.simkl(
          `/scrobble/${event}`,
          true,
          false,
          body,
          account,
          allowed,
        );
        if (allowed()) {
          account.trackingError = "";
          if (event === "stop")
            account.pending = (account.pending || []).filter(
              (e) => e.key !== session.key,
            );
          this.client.persist();
        }
      } catch (error) {
        if (!allowed()) return;
        if (event === "stop" && error.status === 409) {
          account.pending = (account.pending || []).filter(
            (e) => e.key !== session.key,
          );
          account.trackingError = "";
          this.client.persist();
          return;
        }
        account.trackingError =
          "تعذّر إرسال التتبع إلى Simkl؛ جرّب المزامنة لاحقاً.";
        // Never replay stale starts after a restart. Only final positions wait
        // for an explicit sync; regenerating the body also validates backups.
        if (event === "stop")
          account.pending = [
            ...(account.pending || []).filter((e) => e.key !== session.key),
            {
              key: session.key,
              meta: session.meta,
              videoId: session.videoId,
              progress: session.progress,
            },
          ].slice(-100);
        this.client.persist();
      }
    });
    this.simklTail = job.catch(() => {});
    this.inflight.add(job);
    job.finally(() => this.inflight.delete(job)).catch(() => {});
    return job;
  }
  async flushSimkl() {
    const account = this.client.state.integrations?.simkl;
    if (!this.allows("simkl", account) || !account.token?.access_token) return;
    if (this.simklFlushing) return this.simklFlushing;
    this.simklFlushing = (async () => {
      for (const entry of [...(account.pending || [])]) {
        if (
          this.simklSession?.key === entry.key &&
          ["playing", "paused"].includes(this.simklSession.state)
        )
          continue;
        if (
          this.client.state.integrations?.simkl !== account ||
          !this.allows("simkl", account)
        )
          break;
        // Remove first: a failed stop is requeued by sendSimkl.
        account.pending = account.pending.filter((e) => e !== entry);
        await this.sendSimkl("stop", entry);
        if (account.pending.some((e) => e.key === entry.key)) break;
      }
      if (this.client.state.integrations?.simkl === account)
        this.client.persist();
    })().finally(() => {
      this.simklFlushing = null;
    });
    return this.simklFlushing;
  }
  sendScrobble(event, session) {
    const body = scrobbleBody(session.meta, session.videoId, session.progress);
    if (!body) return Promise.resolve();
    if (
      !this.allows("trakt", this.client.state.integrations?.trakt, "scrobble")
    )
      return Promise.resolve();
    // History is account-scoped. A reply that arrives after the viewer
    // disconnected or switched Trakt accounts must not write into the new one.
    const account = this.client.state.integrations?.trakt;
    const watched = event === "stop" && session.progress >= SCROBBLE_WATCHED;
    // Write ahead: a play Trakt should record is queued before the request,
    // held so the history queue does not send it too. If the request never
    // lands, the hold lapses and the queue delivers it later.
    const entry = watched
      ? this.enqueueHistory(
          session.key,
          historyBody(session.meta, session.videoId),
          {
            hold: true,
            flush: false,
          },
        )
      : null;
    const settle = (recorded) => {
      const s = this.client.state.integrations?.trakt;
      if (!s || s !== account) return;
      if (recorded) {
        s.pending = (s.pending || []).filter((e) => e !== entry);
        if (!s.sent?.includes(session.key))
          s.sent = [...(s.sent || []), session.key].slice(-5000);
        this.client.persist();
      } else if (entry) {
        delete entry.heldAt;
        this.client.persist();
        this.flushHistory().catch(() => {});
      }
    };
    const job = this.trakt(`/scrobble/${event}`, body).then(
      () => watched && settle(true),
      // 409 means Trakt already recorded this play moments ago.
      (error) =>
        watched && settle(error.status === 409 || error.message === "HTTP 409"),
    );
    this.inflight.add(job);
    job.finally(() => this.inflight.delete(job));
    return job;
  }
  /** Lets in-flight scrobbles finish before the app quits, within a limit. */
  async settle(timeout = 3000) {
    if (!this.inflight.size) return;
    let timer;
    await Promise.race([
      Promise.allSettled([...this.inflight]),
      new Promise((resolve) => {
        timer = setTimeout(resolve, timeout);
      }),
    ]);
    clearTimeout(timer);
  }
  async flushHistory() {
    if (this.flushing) return this.flushing;
    const s = this.get("trakt");
    if (!this.allows("trakt", s) || !s.token) return;
    this.flushing = (async () => {
      for (const entry of [...(s.pending || [])]) {
        if (this.get("trakt") !== s || !this.allows("trakt", s)) break;
        if (entry.heldAt && Date.now() - entry.heldAt < HOLD_MS) continue;
        const result = await this.trakt("/sync/history", entry.body);
        if (!(result.added?.movies || result.added?.episodes)) break;
        s.pending = s.pending.filter((e) => e !== entry);
        s.sent = [...(s.sent || []), entry.key].slice(-5000);
        this.client.persist();
      }
    })().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }
  /** AniList's authorize page for the viewer's saved client ID. */
  anilistAuthorizeUrl() {
    return anilistAuthorize(this.get("anilist").clientId);
  }
  /**
   * Signs in with the token the viewer copied from AniList's PIN page. The
   * token is checked by reading the viewer's name before it is kept.
   */
  async anilistConnect(text) {
    const s = this.get("anilist");
    if (!s.clientId)
      throw new Error("احفظ Client ID من تطبيقك في AniList أولاً");
    const token = anilistToken(text);
    if (!token)
      throw new Error("هذا ليس رمز AniList؛ انسخ الرمز كاملاً من الصفحة");
    if (token.expiresAt && token.expiresAt < Date.now())
      throw new Error("انتهت صلاحية هذا الرمز؛ اطلب رمزاً جديداً");
    const viewer = await this.anilist(VIEWER_QUERY, {}, token.access_token);
    if (this.get("anilist") !== s) throw new Error("تغير الحساب أثناء الربط");
    if (!Number.isInteger(viewer?.Viewer?.id))
      throw new Error("لم يتعرف AniList على هذا الرمز");
    // A commit (sixth pass, V2): the pasted token is the viewer's own, so a
    // refused write puts the account back as it was.
    await this.client.transact(() => {
      const seal = fields(s, [
        "token",
        "userId",
        "username",
        "pending",
        "sent",
        "unmatched",
      ]);
      s.token = token;
      s.userId = viewer.Viewer.id;
      s.username = String(viewer.Viewer.name || "AniList").slice(0, 60);
      s.pending = [];
      s.sent = [];
      s.unmatched = 0;
      return seal();
    });
    return this.client.publicState();
  }
  /** One GraphQL call with the viewer's token; refusals read in Arabic. */
  async anilist(query, variables = {}, token) {
    // Read, never create: a disconnect mid-queue must not leave an account.
    const bearer =
      token || this.client.state.integrations?.anilist?.token?.access_token;
    if (!bearer) throw new Error("اربط حساب AniList أولاً");
    let result;
    try {
      result = await this.client.request(
        ANILIST_API,
        POST(
          { query, variables },
          { Accept: "application/json", Authorization: `Bearer ${bearer}` },
        ),
      );
    } catch (error) {
      throw anilistProblem(error);
    }
    if (Array.isArray(result?.errors) && result.errors.length) {
      const first = result.errors[0] || {};
      throw anilistProblem({
        status: Number(first.status) || 400,
        message: String(first.message || "").slice(0, 200),
      });
    }
    return result?.data || {};
  }
  /**
   * A finished anime episode joins AniList's queue when the viewer turned
   * tracking on. Only IDs that name the work on AniList's side are queued.
   */
  queueAnilist(meta, videoId, position, duration) {
    // Read, never create: this runs on every saved position.
    const s = this.client.state.integrations?.anilist;
    if (
      !s?.token?.access_token ||
      !this.allows("anilist", s) ||
      !(duration >= 30) ||
      position / duration < 0.9
    )
      return;
    const target = anilistTarget(meta, videoId);
    if (!target) return;
    const key = `${target.source}:${target.id}:${target.episode}`;
    if (s.sent?.includes(key)) return;
    if (s.pending?.some((e) => e.key === key)) {
      this.flushAnilist().catch(() => {});
      return;
    }
    s.pending = [...(s.pending || []), { key, ...target }].slice(-200);
    this.client.persist();
    this.flushAnilist().catch(() => {});
  }
  /** The AniList ID behind a queued entry, or 0 when nothing maps to it. */
  async anilistMedia(entry) {
    if (entry.source === "anilist" || entry.source === "mal") {
      const data = await this.anilist(
        MEDIA_QUERY,
        entry.source === "anilist" ? { id: entry.id } : { idMal: entry.id },
      );
      return data?.Media || null;
    }
    const url = armLookup(entry);
    if (!url) return null;
    let body;
    try {
      body = await this.client.request(url, { redirect: "error" });
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
    const id = armAnilist(body);
    if (!id) return null;
    return (await this.anilist(MEDIA_QUERY, { id }))?.Media || null;
  }
  /**
   * Sends queued episodes in order. A reply only ever writes into the
   * account that sent it; a rate limit pauses the queue for a minute.
   */
  async flushAnilist() {
    if (this.anilistFlushing) return this.anilistFlushing;
    const s = this.client.state.integrations?.anilist;
    if (!this.allows("anilist", s) || !s.token?.access_token) return;
    if (s.retryAt && Date.now() < s.retryAt) return;
    this.anilistFlushing = (async () => {
      for (const entry of [...(s.pending || [])]) {
        if (
          this.client.state.integrations?.anilist !== s ||
          !this.allows("anilist", s)
        )
          break;
        let media = null;
        try {
          // A restored backup's queue is checked like a fresh one.
          media = validTarget(entry) ? await this.anilistMedia(entry) : null;
          if (
            this.client.state.integrations?.anilist !== s ||
            !this.allows("anilist", s) ||
            !s.pending?.includes(entry)
          )
            break;
          const write = media && nextListEntry(media, entry);
          if (write) await this.anilist(SAVE_ENTRY, write);
        } catch (error) {
          if (
            this.client.state.integrations?.anilist !== s ||
            !this.allows("anilist", s)
          )
            break;
          if (error.status !== 404) {
            s.retryAt = Date.now() + 60000;
            this.client.persist();
          }
          // A missing work is not worth retrying; anything else waits.
          if (error.status !== 404) break;
          media = null;
        }
        if (
          this.client.state.integrations?.anilist !== s ||
          !this.allows("anilist", s) ||
          !s.pending?.includes(entry)
        )
          break;
        s.pending = (s.pending || []).filter((e) => e !== entry);
        if (media) s.sent = [...(s.sent || []), entry.key].slice(-3000);
        else s.unmatched = (s.unmatched || 0) + 1;
        this.client.persist();
      }
    })().finally(() => {
      this.anilistFlushing = null;
    });
    return this.anilistFlushing;
  }
  async importLetterboxd(text) {
    if (!this.client.state.providers?.tmdb?.key)
      throw new Error("أضف مفتاح TMDB لمطابقة أسماء الأفلام بدقة");
    const rows = parseCsv(text),
      metas = [];
    let unmatched = 0;
    for (const row of rows.slice(0, 500)) {
      let meta = null;
      try {
        meta = await this.client.dataHub.resolve(row.Name, row.Year);
      } catch {}
      if (meta) metas.push(meta);
      else unmatched++;
    }
    const unique = [...new Map(metas.map((m) => [m.id, m])).values()];
    // A commit (sixth pass, V2): a refused import leaves the list that was
    // there, in the profile it was made for.
    await this.client.transact(() => {
      const owner = this.client.profiles.store.active;
      const lists = this.client.state.connectedLists || [];
      const before = lists.find((l) => l.key === "letterboxd-csv");
      const entry = {
        key: "letterboxd-csv",
        service: "letterboxd",
        name: "Letterboxd · قائمة مستوردة",
        metas: unique,
      };
      this.client.state.connectedLists = [
        ...lists.filter((l) => l.key !== "letterboxd-csv"),
        entry,
      ];
      const after = JSON.stringify(entry);
      return () => {
        const now = this.client.ownerPart(owner, "connectedLists");
        if (!Array.isArray(now)) return;
        const at = now.findIndex((l) => l.key === "letterboxd-csv");
        if (at < 0 || JSON.stringify(now[at]) !== after) return;
        if (before) now[at] = before;
        else now.splice(at, 1);
      };
    });
    return {
      state: this.client.publicState(),
      count: unique.length,
      unmatched,
      remaining: Math.max(0, rows.length - 500),
    };
  }
}
