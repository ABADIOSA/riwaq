/**
 * Stremboxd, the Letterboxd addon (issue #170). Its developer's rule
 * (github.com/esp4ce/stremio-letterboxd-addon#third-party-apps): addon
 * addresses are issued on stremboxd.com and nowhere else, its backend is
 * not a public API, and other apps send their users there and let them
 * paste the address they got.
 *
 * Riwaq 0.2 to 0.58.0 broke that rule: linking Letterboxd turned the
 * viewer's user name into an address on api.stremboxd.com itself. That
 * builder is gone, and nothing here makes an address. This module only
 *
 * - checks an address the viewer pasted from stremboxd.com
 *   (`stremboxdAddress`), which is then installed like any other addon;
 * - recognizes an address Riwaq built, by decoding the one shape every
 *   version wrote (`builtByRiwaq`), so it is refused and retired
 *   (`retireBuiltLinks`) rather than requested again.
 *
 * Pure and browser-safe. Error messages never carry the address: a pasted
 * address can hold a Stremboxd session.
 */
import { compareVersions, parseVersion } from "./updates.mjs";

/** The only page Riwaq sends the viewer to for an address. */
export const STREMBOXD_SITE = "https://stremboxd.com";
const SITE_HOST = "stremboxd.com";
// The host every Riwaq-built address used (0.2–0.58.0).
const BUILT_HOST = "api.stremboxd.com";
// A pasted address may carry a long token; anything longer is not one.
const MAX_ADDRESS = 8192;

/** True for stremboxd.com and its subdomains. */
export function isStremboxdHost(hostname) {
  const host = String(hostname || "")
    .toLowerCase()
    .replace(/\.$/, "");
  return host === SITE_HOST || host.endsWith(`.${SITE_HOST}`);
}

/** True when an address belongs to the Stremboxd domain. */
export function onStremboxd(transportUrl) {
  try {
    return isStremboxdHost(new URL(String(transportUrl)).hostname);
  } catch {
    return false;
  }
}

function decodeSegment(segment) {
  const base64 = segment
    .replace(/=+$/, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(binary, (c) => c.charCodeAt(0)),
  );
}

/**
 * True when `transportUrl` is an address Riwaq built from a user name:
 * `https://api.stremboxd.com/<config>/manifest.json`, where `<config>` is
 * base64url JSON holding exactly `u` (the user name), `c` (watchlist and
 * liked films on, popular and top 250 off), an empty `l` and `r: false`.
 * Match the exact JSON serialization Riwaq wrote, including field order.
 * The official site historically issued unsigned configurations too, but
 * writes catalogs, lists and ratings before the user name.
 * Spellings a server may read as the same address are the same address
 * here too: any scheme a Stremio app accepts, a trailing dot on the host,
 * a port, a query, empty path segments, any path after the configuration,
 * padding, the standard base64 alphabet and percent-encoding. This decodes
 * an address; it never makes one.
 */
export function builtByRiwaq(transportUrl) {
  let url;
  try {
    url = new URL(String(transportUrl).trim());
  } catch {
    return false;
  }
  if (
    !["https:", "http:", "stremio:"].includes(url.protocol) ||
    url.hostname.toLowerCase().replace(/\.$/, "") !== BUILT_HOST
  )
    return false;
  // Stremboxd reads the configuration from the first path segment, so any
  // path under it (the manifest, a catalog, a mangled manifest name) still
  // names the user.
  const parts = url.pathname.split("/").filter(Boolean);
  if (!parts.length) return false;
  try {
    const segment = decodeURIComponent(parts[0]);
    if (!/^[A-Za-z0-9_+\/-]{1,4096}={0,2}$/.test(segment)) return false;
    return /^\{"u":"[\w-]{1,50}","c":\{"watchlist":true,"popular":false,"top250":false,"likedFilms":true\},"l":\[\],"r":false\}$/.test(
      decodeSegment(segment),
    );
  } catch {
    return false;
  }
}

/** Said when a Riwaq-built address comes back (pasted, imported, synced). */
export const BUILT_REFUSED =
  "هذا رابط Stremboxd قديم بناه رِواق من اسم المستخدم، وأوقفه مطوّر Stremboxd. احصل على رابط إضافتك من stremboxd.com والصقه.";

/** Keep the addon's private address on its HTTPS origin. */
export function stremboxdRequest(url, init) {
  if (builtByRiwaq(url)) throw new Error(BUILT_REFUSED);
  const address = new URL(url);
  if (
    address.protocol !== "https:" ||
    address.username ||
    address.password ||
    address.port
  )
    throw new Error("رابط Stremboxd غير صالح");
  return {
    ...init,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
  };
}

/**
 * The address the viewer pasted, ready for the normal addon install, or an
 * error in words the viewer can act on (never the address itself). Only an
 * addon address (`…/manifest.json`) over HTTPS (or Stremio's own
 * `stremio://` form of it) on stremboxd.com or a subdomain, without
 * credentials or a port, and never one Riwaq built.
 */
export function stremboxdAddress(input) {
  const text = typeof input === "string" ? input.trim() : "";
  if (!text) throw new Error("الصق رابط الإضافة من stremboxd.com");
  if (
    text.length > MAX_ADDRESS ||
    /[\\\s\u0000-\u001f\u007f]/.test(text) ||
    !/^(?:https?|stremio):\/\/[^/]/i.test(text)
  )
    throw new Error("رابط Stremboxd غير صالح");
  let url;
  try {
    url = new URL(text.replace(/^stremio:\/\//i, "https://"));
  } catch {
    throw new Error("رابط Stremboxd غير صالح");
  }
  if (url.protocol !== "https:")
    throw new Error(
      "استخدم رابط Stremboxd الآمن (HTTPS) كما أعطاك إياه الموقع",
    );
  if (url.username || url.password || url.port)
    throw new Error("رابط Stremboxd غير صالح");
  // A fragment never reaches the server; the install drops it too.
  url.hash = "";
  if (!isStremboxdHost(url.hostname))
    throw new Error(
      "هذا ليس رابط إضافة من Stremboxd. لإضافات أخرى استخدم صفحة الإضافات.",
    );
  if (!url.pathname.endsWith("/manifest.json"))
    throw new Error(
      "هذا ليس رابط إضافة. في stremboxd.com اختر قوائمك ثم انسخ رابط التثبيت.",
    );
  const address = url.toString();
  if (builtByRiwaq(address)) throw new Error(BUILT_REFUSED);
  return address;
}

/**
 * The state without the Stremboxd addresses Riwaq built, and without the
 * Letterboxd user name it kept to build them. Every other addon (one
 * installed by hand, one pasted from stremboxd.com, any configured addon)
 * and every Letterboxd CSV list stays. When a link was retired, the
 * device keeps a local relink prompt. Account sync cannot reset a dismissed
 * prompt. An explicit restore of an older backup can ask again. Returns the same object when
 * nothing needed to change, so a call on every load or restore is free.
 */
export function retireBuiltLinks(state, { fromBackup = false } = {}) {
  if (!state || typeof state !== "object") return state;
  const addons = Array.isArray(state.addons) ? state.addons : [];
  const kept = addons.filter((addon) => !builtByRiwaq(addon?.transportUrl));
  const entry = state.integrations?.letterboxd;
  if (kept.length === addons.length && entry === undefined) return state;
  const linked =
    kept.length !== addons.length || !!(entry?.addonKey || entry?.relink);
  const out = { ...state };
  if (kept.length !== addons.length) out.addons = kept;
  if (entry !== undefined) {
    out.integrations = { ...state.integrations };
    delete out.integrations.letterboxd;
  }
  if (linked && (fromBackup || out.stremboxdRelink === undefined))
    out.stremboxdRelink = true;
  return out;
}

/**
 * The old Letterboxd sync and disconnect both cleared CSV imports along
 * with the generated addon. Keep a local import if an affected client sent
 * a snapshot without it. Keep remote edits and respect profile deletion.
 */
export function keepLetterboxdCsv(app, local, merged) {
  const writer = parseVersion(app);
  const profiles = merged.profiles;
  if (
    !writer ||
    compareVersions(writer, "0.58.0") > 0 ||
    !Array.isArray(profiles?.list)
  )
    return merged;
  let data;
  for (const { id } of profiles.list.filter(Boolean)) {
    const bucket = profiles.data?.[id];
    if (!bucket) continue;
    const lists = Array.isArray(bucket.connectedLists)
      ? bucket.connectedLists
      : [];
    if (lists.some((list) => list?.key === "letterboxd-csv")) continue;
    const csv = local.profiles?.data?.[id]?.connectedLists?.find(
      (list) => list?.key === "letterboxd-csv",
    );
    if (!csv) continue;
    data ||= { ...profiles.data };
    data[id] = { ...bucket, connectedLists: [...lists, csv] };
  }
  return data ? { ...merged, profiles: { ...profiles, data } } : merged;
}
