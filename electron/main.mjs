import {
  app,
  BrowserWindow,
  ipcMain,
  safeStorage,
  dialog,
  shell,
  session,
  screen,
  clipboard,
  globalShortcut,
  powerMonitor,
  nativeImage,
  protocol,
  utilityProcess,
  nativeTheme,
} from "electron";
import { attachTextMenu } from "./text-menu.mjs";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  renameSync,
  copyFileSync,
  statSync,
} from "node:fs";
import { lstat, readFile, readdir, rm, stat } from "node:fs/promises";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { Client, PROFILE_CHANGED, fetchText } from "../core/client.mjs";
import { PlaybackRequest, startOutcome } from "../core/playback-request.mjs";
import { OfflineLibrary } from "./offline.mjs";
import { fields } from "../core/undo.mjs";
import { downloadCapability } from "../core/offline-media.mjs";
import {
  automaticSubtitle,
  cuesAround,
  parseCues,
  preferredLanguages,
} from "../core/subtitles.mjs";
import { matchTrack, seriesOf, trackIdentity } from "../core/series-memory.mjs";
import { skipPreferences } from "../core/skip-segments.mjs";
import { torrentUrl, webUrl } from "../core/protocol.mjs";
import { musicLink, musicSearchUrl } from "../core/music.mjs";
import {
  SPOTIFY_PORT,
  authorizeUrl as spotifyAuthorizeUrl,
  pkce as spotifyPkce,
} from "../core/spotify.mjs";
import {
  inputConf,
  keyboardBinding,
  resolveBindings,
} from "../core/hotkeys.mjs";
import { DEBRID } from "../core/services.mjs";
import { fetchFrStyle } from "../core/badge-look.mjs";
import {
  ART_GRACE_MS,
  ART_MAX_BYTES,
  referencedArt,
} from "../core/collection-art.mjs";
import { dataUrl, fileArtStore, readArtFile } from "./collection-art.mjs";
import { artworkHost } from "../core/artwork.mjs";
import {
  FIVE,
  PRAYER_NAMES,
  clockAt,
  prayerPlace,
  prayerTimes,
} from "../core/prayer.mjs";
import { AI_PROVIDERS } from "../core/ai-search.mjs";
import { PRIVACY_URLS } from "../core/privacy.mjs";
import { readBackupHeader } from "../core/backup.mjs";
import {
  displayedAppearance,
  effectiveZoom,
  resolveAppearance,
} from "../core/appearance.mjs";
import {
  HUD_METHODS,
  HUD_REQUESTS,
  HudHealth,
  hudState,
  hudRect,
  sameRect,
  hudVisible,
  separateRect,
} from "../core/hud.mjs";
import {
  DiscordPresence,
  buildActivity,
  samePresence,
} from "../core/presence.mjs";
import {
  direction,
  language,
  setLanguage,
  t,
  translate,
} from "../core/i18n.mjs";
import { Player } from "./player.mjs";
import {
  sameSource,
  saveSubtitle,
  subtitleMenu,
  subtitleSources,
} from "./subtitle-save.mjs";
import { requestSubtitle } from "./subtitle-http.mjs";
import { TorrentHost } from "./torrent.mjs";
import { TorrServerHost } from "./torrserver.mjs";
import {
  NEEDS_ENGINE,
  SERVICE_DOWNLOAD,
  chooseEngine,
  torrentDead,
  localTorrentLink,
  magnetOf,
  validHash,
} from "../core/torrent-engine.mjs";
import { ShaderStore } from "./shaders.mjs";
import { shaderOptions } from "../core/shaders.mjs";
import {
  bufferMiB,
  parseAudioDevices,
  separateWindow,
  sourceTags,
} from "../core/player-tuning.mjs";
import { parseStream } from "../core/stream-engine.mjs";
import { measureDownload, suggestCap } from "../core/speed-test.mjs";
import { Thumbnailer } from "./thumbnails.mjs";
import { previewBlocked } from "../core/trickplay.mjs";
import { dropKind } from "../core/drop.mjs";
import { nextSource, playableKeys } from "../core/failover.mjs";
import {
  VideoHost,
  foregroundWindow,
  handleOf,
  processWindow,
  mpvWindowState,
  presentMpvWindow,
  activateMpvWindow,
  dialogTopmost,
  dialogState,
  windowExists,
  showSystemCursor,
} from "./video-host.mjs";
import { announcementLink } from "../core/announcements.mjs";
import { OwnerDevice } from "./owner.mjs";
import { CursorGate, cursorHidden } from "../core/cursor.mjs";
import { trailerOf } from "../core/credits.mjs";
import { toNuvio } from "../core/collections.mjs";
import {
  NUVIO_STORES,
  nuvioDiagnostics,
  nuvioFolders,
  nuvioPreview,
  parseProperties,
  readNuvioZip,
} from "../core/nuvio.mjs";
import { DesktopUpdates } from "./updater.mjs";
import { probeAddons, runDiagnostics } from "./diagnose.mjs";
import { wirePageRecovery } from "./page-recovery.mjs";
import { applyHudOrder } from "./hud-order.mjs";
import { ErrorLog, formatReport } from "../core/diagnose.mjs";
import { homedir, totalmem } from "node:os";
import { MusicLibrary, AUDIO_TYPES } from "./music-library.mjs";
import { resumeStart } from "../core/resume.mjs";
import {
  HudKeeper,
  LifeLog,
  RESTORE_FRAME_MS,
  RestoreProbe,
  SettlePasses,
  frontFor,
  hudPolicy,
  mayAskNow,
} from "../core/window-life.mjs";
import {
  NativeInputCounts,
  dialogPlan,
  PlacementGate,
  TRACED_MESSAGES,
  TransitionLog,
  cleanInputReport,
  runPlacement,
} from "../core/transition.mjs";
import { ExitTrace } from "../core/exit-trace.mjs";

protocol.registerSchemesAsPrivileged([
  {
    scheme: "riwaq-audio",
    privileges: { standard: true, secure: true, stream: true },
  },
]);

const root = dirname(dirname(fileURLToPath(import.meta.url)));
if (process.env.RIWAQ_DATA_DIR)
  app.setPath("userData", process.env.RIWAQ_DATA_DIR);
app.setName("Riwaq");
if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", () => {
  // Defined below; the event only fires once the app is running.
  exitMark("second-instance");
  if (window?.isMinimized()) window.restore();
  window?.show();
  window?.focus();
});
let window, client, player, videoHost, loginServer, loginTimer, presence;
let musicLibrary;
function stopLocalMusic() {
  musicLibrary?.revoke();
  emit("musicStop", {});
}
// A picked backup stays in main between "preview" and "restore"; the renderer
// only ever holds the opaque token.
let pendingBackup = null;
// A Nuvio snapshot between its preview and the import, held in main only.
let pendingNuvio = null;
// The preview belongs to the activation that asked for it (third review,
// N12): checked after the dialog or the scan, and again at the import.
const nuvioReply = (stores, source, ticket) => {
  client.holds(ticket, "settings");
  const profiles = nuvioPreview(stores);
  if (!profiles.length) throw new Error("لم نجد ملفات شخصية في بيانات نوفيو");
  pendingNuvio = { token: randomBytes(16).toString("hex"), stores, ticket };
  return { token: pendingNuvio.token, source, profiles };
};
// The held preview for this token, while its activation is still active.
const heldNuvio = (a) => {
  if (!pendingNuvio || pendingNuvio.token !== a?.token)
    throw new Error("اقرأ بيانات نوفيو من جديد");
  client.claimSession(a);
  if (!client.profiles.holds(pendingNuvio.ticket)) {
    pendingNuvio = null;
    throw new Error(PROFILE_CHANGED);
  }
  return pendingNuvio;
};
let watching = { active: false, pip: false, error: false };
// What is playing from an addon stream: subtitle requests need its stream key.
let nowPlaying = null;
const playbackRequest = new PlaybackRequest();
let offline;
async function offlineSource(stream, settings, signal) {
  if (stream.url)
    return {
      url: stream.url,
      headers: stream.behaviorHints?.proxyHeaders?.request || {},
    };
  if (!stream.infoHash)
    throw new Error("فعّل محرك P2P المدمج لتنزيل مصدر تورنت");
  if (settings.torrentEngine === "ask") {
    if (await serviceUp())
      return { url: torrentUrl(stream, settings.serverUrl) };
    throw new Error("فعّل محرك P2P المدمج لتنزيل مصدر تورنت");
  }
  const host = new TorrentHost({
    fork: () =>
      utilityProcess.fork(join(root, "electron/torrent-host.mjs"), [], {
        serviceName: "Riwaq offline torrent",
        stdio: "ignore",
      }),
    cacheDir: join(app.getPath("userData"), "offline-torrent-cache"),
  });
  const stop = () => host.stop();
  signal.addEventListener("abort", stop, { once: true });
  try {
    if (signal.aborted) throw new Error("توقف التنزيل");
    const url = await host.url(stream, {
      ...settings,
      torrentCache: "viewing",
    });
    if (signal.aborted) throw new Error("توقف التنزيل");
    return {
      url,
      identity:
        Number.isInteger(stream.fileIdx) && stream.fileIdx >= 0
          ? `${stream.infoHash}:${stream.fileIdx}`
          : "",
      dispose: () => {
        signal.removeEventListener("abort", stop);
        return host.stop();
      },
    };
  } catch (error) {
    signal.removeEventListener("abort", stop);
    await host.stop();
    throw error;
  }
}
function startOffline() {
  const current = nowPlaying,
    stream = client.streams.get(current?.key);
  if (!player.state.active || !stream || !current || player.state.live)
    throw new Error("ابدأ مشاهدة مصدر فيديو قبل تنزيله");
  const capability = downloadCapability(stream, { live: player.state.live });
  if (!capability.supported) throw Error(capability.reason);
  const result = offline.start({
    profileId: client.profiles.store.active,
    stream,
    meta: player.meta,
    videoId: current.id,
    settings: { ...client.state.settings },
  });
  emit("notice", "بدأ التنزيل؛ افتح التنزيلات لمتابعة التقدم.");
  return result;
}
/**
 * The player's right-click menu is drawn by the HUD or the theater
 * (src/components/PlayerMenu.jsx), never as a native menu: a native menu
 * owned by the non-focusable HUD, or under MPV's always-on-top window, can
 * open out of sight and keep every click in Riwaq until it closes. Main only
 * says which items apply to this viewing, and runs a chosen one after
 * checking it is still the same viewing. Pause, the panel and stop use the
 * controls' own commands.
 */
function playbackMenu() {
  if (!player?.state.active || !window || window.isDestroyed()) return null;
  const stream = client.streams.get(nowPlaying?.key);
  const capability = downloadCapability(stream, { live: player.state.live });
  return {
    videoId: player.videoId,
    sessionId: player.startToken,
    profileId: client.profiles.store.active,
    paused: !!player.state.pause,
    torrent: !!stream?.infoHash,
    torrentLink:
      !!stream?.infoHash &&
      !!localTorrentLink(player.source?.url, torrentEngines()),
    download: capability.supported,
    downloadReason: capability.reason,
    // Issue #157: choices as ids and labels; addresses and paths stay here.
    subtitles: subtitleMenu(viewingSubtitles()),
  };
}
// This viewing's subtitle tracks and where each one's bytes come from
// (electron/subtitle-save.mjs).
function viewingSubtitles() {
  return subtitleSources({
    tracks: player?.rawTracks,
    externalSubs: player?.externalSubs,
    addonUrl: (key) => client.subtitles.get(key) || "",
    // The configured, enabled addon that supplied it (Codex's final
    // acceptance): saving trusts a local origin only through this.
    addonOrigin: (key) => client.subtitleOrigin(key),
  });
}
// Issue #157: the Save dialog sits above MPV's own full-screen window in the
// separate (HDR) layout by belonging to the HUD that covers it.
async function saveViewingSubtitle(choice) {
  client.profiles.gate("library");
  // Bound to what authorized it (Codex's final acceptance): this viewing,
  // this activation of this profile and the chosen track's source. The
  // fetch and the Save dialog wait; any change before the write ends the
  // save with nothing written, and an interval cancels a fetch still out.
  const videoId = player.videoId;
  const sessionId = player.startToken;
  const ticket = client.profiles.ticket();
  const stillValid = (source) => {
    if (
      !player?.state.active ||
      player.videoId !== videoId ||
      player.startToken !== sessionId ||
      !client.profiles.holds(ticket)
    )
      throw new Error("انتهت المشاهدة التي طُلبت منها الترجمة؛ لم تُحفظ");
    client.profiles.gate("library");
    const now = viewingSubtitles().find((s) => s.id === source.id);
    if (!sameSource(now, source))
      throw new Error("لم تعد هذه الترجمة في المشاهدة");
  };
  const parent =
    player.state.separate && hud && !hud.isDestroyed() && hud.isVisible()
      ? hud
      : window;
  const cancel = new AbortController();
  const chosen = viewingSubtitles().find((s) => s.id === choice);
  const watch = setInterval(() => {
    try {
      if (chosen) stillValid(chosen);
    } catch {
      cancel.abort();
    }
  }, 250);
  try {
    const done = await saveSubtitle({
      choice,
      sources: viewingSubtitles(),
      title: player.meta?.name,
      videoId,
      downloads: app.getPath("downloads"),
      heading: t("حفظ الترجمة"),
      showSaveDialog: (options) => dialog.showSaveDialog(parent, options),
      fetch: requestSubtitle,
      signal: cancel.signal,
      stillValid,
    });
    if (done.saved) emit("notice", `حُفظت الترجمة «${done.name}»`);
    return done;
  } finally {
    clearInterval(watch);
  }
}
// Where torrents play from on this computer: the viewer's Stremio Service,
// the built-in engine and TorrServer. Seek previews count them as remote;
// the menu copies a torrent's address only at one of them.
function torrentEngines() {
  return [
    client.state.settings.serverUrl,
    torrentHost?.origin,
    torrServer?.origin,
  ].filter(Boolean);
}
async function playbackAction({
  action,
  videoId,
  sessionId,
  profileId,
  choice,
} = {}) {
  if (
    !player?.state.active ||
    typeof videoId !== "string" ||
    player.videoId !== videoId ||
    !Number.isSafeInteger(sessionId) ||
    player.startToken !== sessionId ||
    client.profiles.store.active !== profileId
  )
    throw new Error("انتهت هذه المشاهدة");
  const stream = client.streams.get(nowPlaying?.key);
  if (action === "screenshot") return player.command({ action: "screenshot" });
  // A torrent gives two links: the address it plays from on this computer,
  // for another player such as VLC, and its magnet. A direct address can
  // carry the viewer's credentials (a Jellyfin/Emby copy's api_key, a debrid
  // key in an addon's path) and stays in main like every stream URL:
  // localTorrentLink accepts only a torrent engine's own address.
  if (action === "copyTorrentLink") {
    if (!stream?.infoHash) throw new Error("هذا المصدر ليس تورنت");
    client.profiles.gate("library");
    const link = localTorrentLink(player.source?.url, torrentEngines());
    if (!link)
      throw new Error("رابط التورنت يتوفر حين يعمل من محرك على هذا الجهاز");
    clipboard.writeText(link);
    emit(
      "notice",
      "نُسخ رابط التورنت؛ يعمل في مشغّل آخر على هذا الجهاز ما دام التورنت شغّالًا في رِواق.",
    );
    return true;
  }
  if (action === "copyMagnet") {
    if (!stream?.infoHash) throw new Error("هذا المصدر ليس تورنت");
    client.profiles.gate("library");
    clipboard.writeText(magnetOf(stream));
    emit("notice", "نُسخ رابط المغناطيس");
    return true;
  }
  if (action === "download") return startOffline();
  if (action === "downloadSubtitles") return saveViewingSubtitle(choice);
  throw new Error("أمر غير معروف");
}
// The built-in torrent engine (core/torrent-engine.mjs), in its own process,
// started only when the viewer chose it and a torrent plays; and the info
// hash it is serving, released when that viewing ends.
let torrentHost = null;
let builtinTorrent = null;
function torrents() {
  torrentHost ||= new TorrentHost({
    fork: () =>
      utilityProcess.fork(join(root, "electron", "torrent-host.mjs"), [], {
        serviceName: "Riwaq torrent engine",
        stdio: "ignore",
      }),
    cacheDir: join(app.getPath("userData"), "torrent-cache"),
    log: (error) => logError("torrent", error),
  });
  return torrentHost;
}
/**
 * Pieces an earlier session left behind (issue #123): the engine deletes
 * them when a viewing ends and when it closes, but a crash or a forced
 * shutdown skips that, and the engine only sweeps again the next time a
 * torrent plays. With "delete after viewing", start-up removes them before
 * the engine is first asked for. Only info-hash folders directly inside
 * torrent-cache are touched (never a link, never offline downloads, which
 * live in userData/offline and offline-torrent-cache).
 */
// Pictures chosen from this computer for collections (electron/
// collection-art.mjs): kept under userData by opaque ID; a file no
// profile's collections name any more is deleted.
let artStore = null;
const collectionArtStore = () =>
  (artStore ||= fileArtStore(join(app.getPath("userData"), "collection-art")));
const sweepCollectionArt = () =>
  collectionArtStore()
    .sweep(() => referencedArt(client.allCollections()))
    .catch((error) => logError("collection-art", error));

async function sweepTorrentCache() {
  if ((client.state.settings.torrentCache || "viewing") !== "viewing") return;
  const dir = join(app.getPath("userData"), "torrent-cache");
  // Checking children is insufficient when their parent is a junction.
  const rootInfo = await lstat(dir).catch(() => null);
  if (!rootInfo?.isDirectory() || rootInfo.isSymbolicLink()) return;
  for (const name of await readdir(dir).catch(() => [])) {
    // Once anything asked for the engine, it owns the folder.
    if (torrentHost) return;
    if (!validHash(name)) continue;
    const path = join(dir, name);
    const info = await lstat(path).catch(() => null);
    if (!info?.isDirectory() || info.isSymbolicLink() || torrentHost) continue;
    await rm(path, { recursive: true, force: true }).catch((error) =>
      logError("torrent", error),
    );
  }
}
// TorrServer (core/torrserver.mjs), the fallback for a built-in torrent
// that sends nothing, once the viewer downloaded it; and the info hash it is
// serving.
let torrServer = null;
let fallbackTorrent = null;
function torrServers() {
  torrServer ||= new TorrServerHost({
    dir: join(app.getPath("userData"), "torrserver"),
    memory: totalmem(),
    log: (error) => logError("torrserver", error),
  });
  return torrServer;
}
/** The viewing ended: its torrent is kept a few minutes, then let go. */
function releaseTorrent() {
  if (builtinTorrent) torrentHost?.release(builtinTorrent);
  if (fallbackTorrent) torrServer?.release(fallbackTorrent);
  builtinTorrent = null;
  fallbackTorrent = null;
}
/** Whether the viewer's Stremio Service answers. */
async function serviceUp() {
  try {
    const response = await fetch(
      client.state.settings.serverUrl + "/settings",
      { signal: AbortSignal.timeout(2000), redirect: "error" },
    );
    return response.ok;
  } catch {
    return false;
  }
}
// Recent errors for the diagnostic report, sanitized as they are recorded:
// the interface only ever shows a generic sentence for most of them.
const errorLog = new ErrorLog();
const logError = (where, error) =>
  errorLog.add(where, error, { home: homedir() });
// Which path ended the process (core/exit-trace.mjs), on disk only for
// native verification runs (RIWAQ_EXIT_TRACE=1): the record of the last run
// is read at start, and this run's is written as paths run. Elsewhere every
// call below is a no-op.
const exitTraceOn = process.env.RIWAQ_EXIT_TRACE === "1";
let exitTrace = null;
const exitNote = (reason) => exitTrace?.note(reason);
const exitMark = (kind) => exitTrace?.mark(kind);
process.on("unhandledRejection", (error) => logError("main:promise", error));
process.on("uncaughtExceptionMonitor", (error) => {
  logError("main:crash", error);
  exitNote("uncaught");
});
// The last full diagnostic, kept in main for copying and saving.
let lastDiagnosis = null;
// Playable sources per title in ranked order, for automatic failover.
const ranked = new Map();
function remember({ type, id }, result) {
  const keys = playableKeys(result);
  ranked.delete(`${type}:${id}`);
  if (ranked.size >= 20) ranked.delete(ranked.keys().next().value);
  ranked.set(`${type}:${id}`, keys);
}
// Sources already tried for the title that is failing over.
let failover = { id: null, tried: new Set() };
/**
 * When a source fails, play the next ranked one from the same position.
 * At most three attempts per title, and only for addon streams.
 */
async function tryNextSource() {
  if (client.state.settings.autoFailover === false || !nowPlaying) return false;
  const current = nowPlaying;
  if (!player.state.active || !playbackRequest.owns(current.request))
    return false;
  if (failover.id !== current.id)
    failover = { id: current.id, tried: new Set() };
  failover.tried.add(current.key);
  const next = nextSource(
    ranked.get(`${current.type}:${current.id}`),
    failover.tried,
  );
  if (!next || !player.meta) return false;
  emit("notice", "تعذّر هذا المصدر؛ نجرّب المصدر التالي تلقائياً…");
  let attempt;
  try {
    const pending = play({
      key: next,
      meta: player.meta,
      videoId: current.id,
    });
    attempt = playbackRequest.current;
    const result = await pending;
    return !result?.cancelled;
  } catch {
    if (nowPlaying === current && playbackRequest.owns(attempt))
      current.request = attempt;
    /* The viewer can still pick a source by hand. */
    return false;
  }
}
// The viewing TorrServer is being tried for: the built-in address failing
// meanwhile (its metadata wait ends in a 504) must not start the next source.
let torrServerTrying = null;
/**
 * The built-in engine found nothing for this torrent: the same torrent in
 * TorrServer, when the viewer downloaded it and kept it as the fallback,
 * from the same position. TorrServer finds the addon's file through the
 * torrent's own file list when the built-in engine read it. True when it
 * started, or Stop or another pick took over meanwhile (nothing more to do);
 * false when the next source should be tried.
 */
async function tryTorrServer(viewing, hash) {
  const current = () =>
    nowPlaying === viewing &&
    player.state.active &&
    playbackRequest.owns(viewing.request);
  if (!current()) return true;
  if (client.state.settings.torrServerFallback === false) return false;
  if (nowPlaying !== viewing || !player.meta) return false;
  const host = torrServers();
  if (!host.installed()) return false;
  const files = await torrentHost?.files(hash).catch(() => null);
  if (!current()) return true;
  emit("notice", "المحرك المدمج ما لقى بيانات؛ نجرّب TorrServer…");
  torrServerTrying = viewing;
  let attempt;
  try {
    const pending = play(
      { key: viewing.key, meta: player.meta, videoId: viewing.id },
      { engine: "torrserver", files: files || undefined },
    );
    attempt = playbackRequest.current;
    await pending;
    return true;
  } catch (error) {
    if (
      !playbackRequest.owns(attempt) ||
      nowPlaying !== viewing ||
      !player.state.active
    )
      return true;
    // A failed fallback still owns this chain; a newer user pick never does.
    viewing.request = attempt;
    logError("torrserver", error);
    return false;
  } finally {
    if (torrServerTrying === viewing) torrServerTrying = null;
  }
}
/**
 * While a torrent starts (built-in, or TorrServer after it), its peers and
 * speed show under "Getting the viewing ready", and a swarm that sends
 * nothing gives way to TorrServer, then to the next source, instead of a
 * black screen (issue #82, core/torrent-engine.mjs).
 */
let torrentWatch = null;
function watchTorrentStart(hash, engine = "builtin") {
  clearInterval(torrentWatch);
  const viewing = nowPlaying;
  const began = Date.now();
  let polling = false;
  const fallback = engine === "torrserver";
  const ours = () =>
    playbackRequest.owns(viewing.request) &&
    torrentWatch === watch &&
    nowPlaying === viewing &&
    (fallback ? fallbackTorrent : builtinTorrent) === hash;
  const watch = setInterval(async () => {
    // Another viewing, or this one ended (its torrent was released).
    if (!ours()) {
      clearInterval(watch);
      if (torrentWatch === watch) torrentWatch = null;
      return;
    }
    if (!player.state.active || !player.state.loading) return;
    if (polling) return;
    polling = true;
    let status;
    try {
      status = await (fallback ? torrServer : torrentHost)?.status(hash);
    } finally {
      polling = false;
    }
    if (!ours() || !player.state.active || !player.state.loading) return;
    player.setTorrentStatus(status);
    if (!torrentDead(status, Date.now() - began)) return;
    clearInterval(watch);
    torrentWatch = null;
    logError(
      fallback ? "torrserver" : "torrent",
      status?.metadata
        ? "التورنت ما أرسل أي بيانات خلال 40 ثانية"
        : "ما وصلت بيانات التورنت خلال 40 ثانية",
    );
    if (!fallback && (await tryTorrServer(viewing, hash))) return;
    // Stopped, or another viewing, while TorrServer was tried.
    if (nowPlaying !== viewing || !player.state.active) return;
    if (await tryNextSource()) return;
    if (nowPlaying !== viewing || !playbackRequest.owns(viewing.request))
      return;
    await player.stop();
    emit(
      "notice",
      status?.peers
        ? "المشاركون في هذا التورنت ما عندهم الملف حالياً. جرّب مصدراً آخر."
        : "ما فيه مشاركين لهذا التورنت حالياً. جرّب مصدراً آخر.",
    );
  }, 1500);
  watch.unref?.();
  torrentWatch = watch;
  return watch;
}
// When a viewing's saved position last went to the windows (onProgress).
let progressShown = 0;
// Media keys control playback only while something plays.
let mediaKeys = false;
function setMediaKeys(on) {
  if (on === mediaKeys) return;
  mediaKeys = on;
  const keys = {
    MediaPlayPause: () => player.command({ action: "pause" }),
    MediaStop: () => player.stop(),
    MediaNextTrack: () => emit("playerRequest", { type: "next" }),
    MediaPreviousTrack: () => emit("playerRequest", { type: "previous" }),
  };
  for (const [key, run] of Object.entries(keys)) {
    try {
      if (on) globalShortcut.register(key, () => player.state.active && run());
      else globalShortcut.unregister(key);
    } catch {
      /* Another application may own the key. */
    }
  }
}
// Parsed addon subtitles for quick sync, a few at a time.
const cueCache = new Map();
// The HUD: a transparent window over the video surface; see core/hud.mjs.
// Its lifecycle follows one decision, core/window-life.mjs hudPolicy.
let hud = null;
let hudReady = false;
// The HUD window's native handle and how many HUD windows this run made
// (a replacement, a recreation), for the policy and the diagnostic.
let hudHandle = null;
let hudGeneration = 0;
// Riwaq began to quit or its main window to close: the HUD is withdrawn and
// never shown, raised or handed the foreground again.
let hudClosing = false;
// The last placement's answer, for the diagnostic: flags and a reason word.
let hudDecision = null;
const hudHealth = new HudHealth();
let surfaceShown = false;
// Whether the HUD's controls are asleep, reported by the HUD page.
let hudIdle = false;
// Minimise, restore, sleep and lock (issue #162, core/window-life.mjs):
// what main asked of the HUD apart from what Windows did to it, a few
// re-checks after a restore, and the main page's crashes and hangs.
const hudKeeper = new HudKeeper();
const lifeLog = new LifeLog();
// A viewing's window transitions (round 5, core/transition.mjs): the steps
// for the diagnostic, the placement numbers that stop an overtaken
// placement, and what the HUD page reports of its own input. Win32 input
// messages on the HUD's window are counted only when RIWAQ_INPUT_TRACE=1
// (native diagnostic runs): Electron runs a message hook's script inside
// the window procedure, which the default build must not do.
const transitions = new TransitionLog();
const placements = new PlacementGate();
const inputTrace =
  process.platform === "win32" && process.env.RIWAQ_INPUT_TRACE === "1";
const nativeInput = new NativeInputCounts();
let hudInput = null;
let hudInputAt = 0;
function startExitTrace() {
  if (!exitTraceOn || exitTrace) return;
  try {
    const dir = join(app.getPath("userData"), "logs");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, "exit-trace.json");
    let last = null;
    try {
      last = readFileSync(file, "utf8").slice(0, 16384);
    } catch {
      last = null;
    }
    exitTrace = new ExitTrace({
      version: app.getVersion(),
      save: (text) => writeFileSync(file, text),
    });
    exitTrace.begin(last);
  } catch (error) {
    logError("exit-trace", error);
  }
}
// The main page's crash and hang recovery (electron/page-recovery.mjs),
// made with the window; shut down first thing when Riwaq begins to quit.
let pageRecovery = null;
const windowPasses = new SettlePasses({
  run: (reason, index, total) => reconcileWindow(reason, index, total),
});
let cursorCheck = () => {};
const cursorGate = new CursorGate((visible) => {
  if (process.platform === "win32") showSystemCursor(visible);
});
const HUD_EVENTS = new Set([
  "player",
  "state",
  "notice",
  "hudCommand",
  "systemContrast",
]);
/**
 * An installation for every user of the PC lives under Program Files (the
 * installer's "all users" choice, issue #86); a per-user one under the
 * viewer's own AppData.
 */
function perMachineInstall(directory) {
  const roots = [process.env.ProgramW6432, process.env.ProgramFiles]
    .filter((root) => typeof root === "string" && root)
    .map((root) => root.replace(/[\\/]+$/, "").toLowerCase() + "\\");
  const dir = String(directory || "").toLowerCase() + "\\";
  return roots.some((root) => dir.startsWith(root));
}
/**
 * A page can be gone before its window: while the main window closes, its
 * contents are destroyed first and the HUD it owns closes in between, and
 * that close reports the viewing's state (issue #82: "Object has been
 * destroyed" left Riwaq half closed with MPV still on screen).
 */
function sendTo(win, name, data) {
  if (!win || win.isDestroyed() || win.webContents.isDestroyed()) return;
  try {
    win.webContents.send("riwaq:" + name, data);
  } catch (error) {
    logError("ipc", error);
  }
}
const emit = (name, data) => {
  if (name !== "hudCommand") sendTo(window, name, data);
  if (hudReady && HUD_EVENTS.has(name))
    sendTo(hud, name, name === "state" ? hudState(data) : data);
};
/**
 * During a viewing: a heads-up five minutes before a prayer and a notice at
 * its time; when the viewer asked for it, the viewing pauses at the adhan.
 * Times come from core/prayer.mjs on this machine; nothing is sent anywhere.
 */
const prayerSeen = new Set();
function checkPrayer(now = new Date()) {
  const s = client?.state.settings;
  if (!s?.prayerOn || !player?.state.active) return;
  const place = prayerPlace(s);
  const times = prayerTimes(now, {
    ...place,
    method: s.prayerMethod,
    asr: s.prayerAsr,
  });
  for (const key of FIVE) {
    const at = times[key];
    if (!at) continue;
    const diff = now - at;
    const id = `${at.toISOString()}:${key}`;
    const name = PRAYER_NAMES[key];
    if (
      s.prayerHeadsUp &&
      diff >= -5 * 60000 &&
      diff < -4 * 60000 &&
      !prayerSeen.has(`${id}:soon`)
    ) {
      prayerSeen.add(`${id}:soon`);
      emit("notice", `أذان ${name} بعد خمس دقائق (${clockAt(at, place.tz)})`);
    }
    if (diff >= 0 && diff < 2 * 60000 && !prayerSeen.has(id)) {
      prayerSeen.add(id);
      if (s.prayerPause && !player.state.pause) {
        player.send(["set_property", "pause", true]);
        emit(
          "notice",
          `حان وقت صلاة ${name}. أوقفنا المشاهدة مؤقتاً، وتكمل من نفس اللحظة متى ما رجعت.`,
        );
      } else emit("notice", `حان وقت صلاة ${name} (${clockAt(at, place.tz)})`);
    }
  }
  if (prayerSeen.size > 60) prayerSeen.clear();
}
const overlayEnabled = () =>
  !process.env.RIWAQ_SMOKE && client?.state.settings.playerOverlay !== false;
/**
 * Creates the HUD once; it stays hidden until a viewing needs it. Every
 * handler belongs to the window it was made for: a HUD replaced by
 * `closeHud` + `ensureHud` (F8, a retired HUD, the setting) may still report
 * its load failing, its renderer going or its window closing after the new
 * one exists, and none of that may touch the new one.
 */
function ensureHud() {
  if (hudClosing || !overlayEnabled() || !window || window.isDestroyed())
    return null;
  if (hud && !hud.isDestroyed()) return hud;
  hudReady = false;
  hudHealth.reset();
  let own;
  try {
    own = new BrowserWindow({
      parent: window,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: "#00000000",
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      // This is an interactive player, not a notification overlay. Allow
      // Windows/Chromium to activate it on a real mouse press. showInactive
      // below still avoids stealing focus just because playback started.
      focusable: true,
      webPreferences: {
        preload: join(root, "electron", "preload.cjs"),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        backgroundThrottling: false,
      },
    });
  } catch {
    hud = null;
    player?.setOverlay(false);
    return null;
  }
  hud = own;
  hudGeneration += 1;
  try {
    hudHandle = handleOf(own.getNativeWindowHandle());
  } catch {
    hudHandle = null;
  }
  // Only the current HUD's events count (see above).
  const current = () => hud === own && !own.isDestroyed();
  hudInput = null;
  hudInputAt = 0;
  nativeInput.reset();
  transitions.add("hud-created", {
    hud: hudGeneration,
    view: player?.startToken || 0,
    mode: viewingMode(),
  });
  if (inputTrace)
    for (const message of Object.values(TRACED_MESSAGES))
      try {
        own.hookWindowMessage(message, (wParam) => {
          if (!current()) return;
          try {
            nativeInput.note(message, wParam.readUInt32LE(0));
          } catch {
            /* A counter never disturbs the window procedure. */
          }
        });
      } catch {
        /* Not a Windows window. */
      }
  own.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  // The focused HUD's renderer may be the thing that froze. Keep its
  // default recovery key in main, ahead of DOM/React and its event loop.
  own.webContents.on("before-input-event", (event, input) => {
    if (
      current() &&
      input.type === "keyDown" &&
      input.key === "F8" &&
      !input.control &&
      !input.alt &&
      !input.shift &&
      !input.meta &&
      player?.state.active &&
      resolveBindings(client.state.hotkeys).recoverControls === "F8"
    ) {
      event.preventDefault();
      player
        .command({ action: "repairControls" })
        ?.catch((error) => logError("hudRecovery", error));
    }
  });
  own.webContents.on("will-navigate", onDropNavigate);
  // A reload (or any new load) withdraws the HUD until its page loaded and
  // reported this viewing again; MPV's controller stands in meanwhile, and
  // the foreground the HUD held stays with Riwaq (hudPolicy `handoff`).
  own.webContents.on("did-start-loading", () => {
    if (!current()) return;
    hudReady = false;
    hudHealth.reset();
    placeHud();
  });
  own.webContents.on("did-finish-load", () => {
    if (!current()) return;
    hudReady = true;
    placeHud();
  });
  own.webContents.on("render-process-gone", () => {
    if (current()) closeHud("renderer-gone");
  });
  // Windows shows an owned window again when its owner is restored, if it
  // hid it at the minimise. One main did not ask for is placed again, which
  // hides it unless a viewing needs it (core/window-life.mjs).
  own.on("show", () => {
    if (!current() || hudKeeper.appeared() !== "stale") return;
    lifeLog.add("hud-returned");
    setTimeout(() => placeHud("hud-returned"), 0);
  });
  // Another program took the foreground from the HUD: over MPV's window it
  // is withdrawn now, not at the next follow-up (hudPolicy).
  own.on("blur", () => {
    if (current()) setTimeout(followFront, 0);
  });
  own.on("closed", () => {
    if (hud !== own) return;
    hud = null;
    hudHandle = null;
    hudKeeper.showing(false);
    hudReady = false;
    hudHealth.reset();
    hudIdle = false;
    cursorGate.release();
    player?.setCovered(false);
    player?.setOverlay(false);
  });
  own
    .loadFile(fileURLToPath(new URL("../dist/index.html", import.meta.url)), {
      hash: "hud",
    })
    .catch(() => {
      if (current()) closeHud("load-failed");
    });
  return own;
}
/**
 * Closes the HUD window (its renderer went away, F8 replaces it, a retired
 * HUD, the setting). Its events stop counting first (`ensureHud`). A HUD
 * that held the foreground hands it to the main window before it goes, as
 * a withdrawal does (hudPolicy `handoff`), so Windows does not pass it to
 * another program and leave Riwaq out of the front.
 */
function closeHud(reason = "replaced") {
  const own = hud;
  const front = own && !own.isDestroyed() ? hudFront(null) : "none";
  if (own)
    transitions.add("hud-closed", {
      hud: hudGeneration,
      view: player?.startToken || 0,
      reason,
      front,
    });
  hud = null;
  hudHandle = null;
  hudIdle = false;
  cursorGate.release();
  hudKeeper.showing(false);
  hudReady = false;
  hudHealth.reset();
  player?.setCovered(false);
  player?.setOverlay(false);
  if (!own || own.isDestroyed()) return;
  if (front === "hud" && !hudClosing) handFront();
  own.destroy();
}
/**
 * Who holds the foreground (core/window-life.mjs frontRole), from Win32 on
 * Windows, where a read that fails is "unknown" and allows nothing
 * (core/window-life.mjs frontFor, round 7 review): Electron's flags are
 * only used elsewhere (tests, development). `native` is MPV's own window in
 * the separate layout (`separateNative`), or null.
 */
function hudFront(native) {
  if (process.platform === "win32")
    return frontFor({
      native: true,
      read: foregroundWindow,
      ids: {
        main:
          window && !window.isDestroyed()
            ? handleOf(window.getNativeWindowHandle())
            : null,
        hud: hud && !hud.isDestroyed() ? hudHandle : null,
        mpv: native?.handle ?? null,
        own: process.pid,
      },
    });
  return frontFor({
    flags: () => ({
      hud: !!hud && !hud.isDestroyed() && hud.isFocused(),
      main: !!window && !window.isDestroyed() && window.isFocused(),
      mpv: !!native?.focused,
      riwaq: !!BrowserWindow.getFocusedWindow(),
    }),
  });
}
/**
 * The HUD holds the foreground and is about to be hidden or closed: the
 * main window takes it (hudPolicy `handoff`). Only while that window is
 * shown and not minimised; it is Riwaq's own foreground, never another
 * program's.
 */
function handFront() {
  try {
    if (
      !hudClosing &&
      window &&
      !window.isDestroyed() &&
      window.isVisible() &&
      !window.isMinimized()
    )
      window.focus();
  } catch (error) {
    logError("hud", error);
  }
}
/** Over MPV's own window, the HUD follows who is in front (hudPolicy). */
function followFront() {
  followDialog();
  if (!player?.state.active || !player.state.separate) return;
  // A quietly started MPV window that MPV made late (or hid) is shown
  // without activation (electron/player.mjs keepShown).
  player.keepShown();
  placeHud("follow");
}
// Riwaq's own dialogs it lifted above MPV's on-top window, by handle, until
// Windows shows each lowered or gone (core/transition.mjs dialogPlan), with
// how many lowering requests each has had.
const liftedDialogs = new Map();
/**
 * A dialog of Riwaq's own (the page-recovery question, a confirmation, a
 * file chooser) that holds the foreground while MPV's on-top window covers
 * the screen lies beneath that window and the HUD over it: in front, yet
 * out of sight and out of reach (Codex's fifth review, P2). It is lifted
 * into the topmost band without activation exactly while that lasts, and
 * returned to the normal band, below the window in front, when it ends: the
 * dialog leaves the front (to another of Riwaq's dialogs, to Riwaq's own
 * windows or to another program), the viewing ends or leaves MPV's window,
 * or Riwaq quits. Only a verified system dialog of Riwaq's (dialogPlan); a
 * window the HUD owns is already above the HUD and is never touched;
 * another program's window never is. Each lifted window is kept until
 * Windows shows it lowered or gone (round 6: a posted SetWindowPos is a
 * request). Runs with each 400 ms follow, while the main window closes and
 * at quit; on Windows only.
 */
function followDialog() {
  if (process.platform !== "win32") return;
  const native = separateCovers();
  if (!native && !liftedDialogs.size) return;
  try {
    const fg = foregroundWindow();
    const front = hudFront(native);
    const plan = dialogPlan({
      covered: !!native,
      front,
      foreground: fg.handle,
      dialog: fg.dialog,
      owner: fg.owner,
      topmost: fg.topmost,
      main:
        window && !window.isDestroyed()
          ? handleOf(window.getNativeWindowHandle())
          : null,
      hud: hud && !hud.isDestroyed() ? hudHandle : null,
      lifted: [...liftedDialogs.keys()].map((handle) => ({
        handle,
        ...dialogState(handle),
      })),
      closing: hudClosing,
    });
    const view = player?.startToken || 0;
    for (const { handle, reason } of plan.forget) {
      const count = liftedDialogs.get(handle) || 0;
      liftedDialogs.delete(handle);
      transitions.add("dialog-lower", { view, front, result: reason, count });
    }
    const below =
      fg.handle && !fg.topmost && !liftedDialogs.has(fg.handle)
        ? fg.handle
        : null;
    for (const handle of plan.lower) {
      const count = (liftedDialogs.get(handle) || 0) + 1;
      liftedDialogs.set(handle, count);
      dialogTopmost(handle, false, below !== handle ? below : null);
      // The first request is logged; Windows' answer is logged when read.
      if (count === 1)
        transitions.add("dialog-lower", {
          view,
          front,
          result: "requested",
          count,
        });
    }
    if (plan.hold && dialogTopmost(plan.hold, true)) {
      // Held again in front: a later lowering is logged afresh.
      liftedDialogs.set(plan.hold, 0);
      if (plan.lift)
        transitions.add("dialog-lift", { view, front, result: "requested" });
    }
  } catch (error) {
    logError("hud", error);
  }
}
/**
 * MPV's own true-HDR window as Win32 reports it (client area in physical
 * pixels, focus, media source ID), or null. Found by MPV's process
 * (electron/video-host.mjs processWindow).
 */
function separateNative() {
  if (process.platform !== "win32") return null;
  try {
    return processWindow(player?.child?.pid);
  } catch {
    return null;
  }
}
/**
 * MPV's own true-HDR window while it covers the screen (shown, not
 * minimised), or null: a question about the main page waits (mayAskNow).
 */
function separateCovers() {
  if (!player?.state.active || !player.state.separate) return null;
  const native = separateNative();
  return native?.visible && !native.minimized ? native : null;
}
/**
 * Whether a question about the main page may open now: only while Riwaq's
 * own window (or a dialog of its own) is in front and MPV's on-top window
 * does not cover the screen (core/window-life.mjs mayAskNow).
 */
function recoveryMayAsk() {
  const covered = separateCovers();
  return mayAskNow({ front: hudFront(covered), covered: !!covered });
}
/** MPV's own true-HDR window, in DIPs for the HUD, or null. */
function separateHudRect(native = separateNative()) {
  try {
    return separateRect(native, (r) => screen.screenToDipRect(null, r));
  } catch {
    return null;
  }
}
/**
 * Places the HUD exactly over the video surface, or over MPV's own true-HDR
 * window, or withdraws it. Every caller (player updates, the HUD's load and
 * heartbeat, the 400 ms follow-up of MPV's window, a blur, the re-checks
 * after a restore, a wake or an unlock) asks one decision,
 * core/window-life.mjs hudPolicy, with who is in front read from Win32:
 * over MPV's window the HUD is shown, topmost and raised only while Riwaq
 * or its MPV is in front, and withdrawn while another program is.
 */
function placeHud(origin = "update") {
  const result = runPlacement(placements, {
    decide: decidePlacement,
    // Readiness drives the theater layout; temporary surface hiding during a
    // ResizeObserver cleanup must not flip that layout back and forth, and
    // neither must the moment between a new viewing and the HUD's first
    // report for it (HudHealth.alive). Covering needs that report. This can
    // publish the viewing's state and place the HUD again from inside this
    // placement; runPlacement then stops this one (core/transition.mjs).
    overlay: (on) => player?.setOverlay(on),
    withdraw: (plan, handoff) => withdrawHud(plan, handoff),
    apply: applyPlacement,
    // Read again right before the focus moves or the foreground is handed
    // back: the read behind the plan may be stale by then.
    front: () => {
      const state = player?.state || {};
      return hudFront(state.active && state.separate ? separateNative() : null);
    },
    // Windows may consume the activating mouse-down of an inactive window.
    // Transfer focus while OUR player owns it, before that first press;
    // never take it from another application, on any placement.
    focus: () => {
      try {
        hud.focus();
      } catch (error) {
        logError("hud", error);
      }
    },
    cover: (plan) => {
      try {
        player?.setCovered(!!(plan.covered && hud.isVisible()));
      } catch (error) {
        player?.setCovered(false);
        logError("hud", error);
      }
    },
  });
  // `origin` names what asked for this placement (a restore pass, the
  // follow-up of MPV's window, a HUD Windows showed again, an update), and
  // `front` the Win32 read that the focus transfer acted on: the round 7
  // review's scenario 3 needs both to tell a transfer Riwaq made from its
  // own window apart from an activation by Windows.
  const view = player?.startToken || 0;
  if (result.superseded)
    transitions.add("superseded", { hud: hudGeneration, view, origin });
  if (result.focus)
    transitions.add("focus", {
      hud: hudGeneration,
      view,
      mode: viewingMode(),
      result: result.focus,
      front: result.focusFront,
      origin,
    });
  if (result.handoff)
    transitions.add("handoff", {
      hud: hudGeneration,
      view,
      result: result.handoff,
      front: result.handoffFront,
      origin,
    });
}
/**
 * A change of Riwaq's main window (minimised, restored, activated or
 * deactivated) for the transition log, with who Win32 says is in front at
 * that moment: words only.
 */
function windowTransition(result) {
  const state = player?.state || {};
  transitions.add("window", {
    view: player?.startToken || 0,
    mode: viewingMode(),
    result,
    front: hudFront(state.active && state.separate ? separateNative() : null),
  });
}
/** The viewing's layout for the transition log. */
function viewingMode() {
  const state = player?.state || {};
  return !state.active ? "none" : state.separate ? "separate" : "embedded";
}
/**
 * The first step of a placement: reads the windows and asks hudPolicy.
 * Records the answer for the diagnostic (and the transition log when it
 * changed).
 */
function decidePlacement() {
  const state = player?.state || {};
  const separate = !!state.active && !!state.separate;
  const exists = !!hud && !hud.isDestroyed();
  const windowOk = !!window && !window.isDestroyed();
  const native = exists && separate ? separateNative() : null;
  const rect =
    exists && windowOk
      ? separate
        ? separateHudRect(native)
        : hudRect({
            content: window.getContentBounds(),
            surface: videoHost?.last,
            zoom: appliedZoom || 1,
          })
      : null;
  const needed =
    !!rect &&
    hudVisible({
      enabled: overlayEnabled(),
      player: state,
      surfaceVisible: surfaceShown,
      minimized: !windowOk || window.isMinimized(),
    });
  const front = exists ? hudFront(native) : "none";
  const plan = hudPolicy({
    enabled: overlayEnabled(),
    closing: hudClosing || !windowOk,
    needed,
    separate,
    exists,
    loaded: hudReady,
    usable: hudHealth.usable(state),
    visible: exists && hud.isVisible(),
    topmost: exists && hud.isAlwaysOnTop(),
    front,
    mainShown: windowOk && window.isVisible() && !window.isMinimized(),
  });
  hudDecision = {
    show: plan.show,
    reason: plan.reason,
    front,
    focus: plan.focus,
    handoff: plan.handoff,
    at: Date.now(),
  };
  transitions.add("placement", {
    hud: hudGeneration,
    view: player?.startToken || 0,
    mode: viewingMode(),
    show: plan.show,
    reason: plan.reason || "shown",
    front,
    focus: plan.focus,
  });
  placing = { rect };
  return {
    plan,
    separate,
    overlay:
      exists &&
      hudReady &&
      windowOk &&
      overlayEnabled() &&
      hudHealth.alive(state),
  };
}
// The rectangle the current placement decided on (decidePlacement), for
// applyPlacement.
let placing = { rect: null };
/**
 * Shows the HUD as decided: its rectangle, then its topmost band, shown,
 * and its place in the order: above the main window inside it; over MPV's
 * window raised only while Riwaq or its MPV is in front
 * (electron/hud-order.mjs). Returns false when Windows refused.
 */
function applyPlacement(plan) {
  try {
    // Placement runs on every player update; Windows is asked to move the
    // window only when its rectangle changed.
    const rect = placing.rect;
    if (rect && !sameRect(hud.getBounds(), rect)) hud.setBounds(rect);
    hudKeeper.showing(true);
    applyHudOrder(hud, plan, { owner: window.getMediaSourceId() });
    return true;
  } catch (error) {
    hudHealth.reset();
    player?.setCovered(false);
    player?.setOverlay(false);
    logError("hud", error);
    return false;
  }
}
/**
 * The one withdrawal path (hudPolicy `show: false`): MPV's own controller
 * stands in, the HUD is hidden and leaves the topmost band, and a HUD that
 * held the foreground hands it to the main window first.
 */
function withdrawHud(plan, handoff = plan.handoff) {
  player?.setCovered(false);
  // A HUD Windows hid with its minimised owner is not "visible" here, and
  // comes back with it: `hudKeeper` remembers that (core/window-life.mjs).
  hudKeeper.showing(false);
  if (hud && !hud.isDestroyed()) {
    // Only if the HUD still holds the foreground (read again by
    // runPlacement right before this).
    if (handoff) handFront();
    if (hud.isVisible()) hud.hide();
    // Never leave an idle HUD above every window (MPV's true-HDR layout).
    if (hud.isAlwaysOnTop()) hud.setAlwaysOnTop(false);
  }
  hudIdle = false;
  cursorGate.release();
}
/**
 * One re-check of the windows after a restore, an unlock or a wake (issue
 * #162): the HUD where a viewing needs it and nowhere else, the video
 * surface placed again if it was hidden while the window had no client
 * area, the window state for the title bar. Idempotent. It never shows,
 * restores, focuses or raises the main window, and never takes the focus
 * from another program; its HUD placement follows the one decision every
 * placement asks (core/window-life.mjs hudPolicy): the HUD may take the
 * focus only from Riwaq's own window in front, and is raised only in the
 * separate layout while Riwaq or its MPV is in front.
 */
function reconcileWindow(reason, index = 0, total = 1) {
  if (hudClosing || !window || window.isDestroyed() || window.isMinimized())
    return;
  if (hudKeeper.retired) {
    hudKeeper.recreated();
    ensureHud();
  }
  const state = player?.state || {};
  if (
    state.active &&
    !state.separate &&
    surfaceShown &&
    videoHost?.last &&
    !videoHost.visible
  )
    videoHost.bounds(videoHost.last);
  placeHud(reason);
  cursorCheck();
  if (index === 0) emit("window", windowState());
  if (total > 1 && index === total - 1) hudKeeper.ownerRestored();
}
/**
 * After a restore: the time until the restored page runs a frame callback
 * (core/window-life.mjs RestoreProbe), a local diagnostic. It is not when a
 * new picture reached the screen, nor whether clicks reach the window.
 */
const restoreProbe = new RestoreProbe({
  ask: () => {
    const contents = window?.webContents;
    if (!contents || contents.isDestroyed()) return "page";
    return contents.executeJavaScript(
      `new Promise((done) => { const t = setTimeout(() => done("timer"), ${RESTORE_FRAME_MS}); requestAnimationFrame(() => { clearTimeout(t); done("frame"); }); })`,
    );
  },
  minimized: () => !window || window.isDestroyed() || window.isMinimized(),
  log: (kind, data) => lifeLog.add(kind, data),
  stalled: () =>
    logError("window", "الواجهة لم تستجب خلال خمس ثوانٍ بعد استعادة النافذة"),
});
let appliedZoom = 1;
/** The viewer's interface scale, never shrinking the layout below 980×680. */
function applyZoom() {
  if (!window || window.isDestroyed() || window.webContents.isDestroyed())
    return;
  if (!client) return;
  const [width, height] = window.getContentSize();
  const zoom = effectiveZoom(
    resolveAppearance(client.state.settings).uiScale,
    width,
    height,
  );
  if (zoom === appliedZoom) return;
  appliedZoom = zoom;
  window.webContents.setZoomFactor(zoom);
}
// Text main writes itself (dialog titles, the sign-in result pages, MPV's
// messages) follows the active profile's interface language.
const syncLanguage = () => setLanguage(client.state.settings?.uiLanguage);
/** The page a browser shows after a sign-in returns to the loopback server. */
const resultPage = (message) => {
  syncLanguage();
  return `<html dir="${direction()}" lang="${language()}"><meta charset="UTF-8"><title>Riwaq</title><body style="background:#111316;color:#f5ead9;font:22px Segoe UI;text-align:center;padding:100px">${translate(message)}</body></html>`;
};
const broadcast = () => {
  syncLanguage();
  applyZoom();
  applyTitleOverlay();
  emit("state", client.publicState());
};
// The frame the window was created with; a changed setting waits for a start.
let runningFrame = "native";
/**
 * The colours as drawn: light, dark or Windows' own choice (issue #126).
 * Chromium's prefers-color-scheme follows the same nativeTheme, so the page
 * and the native bar agree.
 */
const drawnLook = () =>
  displayedAppearance(
    resolveAppearance(client.state.settings),
    nativeTheme.shouldUseDarkColors,
  );
/** The hybrid bar's native buttons follow the current theme. */
function applyTitleOverlay() {
  if (runningFrame !== "hybrid" || !window || window.isDestroyed()) return;
  const look = drawnLook();
  try {
    window.setTitleBarOverlay({
      color: look.colors.panel,
      symbolColor: look.colors.text,
      height: 36,
    });
  } catch {
    /* Older systems draw their own colours. */
  }
}
function windowState() {
  return {
    frame: runningFrame,
    wanted: client?.state.settings.windowFrame || "native",
    maximized: !!window?.isMaximized(),
    fullscreen: !!window?.isFullScreen(),
  };
}
const systemContrast = () => nativeTheme.inForcedColorsMode === true;
let dragTimer = null;
/**
 * "Drag the window from anywhere": the page reports a press on empty space
 * and its release; main follows the pointer in between. It stops on its own
 * after fifteen seconds or when the window loses focus.
 */
function windowDrag(a) {
  clearInterval(dragTimer);
  dragTimer = null;
  if (a?.phase !== "start") return true;
  if (
    !client.state.settings.dragAnywhere ||
    !window ||
    window.isMaximized() ||
    window.isFullScreen()
  )
    return false;
  const start = screen.getCursorScreenPoint();
  const [x, y] = window.getPosition();
  const began = Date.now();
  dragTimer = setInterval(() => {
    if (!window || window.isDestroyed() || Date.now() - began > 15000) {
      clearInterval(dragTimer);
      dragTimer = null;
      return;
    }
    const point = screen.getCursorScreenPoint();
    window.setPosition(x + point.x - start.x, y + point.y - start.y);
  }, 12);
  return true;
}
function save(data) {
  if (!safeStorage.isEncryptionAvailable())
    throw new Error("تشفير ويندوز غير متاح، تعذّر حفظ البيانات بأمان.");
  const file = join(app.getPath("userData"), "profile.bin");
  writeFileSync(file + ".tmp", safeStorage.encryptString(JSON.stringify(data)));
  renameSync(file + ".tmp", file);
}
function load() {
  const file = join(app.getPath("userData"), "profile.bin");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(safeStorage.decryptString(readFileSync(file)));
  } catch {
    throw new Error(
      "تعذّر قراءة ملف البيانات المشفر. احتفظ بالملف الأصلي واستخدم حساب ويندوز الذي أنشأه.",
    );
  }
}
function cancelLogin() {
  clearTimeout(loginTimer);
  loginServer?.close();
  loginServer?.closeAllConnections();
  loginServer = null;
}
async function beginLogin() {
  cancelLogin();
  const nonce = randomBytes(24).toString("hex");
  loginServer = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (req.method !== "GET" || url.pathname !== `/callback/${nonce}`) {
      res.writeHead(404);
      res.end();
      return;
    }
    const authKey =
      url.searchParams.get("authKey") || url.searchParams.get("key");
    if (!authKey) {
      res.writeHead(400);
      res.end("Missing sign-in key.");
      return;
    }
    try {
      await client.authenticate(authKey);
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'",
      });
      res.end(resultPage("تم تسجيل الدخول. ارجع إلى رِواق."));
      cancelLogin();
      broadcast();
      exitMark("own-show");
      window?.show();
      window?.focus();
      try {
        const result = await client.sync();
        broadcast();
        emit(
          "notice",
          `تم استيراد ${result.imported} إضافة${result.libraryWarning ? "؛ تعذّر استيراد المكتبة" : ""}${result.skipped.length ? "؛ بعض الإضافات القديمة غير مدعومة" : ""}`,
        );
      } catch (error) {
        emit("notice", error.message);
      }
    } catch (error) {
      res.writeHead(400);
      res.end("Sign-in could not be completed. Return to Riwaq and retry.");
      emit("notice", error.message);
    }
  });
  await new Promise((resolve, reject) => {
    loginServer.once("error", reject);
    loginServer.listen(0, "127.0.0.1", resolve);
  });
  const port = loginServer.address().port;
  loginTimer = setTimeout(() => {
    cancelLogin();
    emit("notice", "انتهت مهلة تسجيل الدخول. يمكنك المحاولة مجدداً.");
  }, 300000);
  await shell.openExternal(
    "https://www.stremio.com/login?" +
      new URLSearchParams({
        appName: "Riwaq",
        appCallback: `http://127.0.0.1:${port}/callback/${nonce}`,
      }),
  );
  return true;
}
/**
 * Linking Spotify (core/spotify.mjs): the viewer's own Client ID, PKCE, and
 * a one-shot loopback server on the fixed port the viewer registered as the
 * redirect URI. The browser does the sign-in; Riwaq sees only the code.
 */
let spotifyServer = null;
let spotifyTimer = null;
function cancelSpotifyLink() {
  clearTimeout(spotifyTimer);
  spotifyServer?.close();
  spotifyServer?.closeAllConnections();
  spotifyServer = null;
}
async function beginSpotifyLink(clientId) {
  cancelSpotifyLink();
  const id = client.spotify.setClientId(clientId);
  const { verifier, challenge } = spotifyPkce();
  const nonce = randomBytes(24).toString("hex");
  const page = (res, status, message) => {
    res.writeHead(status, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'",
    });
    res.end(resultPage(message));
  };
  spotifyServer = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (req.method !== "GET" || url.pathname !== "/callback") {
      res.writeHead(404);
      res.end();
      return;
    }
    // The state ties the answer to this attempt; anything else is refused.
    if (url.searchParams.get("state") !== nonce) {
      page(res, 400, "طلب غير متوقع. ارجع إلى رِواق وجرّب الربط مجدداً.");
      return;
    }
    const code = url.searchParams.get("code");
    if (!code || code.length > 2048) {
      page(res, 400, "ما تم الربط. ارجع إلى رِواق وجرّب مجدداً.");
      cancelSpotifyLink();
      emit("notice", "ألغيت ربط Spotify أو رفضه الحساب");
      return;
    }
    try {
      await client.spotify.exchange(code, verifier);
      page(res, 200, "تم ربط Spotify. ارجع إلى رِواق.");
      emit("notice", "تم ربط Spotify");
      broadcast();
      exitMark("own-show");
      window?.show();
      window?.focus();
    } catch (error) {
      logError("spotify", error);
      page(res, 400, "ما اكتمل الربط. ارجع إلى رِواق وجرّب مجدداً.");
      emit("notice", error.message);
    } finally {
      cancelSpotifyLink();
    }
  });
  await new Promise((resolve, reject) => {
    spotifyServer.once("error", () =>
      reject(
        new Error(
          `المنفذ ${SPOTIFY_PORT} مستخدم من برنامج ثاني. أغلقه ثم جرّب الربط.`,
        ),
      ),
    );
    spotifyServer.listen(SPOTIFY_PORT, "127.0.0.1", resolve);
  }).catch((error) => {
    cancelSpotifyLink();
    throw error;
  });
  spotifyTimer = setTimeout(() => {
    cancelSpotifyLink();
    emit("notice", "انتهت مهلة ربط Spotify. يمكنك المحاولة مجدداً.");
  }, 300000);
  await shell.openExternal(
    spotifyAuthorizeUrl({ clientId: id, challenge, state: nonce }),
  );
  return true;
}
function hotkeyFile() {
  const path = join(app.getPath("userData"), "input.conf");
  writeFileSync(path, inputConf(client.state.hotkeys), "utf8");
  return path;
}
function screenshotDir() {
  const path = join(app.getPath("userData"), "screenshots");
  mkdirSync(path, { recursive: true });
  return path;
}
/** Downloaded shader packs live in Riwaq's data folder (electron/shaders.mjs). */
let shaderStoreInstance = null;
function shaderStore() {
  return (shaderStoreInstance ||= new ShaderStore({
    dir: join(app.getPath("userData"), "shaders"),
  }));
}
/** The shader library as the interface sees it: names, never paths. */
function shaderLibraryView() {
  const settings = client.state.settings;
  const { packs, own, library } = shaderStore().describe(settings);
  return {
    packs,
    own: { dir: own.dir, missing: own.missing, files: own.files },
    options: shaderOptions(settings, library),
  };
}
/**
 * Rich Presence mirrors whatever the player is doing. It is rebuilt on every
 * player state change, which is cheap, sent only when it changed, and
 * skipped entirely when the viewer has not opted in.
 */
let lastActivity;
function updatePresence() {
  const settings = client?.state.settings || {};
  if (!presence?.ready) return;
  if (!settings.discordPresence || settings.presenceDetail === "off") {
    presence.set(null);
    lastActivity = undefined;
    return;
  }
  const state = player?.state || {};
  // The poster, year and episode title come from main's own copy of the
  // title's metadata; local files have none of them.
  const meta = state.mediaType === "local" ? {} : player?.meta || {};
  const [, season, number] =
    /:(\d+):(\d+)$/.exec(
      state.mediaType === "series" ? String(state.videoId || "") : "",
    ) || [];
  const video = (meta.videos || []).find((v) => v.id === state.videoId);
  const activity = buildActivity({
    playing: !!state.active,
    paused: !!state.pause,
    live: !!state.live,
    title: state.name || "",
    year: /\d{4}/.exec(String(meta.year || meta.releaseInfo || ""))?.[0] || "",
    poster: meta.poster || "",
    imdb: meta.imdb_id || meta.id || "",
    season,
    number,
    episodeTitle: video?.title || video?.name || "",
    episodePoster: video?.thumbnail || "",
    position: Number(state.position) || 0,
    duration: Number(state.duration) || 0,
    detail: settings.presenceDetail || "title",
    browsing: settings.presenceBrowsing !== false,
  });
  // Called on every player update: Discord hears only what changed (a
  // pause, a seek, another title), not the same activity many times a second.
  if (samePresence(activity, lastActivity)) return;
  if (presence.set(activity)) lastActivity = activity;
}
async function applyPresence() {
  const settings = client.state.settings;
  if (!presence) presence = new DiscordPresence();
  if (!settings.discordPresence || settings.presenceDetail === "off") {
    presence.disable();
    return false;
  }
  await presence.enable(client.state.discordAppId || "");
  lastActivity = undefined;
  updatePresence();
  return true;
}
/** The last viewing's MPV log; the diagnostic reads its problem lines. */
function mpvLogFile() {
  const dir = join(app.getPath("userData"), "logs");
  mkdirSync(dir, { recursive: true });
  return join(dir, "mpv-last.log");
}
/** A video file on this PC, chosen in a dialog or dropped on the window. */
function playLocalFile(path) {
  playbackRequest.cancel();
  nowPlaying = null;
  return startOutcome(
    player.start({
      executable: executable(),
      logFile: mpvLogFile(),
      settings: client.state.settings,
      url: path,
      local: true,
      meta: { id: path, type: "local", name: basename(path) },
      videoId: path,
    }),
  );
}
/**
 * Every navigation away from the app page is refused. A file dropped on the
 * window arrives as one: a video plays and a subtitle joins the viewing.
 * The path comes from Chromium's navigation, never from the page's scripts.
 */
function onDropNavigate(event, legacyUrl) {
  event.preventDefault();
  const url = event.url || legacyUrl;
  const kind = dropKind(url);
  if (!kind) return;
  let path;
  try {
    path = fileURLToPath(url);
    if (!statSync(path).isFile()) return;
  } catch {
    return;
  }
  if (kind === "subtitle") {
    if (!player?.state.active) {
      emit("notice", "شغّل عملاً أولاً، ثم اسحب ملف الترجمة إلى الصورة.");
      return;
    }
    player.subtitle(path);
    emit("notice", `أُضيفت الترجمة «${basename(path)}»`);
    return;
  }
  playLocalFile(path).catch((error) => emit("notice", cleanError(error)));
}
let thumbnails = null;
/** Seek previews for the current viewing; main keeps the source address. */
async function trickplay(a) {
  if (!player?.state.active || !player.source) return null;
  thumbnails ||= new Thumbnailer({
    tmpDir: join(app.getPath("temp"), "riwaq-thumbs"),
  });
  if (thumbnails.source !== player.source) thumbnails.reset(player.source);
  const mode = client.state.settings.seekThumbnails || "local";
  // Torrents from either engine are remote, however local their address.
  const serverUrl = torrentEngines();
  // The HUD says why there is no picture (issue #89); nothing is fetched.
  if (previewBlocked(player.source, mode, serverUrl)) return { blocked: true };
  return thumbnails.frame({
    at: Number(a?.at) || 0,
    duration: Number(player.state.duration) || 0,
    executable: executable(),
    mode,
    serverUrl,
  });
}
function executable() {
  return (
    client.state.settings.mpvPath ||
    join(
      app.isPackaged ? process.resourcesPath : join(root, "vendor"),
      "mpv",
      "mpv.exe",
    )
  );
}
/** MPV lists the audio outputs it can open; asked once per run. */
let audioDeviceList = null;
function listAudioDevices() {
  audioDeviceList ||= new Promise((resolve) => {
    execFile(
      executable(),
      ["--no-config", "--terminal=yes", "--audio-device=help"],
      { timeout: 8000, windowsHide: true, maxBuffer: 256 * 1024 },
      (_error, stdout) => resolve(parseAudioDevices(stdout)),
    );
  }).then((list) => {
    if (!list.length) audioDeviceList = null;
    return list;
  });
  return audioDeviceList;
}
// An owner device (electron/owner.mjs): made only when the owner opens the
// tools, so other people's copies never touch GitHub for it.
let ownerDevice = null;
const OWNER_TOKEN_PAGE =
  "https://github.com/settings/personal-access-tokens/new";
function owner() {
  ownerDevice ||= new OwnerDevice({
    file: join(app.getPath("userData"), "owner.bin"),
    safeStorage,
    log: (error) => logError("owner", error),
    confirm: async (item) => {
      const { response } = await dialog.showMessageBox(window, {
        type: "question",
        title: t("نشر إشعار رِواق"),
        message: item.ar.title,
        detail: t(
          "يوصل لكل من يطابق الجمهور المحدد عند فتح رِواق أو تحديث صندوق الإشعارات، ويبقى في سجل GitHub.",
        ),
        buttons: [t("إلغاء"), t("نشر الإشعار")],
        defaultId: 0,
        cancelId: 0,
      });
      return response === 1;
    },
  });
  return ownerDevice;
}
/** The HUD's state for the diagnostics: flags and a rectangle, nothing else. */
function controlsState() {
  const state = player?.state || {};
  const exists = !!hud && !hud.isDestroyed();
  const native = state.active && state.separate ? separateNative() : null;
  return {
    enabled: overlayEnabled(),
    loaded: hudReady,
    active: !!state.active,
    separate: !!state.separate,
    ready: hudReady && hudHealth.usable(state),
    visible: exists && hud.isVisible(),
    topmost: exists && hud.isAlwaysOnTop(),
    focusable: exists && hud.isFocusable(),
    focused: exists && hud.isFocused(),
    // Who Win32 says is in front ("hud", "main", "mpv", "riwaq", "other",
    // "none"), and the last placement's answer with its reason
    // (core/window-life.mjs hudPolicy): words and flags only.
    front: exists ? hudFront(native) : "none",
    decision: hudDecision,
    generation: hudGeneration,
    closing: hudClosing,
    // Whether a page-recovery question would be asked now (never while
    // MPV's own on-top window covers the screen).
    recoveryMayAsk: recoveryMayAsk(),
    surface: surfaceShown,
    covered: !!player?.covered,
    separateWindow: state.separate ? separateHudRect(native) : null,
    // The viewing's start number (a restart counts) and the layered input
    // record (round 5): what the HUD page received (`dom`, counts and
    // flags from its heartbeat, with the report's own number `seq` and how
    // long ago main received it, `ageMs`, round 6) and, only with
    // RIWAQ_INPUT_TRACE=1, the Win32 messages its window received
    // (`native`).
    viewing: player?.startToken || 0,
    input: {
      dom: hudInput && {
        ...hudInput,
        ageMs: hudInputAt ? Math.max(0, Date.now() - hudInputAt) : null,
      },
      native: inputTrace ? nativeInput.snapshot() : null,
      trace: inputTrace,
    },
    transitions: transitions.summary(),
    // Native verification runs only (RIWAQ_EXIT_TRACE=1): how the last run
    // ended and this run's record so far (core/exit-trace.mjs).
    exitTrace: exitTrace ? exitTrace.summary() : null,
  };
}
async function diagnostics() {
  let server = false;
  try {
    const response = await fetch(
      client.state.settings.serverUrl + "/settings",
      { signal: AbortSignal.timeout(2000) },
    );
    server = response.ok;
  } catch {}
  return {
    mpv: existsSync(executable()),
    server,
    encryption: safeStorage.isEncryptionAvailable(),
    version: app.getVersion(),
    video: videoHost?.inspect(),
    controls: controlsState(),
  };
}
// `engine: "torrserver"` (with the torrent's own `files`) is main's own
// fallback (tryTorrServer); the interface's play passes one argument only.
async function play(
  { key, meta, videoId, resume = true, profileId },
  { engine: forced, files } = {},
) {
  const request = playbackRequest.begin();
  const owner = profileId || client.profiles.store.active;
  // TorrServer counts each start of a torrent; every way out of this play
  // that does not start the viewing gives its start back, once.
  let fallbackHash = null;
  const dropFallback = () => {
    if (fallbackHash) torrServer?.release(fallbackHash);
    fallbackHash = null;
  };
  const checkOwner = () => {
    if (owner !== client.profiles.store.active) {
      if (playbackRequest.owns(request)) playbackRequest.cancel();
      if (playbackRequest.mayRelease(request.resource, builtinTorrent))
        torrentHost?.release(request.resource);
      dropFallback();
      throw new Error("تغير الملف الشخصي؛ اختر المصدر مجدداً");
    }
  };
  checkOwner();
  const stream = client.streams.get(key);
  if (!stream) throw new Error("أعد تحميل المصادر أولاً");
  if (!meta?.id || !meta?.type || !meta?.name || typeof videoId !== "string")
    throw new Error("العنوان غير صالح");
  if (stream.externalUrl || stream.ytId) {
    const url =
      stream.externalUrl ||
      `https://www.youtube.com/watch?v=${encodeURIComponent(stream.ytId)}`;
    webUrl(url);
    await shell.openExternal(url);
    return { external: true };
  }
  let url = stream.url;
  let torrentHash = null;
  request.resource =
    typeof stream.infoHash === "string" ? stream.infoHash.toLowerCase() : "";
  if (!url && stream.infoHash && forced === "torrserver") {
    url = await torrServers().url(stream, client.state.settings, {
      files,
      signal: request.signal,
      onStatus: (status) => {
        if (playbackRequest.owns(request) && player.state.active)
          player.setTorrentStatus(status, true);
      },
    });
    fallbackHash = stream.infoHash.toLowerCase();
  } else if (!url && stream.infoHash) {
    // Stremio Service when it answers; the built-in engine only when the
    // viewer chose it; otherwise the interface opens the setup guide.
    const setting = client.state.settings.torrentEngine;
    const engine = chooseEngine(
      setting,
      setting === "builtin" ? false : await serviceUp(),
    );
    if (!playbackRequest.owns(request)) return { cancelled: true };
    if (engine === "ask") throw new Error(NEEDS_ENGINE);
    if (engine === "builtin") {
      url = await torrents().url(stream, client.state.settings);
      torrentHash = stream.infoHash.toLowerCase();
    } else url = torrentUrl(stream, client.state.settings.serverUrl);
  }
  if (!playbackRequest.owns(request)) {
    if (playbackRequest.mayRelease(torrentHash, builtinTorrent))
      torrentHost?.release(torrentHash);
    dropFallback();
    return { cancelled: true };
  }
  if (!url) throw new Error("نوع المصدر غير مدعوم في هذه النسخة");
  checkOwner();
  // The stop below ends the last viewing; it must not release a torrent
  // that is about to play again (a resume, a file of the same pack).
  const previousTorrent = builtinTorrent;
  builtinTorrent = null;
  // TorrServer counts viewings, so the last one's is always given back.
  const previousFallback = fallbackTorrent;
  fallbackTorrent = null;
  try {
    await player.stop();
    if (!playbackRequest.owns(request)) {
      if (playbackRequest.mayRelease(previousTorrent, builtinTorrent))
        torrentHost?.release(previousTorrent);
      if (playbackRequest.mayRelease(torrentHash, builtinTorrent))
        torrentHost?.release(torrentHash);
      if (previousFallback) torrServer?.release(previousFallback);
      dropFallback();
      return { cancelled: true };
    }
    checkOwner();
  } catch (error) {
    for (const hash of new Set([previousTorrent, torrentHash]))
      if (hash) torrentHost?.release(hash);
    if (previousFallback) torrServer?.release(previousFallback);
    dropFallback();
    throw error;
  }
  if (previousTorrent && previousTorrent !== torrentHash)
    torrentHost?.release(previousTorrent);
  if (previousFallback) torrServer?.release(previousFallback);
  if (torrentHash) builtinTorrent = torrentHash;
  if (fallbackHash) fallbackTorrent = fallbackHash;
  const progress = client.state.progress[`${meta.type}:${videoId}`];
  // A Simkl resume point starts at its exact percentage (core/resume.mjs).
  const { start, startPercent } = resume ? resumeStart(progress) : { start: 0 };
  // A new object per viewing: late replies compare it by identity.
  const series = seriesOf(meta);
  nowPlaying = { key, type: meta.type, id: videoId, series, request };
  if (series && stream.memory)
    client.rememberSeries(series, { source: stream.memory });
  // Continue watching plays this source again (core/resume.mjs).
  client.rememberResume(meta, videoId, { key, memory: stream.memory });
  // True HDR in MPV's own window is for sources labelled HDR; everything
  // else stays in Riwaq's window with its controls.
  const parsed = parseStream(stream);
  const separate = separateWindow(client.state.settings, {
    hdrSource: !!parsed.hdr,
  });
  if (separate)
    emit(
      "notice",
      "HDR حقيقي في نافذة MPV، وأدوات رِواق فوقها. Esc يرجعك إلى رِواق.",
    );
  const started = player.start({
    separate,
    tags: sourceTags(parsed),
    bufferMiB: bufferMiB(client.state.settings, totalmem()),
    executable: executable(),
    settings: client.state.settings,
    url,
    meta,
    videoId,
    start,
    startPercent,
    headers: stream.behaviorHints?.proxyHeaders?.request || {},
    inputConf: hotkeyFile(),
    screenshotDir: screenshotDir(),
    logFile: mpvLogFile(),
  });
  // Built-in torrents are watched, and TorrServer's after them.
  const watched = torrentHash
    ? [torrentHash, "builtin"]
    : fallbackHash
      ? [fallbackHash, "torrserver"]
      : null;
  if (watched) {
    const watch = watchTorrentStart(...watched);
    // A start that fails ends its watch at once.
    started.catch(() => {
      if (torrentWatch !== watch) return;
      clearInterval(watch);
      torrentWatch = null;
    });
  }
  // Stop or another play while MPV was starting: nothing started, which is
  // not an error (PR #128 review).
  return startOutcome(started, () => playbackRequest.owns(request));
}
async function playChannel({ key, start = 0, stop = 0 }) {
  const request = playbackRequest.begin();
  client.profiles.gate("live");
  nowPlaying = null;
  const channel = client.live.resolve(key, { start, stop });
  await player.stop();
  if (!playbackRequest.owns(request)) return { cancelled: true };
  const started = player.start({
    executable: executable(),
    settings: client.state.settings,
    url: channel.url,
    meta: {
      id: `live:${key}`,
      type: "live",
      name: channel.name,
      poster: channel.logo,
    },
    videoId: `live:${key}`,
    headers: channel.headers,
    live: channel.live,
    inputConf: hotkeyFile(),
    screenshotDir: screenshotDir(),
    logFile: mpvLogFile(),
  });
  return startOutcome(started, () => playbackRequest.owns(request));
}
/**
 * After a file loads: the series' remembered audio and subtitle choices
 * first (core/series-memory.mjs), then, when the file carries no subtitle in
 * the viewer's first language, the best one an addon offers. Track lists
 * arrive just after the file loads. The viewing is captured by identity and
 * checked after every wait, so a reply for an earlier source of the same
 * episode is never applied to the one now playing.
 */
function autoSubtitle(videoId) {
  const settings = client.state.settings;
  const viewing = nowPlaying;
  if (viewing?.id !== videoId) return;
  const current = () =>
    nowPlaying === viewing &&
    player.videoId === videoId &&
    !!player.state.active;
  setTimeout(async () => {
    try {
      if (!current()) return;
      const memory = client.seriesChoice(viewing.series);
      const tracks = player.state.tracks || [];
      const restored = [];
      // Track IDs repeat across types, so "already selected" checks both.
      const selected = (type, id) =>
        tracks.some((t) => t.type === type && t.id === id && t.selected);
      const audio = matchTrack(tracks, "audio", memory?.audio);
      if (audio !== null && !selected("audio", audio)) {
        player.command({ action: "aid", value: audio });
        restored.push("الصوت");
      }
      const sub = matchTrack(tracks, "sub", memory?.subtitle);
      const subOn = tracks.some((t) => t.type === "sub" && t.selected);
      if (sub === "no" ? subOn : sub !== null && !selected("sub", sub)) {
        player.command({ action: "sid", value: sub });
        restored.push(sub === "no" ? "إيقاف الترجمة" : "الترجمة");
      }
      if (restored.length)
        emit(
          "notice",
          `رجّعنا اختيارك السابق في هذا المسلسل: ${restored.join(" و")}.`,
        );
      // A subtitle restored from the file, or turned off on purpose, stands.
      if (sub !== null) return;
      // An addon subtitle chosen last episode asks the addons again in that
      // language, even with automatic subtitles off.
      const wanted =
        memory?.subtitle?.external && memory.subtitle.lang
          ? [memory.subtitle.lang]
          : [];
      if (settings.autoSubtitles === "off" && !wanted.length) return;
      const list = await client.getSubtitles({
        type: viewing.type,
        id: viewing.id,
        streamKey: viewing.key,
      });
      if (!current()) return;
      const languages = [
        ...wanted,
        ...preferredLanguages(settings.subtitleLanguage).filter(
          (code) => !wanted.includes(code),
        ),
      ];
      const pick = automaticSubtitle({
        tracks: player.state.tracks || [],
        addons: list,
        languages,
        kind: memory?.subtitle?.forced
          ? "forced"
          : memory?.subtitle?.hi
            ? "sdh"
            : settings.subtitleKind,
      });
      if (!pick || !current()) return;
      player.addSubtitle(client.subtitles.get(pick.key), {
        key: pick.key,
        ...client.subtitleInfo.get(pick.key),
      });
      emit(
        "notice",
        `اخترنا ترجمة ${pick.provider ? `من ${pick.provider}` : "من إضافاتك"}. غيّرها من لوحة الترجمة (C أو الزر الأيمن).`,
      );
    } catch {
      /* Subtitles are a convenience; playback carries on without them. */
    }
  }, 1500);
}
/**
 * The viewer picked an audio or subtitle track in a series: remember it by
 * language, title and flags for the next episode. Only the viewer's own
 * choices arrive here; tracks Riwaq selects itself are never recorded.
 */
function rememberTrack(kind, value, info) {
  const series = nowPlaying?.series;
  if (!series || !player.state.active) return;
  const track =
    info ||
    (value === "no"
      ? "no"
      : (player.state.tracks || []).find(
          (t) =>
            t.type === (kind === "audio" ? "audio" : "sub") && t.id === value,
        ));
  const identity = trackIdentity(track);
  if (!identity || (kind === "audio" && identity.off)) return;
  client.rememberSeries(series, { [kind]: identity });
}
const methods = {
  // Songs from before 0.41 get their tags a batch at a time; the interface
  // asks again while `untagged` is above zero.
  musicLocalLibrary: async (a) => {
    await musicLibrary.tagSome(a?.profileId);
    return musicLibrary.view(a?.profileId);
  },
  musicLocalCover: (a) => musicLibrary.cover(a || {}),
  musicLocalImport: async (a) => {
    musicLibrary.gate(a?.profileId);
    const picked = await dialog.showOpenDialog(window, {
      title: t("أضف أغاني إلى رِواق"),
      properties: ["openFile", "multiSelections"],
      filters: [
        {
          name: "الصوت",
          extensions: Object.keys(AUDIO_TYPES).map((x) => x.slice(1)),
        },
      ],
    });
    return musicLibrary.importFiles(
      a.profileId,
      picked.canceled ? [] : picked.filePaths,
    );
  },
  musicLocalEdit: (a) => musicLibrary.edit(a || {}),
  musicLocalSource: async (a) => {
    if (player.state.active)
      throw new Error("أوقف المشاهدة قبل تشغيل الموسيقى");
    return musicLibrary.source(a || {});
  },
  init: () => client.init(),
  systemContrast,
  windowInfo: () => windowState(),
  windowControl: (a) => {
    if (!window) return windowState();
    if (a?.action === "minimize") window.minimize();
    else if (a?.action === "maximize")
      window.isMaximized() ? window.unmaximize() : window.maximize();
    else if (a?.action === "close") {
      exitNote("close-button");
      window.close();
    }
    return windowState();
  },
  windowDrag,
  // A frame change needs a new window; the usual shutdown path saves first.
  relaunch: () => {
    exitNote("relaunch");
    app.relaunch();
    app.quit();
    return true;
  },
  // The taskbar icon: Riwaq's own, or the mark drawn in the accent colour by
  // the interface. Only a small PNG is accepted; nothing else reaches Windows.
  setAppIcon: (a) => {
    if (!window) return false;
    const url = typeof a?.dataUrl === "string" ? a.dataUrl : "";
    if (!url) {
      window.setIcon(join(root, "assets", "icon.png"));
      return true;
    }
    if (!url.startsWith("data:image/png;base64,") || url.length > 400000)
      throw new Error("أيقونة غير صالحة");
    const image = nativeImage.createFromDataURL(url);
    const size = image.getSize();
    if (image.isEmpty() || size.width > 512 || size.height > 512)
      throw new Error("أيقونة غير صالحة");
    window.setIcon(image);
    return true;
  },
  catalog: (a) => client.catalog(a),
  catalogPlan: (a) => client.catalogPlan(a),
  // FR-Badges styles (core/badge-look.mjs): the page names a look and the
  // profile it chose it in; only that look's pinned file is fetched
  // (fetchFrStyle: one host and path, redirects re-checked, bounded), and
  // its badges join that profile's settings only while it is still the
  // active one (PR #155 review, F2). No address comes from the renderer.
  badgeStyleApply: (a) => {
    client.claimSession(a);
    return client.applyBadgeStyle(
      {
        look: String(a?.look || ""),
        profileId: a?.profileId,
        profileSession: a?.profileSession,
      },
      (url) => fetchFrStyle(url),
    );
  },
  // Deleting a saved stream filter and its Undo, on the current list of
  // the profile that asked (issue #153, F2).
  streamFilterEdit: (a) => {
    client.claimSession(a);
    return client.streamFilterEdit({
      profileId: a?.profileId,
      profileSession: a?.profileSession,
      action: String(a?.action || ""),
      id: String(a?.id || ""),
    });
  },
  copyThemeCode: (a) => {
    const code = String(a?.code || "");
    if (!code.startsWith("RIWAQ-THEME-1:") || code.length > 6000)
      throw new Error("رمز التصميم غير صالح");
    clipboard.writeText(code);
    return true;
  },
  metadata: (a) => client.metadata(a),
  // Credits and the people, companies and places behind a title.
  titleCredits: (a) =>
    client.credits.title({
      type: a?.type === "series" ? "series" : "movie",
      id: typeof a?.id === "string" ? a.id : "",
    }),
  searchPeople: (a) =>
    client.credits.searchPeople({
      query: typeof a?.query === "string" ? a.query : "",
    }),
  // A title's theme song: a preview chosen in main from its own copy of the
  // title (core/theme-song.mjs); only the song's names, picture and preview
  // address (Apple's or Deezer's preview hosts) reach the page.
  themeSong: (a) =>
    client.themeSong({
      type: a?.type === "series" ? "series" : "movie",
      id: typeof a?.id === "string" ? a.id.slice(0, 200) : "",
    }),
  // Spotify Connect (core/spotify.mjs): main-window only.
  spotifyConnect: (a) => beginSpotifyLink(a?.clientId),
  spotifyDisconnect: () => {
    cancelSpotifyLink();
    client.spotify.disconnect();
    return client.publicState();
  },
  spotifyState: async () => {
    const pub = client.spotify.publicState();
    if (!pub.connected) return { ...pub, playback: null, devices: [] };
    const [playback, devices] = await Promise.all([
      client.spotify.playback().catch((e) => ({ error: e.message })),
      client.spotify.devices().catch(() => []),
    ]);
    const failed = playback && "error" in playback;
    return {
      ...client.spotify.publicState(),
      playback: failed ? null : playback,
      error: failed ? playback.error : "",
      devices,
    };
  },
  spotifyPlaylists: () => client.spotify.playlists(),
  spotifyControl: async (a) => {
    if (["play", "transfer"].includes(a?.action)) stopLocalMusic();
    await client.spotify.control({
      action: a?.action,
      uri: a?.uri,
      deviceId: a?.deviceId,
      volume: a?.volume,
      state: a?.state === true,
    });
    // Spotify applies a command a moment later; read the state after it.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return client.spotify.playback().catch(() => null);
  },
  // Only this fixed address: it starts the Spotify app when installed.
  spotifyOpenApp: async () => {
    await shell.openExternal("spotify:");
    return true;
  },
  // Music (core/music.mjs): a saved link or a platform's search page, each
  // re-checked here to be HTTPS on that platform's own hosts before the
  // system opens it. These links are separate from local audio playback.
  musicOpen: async (a) => {
    const url = a?.url
      ? musicLink(a.url)
      : musicSearchUrl(a?.platform, a?.query);
    if (!url) throw new Error("رابط الموسيقى غير صالح");
    await shell.openExternal(url);
    return true;
  },
  // The trailer ID comes from main's own copy of the metadata, never the
  // interface, and only a YouTube watch page on the fixed host is opened.
  openTrailer: async (a) => {
    const meta = client.metas.get(`${a?.type}:${a?.id}`);
    const id = trailerOf(meta);
    if (!id) throw new Error("لا يتوفر إعلان لهذا العمل");
    await shell.openExternal(`https://www.youtube.com/watch?v=${id}`);
    return true;
  },
  creditsEntity: (a) =>
    client.credits.entity({
      qid: typeof a?.qid === "string" ? a.qid : "",
      tmdb: typeof a?.tmdb === "string" ? a.tmdb : "",
    }),
  streams: async (a) => {
    const result = await client.getStreams({
      type: a?.type,
      id: a?.id,
      seriesId: a?.seriesId,
      again: a?.again === true,
    });
    remember(a, result);
    return result;
  },
  // The sources for what is playing, ranked as in Details, to switch inside
  // the player without losing the position.
  playerSources: async () => {
    if (!nowPlaying || !player.state.active) return { streams: [] };
    // The run that started this viewing, late answers included, when recent.
    const result = await client.getStreams({
      type: nowPlaying.type,
      id: nowPlaying.id,
      seriesId: nowPlaying.series,
      again: true,
    });
    remember(nowPlaying, result);
    return { ...result, current: nowPlaying.key };
  },
  switchSource: async (a) => {
    if (!nowPlaying || !player.state.active || !player.meta)
      throw new Error("لا توجد مشاهدة حالية");
    return play({
      key: a?.key,
      meta: player.meta,
      videoId: nowPlaying.id,
      resume: true,
    });
  },
  subtitles: () => {
    if (!player.state.active || !nowPlaying || nowPlaying.id !== player.videoId)
      return [];
    return client.getSubtitles({
      type: nowPlaying.type,
      id: nowPlaying.id,
      streamKey: nowPlaying.key,
    });
  },
  subtitleCues: async (a) => {
    const url = client.subtitles.get(a?.key);
    if (!url || !player.state.active) return { cues: [] };
    let cues = cueCache.get(url);
    if (!cues) {
      const text = await fetchText(url, { timeout: 15000 });
      if (text.length > 5_000_000) throw new Error("ملف الترجمة كبير جداً");
      cues = parseCues(text);
      if (cueCache.size >= 6) cueCache.delete(cueCache.keys().next().value);
      cueCache.set(url, cues);
    }
    const position = player.state.position || 0;
    const delay = player.state.subtitleDelay || 0;
    return {
      position,
      delay,
      total: cues.length,
      cues: cuesAround(cues, position, delay, { before: 7, after: 7 }),
    };
  },
  install: (a) => client.install(a.url),
  updateAddon: (a) => client.updateAddon(a),
  // Which addons still answer (core/addon-health.mjs): by key and name only,
  // their addresses stay here.
  addonsHealth: async () => {
    client.profiles.gate("addons");
    return probeAddons(client.state.addons, { version: app.getVersion() });
  },
  removeAddons: (a) => client.removeAddons({ keys: a?.keys }),
  settings: async (a) => {
    const state = client.settings(a, player?.state);
    // Sound and picture changes reach a running viewing where MPV allows it.
    player?.applyTuning(client.state.settings);
    torrentHost?.configure(client.state.settings);
    applyZoom();
    if (overlayEnabled()) ensureHud();
    else closeHud("disabled");
    // Presence and the key map are derived from settings, so they follow.
    await applyPresence().catch(() => {});
    return state;
  },
  providerSave: (a) => client.dataHub.save(a),
  // Services, home servers and the streaming server. Keys and tokens stay in
  // main; changing them is behind the Settings room lock.
  debridSave: (a) => {
    client.profiles.gate("settings");
    return client.services.debridSave({
      id: String(a?.id || ""),
      key: typeof a?.key === "string" ? a.key : undefined,
      clear: a?.clear === true,
    });
  },
  debridCheck: (a) => client.services.debridCheck({ id: String(a?.id || "") }),
  watchProviders: () => client.services.watchProviders(),
  serviceRows: () => client.services.serviceRows(),
  homeServerAdd: (a) => {
    client.profiles.gate("settings");
    return client.services.homeServerAdd({
      url: String(a?.url || ""),
      username: String(a?.username || ""),
      password: String(a?.password || ""),
    });
  },
  homeServerRemove: (a) => {
    client.profiles.gate("settings");
    return client.services.homeServerRemove({ id: String(a?.id || "") });
  },
  homeServerToggle: (a) => {
    client.profiles.gate("settings");
    return client.services.homeServerToggle({
      id: String(a?.id || ""),
      enabled: a?.enabled === true,
    });
  },
  homeServerCheck: (a) =>
    client.services.homeServerCheck({ id: String(a?.id || "") }),
  streamServerInfo: () => client.services.streamServerInfo(),
  // The built-in torrent engine: counts and speeds only, never addresses.
  torrentEngineStats: async () => ({
    available: true,
    ...(await (torrentHost ? torrentHost.stats() : { running: false })),
  }),
  // What the network lets the built-in engine reach (counts and flags only).
  torrentNetworkCheck: () => torrents().netcheck(client.state.settings),
  // TorrServer, the fallback: flags and progress only. Installing (the
  // pinned release, on this click) and removing sit behind the Settings
  // room lock.
  torrServerState: () => torrServers().state(),
  torrServerInstall: async () => {
    client.profiles.gate("settings");
    return torrServers().install();
  },
  torrServerRemove: async () => {
    client.profiles.gate("settings");
    if (fallbackTorrent) throw new Error("أوقف المشاهدة أولاً");
    return torrServers().remove();
  },
  torrentEngineClear: async () => {
    if (torrentHost?.running) await torrentHost.clear();
    else
      await rm(join(app.getPath("userData"), "torrent-cache"), {
        recursive: true,
        force: true,
      });
    return true;
  },
  // Only this fixed address: Stremio Service's official releases.
  openServiceDownload: async () => {
    await shell.openExternal(SERVICE_DOWNLOAD);
    return true;
  },
  // AI search: the key is saved behind the Settings lock and never returned.
  aiSave: (a) => {
    client.profiles.gate("settings");
    return client.ai.save({
      provider: String(a?.provider || ""),
      key: typeof a?.key === "string" ? a.key : undefined,
      model: typeof a?.model === "string" ? a.model : "",
      clear: a?.clear === true,
    });
  },
  aiTest: () => client.ai.test(),
  // A film's release date in the viewer's region, for its countdown.
  releaseDates: (a) => client.releaseDates({ id: String(a?.id || "") }),
  titleLogos: (a) =>
    client.titleLogos({
      type: String(a?.type || ""),
      id: String(a?.id || "").slice(0, 120),
    }),
  // TMDB's stills and descriptions for one season, with the viewer's key.
  seasonDetails: (a) =>
    client.seasonDetails({
      id: String(a?.id || ""),
      season: Number(a?.season),
    }),
  // A title's artwork gallery; keys stay here and only image URLs return.
  artwork: (a) =>
    client.artwork({ type: String(a?.type || ""), id: String(a?.id || "") }),
  // Opens one gallery image in the browser, only from the artwork hosts.
  openArtwork: async (a) => {
    const url = String(a?.url || "");
    if (!artworkHost(url)) throw new Error("رابط الصورة غير مسموح");
    await shell.openExternal(url);
    return true;
  },
  aiSearch: (a) => client.ai.search({ query: String(a?.query || "") }),
  streamServerSave: (a) => {
    client.profiles.gate("settings");
    return client.services.streamServerSave({
      profile: typeof a?.profile === "string" ? a.profile : undefined,
      cacheSize:
        a && "cacheSize" in a
          ? a.cacheSize === null
            ? null
            : Number(a.cacheSize)
          : undefined,
    });
  },
  providerTest: (a) => client.dataHub.test(a.id),
  integrationSave: (a) => client.integrations.save(a),
  integrationSync: (a) => client.integrations.sync(a.id),
  integrationDisconnect: (a) => client.integrations.disconnect(a.id),
  traktLogin: (a) => client.integrations.begin(a?.id || "trakt"),
  anilistConnect: (a) => client.integrations.anilistConnect(a?.token),
  traktPoll: (a) => client.integrations.poll(a?.id || "trakt"),
  traktSuggestions: (a) =>
    client.integrations.recommendations(
      a?.kind === "shows" ? "shows" : "movies",
      { force: a?.force === true },
    ),
  traktHideSuggestion: (a) =>
    client.integrations.hideRecommendation(
      a?.kind === "shows" ? "shows" : "movies",
      String(a?.id || ""),
    ),
  // Issue #170: the address the viewer pasted from stremboxd.com, checked
  // and installed like any addon; it stays here, as addon addresses do.
  stremboxdLink: (a) => client.integrations.linkStremboxd(a?.url),
  letterboxdImport: async () => {
    const r = await dialog.showOpenDialog(window, {
      title: t("اختيار تصدير Letterboxd"),
      filters: [{ name: "Letterboxd CSV", extensions: ["csv"] }],
      properties: ["openFile"],
    });
    if (r.canceled) return null;
    return client.integrations.importLetterboxd(
      readFileSync(r.filePaths[0], "utf8"),
    );
  },
  openService: async ({ id }) => {
    const urls = {
      tmdb: "https://www.themoviedb.org/settings/api",
      omdb: "https://www.omdbapi.com/apikey.aspx",
      mdblist: "https://mdblist.com/preferences/",
      fanart: "https://fanart.tv/get-an-api-key/",
      theintrodb: "https://theintrodb.org",
      trakt: "https://trakt.tv/oauth/applications",
      traktActivate: "https://trakt.tv/activate",
      simkl: "https://simkl.com/settings/developer/",
      simklActivate: "https://simkl.com/pin/",
      anilist: "https://anilist.co/settings/developer",
      letterboxd: "https://letterboxd.com/settings/data/",
      stremboxd: "https://stremboxd.com",
      discord: "https://support.discord.com/hc/articles/228383668",
      telegram: "https://core.telegram.org/bots#how-do-i-create-a-bot",
      discordApp: "https://discord.com/developers/applications",
      ...Object.fromEntries(DEBRID.map((d) => [d.id, d.url])),
      ...Object.fromEntries(AI_PROVIDERS.map((p) => [p.id, p.keys])),
      ...PRIVACY_URLS,
    };
    // AniList's authorize page carries the viewer's own client ID.
    if (id === "anilistActivate")
      urls.anilistActivate = client.integrations.anilistAuthorizeUrl();
    if (!urls[id]) throw new Error("رابط الخدمة غير معروف");
    await shell.openExternal(urls[id]);
    return true;
  },
  favorite: (a) => client.favorite(a),
  tasteEdit: (a) => client.tasteEdit(a),
  queueEdit: (a) => client.queueEdit(a),
  historyEdit: (a) => {
    const touched = Array.isArray(a?.videoIds) ? a.videoIds : [a?.videoId];
    if (
      player.state.active &&
      player.meta?.type === a?.meta?.type &&
      touched.includes(player.videoId)
    )
      throw new Error("أوقف تشغيل هذا العنوان قبل تعديل سجله");
    return client.historyEdit(a);
  },
  episodes: (a) => client.episodes(a || {}),
  profileCreate: (a) => client.profiles.create(a),
  profileUpdate: (a) => client.profiles.update(a),
  profileRemove: async (a) => {
    const stop = async () => {
      playbackRequest.cancel();
      stopLocalMusic();
      await player.stop();
    };
    // Its downloads go with it (electron/offline.mjs, sixth pass V1): the
    // profile, its local songs and its download records go in one write,
    // put back whole when that write is refused (fifth pass, Q6), and the
    // files are deleted only after it is durable; a file another program
    // holds stays on a durable clean-up list until it can go.
    if (offline) return offline.removeProfile(a, { stop });
    client.profiles.check({ ...a, intent: "remove" });
    if (client.profiles.store.active === a.id) await stop();
    return client.profiles.remove(a);
  },
  profileSwitch: async (a) => {
    // A wrong PIN must be refused before playback is touched. Then save the
    // outgoing viewer's last position before replacing their bucket.
    client.profiles.check({ ...a, intent: "switch" });
    offline?.cancelArtwork();
    playbackRequest.cancel();
    stopLocalMusic();
    await player.stop();
    const result = client.profiles.switch(a);
    applyZoom();
    applyTitleOverlay();
    await applyPresence().catch(() => {});
    return result;
  },
  profilePin: (a) => client.profiles.setPin(a),
  profileUnlock: (a) => client.profiles.unlock(a?.pin),
  profileLock: () => {
    offline?.cancelArtwork();
    playbackRequest.cancel();
    stopLocalMusic();
    return client.profiles.lock();
  },
  setHotkey: (a) => client.setHotkey(a),
  resetHotkeys: () => client.resetHotkeys(),
  notifySave: (a) => client.notifier.save(a),
  // Owner devices: main-window only (the HUD's list never has them) and
  // behind the Settings room lock; the token never comes back.
  ownerState: () => (ownerDevice || owner()).state(),
  ownerOpen: () => {
    client.profiles.gate("settings");
    return owner().open();
  },
  ownerActivate: (a) => {
    client.profiles.gate("settings");
    return owner().activate({
      token: a?.token,
      remember: a?.remember !== false,
    });
  },
  ownerForget: () => {
    client.profiles.gate("settings");
    return owner().forget();
  },
  ownerPreview: (a) => {
    client.profiles.gate("settings");
    return owner().preview(a?.draft);
  },
  ownerPublish: (a) => {
    client.profiles.gate("settings");
    return owner().publish({ nonce: a?.nonce });
  },
  // Only GitHub's own page for a new fine-grained token.
  ownerTokenPage: () => shell.openExternal(OWNER_TOKEN_PAGE).then(() => true),
  usageState: () => client.usage.publicState(),
  onboardingComplete: () => client.onboarding.complete(),
  usageEdit: (a) => {
    client.profiles.gate("settings");
    return client.usage.edit(a?.enabled);
  },
  announcementState: () => client.announcements.publicState(),
  announcementRefresh: () => client.announcements.refresh(),
  announcementEdit: (a) => client.announcements.edit(a),
  announcementOpen: async ({ id } = {}) => {
    const item = client.announcements
      .publicState()
      .items.find((n) => n.id === id);
    // Checked again here, like every other address main opens.
    if (item?.link) await shell.openExternal(announcementLink(item.link));
  },
  notifyTest: (a) => client.notifier.test(a.id),
  presenceSave: async ({ appId }) => {
    if (appId !== undefined) {
      if (appId && !/^\d{17,20}$/.test(String(appId)))
        throw new Error("معرّف تطبيق Discord غير صالح");
      // A commit (sixth pass, V2): refused, the old ID stays.
      client.transact(() => {
        const seal = fields(client.state, ["discordAppId"]);
        client.state.discordAppId = String(appId || "");
        return seal();
      });
    }
    await applyPresence().catch((error) => emit("notice", error.message));
    return client.publicState();
  },
  liveAdd: (a) => {
    client.profiles.gate("live");
    return client.live.addSource(a);
  },
  liveUpdate: (a) => {
    client.profiles.gate("live");
    return client.live.updateSource(a);
  },
  liveRefresh: async (a) => {
    client.profiles.gate("live");
    await client.live.refresh(a.id);
    return client.publicState();
  },
  liveChannels: (a) => {
    client.profiles.gate("live");
    return client.live.list(a || {});
  },
  liveGuide: (a) => {
    client.profiles.gate("live");
    return client.live.guide(a || {});
  },
  liveFavorite: (a) => {
    client.profiles.gate("live");
    return client.live.favorite(a.key);
  },
  playChannel,
  openScreenshots: async () => {
    await shell.openPath(screenshotDir());
    return true;
  },
  shaderLibrary: () => shaderLibraryView(),
  // A pinned upstream release, downloaded only on this click and checked by
  // size and SHA-256 before it is written.
  shaderDownload: async (a) => {
    await shaderStore().download(String(a?.pack || ""));
    player?.applyTuning(client.state.settings);
    return shaderLibraryView();
  },
  shaderRemove: (a) => {
    shaderStore().remove(String(a?.pack || ""));
    return shaderLibraryView();
  },
  // The viewer's own folder of .glsl/.hook files; only its file names are
  // read. `clear` forgets it and the chain built from it.
  chooseShaderFolder: async (a) => {
    let dir = "";
    if (a?.clear !== true) {
      const result = await dialog.showOpenDialog(window, {
        title: t("اختيار مجلد الشيدرات"),
        properties: ["openDirectory"],
      });
      if (result.canceled) return null;
      dir = result.filePaths[0];
    }
    // Settings commits (sixth pass, V2): refused, they stay as they were.
    client.commit(["settings"], () => {
      client.state.settings.shaderDir = dir;
      if (!dir) client.state.settings.shaderChain = [];
    });
    player?.applyTuning(client.state.settings);
    return client.publicState();
  },
  chooseShader: async () => {
    const result = await dialog.showOpenDialog(window, {
      title: t("اختيار مرشّح GLSL"),
      filters: [{ name: "GLSL shader", extensions: ["glsl", "hook"] }],
      properties: ["openFile"],
    });
    if (result.canceled) return null;
    client.commit(["settings"], () => {
      client.state.settings.shaderPath = result.filePaths[0];
      client.state.settings.shaderPreset = "file";
    });
    player?.applyTuning(client.state.settings);
    return client.publicState();
  },
  login: beginLogin,
  cancelLogin: () => {
    cancelLogin();
    return true;
  },
  logout: () => {
    cancelLogin();
    return client.logout();
  },
  sync: () => client.sync(),
  configure: async (a) => {
    await shell.openExternal(client.configureUrl(a.key));
    return true;
  },
  play,
  videoBounds: (a) => {
    // MPV's own HDR window needs no surface inside Riwaq's window.
    surfaceShown =
      !!player.state.active && !player.state.separate && a?.visible !== false;
    const placed =
      player.state.active && !player.state.separate
        ? videoHost.bounds(a)
        : (videoHost.hide(), false);
    placeHud();
    return placed;
  },
  // The main window asks the HUD to open or close its panel (C key).
  hudPanel: () => {
    emit("hudCommand", { type: "panel" });
    return true;
  },
  // The HUD reports when its controls fall asleep or wake.
  hudSnapshot: () => ({
    state: hudState(client.publicState()),
    player: player.state,
  }),
  hudIdle: (a) => {
    hudHealth.report(player?.state, a);
    hudIdle = a?.idle === true;
    // Counts and flags only (core/transition.mjs cleanInputReport).
    if (a?.input) {
      hudInput = cleanInputReport(a.input);
      // When main received it (round 6): with `seq`, whether a report is
      // newer than one read before, and how old the last one is.
      hudInputAt = Date.now();
    }
    placeHud();
    cursorCheck();
    return true;
  },
  // The HUD forwards a request the main interface owns.
  hudRequest: (a) => {
    if (!HUD_REQUESTS.has(a?.type)) throw new Error("الطلب غير مسموح");
    if (a.type === "episode") {
      if (typeof a.videoId !== "string" || !/^[\w:.-]{1,200}$/.test(a.videoId))
        throw new Error("الحلقة غير صالحة");
      emit("playerRequest", { type: "episode", videoId: a.videoId });
    } else emit("playerRequest", { type: a.type });
    return true;
  },
  forgetSeries: (a) =>
    client.forgetSeries(typeof a?.seriesId === "string" ? a.seriesId : ""),
  playerCommand: (a) => {
    const result = player.command(a);
    if (a?.action === "aid") rememberTrack("audio", a.value);
    else if (a?.action === "sid") rememberTrack("subtitle", a.value);
    return result;
  },
  playerKey: (a) => {
    if (!player.state.active || !keyboardBinding(a?.binding)) return false;
    player.send(["keypress", a.binding]);
    return true;
  },
  trickplay,
  stop: async () => {
    playbackRequest.cancel();
    // Stopping by hand also cancels "end after N episodes".
    player.setSleepEpisodes(0);
    await player.stop();
    return true;
  },
  playbackMenu: () => playbackMenu(),
  playbackAction: (a) => playbackAction(a),
  offlineStart: (a) => {
    offline.profile(a?.profileId);
    const stream = client.streams.get(a?.key);
    if (
      !stream ||
      stream.videoId !== a?.videoId ||
      stream.type !== a?.meta?.type ||
      !["movie", "series"].includes(a?.meta?.type) ||
      (!stream.url && !stream.infoHash)
    )
      throw Error("أعد تحميل المصادر أولاً");
    return offline.start({
      profileId: a.profileId,
      stream,
      meta: a.meta,
      videoId: a.videoId,
      settings: { ...client.state.settings },
    });
  },
  offlineResume: (a) =>
    offline.resume(a?.profileId, a?.id, { ...client.state.settings }),
  offlinePause: (a) => offline.pause(a?.profileId, a?.id),
  offlineList: (a) => offline.list(a?.profileId),
  offlineCancel: (a) => offline.cancel(a?.profileId, a?.id),
  offlineRemove: (a) => offline.remove(a?.profileId, a?.id),
  offlineArtwork: (a) => offline.artwork(a?.profileId, a?.id),
  offlineReveal: (a) =>
    offline.useFile(a?.profileId, a?.id, ({ path }) => {
      shell.showItemInFolder(path);
      return { revealed: true };
    }),
  offlinePlay: async (a) => {
    const request = playbackRequest.begin();
    const profile = a?.profileId;
    return offline.useFile(profile, a?.id, async ({ path, item }) => {
      if (!playbackRequest.owns(request)) return { cancelled: true };
      if (profile !== client.profiles.store.active)
        throw new Error("تغير الملف الشخصي؛ افتح التنزيلات مجددًا");
      await player.stop();
      if (!playbackRequest.owns(request)) return { cancelled: true };
      offline.profile(profile);
      nowPlaying = null;
      offline.playing = item.id;
      const saved = client.state.progress[`${item.meta.type}:${item.videoId}`];
      try {
        const result = await startOutcome(
          player.start({
            executable: executable(),
            settings: client.state.settings,
            url: path,
            local: true,
            meta: item.meta,
            videoId: item.videoId,
            start: saved && !saved.completed ? saved.position : 0,
            inputConf: hotkeyFile(),
            screenshotDir: screenshotDir(),
            logFile: mpvLogFile(),
          }),
        );
        if (result?.cancelled) offline.playing = "";
        return result;
      } catch (error) {
        offline.playing = "";
        throw error;
      }
    });
  },
  // This PC's audio outputs as MPV names them, for the Audio page.
  audioDevices: () => listAudioDevices(),
  // A short download timed in main; only the speed comes back.
  speedTest: async () => {
    const mbps = await measureDownload();
    return { mbps, suggest: suggestCap(mbps) };
  },
  subtitle: (a) => {
    const url = client.subtitles.get(a?.key);
    if (!url) throw new Error("الترجمة غير متاحة");
    const info = client.subtitleInfo.get(a.key) || {};
    player.addSubtitle(url, {
      key: a.key,
      ...info,
      secondary: a.secondary === true,
    });
    if (a.secondary !== true)
      rememberTrack("subtitle", null, {
        lang: info.lang,
        title: info.label,
        external: true,
      });
    return true;
  },
  localSubtitle: async () => {
    const r = await dialog.showOpenDialog(window, {
      title: t("اختيار ملف ترجمة"),
      filters: [
        { name: "Subtitles", extensions: ["srt", "ass", "ssa", "vtt", "sub"] },
      ],
      properties: ["openFile"],
    });
    if (!r.canceled) player.subtitle(r.filePaths[0]);
    return !r.canceled;
  },
  localVideo: async () => {
    const r = await dialog.showOpenDialog(window, {
      title: t("تشغيل ملف فيديو"),
      filters: [
        {
          name: "Video",
          extensions: ["mp4", "mkv", "avi", "webm", "mov", "m4v", "ts"],
        },
      ],
      properties: ["openFile"],
    });
    if (r.canceled) return false;
    return playLocalFile(r.filePaths[0]);
  },
  choosePlayer: async () => {
    const r = await dialog.showOpenDialog(window, {
      title: t("اختيار MPV"),
      filters: [{ name: "MPV executable", extensions: ["exe"] }],
      properties: ["openFile"],
    });
    if (!r.canceled)
      client.commit(["settings"], () => {
        client.state.settings.mpvPath = r.filePaths[0];
      });
    return client.publicState();
  },
  diagnostics,
  // The full diagnostic (Settings → النظام): a sanitized report the viewer
  // can copy or save and send; behind the Settings room lock.
  diagnoseRun: async (a) => {
    client.profiles.gate("settings");
    const report = await runDiagnostics({
      app,
      client,
      executable,
      safeStorage,
      screen,
      videoHost,
      player,
      errors: errorLog,
      rendererErrors: a?.rendererErrors,
      torrentEngine: torrentHost,
      controls: controlsState,
      lifecycle: () => ({
        ...lifeLog.summary(),
        hung: !!pageRecovery?.hangWatch.hung,
      }),
    });
    const text = formatReport(report, { home: homedir() });
    lastDiagnosis = { report, text };
    return { report, text };
  },
  diagnoseCopy: () => {
    if (!lastDiagnosis) throw new Error("شغّل التشخيص أولاً");
    clipboard.writeText(lastDiagnosis.text);
    return true;
  },
  diagnoseSave: async () => {
    if (!lastDiagnosis) throw new Error("شغّل التشخيص أولاً");
    const stamp = lastDiagnosis.report.generatedAt
      .slice(0, 16)
      .replace(/[:T]/g, "-");
    const r = await dialog.showSaveDialog(window, {
      title: t("حفظ تقرير التشخيص"),
      defaultPath: `riwaq-diagnostics-${stamp}.txt`,
      filters: [{ name: "Text", extensions: ["txt"] }],
    });
    if (r.canceled || !r.filePath) return false;
    writeFileSync(r.filePath, lastDiagnosis.text, "utf8");
    return true;
  },
  updatesCheck: async () => {
    client.profiles.gate("settings");
    await client.updates.check({ current: app.getVersion(), force: true });
    return client.publicState();
  },
  updatesSetEnabled: (a) => client.updates.setEnabled(a?.enabled),
  updatesConfigure: (a) => client.updates.configure(a),
  updatesDownload: async () => {
    client.profiles.gate("settings");
    await client.updates.download();
    return client.publicState();
  },
  updatesCancel: () => {
    client.profiles.gate("settings");
    client.updates.cancel();
    return client.publicState();
  },
  updatesInstall: async () => {
    client.profiles.gate("settings");
    if (client.updates.runtime.status !== "ready") return false;
    await player.stop();
    await client.integrations.settle(3000);
    client.persist();
    const started = await client.updates.install();
    if (started) {
      exitNote("update-install");
      app.quit();
    }
    return started;
  },
  openUpdate: async () => {
    // The page comes from the validated store, never from the renderer.
    await shell.openExternal(client.updates.releaseUrl());
    return true;
  },
  collectionsEdit: (a) => {
    const result = client.collectionsEdit(a || {});
    sweepCollectionArt();
    return result;
  },
  // A picture for a collection or folder from this computer: the native
  // dialog picks it, the bytes decide what it is (core/collection-art.mjs),
  // and the page gets back only "local:<id>". Behind the library lock.
  // A still slot (cover, backdrop, logo) refuses an animated file (F8).
  // The profile that opened the dialog must still be the active one when
  // it closes, or nothing is kept (F2); the file is opened once and read
  // from that handle, a regular file of at most 8 MB (readArtFile).
  collectionArtPick: async (a) => {
    client.profiles.gate("library");
    // The activation that opened the dialog, checked again after every
    // await and at the grant itself (second review: artwork ownership).
    const ticket = client.claimSession(a);
    const picked = await dialog.showOpenDialog(window, {
      title: t("اختر صورة للمجموعة"),
      properties: ["openFile"],
      filters: [
        { name: t("الصور"), extensions: ["gif", "png", "jpg", "jpeg", "webp"] },
      ],
    });
    const path = picked.canceled ? "" : picked.filePaths[0];
    if (!path) return null;
    client.holds(ticket, "library");
    const bytes = await readArtFile(path, ART_MAX_BYTES);
    client.holds(ticket, "library");
    const { ref, type, width, height } = await collectionArtStore().add(bytes, {
      still: a?.slot !== "moving",
    });
    try {
      client.notePickedArt(ref, ticket);
    } catch (error) {
      // Kept for no one: removed now rather than at the next sweep.
      await collectionArtStore()
        .forget(ref)
        .catch(() => {});
      throw error;
    }
    // A picture picked and never saved goes at the next sweep after its
    // grace period, even if nothing else happens meanwhile.
    setTimeout(sweepCollectionArt, ART_GRACE_MS + 60_000).unref?.();
    return { ref, type, width, height };
  },
  // Only a picture this profile's collections name (or it just picked).
  collectionArt: async (a) => {
    client.profiles.gate("library");
    const ticket = client.profiles.ticket();
    const ref = `local:${String(a?.id || "").replace(/^local:/, "")}`;
    if (!client.canReadArt(ref)) return "";
    const found = await collectionArtStore().read(ref);
    // The read awaited the disk: the picture goes only to the activation
    // that asked, if it may still read it (second review).
    if (!client.profiles.holds(ticket) || client.profiles.isLocked("library"))
      return "";
    if (!client.canReadArt(ref)) return "";
    return found ? dataUrl(found) : "";
  },
  collectionCatalogs: () => client.collectionCatalogs(),
  collectionFolder: (a) =>
    client.collectionFolder({
      collectionId: String(a?.collectionId || ""),
      folderId: String(a?.folderId || ""),
      skip: Number(a?.skip) || 0,
    }),
  collectionSource: (a) =>
    client.collectionSource({
      collectionId: String(a?.collectionId || ""),
      folderId: String(a?.folderId || ""),
      index: String(a?.index || ""),
      skip: Number(a?.skip) || 0,
      page: Number(a?.page) || 2,
    }),
  // Collections as Nuvio JSON: to the clipboard, or to a file the viewer names.
  collectionsCopyNuvio: () => {
    clipboard.writeText(
      JSON.stringify(toNuvio(client.state.collections || []), null, 2),
    );
    return true;
  },
  collectionsSaveNuvio: async () => {
    const r = await dialog.showSaveDialog(window, {
      title: t("حفظ المجموعات بصيغة نوفيو"),
      defaultPath: "riwaq-collections.json",
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (r.canceled) return null;
    writeFileSync(
      r.filePath,
      JSON.stringify(toNuvio(client.state.collections || []), null, 2),
      "utf8",
    );
    return true;
  },
  importNuvioCollections: (a) => {
    client.claimSession(a);
    const result = client.importNuvioCollections({
      text: typeof a?.text === "string" ? a.text : "",
      mode: typeof a?.mode === "string" ? a.mode : "merge",
      only: Array.isArray(a?.only) ? a.only : undefined,
      legacy: a?.legacy,
      profileId: a?.profileId === undefined ? undefined : String(a.profileId),
      profileSession: a?.profileSession,
    });
    // Replacing collections can leave a chosen picture unnamed.
    sweepCollectionArt();
    return result;
  },
  /**
   * Looks for Nuvio Desktop's data on this PC. Only the known stores are
   * read; the folder comes from the environment, never from the interface.
   */
  nuvioScan: (a) => {
    client.profiles.gate("settings");
    const ticket = client.claimSession(a);
    if (process.platform !== "win32")
      throw new Error("البحث عن نوفيو متاح على ويندوز فقط");
    // Both Nuvio HTPC and the official Nuvio Desktop may be installed, and an
    // old copy of either may linger: read the one written to most recently.
    let best = null;
    for (const folder of nuvioFolders(process.env, app.getPath("home"))) {
      const stores = {};
      let newest = 0;
      for (const name of NUVIO_STORES) {
        const file = join(folder.path, `${name}.properties`);
        try {
          if (!existsSync(file)) continue;
          const info = statSync(file);
          if (info.size > 40 * 1024 * 1024) continue;
          stores[name] = parseProperties(readFileSync(file, "latin1"));
          newest = Math.max(newest, info.mtimeMs);
        } catch {
          /* An unreadable store is skipped. */
        }
      }
      if (Object.keys(stores).length && (!best || newest > best.newest))
        best = { stores, newest, label: folder.label };
    }
    if (best) return nuvioReply(best.stores, best.label, ticket);
    throw new Error(
      "لم نجد نوفيو على هذا الجهاز. افتح نوفيو وسجّل دخولك مرة ليحفظ بياناتك، أو استخدم ملف النسخة الاحتياطية.",
    );
  },
  nuvioPickBackup: async (a) => {
    client.profiles.gate("settings");
    const ticket = client.claimSession(a);
    const r = await dialog.showOpenDialog(window, {
      title: t("اختيار نسخة إعدادات نوفيو"),
      filters: [{ name: "Nuvio backup", extensions: ["zip"] }],
      properties: ["openFile"],
    });
    if (r.canceled) return null;
    if (statSync(r.filePaths[0]).size > 200 * 1024 * 1024)
      throw new Error("الملف كبير جداً");
    client.holds(ticket, "settings");
    return nuvioReply(
      readNuvioZip(readFileSync(r.filePaths[0])),
      basename(r.filePaths[0]),
      ticket,
    );
  },
  nuvioImport: async (a) => {
    const held = heldNuvio(a);
    const parts = {};
    for (const key of [
      "addons",
      "collections",
      "library",
      "plugins",
      "tmdbKey",
    ])
      parts[key] = a?.parts?.[key] === true;
    pendingNuvio = null;
    try {
      return await client.importNuvio(held.stores, {
        profile: a?.profile,
        parts,
        ticket: held.ticket,
      });
    } finally {
      broadcast();
    }
  },
  // A shape-only report of Nuvio's collections for troubleshooting; the
  // viewer chooses to copy it, and it carries no addresses or keys.
  nuvioDiagnostics: (a) => {
    client.profiles.gate("settings");
    const held = heldNuvio(a);
    const index = Number(a?.profile);
    if (!Number.isInteger(index) || index < 1)
      throw new Error("اختر ملف نوفيو");
    clipboard.writeText(nuvioDiagnostics(held.stores, index));
    return true;
  },
  removeNuvioPlugin: (a) =>
    client.removeNuvioPlugin({ key: typeof a?.key === "string" ? a.key : "" }),
  backupExport: async ({ passphrase, includeSecrets = false } = {}) => {
    // Seal first: a bad passphrase should fail before a file dialog opens.
    const { text, left } = client.exportBackup({
      passphrase,
      includeSecrets: includeSecrets === true,
      app: app.getVersion(),
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const r = await dialog.showSaveDialog(window, {
      title: includeSecrets
        ? t("حفظ نسخة احتياطية — تتضمن مفاتيحك وحساباتك")
        : t("حفظ نسخة احتياطية من رِواق"),
      defaultPath: `riwaq-backup-${stamp}.riwaq`,
      filters: [{ name: "Riwaq backup", extensions: ["riwaq"] }],
    });
    if (r.canceled) return null;
    writeFileSync(r.filePath, text, "utf8");
    return { saved: true, left };
  },
  backupPick: async () => {
    const r = await dialog.showOpenDialog(window, {
      title: t("اختيار نسخة احتياطية من رِواق"),
      filters: [{ name: "Riwaq backup", extensions: ["riwaq"] }],
      properties: ["openFile"],
    });
    if (r.canceled) return null;
    if (statSync(r.filePaths[0]).size > 64 * 1024 * 1024)
      throw new Error("ملف النسخة الاحتياطية كبير جداً");
    const text = readFileSync(r.filePaths[0], "utf8");
    const { header } = readBackupHeader(text);
    pendingBackup = { token: randomBytes(16).toString("hex"), text };
    return {
      token: pendingBackup.token,
      name: basename(r.filePaths[0]),
      createdAt: header.createdAt,
      app: header.app,
      includesSecrets: header.includesSecrets,
    };
  },
  backupPreview: ({ token, passphrase }) => {
    if (!pendingBackup || pendingBackup.token !== token)
      throw new Error("اختر ملف النسخة الاحتياطية من جديد");
    return client.inspectBackup({ text: pendingBackup.text, passphrase });
  },
  backupRestore: async ({ token, passphrase }) => {
    if (!pendingBackup || pendingBackup.token !== token)
      throw new Error("اختر ملف النسخة الاحتياطية من جديد");
    // Check the passphrase before touching playback or the profile file.
    client.inspectBackup({ text: pendingBackup.text, passphrase });
    stopLocalMusic();
    await player.stop();
    // Keep this machine's current profile beside the new one. It stays sealed
    // with DPAPI, so it is an undo on this PC and useless anywhere else.
    const file = join(app.getPath("userData"), "profile.bin");
    if (existsSync(file))
      copyFileSync(
        file,
        join(app.getPath("userData"), "profile.before-restore.bin"),
      );
    const state = client.restoreBackup({
      text: pendingBackup.text,
      passphrase,
    });
    pendingBackup = null;
    await applyPresence().catch(() => {});
    return state;
  },
  backupCancel: () => {
    pendingBackup = null;
    return true;
  },
  // Riwaq accounts (core/account.mjs): main-window only, behind the
  // Settings lock in core. Passwords are used here to derive keys and are
  // never stored; the interface sees the public state and, once, the
  // recovery code.
  accountSignup: async (a) => {
    const { recoveryCode } = await client.account.signup({
      username: String(a?.username || ""),
      password: typeof a?.password === "string" ? a.password : "",
      secrets: a?.secrets === true,
    });
    return { recoveryCode };
  },
  accountLogin: (a) =>
    client.account.login({
      username: String(a?.username || ""),
      password: typeof a?.password === "string" ? a.password : "",
    }),
  accountRecover: (a) =>
    client.account.recover({
      username: String(a?.username || ""),
      code: String(a?.code || ""),
      password: typeof a?.password === "string" ? a.password : "",
    }),
  accountPassword: (a) =>
    client.account.changePassword({
      password: typeof a?.password === "string" ? a.password : "",
      newPassword: typeof a?.newPassword === "string" ? a.newPassword : "",
    }),
  accountDelete: (a) =>
    client.account.deleteAccount({
      password: typeof a?.password === "string" ? a.password : "",
    }),
  accountLogout: () => client.account.logout(),
  accountConfigure: (a) =>
    client.account.configure({
      secrets: typeof a?.secrets === "boolean" ? a.secrets : undefined,
    }),
  accountSync: async () => {
    await client.account.sync();
    return client.publicState();
  },
  exportAddons: async () => {
    const r = await dialog.showSaveDialog(window, {
      title: t("حفظ روابط الإضافات — قد تتضمن مفاتيح خاصة"),
      defaultPath: "riwaq-addons.json",
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (r.canceled) return false;
    writeFileSync(
      r.filePath,
      JSON.stringify(
        {
          format: "riwaq-addons-v1",
          addons: client.state.addons.map((a) => a.transportUrl),
        },
        null,
        2,
      ),
    );
    return true;
  },
  importAddons: async () => {
    const r = await dialog.showOpenDialog(window, {
      filters: [{ name: "JSON", extensions: ["json"] }],
      properties: ["openFile"],
    });
    if (r.canceled) return null;
    const raw = readFileSync(r.filePaths[0], "utf8");
    if (raw.length > 2_000_000) throw new Error("الملف كبير جداً");
    const data = JSON.parse(raw);
    if (!Array.isArray(data.addons)) throw new Error("ملف الإضافات غير صالح");
    let count = 0,
      failed = 0;
    for (const url of data.addons.slice(0, 200)) {
      try {
        await client.install(typeof url === "string" ? url : url.transportUrl);
        count++;
      } catch {
        failed++;
      }
    }
    return { state: client.publicState(), count, failed };
  },
};
app
  .whenReady()
  .then(async () => {
    mkdirSync(app.getPath("userData"), { recursive: true });
    startExitTrace();
    try {
      client = new Client({
        load,
        save,
        version: app.getVersion(),
        // Tests and development point at a local account service.
        accountServer: process.env.RIWAQ_ACCOUNT_SERVER || undefined,
      });
      offline = new OfflineLibrary(client, {
        root: join(app.getPath("userData"), "offline"),
        resolveSource: offlineSource,
        // Why a download's poster failed (a status, a type, "decode webp"),
        // never its address: the diagnostic shows it (issue #136).
        onArtworkError: (reason) =>
          logError("offline-artwork", new Error(String(reason))),
        thumbnail: (bytes) => {
          const image = nativeImage.createFromBuffer(bytes);
          if (image.isEmpty()) return null;
          const { width, height } = image.getSize();
          if (width * height > 16000000) return null;
          const scaled =
            Math.max(width, height) > 320
              ? image.resize(
                  width >= height
                    ? { width: 320, quality: "good" }
                    : { height: 320, quality: "good" },
                )
              : image;
          return scaled.toJPEG(80);
        },
      });
      // Files of profiles removed before a crash or while another program
      // held them (sixth pass, V1): their removal is durable, so they go.
      offline.sweep().catch((error) => logError("offline", error));
    } catch (error) {
      exitNote("startup-failed");
      dialog.showErrorBox("Riwaq", error.message);
      app.exit(1);
    }
    if (client) {
      client.usage.start(
        () =>
          !!(player?.state.active && !player.state.pause) ||
          !!(
            window &&
            !window.isDestroyed() &&
            window.isVisible() &&
            !window.isMinimized()
          ),
      );
      // Covers become small JPEG data URLs, made and kept in memory only.
      musicLibrary = new MusicLibrary(client, {
        thumbnail: (bytes) => {
          const image = nativeImage.createFromBuffer(Buffer.from(bytes));
          if (image.isEmpty()) return null;
          const { width, height } = image.getSize();
          const scaled =
            Math.max(width, height) > 320
              ? image.resize(
                  width >= height
                    ? { width: 320, quality: "good" }
                    : { height: 320, quality: "good" },
                )
              : image;
          return `data:image/jpeg;base64,${scaled.toJPEG(82).toString("base64")}`;
        },
      });
      protocol.handle("riwaq-audio", (request) =>
        musicLibrary.respond(request),
      );
      // Sources that arrive after the list was shown (core/source-wait.mjs):
      // counts and addon names only, for the main window.
      client.onLateSources = (info) => emit("sources", info);
      // Riwaq accounts (core/account.mjs): changes from another device.
      client.account.playbackActive = () =>
        !!player?.state.active || !!player?.child;
      client.account.onChange = (kind) => {
        broadcast();
        if (kind === "remote")
          emit("notice", "وصلت تحديثات من جهازك الآخر عبر حساب رِواق");
      };
      client.onThemeError = (message) => logError("themeSong", message);
      client.updates = new DesktopUpdates(client, {
        current: app.getVersion(),
        directory: join(app.getPath("userData"), "updates"),
        publicKey: readFileSync(
          join(root, "assets", "update-public-key.pem"),
          "utf8",
        ),
        installed:
          app.isPackaged &&
          process.platform === "win32" &&
          !process.env.PORTABLE_EXECUTABLE_FILE &&
          existsSync(join(dirname(process.execPath), "Uninstall Riwaq.exe")),
        installDirectory: dirname(process.execPath),
        perMachine: perMachineInstall(dirname(process.execPath)),
        onChange: broadcast,
      });
      await client.updates.restore();
      runningFrame = client.state.settings.windowFrame || "native";
      // Finish deleting old pieces before the renderer can request a new
      // engine. An rm already in flight cannot be stopped by torrentHost.
      await sweepTorrentCache().catch((error) => logError("torrent", error));
      sweepCollectionArt();
      const look = drawnLook();
      // Windows switching between light and dark repaints the native bar.
      nativeTheme.on("updated", applyTitleOverlay);
      nativeTheme.on("updated", () => emit("systemContrast", systemContrast()));
      syncLanguage();
      window = new BrowserWindow({
        ...(runningFrame === "hybrid"
          ? {
              titleBarStyle: "hidden",
              titleBarOverlay: {
                color: look.colors.panel,
                symbolColor: look.colors.text,
                height: 36,
              },
            }
          : runningFrame === "riwaq"
            ? { frame: false }
            : {}),
        width: 1440,
        height: 960,
        minWidth: 980,
        minHeight: 680,
        backgroundColor: look.colors.bg,
        title: t("رِواق — Riwaq"),
        icon: join(root, "assets", "icon.png"),
        show: !process.env.RIWAQ_SMOKE,
        autoHideMenuBar: true,
        webPreferences: {
          preload: join(root, "electron", "preload.cjs"),
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          webSecurity: true,
        },
      });
      window.on("query-session-end", () => {
        exitNote("query-session-end");
        client.updates.sessionEnding = true;
      });
      window.on("session-end", () => exitNote("session-end"));
      powerMonitor.on("shutdown", () => {
        exitNote("power-shutdown");
        client.updates.sessionEnding = true;
      });
      // Sleep and the lock screen (issue #162): recorded for the diagnostic;
      // waking or unlocking re-checks the windows as a restore does.
      // Each also breaks the chain of MPV hang samples: one taken before a
      // sleep never joins one taken after it (core/window-life.mjs).
      powerMonitor.on("suspend", () => {
        lifeLog.add("suspend");
        exitMark("suspend");
        player?.interruptHang();
      });
      powerMonitor.on("lock-screen", () => {
        lifeLog.add("lock");
        exitMark("lock");
        player?.interruptHang();
      });
      powerMonitor.on("resume", () => {
        lifeLog.add("resume");
        exitMark("resume");
        player?.interruptHang();
        windowPasses.kick("resume");
      });
      powerMonitor.on("unlock-screen", () => {
        lifeLog.add("unlock");
        exitMark("unlock");
        player?.interruptHang();
        windowPasses.kick("unlock");
      });
      videoHost = new VideoHost(window);
      // Full screen changes the client area after React measured it; the
      // surface is placed again once the window has settled.
      const settle = () => videoHost.refresh();
      window.on("enter-full-screen", () => {
        player?.setFullscreen(true);
        settle();
        placeHud();
      });
      window.on("leave-full-screen", () => {
        player?.setFullscreen(false);
        settle();
        placeHud();
      });
      window.on("resize", () => {
        settle();
        applyZoom();
        placeHud();
      });
      window.on("move", () => placeHud());
      const windowChanged = () => emit("window", windowState());
      window.on("maximize", windowChanged);
      window.on("unmaximize", windowChanged);
      window.on("enter-full-screen", windowChanged);
      window.on("leave-full-screen", windowChanged);
      window.on("blur", () => {
        windowTransition("blur");
        windowDrag({ phase: "end" });
        // A program taking the front from Riwaq's window during a true-HDR
        // viewing: the HUD over MPV's window is withdrawn now (hudPolicy).
        setTimeout(followFront, 0);
      });
      // Issue #162: Windows brings the HUD back by itself during a restore;
      // the windows are checked again over the next moment and once more
      // after (core/window-life.mjs RESTORE_PASSES). Nothing takes focus.
      window.on("restore", () => {
        windowTransition("restore");
        lifeLog.add("restore");
        player?.interruptHang();
        windowPasses.kick("restore");
        exitMark("restore");
        restoreProbe.run().catch(() => {});
      });
      window.on("show", () => windowPasses.kick("show"));
      window.on("focus", () => {
        windowTransition("focus");
        if (!windowPasses.busy) windowPasses.kick("focus", [0]);
      });
      // The main page's renderer: a crash loads it again, a long hang is
      // asked about, and neither outlives the window or the start of
      // quitting (electron/page-recovery.mjs, core/window-life.mjs).
      pageRecovery = wirePageRecovery({
        window,
        dialog,
        t,
        // Win32's foreground, not Electron's flags, and never while MPV's
        // own on-top window covers the screen (core/window-life.mjs
        // mayAskNow): the question would open beneath it.
        foreground: recoveryMayAsk,
        log: (kind, data) => {
          if (kind === "renderer-gone") exitNote("renderer-gone");
          return lifeLog.add(kind, data);
        },
        logError,
        relaunch: () => {
          exitNote("relaunch");
          app.relaunch();
          app.quit();
        },
      });
      window.webContents.on("did-finish-load", () => {
        appliedZoom = 0;
        applyZoom();
      });
      player = new Player({
        onVolume: (volume) => client.recordVolume(volume),
        host: videoHost,
        inputConf: join(root, "assets", "player-input.conf"),
        settingsNow: () => client.state.settings,
        shaderLibrary: (settings) => shaderStore().library(settings),
        displayHeight: () => {
          const display = screen.getDisplayMatching(window.getBounds());
          return Math.round(display.size.height * display.scaleFactor);
        },
        skipPrefs: () =>
          skipPreferences(client.state.settings, nowPlaying?.series),
        onFullscreen: () => window.setFullScreen(!window.isFullScreen()),
        onEscape: () => {
          if (window.isFullScreen()) window.setFullScreen(false);
        },
        // MPV's own window (0.58 rounds 5 and 6): who is in front, the
        // window's state, its presentation without activation (it starts
        // minimised), its activation while Riwaq holds the foreground, and
        // the steps in the transition log. Windows only; elsewhere MPV
        // starts as before.
        windowFront:
          process.platform === "win32"
            ? () => hudFront(separateNative())
            : null,
        windowState:
          process.platform === "win32" ? (pid) => mpvWindowState(pid) : null,
        presentWindow:
          process.platform === "win32"
            ? (pid, action) => presentMpvWindow(pid, action)
            : null,
        activateWindow:
          process.platform === "win32" ? (pid) => activateMpvWindow(pid) : null,
        // Native acceptance only (scripts/test-hud-order-native.mjs 12f).
        presentDelayMs:
          process.platform === "win32"
            ? Number(process.env.RIWAQ_PRESENT_DELAY_MS) || 0
            : 0,
        onWindow: (info) => {
          transitions.add(info.kind, {
            ...info,
            hud: hudGeneration,
            view: player?.startToken || 0,
          });
          // Presented: a dialog of Riwaq's in front is lifted and the HUD
          // placed now, not at the next 400 ms follow.
          if (
            info.kind === "mpv-shown" &&
            ["shown", "activated", "refused"].includes(info.result)
          )
            setTimeout(followFront, 0);
        },
        onState: (s) => {
          if (!s.active && offline) offline.playing = "";
          // A new viewing, or the mini player opening or closing, decides the
          // window's full screen state; afterwards the viewer owns it.
          const failed = s.active && s.error && !watching.error;
          if (failed) logError("player", s.error);
          const starting = s.active && !watching.active;
          const ended = !s.active && watching.active;
          if (starting) {
            hudHealth.reset();
            ensureHud();
          }
          if (starting) stopLocalMusic();
          const pipChanged =
            s.active && watching.active && s.pip !== watching.pip;
          watching = { active: !!s.active, pip: !!s.pip, error: !!s.error };
          // A viewing saves its position often; its uploads are spaced out.
          client.account.playbackChanged(!!s.active);
          setMediaKeys(!!s.active);
          if (failed && !(torrServerTrying && torrServerTrying === nowPlaying))
            tryNextSource();
          emit("player", s);
          placeHud();
          // A viewing that ended while Riwaq was minimised: the HUD Windows
          // hid with the window would come back over nothing on restore, an
          // invisible layer taking every click (issue #162). It is closed;
          // the restore makes a hidden one for the next viewing.
          if (
            ended &&
            window &&
            !window.isDestroyed() &&
            hudKeeper.viewingEnded({ minimized: window.isMinimized() }) ===
              "retire"
          ) {
            lifeLog.add("hud-retired");
            closeHud("retired");
          }
          // A question about the main page waited while MPV's own window
          // covered the screen (mayAskNow): it may be asked now.
          if (ended) pageRecovery?.foreground();
          updatePresence();
          client.integrations.observePlayback(s);
          // At shutdown MPV exits after the window is gone: everything above
          // (scrobbling, presence) still runs, the window calls do not.
          if (!window || window.isDestroyed()) return;
          if (!s.active) releaseTorrent();
          // Positions saved during the viewing reach the disk and the
          // interface now.
          if (!s.active && ended) {
            client.flushProgress();
            broadcast();
          }
          if (!s.active) {
            try {
              videoHost.hide();
            } catch {}
            if (window.isFullScreen() && !client.state.settings.keepFullscreen)
              window.setFullScreen(false);
          } else if (starting || pipChanged) {
            if (s.pip) {
              if (window.isFullScreen()) window.setFullScreen(false);
            } else if (
              // Smoke runs measure the surface in a hidden, fixed-size window.
              !process.env.RIWAQ_SMOKE &&
              // MPV's own HDR window is full screen by itself.
              !s.separate &&
              client.state.settings.autoFullscreen !== false &&
              !window.isFullScreen()
            )
              window.setFullScreen(true);
          }
        },
        onProgress: (...args) => {
          client.recordProgress(...args);
          client.integrations.queueHistory(...args);
          // The position is saved every 5 s, but the whole state (which can
          // run to megabytes) goes to the windows at most every 30 s while
          // a title plays, and once more when the viewing ends.
          if (!player.state.active || Date.now() - progressShown >= 30000) {
            progressShown = Date.now();
            broadcast();
          }
        },
        onEnded: (data) => {
          emit("ended", data);
          if (data.sleep)
            emit("notice", "انتهى مؤقت النوم، فما بدأت الحلقة التالية.");
          client.notifier
            .notify({
              kind: "finished",
              title: data.meta?.name,
              episode: data.meta?.type === "series" ? data.videoId : "",
              poster: data.meta?.poster,
            })
            .catch(() => {});
        },
        // The in-player episode keys are requests: the interface owns which
        // episode comes next and which source plays it.
        // With the HUD on, the panel lives there; otherwise in the theater.
        onEvent: (event) => {
          // MPV's own right click (the HUD was not over it) opens the same
          // HTML menu as a right click on the controls.
          if (event.type === "context") event = { type: "menu" };
          if (event.type === "userStop") {
            playbackRequest.cancel();
            player.setSleepEpisodes(0);
            return;
          }
          if (event.type === "recoverControls") {
            // F8 in MPV's own window (0.58 round 5): the viewing restarts
            // inside Riwaq's window (restartSafe, right after this event),
            // and the controls window is made again for it, as at any new
            // viewing. The old one stayed alive across the change from
            // MPV's on-top window to the main window: a renderer that froze
            // stayed frozen, and Codex's native run lost the first click on
            // the HUD that had come back (docs/Riwaq-v0.58.0-Claude-
            // Remediation-Round5-Result-AR.md). The saved HDR choice is
            // never touched: the compatibility start is for this viewing.
            transitions.add("recover", {
              hud: hudGeneration,
              view: player?.startToken || 0,
              mode: viewingMode(),
              front: hudFront(separateNative()),
            });
            closeHud("recover");
            ensureHud();
            emit(
              "notice",
              "نعيد المشاهدة داخل رِواق لاستعادة أدوات التحكم، مع تحويل HDR إلى SDR لهذه المشاهدة فقط. إعداداتك المحفوظة تبقى كما هي.",
            );
            return;
          }
          if (event.type === "restartHung") {
            lifeLog.add("mpv-restart", { reason: "viewer" });
            emit(
              "notice",
              "أعدنا تشغيل المشغل من نفس اللحظة، بنفس حالة الإيقاف والسرعة والمسارات.",
            );
            return;
          }
          if (event.type === "reloadControls") {
            closeHud("reload-controls");
            ensureHud();
            emit("notice", "أعدنا تحميل أدوات التحكم، والمشاهدة مستمرة.");
            return;
          }
          // The menu opens where the controls are drawn.
          (event.type === "panel" || event.type === "menu") &&
          player.state.overlay
            ? emit("hudCommand", event)
            : emit("playerRequest", event);
        },
      });
      // The pointer hides over a still picture; see core/cursor.mjs.
      let lastPoint = null;
      let stillSince = Date.now();
      const checkCursor = () => {
        if (window.isDestroyed()) return cursorGate.release();
        const state = player.state;
        const onHud = !!(hud && !hud.isDestroyed() && hud.isVisible());
        // In MPV's own HDR window without the HUD, MPV hides the pointer.
        if (!state.active || (state.separate && !onHud)) {
          lastPoint = null;
          return cursorGate.release();
        }
        const point = screen.getCursorScreenPoint();
        if (!lastPoint || point.x !== lastPoint.x || point.y !== lastPoint.y)
          stillSince = Date.now();
        lastPoint = point;
        const region = onHud
          ? hud.getBounds()
          : surfaceShown &&
            hudRect({
              content: window.getContentBounds(),
              surface: videoHost?.last,
              zoom: appliedZoom || 1,
            });
        const hidden = cursorHidden({
          active: state.active,
          pip: state.pip,
          minimized: window.isMinimized(),
          region,
          point,
          stillFor: Date.now() - stillSince,
          hud: onHud,
          hudIdle,
          focused: window.isFocused(),
          paused: state.pause,
        });
        cursorGate.set(hidden);
        // MPV's own property as well, for the surface without the HUD.
        player.setCursorHidden(hidden && !onHud);
      };
      cursorCheck = checkCursor;
      setInterval(checkCursor, 150);
      // MPV's own true-HDR window moves and resizes by itself (its full
      // screen key, another monitor), and the foreground can pass between
      // MPV's window and another program with no event in Riwaq: the HUD
      // follows both. Inside Riwaq's window every change of the surface
      // already places it. Following is not raising: with another program
      // in front, this placement withdraws the HUD (core/window-life.mjs
      // hudPolicy).
      setInterval(followFront, 400);
      // Sound without a picture: start again once in the compatibility
      // mode, and say so; a second failure points at the diagnostic.
      player.onVideoFailed = () => {
        logError("player", "MPV لم يعرض الصورة: مخرج الفيديو لم يُهيأ");
        const stage = (player.safeStage || 0) + 1;
        if (stage > 2) {
          emit(
            "notice",
            "الصورة ما ظهرت حتى بوضع التوافق. شغّل «تشخيص كامل» من الإعدادات وأرسل لنا التقرير.",
          );
          return;
        }
        player.safeStage = stage;
        emit(
          "notice",
          stage === 1
            ? "الصورة ما ظهرت، فأعدنا التشغيل من نفس اللحظة بوضع التوافق."
            : "ما زالت الصورة غائبة، فأعدنا التشغيل وفك الترميز بالمعالج.",
        );
        player.restartSafe(stage)?.catch((error) => {
          logError("player", error);
          emit("notice", cleanError(error));
        });
      };
      // A stuck viewing: reconnect once from the same moment, then move to
      // the next ranked source (core/failover.mjs) when there is one.
      // MPV's window had to be brought to the surface's size (or shown):
      // logged for the diagnostic, sizes only (core/surface.mjs).
      player.onSurfaceFixed = (fix) =>
        logError(
          "player",
          fix.restart
            ? "نافذة MPV ما أخذت مقاس سطح الفيديو؛ أُعيد التشغيل من نفس اللحظة"
            : `نافذة MPV كانت ${fix.from?.width ?? "?"}×${fix.from?.height ?? "?"} داخل سطح ${fix.width}×${fix.height}${fix.show ? " ومخفية" : ""}؛ صُحّحت`,
        );
      // MPV's window stopped pumping messages while it shares Riwaq's input
      // queue (issue #162). Reported only (core/window-life.mjs
      // MpvHangProbe): logged for the diagnostic, and the viewer is told the
      // recovery key restarts the player from the same moment, as it was.
      // Nothing stops or restarts by itself.
      player.minimizedNow = () => !!window?.isMinimized();
      player.onHung = (verdict) => {
        if (verdict !== "hung") return;
        lifeLog.add("mpv-hung", { reason: "reported" });
        logError("player", "نافذة MPV لا تستجيب منذ تسع ثوانٍ على الأقل");
        const key =
          resolveBindings(client.state.hotkeys).recoverControls || "F8";
        emit(
          "notice",
          `نافذة المشغل لا تستجيب. إن لم تصل نقراتك إلى رِواق، اضغط ${key} لإعادة تشغيله من نفس اللحظة كما كان.`,
        );
      };
      player.onStall = ({ buffering, startup }) => {
        logError(
          "player",
          startup
            ? "المصدر لم يبدأ خلال 60 ثانية"
            : buffering
              ? "التشغيل توقف ينتظر الشبكة أكثر من 30 ثانية"
              : "التشغيل علق: الموضع لم يتحرك 15 ثانية",
        );
        if ((player.stallRetries || 0) < 1) {
          player.stallRetries = 1;
          emit("notice", "التشغيل علق، فأعدنا الاتصال من نفس اللحظة.");
          player.restartSame()?.catch((error) => logError("player", error));
          return;
        }
        emit(
          "notice",
          buffering
            ? "المصدر أبطأ من اتصالك؛ نجرّب المصدر التالي."
            : "المصدر ما زال عالقاً؛ نجرّب المصدر التالي.",
        );
        tryNextSource();
      };
      player.onLoaded = ({ meta, videoId }) => {
        autoSubtitle(videoId);
        if (
          ["series", "movie"].includes(meta?.type) &&
          client.state.settings.skipOnline
        )
          (async () => {
            // A time that runs to the end of the file needs the duration,
            // which MPV may report a moment after the file loads.
            for (let i = 0; i < 20 && !(player.state.duration > 0); i++) {
              if (player.videoId !== videoId) return [];
              await new Promise((resolve) => setTimeout(resolve, 250));
            }
            return client.skipTimes(videoId, {
              duration: player.state.duration,
            });
          })()
            .then((segments) => player.setOnlineSegments(videoId, segments))
            .catch(() => {});
        const key = JSON.stringify([meta.type, videoId]);
        if (client.state.queue?.some((item) => item.key === key)) {
          client.state.queue = client.state.queue.filter(
            (item) => item.key !== key,
          );
          client.persist();
          broadcast();
        }
      };
      applyPresence().catch(() => {});
      if (!process.env.RIWAQ_SMOKE) client.updates.start();
      client.account.start();
      window.on("focus", () => client.account.nudge());
      setInterval(() => checkPrayer(), 15000).unref?.();
      window.on("minimize", () => {
        windowTransition("minimize");
        lifeLog.add("minimize");
        player?.interruptHang();
        windowPasses.cancel();
        exitMark("minimize");
        windowDrag({ phase: "end" });
        // Windows has hidden the HUD with its owner, and will show it again
        // on restore if main had shown it (core/window-life.mjs HudKeeper).
        hudKeeper.ownerMinimized();
        placeHud();
        if (
          client.state.settings.pauseOnMinimize &&
          player.state.active &&
          !player.state.pause
        )
          player.command({ action: "pause" });
      });
      const page = fileURLToPath(
        new URL("../dist/index.html", import.meta.url),
      );
      window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      // With the exit trace on (native runs only), how Win32 asked the
      // window to close: SC_CLOSE (title bar, Alt+F4, the taskbar) or a
      // bare WM_CLOSE; and whether a restore came as SC_RESTORE. Electron runs a hook's script inside the window
      // procedure, which is why this is off by default.
      if (exitTraceOn && process.platform === "win32") {
        window.hookWindowMessage(0x0010, () => exitNote("wm-close"));
        window.hookWindowMessage(0x0112, (wParam) => {
          try {
            const command = wParam.readUInt32LE(0) & 0xfff0;
            if (command === 0xf060) exitNote("sys-close");
            // SC_RESTORE: which path restored the window (no sender).
            if (command === 0xf120) exitMark("sys-restore");
          } catch {
            /* A diagnostic never stops the window. */
          }
        });
      }
      window.on("close", () => {
        playbackRequest.cancel();
        exitNote("window-close");
        // Closing the main window quits Riwaq (window-all-closed): the HUD
        // it owns is withdrawn, never shown or handed the foreground again.
        hudClosing = true;
        // A dialog lifted above MPV's window goes back to the normal band.
        followDialog();
      });
      window.webContents.on("will-navigate", onDropNavigate);
      // Cut, copy, paste, delete and select all in text fields (#131).
      attachTextMenu(window.webContents, { t, beforeShow: syncLanguage });
      session.defaultSession.setPermissionRequestHandler(
        (_contents, _permission, callback) => callback(false),
      );
      ipcMain.handle("riwaq", async (event, method, args) => {
        if (
          !window ||
          window.isDestroyed() ||
          !(
            (event.sender === window.webContents &&
              event.senderFrame === window.webContents.mainFrame) ||
            (hud &&
              !hud.isDestroyed() &&
              event.sender === hud.webContents &&
              event.senderFrame === hud.webContents.mainFrame &&
              HUD_METHODS.has(method))
          ) ||
          !Object.hasOwn(methods, method)
        )
          return { ok: false, error: "الطلب غير مسموح" };
        const writes = client?.writes;
        try {
          return { ok: true, value: await methods[method](args) };
        } catch (error) {
          logError(`ipc:${method}`, error);
          // A refused write was undone (Client.commit, Profiles.transact):
          // the page is shown what is actually kept, as the web's onUndo
          // does, including a profile that came back locked (fifth pass).
          if (client && client.writes !== writes) broadcast();
          if (process.env.RIWAQ_SMOKE)
            console.error(`Smoke IPC ${method}: ${error.stack}`);
          return { ok: false, error: cleanError(error) };
        }
      });
      await window.loadFile(page);
      ensureHud();
      if (process.env.RIWAQ_SMOKE) {
        const { runSmoke } = await import("../tests/smoke-runner.mjs");
        await runSmoke({ window, client, player, app, root });
      }
    }
  })
  .catch((error) => {
    if (process.env.RIWAQ_SMOKE) console.error(error.message);
    else
      dialog.showErrorBox(
        "Riwaq",
        `${t("تعذّر بدء التطبيق.")} ${cleanError(error)}`,
      );
    exitNote("startup-failed");
    app.exit(1);
  });
function cleanError(error) {
  const message = error?.message || "";
  if (/[\u0600-\u06FF]/.test(message) && !/https?:|\\\\/.test(message))
    return message;
  // A bare status code carries no address, and tells the viewer (and us)
  // far more than the generic sentence.
  const status = /^HTTP (\d{3})$/.exec(message)?.[1];
  if (status)
    return `تعذّر إكمال العملية: ردّ الخادم برمز ${status}. تحقق من الاتصال والإعدادات ثم أعد المحاولة.`;
  return "تعذّر إكمال العملية. تحقق من الاتصال والإعدادات ثم أعد المحاولة.";
}
app.on("window-all-closed", () => app.quit());
// Chromium's GPU process can go away while the window is minimised (a driver
// reset, a device lost at sleep); Chromium starts it again. Recorded for the
// diagnostic (issue #162).
app.on("child-process-gone", (_event, details) => {
  if (details?.type !== "GPU") return;
  lifeLog.add("gpu-gone", { reason: String(details.reason || "") });
  logError("gpu", `توقفت عملية الرسوميات (${details.reason || ""})`);
});
let closing = false;
app.on("will-quit", () => {
  exitTrace?.end();
  cursorGate.release();
  client?.usage.stop();
  thumbnails?.reset();
  globalShortcut.unregisterAll();
});
app.on("before-quit", (event) => {
  exitNote("before-quit");
  playbackRequest.cancel();
  // No reload of the page and no question about it while quitting, however
  // long the player, downloads and the account take to settle.
  pageRecovery?.shutdown();
  player?.interruptHang();
  // The HUD is never shown, raised or handed the foreground again; its
  // pending placements (the follow-up, a blur, a settle pass) find nothing
  // to do (core/window-life.mjs hudPolicy `closing`).
  hudClosing = true;
  followDialog();
  if (closing) return;
  event.preventDefault();
  closing = true;
  client?.updates.stop();
  cancelLogin();
  cancelSpotifyLink();
  // Stopping the player sends the final scrobble; give it a moment to land so
  // a play finished just before closing is recorded rather than queued.
  Promise.resolve(player?.stop())
    .then(() => offline?.stop())
    .then(() => torrentHost?.stop())
    .then(() => torrServer?.stop())
    .then(() => client?.integrations?.settle(3000))
    // A change still waiting for the account goes up before closing.
    .then(() =>
      Promise.race([
        client?.account?.flush(),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]),
    )
    .then(async () => {
      client?.persist();
      await client?.updates.install({ automatic: true, relaunch: false });
    })
    .catch(() => {})
    .finally(() => app.quit());
});
