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

/** True when an installed addon's address is on a Stremboxd host. */
export function onStremboxd(transportUrl) {
  try {
    const url = new URL(String(transportUrl));
    return url.protocol === "https:" && isStremboxdHost(url.hostname);
  } catch {
    return false;
  }
}

const keysOf = (value) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.keys(value).sort().join(",")
    : null;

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
 * Every Riwaq release from 0.2 to 0.58.0 wrote that shape, and only it.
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
  let config;
  try {
    const segment = decodeURIComponent(parts[0]);
    if (!/^[A-Za-z0-9_+-]{1,4096}={0,2}$/.test(segment)) return false;
    config = JSON.parse(decodeSegment(segment));
  } catch {
    return false;
  }
  return (
    keysOf(config) === "c,l,r,u" &&
    typeof config.u === "string" &&
    config.u.length > 0 &&
    config.u.length <= 200 &&
    keysOf(config.c) === "likedFilms,popular,top250,watchlist" &&
    config.c.watchlist === true &&
    config.c.popular === false &&
    config.c.top250 === false &&
    config.c.likedFilms === true &&
    Array.isArray(config.l) &&
    config.l.length === 0 &&
    config.r === false
  );
}

/** Said when a Riwaq-built address comes back (pasted, imported, synced). */
export const BUILT_REFUSED =
  "هذا رابط Stremboxd قديم بناه رِواق من اسم المستخدم، وأوقفه مطوّر Stremboxd. احصل على رابط إضافتك من stremboxd.com والصقه.";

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
  if (text.length > MAX_ADDRESS || /[\s\u0000-\u001f\u007f]/.test(text))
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
  if (!/\/manifest\.json$/i.test(url.pathname))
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
 * Letterboxd entry keeps only `relink: true`, which asks the viewer once to
 * install the address from stremboxd.com. Returns the same object when
 * nothing needed to change, so a call on every load or restore is free.
 */
export function retireBuiltLinks(state) {
  if (!state || typeof state !== "object") return state;
  const addons = Array.isArray(state.addons) ? state.addons : [];
  const kept = addons.filter((addon) => !builtByRiwaq(addon?.transportUrl));
  const entry = state.integrations?.letterboxd;
  const legacy =
    entry &&
    typeof entry === "object" &&
    ["username", "addonKey", "lastSync"].some((key) => key in entry);
  if (kept.length === addons.length && !legacy) return state;
  const linked = kept.length !== addons.length || !!(legacy && entry.addonKey);
  const out = { ...state };
  if (kept.length !== addons.length) out.addons = kept;
  if (entry && typeof entry === "object") {
    const { username, addonKey, lastSync, ...rest } = entry;
    out.integrations = {
      ...state.integrations,
      letterboxd: linked ? { ...rest, relink: true } : rest,
    };
  } else if (linked)
    out.integrations = {
      ...(state.integrations || {}),
      letterboxd: { relink: true },
    };
  return out;
}
