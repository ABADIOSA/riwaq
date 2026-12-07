import { styleArgs, styleProperties } from "../core/subtitles.mjs";
import { t } from "../core/i18n.mjs";
import { spawn } from "node:child_process";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join as joinPath } from "node:path";
import { webUrl } from "../core/protocol.mjs";
import {
  activeSegment,
  detectSegments,
  mergeSegments,
  skipMode,
} from "../core/skip-segments.mjs";
import { seekAmount } from "../core/hotkeys.mjs";
import { SurfaceWatch } from "../core/surface.mjs";
import { MpvHangProbe } from "../core/window-life.mjs";
import { mpvMayActivate, presentAction } from "../core/transition.mjs";
import {
  restartCommands,
  restartPoint,
  trackCommands,
} from "../core/restart-state.mjs";
import {
  resolveShaders,
  shaderCycle,
  shaderFields,
  shaderOptions,
  shaderWish,
} from "../core/shaders.mjs";
import {
  audioArgs,
  initialVolume,
  bufferArgs,
  liveTuning,
  rtxFilters,
  videoArgs,
  volumeMax,
} from "../core/player-tuning.mjs";

/**
 * Picture profiles built from MPV's own scalers and filters. GLSL chains are
 * separate (core/shaders.mjs): Riwaq bundles none, and main resolves the
 * viewer's chosen preset to files in their folder or a pinned download.
 */
const PICTURE_PROFILES = {
  none: [],
  sharp: [
    "--scale=ewa_lanczossharp",
    "--cscale=ewa_lanczossoft",
    "--dscale=mitchell",
  ],
  anime: [
    "--scale=ewa_lanczossharp",
    "--cscale=ewa_lanczossoft",
    "--dscale=mitchell",
    "--sigmoid-upscaling=yes",
    "--deband=yes",
    "--deband-iterations=2",
  ],
  film: [
    "--scale=ewa_lanczos",
    "--dscale=mitchell",
    "--deband=yes",
    "--dither-depth=auto",
  ],
  custom: [],
};
const TONE_MAPPING = ["bt.2446a", "hable", "mobius", "reinhard"];

export function playerArgs({
  pipe,
  settings,
  url,
  title,
  start = 0,
  startPercent,
  headers = {},
  host,
  inputConf,
  live = false,
  screenshotDir = "",
  logFile = "",
  separate = false,
  local = false,
  bufferMiB = 512,
  deferLoad = false,
  shaders,
  // MPV's own window starts minimised (separate layout on Windows, 0.58
  // round 6): its first show is then SW_SHOWMINNOACTIVE, which never takes
  // the foreground, and Riwaq presents it (core/transition.mjs
  // presentAction).
  minimized = false,
}) {
  const args = [
    "--no-config",
    "--load-scripts=no",
    "--ytdl=no",
    "--input-terminal=no",
    "--terminal=no",
    // MPV never moves its own window. With dragging on (its default), a press
    // on the picture that moves 3 px starts Windows' move loop on MPV's
    // window (w32_common.c begin_dragging: ReleaseCapture, then
    // WM_NCLBUTTONDOWN/HTCAPTION). That window is a child of Riwaq's, so
    // their input is shared: until the loop ends every click in Riwaq,
    // controls included, goes nowhere, and a loop that starts after the
    // button is already up waits for another click. The switch also stops
    // 0.41's built-in dragging (input.c), and old builds a viewer may pick
    // know it too.
    "--window-dragging=no",
    `--input-ipc-server=${pipe}`,
    "--force-window=yes",
    "--keep-open=no",
    "--idle=yes",
    // MPV's own controller draws over the picture, which HTML cannot do over a
    // native surface. It stays hidden until the player goes full screen.
    // MPV starts idle and gets the source over IPC: its idle logo stays off,
    // or it would flash on the surface before every viewing.
    "--osc=yes",
    "--script-opts=osc-visibility=never,osc-layout=bottombar,osc-windowcontrols=no,osc-hidetimeout=1800,osc-idlescreen=no",
    "--osd-font=Segoe UI",
    // Main decides when the pointer hides; see setCursorHidden.
    "--cursor-autohide=no",
    "--osd-bar=yes",
    `--title=${title}`,
    `--force-media-title=${title}`,
    "--save-position-on-quit=no",
    ...videoArgs(settings, { separate }),
    ...audioArgs(settings),
    `--slang=${settings.subtitleLanguage}`,
    `--alang=${settings.audioLanguage}`,
    `--sub-font-size=${settings.subtitleSize}`,
    `--sub-delay=${settings.subtitleDelay}`,
    "--sub-font=Segoe UI",
    ...styleArgs(settings.subtitleStyle),
    `--sub-pos=${settings.subtitlePosition ?? 95}`,
    // A Simkl resume point: its exact place in the file, whatever the length.
    Number.isFinite(startPercent) && startPercent > 0 && startPercent < 95
      ? `--start=${Math.round(startPercent * 100) / 100}%`
      : `--start=${Math.max(0, Number(start) || 0)}`,
    `--panscan=${settings.videoFill ? "1.0" : "0.0"}`,
  ];
  const profile = PICTURE_PROFILES[settings.shader] ? settings.shader : "none";
  args.push(...PICTURE_PROFILES[profile]);
  // One --glsl-shader per file appends in order, so no path ever meets the
  // list separator. Without a resolved chain, only the old single file plays.
  const chain = Array.isArray(shaders)
    ? shaders
    : resolveShaders(settings).files;
  for (const file of chain)
    if (typeof file === "string" && file && !/[\r\n\0]/.test(file))
      args.push(`--glsl-shader=${file}`);
  if (settings.toneMapping && settings.toneMapping !== "off") {
    if (TONE_MAPPING.includes(settings.toneMapping))
      args.push(`--tone-mapping=${settings.toneMapping}`);
    args.push("--hdr-compute-peak=yes");
  }
  if (screenshotDir) {
    args.push(
      `--screenshot-directory=${screenshotDir}`,
      "--screenshot-format=png",
    );
  }
  // Network sources keep a large buffer and reconnect on a dropped
  // connection (core/player-tuning.mjs bufferArgs); live keeps its own.
  if (!live) args.push(...bufferArgs({ mib: bufferMiB, local }));
  if (live) {
    // Broadcast sources stall rather than end. Buffer ahead and reconnect
    // instead of tearing the window down on the first hiccup.
    const seconds = Math.max(
      0,
      Math.min(30, Number(settings.liveBufferSeconds) || 4),
    );
    args.push(
      "--cache=yes",
      `--cache-secs=${seconds}`,
      `--demuxer-readahead-secs=${seconds}`,
      "--stream-lavf-o=reconnect=1,reconnect_streamed=1,reconnect_delay_max=5",
      "--keep-open=yes",
    );
  }
  // The last viewing's MPV log, for the diagnostic (its lines are filtered
  // and sanitized before they enter a report).
  if (logFile) args.push(`--log-file=${logFile}`);
  if (separate)
    // True HDR in MPV's own window (core/player-tuning.mjs HDR_MODES):
    // full screen and on top. MPV's controller (including its close button)
    // stands in until Riwaq's HUD confirms that its controls are alive.
    args.push(
      "--fullscreen=yes",
      "--ontop=yes",
      "--cursor-autohide=1000",
      "--script-opts=osc-visibility=auto,osc-layout=bottombar,osc-windowcontrols=yes,osc-hidetimeout=1800,osc-idlescreen=no",
      // w32_common.c update_window_state shows a window that is not visible
      // with SW_SHOW (activating) unless this is on, when it uses
      // SW_SHOWMINNOACTIVE. MPV's full screen place is set before that
      // first show, so restoring the window puts it there.
      ...(minimized ? ["--window-minimized=yes"] : []),
    );
  else if (host) args.push(`--wid=${host}`);
  if (inputConf) args.push(`--input-conf=${inputConf}`);
  const entries = Object.entries(headers).filter(
    ([k, v]) =>
      /^[\w-]+$/.test(k) && typeof v === "string" && !/[\r\n]/.test(v),
  );
  if (entries.length)
    args.push(
      "--http-header-fields=" +
        entries
          .map(([k, v]) =>
            `${k}: ${v}`.replace(/\\/g, "\\\\").replace(/,/g, "\\,"),
          )
          .join(","),
    );
  if (!deferLoad) args.push("--", url);
  return args;
}

/**
 * The compatibility mode a viewing falls back to when no picture appears,
 * in two steps: first the older renderer without the optional picture
 * features, then decoding on the processor as well. Dolby Vision keeps
 * gpu-next, the only renderer that reads its colours correctly.
 */
export function safeVideo(stage = 2, { dolbyVision = false } = {}) {
  const settings = {
    renderer: dolbyVision ? "gpu-next" : "gpu",
    videoQuality: "balanced",
    simpleColor: false,
    displayPanel: "auto",
    rtxUpscale: false,
    rtxHdr: false,
    hdr: false,
    hdrMode: "tonemap",
    shader: "none",
    shaderPath: "",
    shaderPreset: "",
    toneMapping: "off",
  };
  if (stage >= 2)
    Object.assign(settings, { hwdec: "off", hardwareDecoding: false });
  return settings;
}
export const SAFE_VIDEO = safeVideo(2);

/** A viewing whose position has not moved for this long is stuck. */
export const STALL_MS = 15000;
/** Waiting on the network counts as stuck only after this long. */
export const BUFFER_STALL_MS = 30000;
/** A connection that never finishes loading must not wait forever. */
export const STARTUP_STALL_MS = 60000;
/** How long MPV may take to answer the command that hands it the source. */
/**
 * A start that a newer start or Stop took over (the PR #128 review: an
 * immediate Stop used to come back as "could not connect to the player").
 * `cancelled` tells callers nothing failed: the viewer moved on.
 */
export function cancelledStart(message = "بدأ تشغيل مصدر آخر") {
  const error = new Error(message);
  error.cancelled = true;
  return error;
}
export const LOAD_REPLY_MS = 20000;
// A separate start waits for MPV's idle answer as long as a load would,
// then presents MPV's window: up to this many looks, 100 ms apart, before
// the file loads; the 400 ms follow (keepShown) goes on after that.
export const QUIET_REPLY_MS = LOAD_REPLY_MS;
export const QUIET_SHOW_TRIES = 20;
// Presentation requests (ShowWindowAsync) for one start: the first ones at
// most every PRESENT_RETRY_MS while the window is still minimised or
// hidden, then at most every PRESENT_BACKOFF_MS, until it is shown or the
// viewing ends. A window never shown stays reachable from the taskbar.
export const PRESENT_FAST = 6;
export const PRESENT_RETRY_MS = 300;
export const PRESENT_BACKOFF_MS = 3000;

/** How often a change of position alone reaches the interface. */
export const POSITION_MS = 250;

const PROPERTIES = [
  ["time-pos", "position"],
  ["duration", "duration"],
  ["pause", "pause"],
  ["volume", "volume"],
  ["mute", "muted"],
  ["track-list", "tracks"],
  ["chapter-list", "chapters"],
  ["core-idle", "loading"],
  ["speed", "speed"],
  ["brightness", "brightness"],
  ["contrast", "contrast"],
  ["saturation", "saturation"],
  ["gamma", "gamma"],
  ["video-aspect-override", "aspect"],
  ["keepaspect", "keepAspect"],
  ["panscan", "panscan"],
  ["sub-delay", "subtitleDelay"],
  ["sub-font-size", "subtitleSize"],
  ["sub-visibility", "subtitleVisible"],
  ["audio-delay", "audioDelay"],
  ["video-zoom", "zoom"],
  ["secondary-sid", "secondarySid"],
  ["sub-pos", "subtitlePosition"],
  ["video-pan-x", "panX"],
  ["video-pan-y", "panY"],
  ["video-params/w", "width"],
  ["video-params/h", "height"],
  ["container-fps", "fps"],
  ["video-bitrate", "videoBitrate"],
  ["hwdec-current", "decoder"],
  ["cache-buffering-state", "buffering"],
  ["demuxer-cache-time", "bufferedUntil"],
  ["video-params/gamma", "transfer"],
  ["vo-configured", "voConfigured"],
  ["paused-for-cache", "cachePaused"],
  // The picture as the video output shows it, after filters: absent when
  // MPV has no picture on screen.
  ["video-out-params/w", "outWidth"],
  // Frames leaving the filter chain each second: absent when none reach
  // the output, though the sound and the clock carry on.
  ["estimated-vf-fps", "vfFps"],
];
// Properties whose absence is itself the news: an unavailable value is
// recorded as null instead of keeping the last one seen.
const NULLABLE = new Set(["video-out-params/w", "estimated-vf-fps"]);
// Properties that change many times a second during a viewing: the position
// and frame rate every frame, and the network cache several times a second
// while it fills (MPV reports it every 0.25 s and on each buffering step).
// Each is published at most every POSITION_MS with the rest of the state, so
// the controls are not redrawn and re-placed for every report.
const THROTTLED = new Set([
  "time-pos",
  "estimated-vf-fps",
  "demuxer-cache-time",
  "cache-buffering-state",
  "video-bitrate",
]);

export class Player {
  constructor({
    onState,
    onProgress,
    onVolume,
    onEnded,
    onEvent,
    host,
    inputConf,
    onFullscreen,
    onEscape,
    settingsNow,
    skipPrefs,
    displayHeight,
    shaderLibrary,
    spawnProcess = spawn,
    connectSocket = (pipe) => net.createConnection(pipe),
    // MPV's own window (the separate layout) on Windows (0.58 rounds 5
    // and 6): who is in front (core/window-life.mjs frontRole), the
    // window's state, its presentation without activation and its
    // activation (electron/video-host.mjs mpvWindowState,
    // presentMpvWindow, activateMpvWindow), and the transition log. Absent
    // elsewhere, where MPV starts as before.
    windowFront = null,
    windowState = null,
    presentWindow = null,
    activateWindow = null,
    onWindow = null,
    // Native acceptance only (RIWAQ_PRESENT_DELAY_MS, read by main): how
    // long a separate start holds MPV's minimised window before presenting
    // it, so scripts/test-hud-order-native.mjs can switch programs inside
    // that interval (scenario 12f). Waiting only keeps the window
    // minimised, which never activates; 0 everywhere else.
    presentDelayMs = 0,
  }) {
    this.spawnProcess = spawnProcess;
    this.connectSocket = connectSocket;
    this.windowFront = windowFront;
    this.windowState = windowState;
    this.presentWindow = presentWindow;
    this.activateWindow = activateWindow;
    this.onWindow = onWindow;
    this.presentDelayMs = Math.min(
      Math.max(Number(presentDelayMs) || 0, 0),
      5000,
    );
    // The separate start whose minimised window Riwaq presents (round 6):
    // its process, start token, the front as it was asked for, whether MPV
    // answered idle, and whether it is presented. One at a time; a newer
    // start or a stop replaces or retires it.
    this.presenting = null;
    // Corrections to MPV's window inside the surface (core/surface.mjs).
    this.surfaceWatch = new SurfaceWatch();
    // Whether MPV's window thread stopped pumping, reported only (issue
    // #162, core/window-life.mjs MpvHangProbe).
    this.hangProbe = new MpvHangProbe();
    this.host = host;
    // The display's height in pixels, for RTX upscaling's factor.
    this.displayHeight = displayHeight;
    this.pending = new Map();
    this.requestId = 0;
    // "End after N episodes" outlives one file: autoplay starts the next.
    this.sleepEpisodes = 0;
    this.skipPrefs = skipPrefs;
    // The viewer's settings as they are now; seek keys read the step here.
    this.settingsNow = settingsNow;
    // The GLSL library (electron/shaders.mjs): pack folders and the viewer's
    // own folder with its file names, read at each start and pick.
    this.shaderLibrary = shaderLibrary;
    this.inputConf = inputConf;
    this.onFullscreen = onFullscreen;
    this.onEscape = onEscape;
    this.fullscreen = false;
    this.externalSubs = new Map();
    this.onState = onState;
    this.onProgress = onProgress;
    this.onVolume = onVolume;
    this.onEnded = onEnded;
    this.onEvent = onEvent || (() => {});
    this.state = { active: false };
    this.sleepTimer = null;
  }
  async start({
    executable,
    settings,
    url,
    meta,
    videoId,
    start = 0,
    startPercent,
    headers = {},
    local = false,
    live = false,
    inputConf = "",
    screenshotDir = "",
    logFile = "",
    safe = false,
    separate = false,
    bufferMiB = 512,
    tags = [],
    // A restart of the same viewing: what it carries over
    // (core/restart-state.mjs restartPoint).
    resume = null,
  }) {
    if (!local) webUrl(url);
    // A new viewing starts its fallbacks afresh: the compatibility steps
    // after a missing picture, and the reconnect after a stall.
    if (!safe) {
      this.safeStage = 0;
      this.stallRetries = 0;
    }
    this.surfaceWatch.reset({ keepRestart: !!safe });
    // No sample of an earlier MPV counts for this one.
    this.hangProbe.begin(null);
    if (!existsSync(executable))
      throw new Error("لم يتم العثور على MPV. اختر ملف mpv.exe من الإعدادات.");
    // Starts are serialized: two plays close together (a double click, a
    // pick while failover or autoplay starts one) both wait on the same old
    // MPV, and only the newest may spawn, or the older one would keep
    // playing into the surface with nothing owning it.
    // Who is in front as the start is asked for, before the old MPV goes
    // (its window still counts as Riwaq's): MPV's own window may be brought
    // to the foreground only from Riwaq, and only if Riwaq still holds it
    // when the window is presented (core/transition.mjs mpvMayActivate).
    const frontAtRequest = separate ? this.front() : null;
    const token = (this.startToken = (this.startToken || 0) + 1);
    await this.stop({ cancelStart: false });
    if (token !== this.startToken) throw cancelledStart();
    // Kept in main only, for seek previews; never part of the HUD's state.
    this.source = { url, headers, local, live };
    // Everything this start needed, so a viewing whose picture never came up
    // can start again in the compatibility mode (restartSafe).
    this.lastStart = {
      executable,
      settings,
      url,
      meta,
      videoId,
      headers,
      local,
      live,
      inputConf,
      screenshotDir,
      logFile,
      separate,
      bufferMiB,
      tags,
    };
    // Until MPV reports a position, a restart starts at the same percentage.
    this.pendingPercent = startPercent;
    this.stopWatchdog();
    this.meta = meta;
    this.videoId = videoId;
    this.settings = settings;
    // Live preferences must never re-enable RTX during a compatibility retry.
    this.compatibility = !!safe && (this.safeStage || 0) > 0;
    this.lastSaved = 0;
    // An addon subtitle loaded again after a restart keeps its opaque key.
    const keepSubs = resume ? this.externalSubs || new Map() : new Map();
    this.externalSubs = new Map();
    this.pendingTracks = resume ? { point: resume, subs: keepSubs } : null;
    this.rawTracks = [];
    this.cursorHidden = false;
    this.pendingSecondary = null;
    this.rtxApplied = "";
    this.rtxAdded = false;
    this.onlineSegments = [];
    // What MPV started with, so a later settings change sends only changes.
    this.tuningSent = new Map(
      liveTuning(settings).map(([name, value]) => [name, String(value)]),
    );
    const pipe = `\\\\.\\pipe\\riwaq-${randomUUID()}`;
    const glsl = this.glslFor(settings, meta);
    this.glslWish = shaderWish(settings);
    this.state = {
      active: true,
      loading: true,
      name: meta.name,
      videoId,
      mediaType: meta.type,
      // The interface needs the title identity to work out the next episode.
      meta: {
        id: meta.id,
        type: meta.type,
        name: meta.name,
        poster: meta.poster,
      },
      position: start,
      duration: 0,
      // A restart of a paused viewing opens paused (restartCommands below).
      pause: resume?.pause === true,
      // A built-in torrent's start (counts only), shown while loading.
      torrent: null,
      volume: initialVolume(settings),
      tracks: [],
      chapters: [],
      segments: [],
      skip: null,
      pip: false,
      fullscreen: this.fullscreen,
      overlay: !!this.overlay,
      fill: !!settings.videoFill,
      pictureMode: settings.videoFill ? "crop" : "fit",
      live,
      abLoop: null,
      sleepAt: null,
      sleepEpisodes: this.sleepEpisodes,
      rtx: null,
      volumeMax: volumeMax(settings),
      separate: !!separate,
      // Words from the source's label (core/player-tuning.mjs sourceTags).
      sourceTags: Array.isArray(tags)
        ? tags.filter((t) => typeof t === "string").slice(0, 6)
        : [],
      stats: false,
      compatibilityStage: this.compatibility ? this.safeStage : 0,
      shader: settings.shader || "none",
      // The GLSL chain by name only; files and folders stay in main.
      glsl: glsl.id,
      glslLabel: glsl.label,
      glslSkipped: glsl.skipped || "",
      glslOptions: glsl.options,
    };
    // Riwaq's HUD covers MPV's own window only once main has found it.
    this.covered = false;
    // MPV creates its window at the surface's size of the moment: give the
    // hidden surface its size first, so that window never starts at 1×1.
    if (!separate) this.host?.prepare?.();
    // MPV's own window (the separate layout) on Windows, 0.58 round 6.
    // MPV 0.41.0 shows a window that is not visible with SW_SHOW, which
    // activates it, at every configuration (w32_common.c
    // update_window_state), so round 5's hidden start could not hold: MPV
    // showed the window again at its next configuration and took the
    // foreground from the program in front (Codex's round 6 runs, and his
    // run of MPV alone). Now MPV's window starts minimised
    // (`--window-minimized`: its first show is SW_SHOWMINNOACTIVE, which
    // never activates) and Riwaq presents it (presentAtStart, keepShown):
    // restored without activation, then brought to the foreground only if
    // Riwaq still holds it at that moment (core/transition.mjs
    // mpvMayActivate, read then, never a decision cached from before the
    // spawn). `windowsHide` stays on for it: Windows applies the launcher's
    // show command only to a process's first SW_SHOW or SW_SHOWNORMAL (not
    // to SW_SHOWMINNOACTIVE), and should it apply anyway, SW_HIDE leaves the
    // window hidden for Riwaq to show without activation, where Node's
    // default (SW_SHOWDEFAULT) would show and activate it. Without a
    // presenter (not Windows), MPV starts as before.
    const present = separate && !!this.presentWindow && !!this.windowState;
    this.presenting = null;
    const child = this.spawnProcess(
      executable,
      playerArgs({
        pipe,
        settings,
        url,
        title: `${meta.name} · Riwaq`,
        start,
        startPercent,
        headers,
        host: this.host?.handle?.toString(),
        inputConf: inputConf || this.inputConf,
        live,
        screenshotDir,
        logFile,
        separate,
        local,
        bufferMiB,
        deferLoad: true,
        shaders: glsl.files,
        minimized: present,
      }),
      // MPV is a GUI process. SW_HIDE can also hide its child video window;
      // the host owns visibility of embedded playback. Only a minimised
      // start of MPV's own window passes it (above).
      { windowsHide: present, stdio: "ignore", shell: false },
    );
    this.child = child;
    if (present)
      this.presenting = {
        child,
        token,
        intent: frontAtRequest,
        idle: false,
        done: false,
        delayPending: this.presentDelayMs > 0,
        requests: 0,
        lastRequest: 0,
        began: Date.now(),
      };
    if (separate)
      this.onWindow?.({
        kind: "start",
        mode: "separate",
        origin: safe ? "restart" : "play",
        front: frontAtRequest || "unknown",
        activate: !present,
      });
    this.hangProbe.begin({ session: token, pid: child.pid });
    let processError = false;
    let connected = false;
    child.on("error", () => {
      // After the pipe is up, an error (a failed kill) is not a failed start.
      if (connected || this.child !== child) return;
      processError = true;
      // A process that never started never exits: let it go, so the next
      // play does not wait out the stop timeout on it.
      this.child = null;
      this.state = { ...this.state, active: false, error: "تعذّر تشغيل MPV" };
      this.onState(this.state);
    });
    child.once("exit", () => {
      // Its window is never presented or activated after this.
      if (this.presenting?.child === child) this.presenting = null;
      if (this.child !== child) return;
      this.save();
      this.child = null;
      this.disconnect();
      this.clearSleep();
      this.stopWatchdog();
      this.state = { ...this.state, active: false };
      this.host?.hide();
      this.onState(this.state);
    });
    this.onState(this.state);
    await new Promise((resolve, reject) => {
      let attempts = 0;
      const connect = () => {
        // Stop or a newer start while the pipe was still opening: nothing
        // failed, the viewer moved on.
        if (token !== this.startToken) {
          if (this.child === child && !processError) child.kill();
          reject(cancelledStart());
          return;
        }
        if (processError || this.child !== child || attempts++ > 60) {
          // MPV may still be opening the stream: without its pipe nothing can
          // pause or stop it, so it must not be left playing. Its exit
          // handler marks the viewing inactive.
          if (this.child === child && !processError) child.kill();
          reject(new Error("تعذّر الاتصال بالمشغل"));
          return;
        }
        const socket = this.connectSocket(pipe);
        socket.once("error", () => {
          socket.destroy();
          setTimeout(connect, 100);
        });
        socket.once("connect", () => {
          if (this.child !== child || token !== this.startToken) {
            socket.destroy();
            // Nothing will ever own this MPV: it goes now, instead of the
            // newer start or stop waiting out the quit timeout on it.
            if (this.child === child) child.kill();
            reject(
              token !== this.startToken
                ? cancelledStart()
                : new Error("بدأ تشغيل مصدر آخر"),
            );
            return;
          }
          connected = true;
          socket.removeAllListeners("error");
          socket.on("error", () => {});
          this.socket = socket;
          this.attach(socket);
          resolve();
        });
      };
      connect();
    });
    if (token !== this.startToken) throw cancelledStart();
    if (this.child !== child) throw new Error("بدأ تشغيل مصدر آخر");
    // Subscribe before loading: local/cached files can finish loading before
    // the IPC pipe opens, and file-loaded is not replayed for late clients.
    this.startWatchdog();
    // A restart: paused, speed, volume, mute and delays as they were, set on
    // the idle MPV so the file never plays a moment it should not.
    if (resume)
      for (const command of restartCommands(resume)) this.send(command);
    if (present) {
      await this.presentAtStart(child, token);
      if (token !== this.startToken) throw cancelledStart();
      if (this.child !== child) throw new Error("بدأ تشغيل مصدر آخر");
    }
    // MPV answers only after creating its window and graphics device, which
    // a waking or busy GPU can stretch past the usual reply time.
    const loaded = await this.request(["loadfile", url], LOAD_REPLY_MS);
    if (token !== this.startToken) throw cancelledStart();
    if (this.child !== child) throw new Error("بدأ تشغيل مصدر آخر");
    if (!loaded) {
      await this.stop();
      throw new Error("تعذّر إرسال المصدر إلى MPV");
    }
    if (Number(settings.sleepTimer) > 0)
      this.setSleep(Number(settings.sleepTimer));
    return this.state;
  }
  /** Who is in front (frontRole), or null where it cannot be read. */
  front() {
    try {
      return this.windowFront ? this.windowFront() || null : null;
    } catch {
      return null;
    }
  }
  /**
   * Whether `p` is still the presentation of the start that owns MPV now:
   * the same process, start token and viewing, and a process that has not
   * exited or been killed. A retired MPV's window is never presented,
   * restored or activated.
   */
  presentationLive(p, child = p?.child) {
    return (
      !!p &&
      p === this.presenting &&
      p.child === child &&
      p.child === this.child &&
      p.token === this.startToken &&
      !p.child.killed &&
      p.child.exitCode == null &&
      p.child.signalCode == null &&
      !!this.state.active
    );
  }
  /**
   * A separate start's minimised window, presented before the file loads.
   * MPV's idle answer must succeed and say it is idle (core/transition.mjs
   * presentAction: by then MPV's own first show has happened); a failed or
   * timed-out request is never taken for that. Then up to QUIET_SHOW_TRIES
   * looks, 100 ms apart. The follow (keepShown) goes on with a window that
   * is not presented by then.
   */
  async presentAtStart(child, token) {
    const p = this.presenting;
    const reply = await this.query(
      ["get_property", "idle-active"],
      QUIET_REPLY_MS,
    );
    if (!this.presentationLive(p, child) || p.token !== token) {
      this.onWindow?.({ kind: "mpv-shown", result: "gone", ms: 0 });
      return "gone";
    }
    p.idle = reply.ok && reply.data === true;
    if (p.delayPending) {
      await new Promise((resolve) => setTimeout(resolve, this.presentDelayMs));
      if (!this.presentationLive(p, child)) {
        this.onWindow?.({ kind: "mpv-shown", result: "gone", ms: 0 });
        return "gone";
      }
      p.delayPending = false;
    }
    let result = "waiting";
    for (let i = 0; i < QUIET_SHOW_TRIES && !p.done; i++) {
      if (i) await new Promise((resolve) => setTimeout(resolve, 100));
      if (!this.presentationLive(p, child)) {
        this.onWindow?.({ kind: "mpv-shown", result: "gone", ms: 0 });
        return "gone";
      }
      // A follow can finish presentation while this loop is waiting.
      if (p.done) break;
      result = this.presentStep(p);
    }
    if (!p.done)
      this.onWindow?.({
        kind: "mpv-shown",
        result: !p.idle
          ? "unconfirmed"
          : result === "waiting"
            ? "missing"
            : "pending",
        ms: Date.now() - p.began,
        count: p.requests,
      });
    return result;
  }
  /**
   * One step (core/transition.mjs presentAction): wait, ask Windows to
   * restore or show the window without activation (throttled), or, once it
   * is shown, decide its activation from who is in front now.
   */
  presentStep(p) {
    let window = null;
    try {
      window = this.windowState(p.child.pid);
    } catch {
      window = null;
    }
    const action = presentAction({ window, idle: p.idle });
    if (action === "wait") return "waiting";
    if (action === "restore" || action === "show") {
      const now = Date.now();
      const gap =
        p.requests < PRESENT_FAST ? PRESENT_RETRY_MS : PRESENT_BACKOFF_MS;
      if (p.requests && now - p.lastRequest < gap) return "presenting";
      p.requests += 1;
      p.lastRequest = now;
      try {
        this.presentWindow(p.child.pid, action);
      } catch {
        /* Not found or refused: looked at again at the next step. */
      }
      return "presenting";
    }
    // Shown (by Riwaq, or by the viewer from the taskbar): presented once,
    // and never restored again, so a window the viewer minimises later
    // stays minimised.
    p.done = true;
    const front = this.front();
    const activate = mpvMayActivate(p.intent, front);
    let result = "shown";
    if (activate && this.activateWindow) {
      try {
        result = this.activateWindow(p.child.pid);
      } catch {
        result = "refused";
      }
    }
    this.onWindow?.({
      kind: "mpv-shown",
      result,
      activate,
      // An unread front is never written as "none" (an empty foreground).
      front: front || "unknown",
      ms: Date.now() - p.began,
      count: p.requests,
    });
    return result;
  }
  /**
   * Main calls this with each follow of MPV's window (every 400 ms): a
   * separate start's window that is not presented yet (MPV made it late,
   * the start's looks ran out, Windows did not restore it) is presented,
   * for the current start only. Never a window already presented: one the
   * viewer minimised stays minimised.
   */
  keepShown() {
    const p = this.presenting;
    if (
      !p ||
      p.done ||
      p.delayPending ||
      !this.state.separate ||
      !this.presentWindow ||
      !this.presentationLive(p)
    )
      return null;
    return this.presentStep(p);
  }
  attach(socket) {
    let buffer = "";
    socket.on("data", (chunk) => {
      if (this.socket !== socket) return;
      buffer += chunk.toString();
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        if (this.socket !== socket) break;
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 1);
        try {
          this.event(JSON.parse(line));
        } catch {
          /* Ignore malformed IPC events. */
        }
      }
    });
    PROPERTIES.forEach(([name], id) =>
      this.send(["observe_property", id + 1, name]),
    );
  }
  /**
   * Tracks for the interface. An addon subtitle is recognised by the file MPV
   * loaded and reported by its opaque key; the URL itself never leaves here.
   */
  mapTracks(list) {
    const tracks = list.map((t) => ({
      id: t.id,
      type: t.type,
      lang: t.lang,
      selected: !!t.selected,
      secondary: t["main-selection"] === 1,
      codec: t.codec,
      forced: !!t.forced,
      default: !!t.default,
      hearingImpaired: !!t["hearing-impaired"],
      external: !!t.external,
      // Cover art and still images are video tracks without a picture to
      // play; the picture check ignores them.
      image: !!(t.image || t.albumart),
      channels: t["demux-channel-count"] || undefined,
      addonKey: t["external-filename"]
        ? this.externalSubs.get(t["external-filename"])?.key
        : undefined,
      title:
        typeof t.title === "string" && !/https?:\/\//i.test(t.title)
          ? t.title.slice(0, 160)
          : undefined,
    }));
    // A subtitle added as the second line becomes secondary once MPV has it.
    if (this.pendingSecondary) {
      const found = list.find(
        (t) => t["external-filename"] === this.pendingSecondary,
      );
      if (found) {
        this.pendingSecondary = null;
        this.send(["set_property", "secondary-sid", found.id]);
      }
    }
    return tracks;
  }
  /**
   * Loads an addon subtitle, or selects it if it is already loaded, as the
   * main or the secondary line.
   */
  addSubtitle(url, { key, label = "", lang = "", secondary = false } = {}) {
    const loaded = (this.rawTracks || []).find(
      (t) => t.type === "sub" && t["external-filename"] === url,
    );
    const track = {
      key,
      label: String(label || "").slice(0, 120),
      lang: String(lang || "").slice(0, 12),
    };
    this.externalSubs.set(url, track);
    if (loaded) {
      this.send([
        "set_property",
        secondary ? "secondary-sid" : "sid",
        loaded.id,
      ]);
      return;
    }
    if (secondary) this.pendingSecondary = url;
    this.send([
      "sub-add",
      url,
      secondary ? "auto" : "select",
      track.label,
      track.lang,
    ]);
  }
  /**
   * Hides the pointer over the picture after it has been still, and shows it
   * again on the first movement. Only changes are sent to MPV.
   */
  setCursorHidden(hidden) {
    if (!this.state.active || this.cursorHidden === !!hidden) return;
    this.cursorHidden = !!hidden;
    this.send([
      "set_property",
      "cursor-autohide",
      this.cursorHidden ? "always" : "no",
    ]);
  }
  /** How the built-in torrent is starting, under "Getting the viewing ready". */
  setTorrentStatus(status, retrying = false) {
    if (!this.state.active) return;
    this.state.torrent = status || null;
    // TorrServer is trying the same torrent (main's fallback): the built-in
    // address failing meanwhile is not this viewing's failure.
    if (retrying) {
      this.state.error = "";
      this.state.loading = true;
    }
    this.publish();
  }
  /** Whether the HUD draws the controls; the theater layout follows it. */
  setOverlay(on) {
    this.overlay = !!on;
    if (!this.state.active || this.state.overlay === this.overlay) return;
    this.state.overlay = this.overlay;
    this.applyController();
    this.onState(this.state);
  }
  /** Main reports the window's full screen state; the controller follows it. */
  setFullscreen(on) {
    this.fullscreen = !!on;
    if (!this.state.active || this.state.fullscreen === this.fullscreen) return;
    this.state.fullscreen = this.fullscreen;
    this.applyController();
    if (this.fullscreen && !this.state.pip)
      this.send(["show-text", t("Esc للخروج من ملء الشاشة"), 2500]);
    this.onState(this.state);
  }
  /**
   * Main reports whether the HUD lies over MPV's own true-HDR window. Until
   * it does (and if it never can), MPV's controller is the fallback there.
   */
  setCovered(on) {
    const covered = !!on;
    if (this.covered === covered) return;
    this.covered = covered;
    if (this.state.active && this.state.separate) this.applyController();
  }
  applyController() {
    const own = this.state.separate
      ? !this.covered
      : this.state.fullscreen && !this.state.pip && !this.state.overlay;
    this.send([
      "script-message",
      "osc-visibility",
      own ? "auto" : "never",
      "no-osd",
    ]);
  }
  message(name, arg) {
    if (name === "riwaq-seek") {
      const seconds = seekAmount(
        arg,
        this.settingsNow?.() || this.settings || {},
      );
      if (seconds && this.state.active)
        this.send(["seek", seconds, "relative"]);
    } else if (name === "riwaq-fullscreen")
      // MPV's own HDR window toggles its own full screen.
      this.state.separate
        ? this.send(["cycle", "fullscreen"])
        : this.onFullscreen?.();
    // Escape leaves full screen before it closes anything.
    else if (name === "riwaq-stop") {
      if (!this.state.separate && this.state.fullscreen && this.onEscape)
        this.onEscape();
      else {
        this.onEvent({ type: "userStop" });
        this.stop();
      }
    } else if (name === "riwaq-screenshot")
      this.command({ action: "screenshot" });
    else if (name === "riwaq-stats") this.command({ action: "stats" });
    else if (name === "riwaq-skip") this.command({ action: "skipSegment" });
    else if (name === "riwaq-loop") this.command({ action: "abLoop" });
    else if (name === "riwaq-shader") this.command({ action: "cycleShader" });
    else if (name === "riwaq-controls")
      this.command({ action: "repairControls" })?.catch(() => {});
    else if (name === "riwaq-mini") this.command({ action: "pip" });
    else if (name === "riwaq-panel") this.onEvent({ type: "panel" });
    else if (name === "riwaq-context") this.onEvent({ type: "context" });
    else if (name === "riwaq-next" || name === "riwaq-prev")
      this.onEvent({ type: name === "riwaq-next" ? "next" : "previous" });
  }
  /**
   * MPV reports the position on every frame. Sending each one redrew the
   * whole interface and the HUD up to sixty times a second, so a change of
   * position alone goes out at most every POSITION_MS; any other change goes
   * out at once and carries the latest position with it.
   */
  publish(positionOnly = false) {
    const now = Date.now();
    if (!positionOnly) {
      clearTimeout(this.publishTimer);
      this.publishTimer = null;
      this.lastPublish = now;
      this.onState(this.state);
      return;
    }
    if (this.publishTimer) return;
    const wait = POSITION_MS - (now - (this.lastPublish || 0));
    if (wait <= 0) {
      this.lastPublish = now;
      this.onState(this.state);
      return;
    }
    this.publishTimer = setTimeout(() => {
      this.publishTimer = null;
      this.lastPublish = Date.now();
      if (this.state.active) this.onState(this.state);
    }, wait);
  }
  event(event) {
    if (event.request_id && this.pending.has(event.request_id)) {
      const done = this.pending.get(event.request_id);
      this.pending.delete(event.request_id);
      done(event);
      return;
    }
    if (event.event === "client-message" && typeof event.args?.[0] === "string")
      this.message(event.args[0], event.args[1]);
    if (event.event === "property-change") {
      if (event.name === "volume" && Number.isFinite(event.data))
        this.onVolume?.(event.data);
      if (event.name === "track-list") this.rawTracks = event.data || [];
      const mapping = PROPERTIES.find(([name]) => name === event.name);
      if (mapping && event.data === undefined && NULLABLE.has(event.name))
        this.state[mapping[1]] = null;
      else if (mapping && event.data !== undefined) {
        this.state[mapping[1]] =
          event.name === "track-list"
            ? this.mapTracks(event.data || [])
            : event.name === "chapter-list"
              ? (event.data || []).map(({ time, title }) => ({
                  time,
                  title: typeof title === "string" ? title.slice(0, 120) : "",
                }))
              : event.data;
      }
      if (event.name === "track-list") this.restoreTracks();
      if (event.name === "chapter-list" || event.name === "duration")
        this.refreshSegments();
      if (event.name === "time-pos") {
        if (Number.isFinite(event.data)) this.pendingPercent = undefined;
        this.refreshSkip();
      }
      if (
        ["hwdec-current", "video-params/h", "video-params/gamma"].includes(
          event.name,
        )
      )
        this.refreshRtx();
      if (Date.now() - this.lastSaved > 5000) this.save();
      if (event.name === "video-aspect-override") {
        const n = Number(event.data);
        this.state.aspect =
          Math.abs(n - 16 / 9) < 0.001
            ? "16:9"
            : Math.abs(n - 4 / 3) < 0.001
              ? "4:3"
              : Math.abs(n - 2.35) < 0.001
                ? "2.35:1"
                : "-1";
      }
      if (event.name === "core-idle") this.coreIdle = event.data;
      // MPV's window is ready for the picture: make sure it fills the surface.
      if (event.name === "vo-configured" && event.data) this.syncSurface();
      if (event.name === "core-idle" || event.name === "pause")
        this.state.loading = !!this.coreIdle && !this.state.pause;
      // Fast-changing properties (THROTTLED) are coalesced.
      this.publish(THROTTLED.has(event.name));
    }
    if (event.event === "file-loaded") {
      // The controller script may not have been listening when full screen
      // began, so its visibility is stated again once the file is up.
      this.applyController();
      this.state.loading = false;
      this.state.error = null;
      this.onLoaded?.({ meta: this.meta, videoId: this.videoId });
      this.refreshSegments();
      this.onState(this.state);
      this.watchVideo();
      this.fileLoaded = true;
      this.restoreTracks();
      this.syncSurface();
    }
    // A playlist hands over to its first entry with reason "redirect": the
    // viewing goes on, and that entry's file-loaded follows.
    if (event.event === "end-file" && event.reason !== "redirect") {
      this.stopWatchdog();
      this.fileLoaded = false;
      this.save();
      if (event.reason === "error") {
        this.state.error = "تعذّر تشغيل هذا المصدر. جرّب مصدراً آخر.";
        this.onState(this.state);
      }
      if (event.reason === "eof") {
        // "End after N episodes": this one counts, and the last one stops
        // autoplay from starting another.
        let sleep = false;
        if (this.sleepEpisodes > 0) {
          this.sleepEpisodes--;
          this.state.sleepEpisodes = this.sleepEpisodes;
          sleep = this.sleepEpisodes === 0;
        }
        this.onEnded({ meta: this.meta, videoId: this.videoId, sleep });
        this.send(["quit"]);
      }
    }
  }
  refreshSegments() {
    if (this.state.live) return;
    this.state.segments = mergeSegments(
      detectSegments({
        chapters: this.state.chapters,
        duration: this.state.duration,
      }),
      this.onlineSegments || [],
    );
    this.refreshSkip();
  }
  refreshSkip() {
    // Runs on every position update: with no segments there is nothing to
    // work out (and no preferences to read).
    if (!this.state.segments?.length) {
      if (this.state.skip) {
        this.state.skip = null;
        this.onState(this.state);
      }
      this.autoSkipped = null;
      return;
    }
    // Main's live preferences (a series excluded from skipping, a changed
    // setting) when it supplies them, else those the viewing started with.
    const prefs = this.skipPrefs?.() || this.settings || {};
    const next = activeSegment(this.state.segments, this.state.position, prefs);
    const was = this.state.skip;
    const changed = JSON.stringify(next) !== JSON.stringify(was);
    this.state.skip = next;
    if (changed) this.onState(this.state);
    const segment = next ? `${next.kind}:${next.start}:${next.end}` : null;
    // One seek per entry into a segment: MPV keeps reporting the old
    // position until the seek lands, and a source that cannot seek would
    // otherwise get a seek on every frame. Leaving the segment re-arms it.
    if (!segment) this.autoSkipped = null;
    if (
      next &&
      segment !== this.autoSkipped &&
      this.state.abLoop === null &&
      ["intro", "outro", "recap"].includes(next.kind) &&
      skipMode(prefs, next.kind) === "auto"
    ) {
      this.autoSkipped = segment;
      this.send(["seek", next.end, "absolute"]);
    }
  }
  /**
   * A settings change during a viewing: everything MPV can take live
   * (core/player-tuning.mjs). The rest applies to the next viewing.
   */
  applyTuning(settings) {
    if (!this.state.active) return;
    // Re-sending an unchanged filter or device would rebuild MPV's audio and
    // drop a moment of sound, so only changes go out.
    this.tuningSent ||= new Map();
    for (const [name, value] of liveTuning(settings)) {
      if (this.tuningSent.get(name) === String(value)) continue;
      this.tuningSent.set(name, String(value));
      this.send(["set_property", name, value]);
    }
    this.state.volumeMax = volumeMax(settings);
    // A changed shader choice in Settings applies to the running viewing.
    const wish = shaderWish(settings);
    if (
      !this.compatibility &&
      this.glslWish !== undefined &&
      wish !== this.glslWish
    ) {
      this.glslWish = wish;
      this.settings = { ...this.settings, ...shaderFields(settings) };
      const glsl = this.glslFor(this.settings, this.meta);
      this.state.glslOptions = glsl.options;
      this.applyGlsl(glsl.id || glsl.skipped || "", { force: false });
    }
    this.refreshRtx();
    this.onState(this.state);
  }
  /**
   * Whether the viewing shows a picture: null for a file without a moving
   * picture (sound, cover art), true when MPV's output is configured and
   * reports the displayed size, false otherwise.
   */
  hasPicture(state = this.state) {
    const video = (state.tracks || []).some(
      (t) => t.type === "video" && !t.image,
    );
    if (!video) return null;
    return (
      !!state.voConfigured &&
      Number(state.outWidth) > 0 &&
      // Not yet reported (undefined) is not a failure; reported absent is.
      (state.vfFps === undefined || Number(state.vfFps) > 0)
    );
  }
  /**
   * Sound without a picture, checked by the watchdog from the moment the
   * file loads and throughout the viewing: a file with a video track whose
   * output shows nothing for six seconds is reported once (main restarts it
   * in the compatibility mode). Kept as a name for the first check.
   */
  watchVideo() {
    this.noPictureSince = null;
    this.pictureReported = false;
  }
  checkPicture(now = Date.now()) {
    if (!this.fileLoaded || this.pictureReported || this.state.live) return;
    // Paused or waiting on the network, no frames are expected.
    const waiting =
      this.state.pause || this.state.cachePaused || this.state.loading;
    if (waiting || this.hasPicture() !== false) {
      this.noPictureSince = null;
      return;
    }
    if (this.noPictureSince == null) this.noPictureSince = now;
    else if (now - this.noPictureSince >= 6000) {
      this.pictureReported = true;
      this.onVideoFailed?.({ videoId: this.videoId });
    }
  }
  /**
   * Starts the same viewing again from where it is, with the picture in its
   * most compatible form: the older renderer, decoding on the processor, and
   * none of the optional picture features.
   */
  restartSafe(stage = 2) {
    if (!this.lastStart || !this.state.active) return null;
    const dolbyVision = (this.lastStart.tags || []).includes("Dolby Vision");
    this.safeStage = stage;
    const resume = this.restartPoint();
    return this.start({
      ...this.lastStart,
      start: resume.position,
      startPercent: this.pendingPercent,
      resume,
      settings: {
        ...this.lastStart.settings,
        ...safeVideo(stage, { dolbyVision }),
      },
      safe: true,
      separate: false,
    });
  }
  /**
   * The same viewing again from where it is, as it was: after a stall, a
   * surface that would not take its size, or the viewer's recovery key over
   * a hung MPV window. Paused stays paused (core/restart-state.mjs).
   */
  restartSame() {
    if (!this.lastStart || !this.state.active) return null;
    const resume = this.restartPoint();
    return this.start({
      ...this.lastStart,
      start: resume.position,
      startPercent: this.pendingPercent,
      safe: true,
      resume,
    });
  }
  /** What a restart carries over; external file names stay in main. */
  restartPoint() {
    return restartPoint(this.state, this.rawTracks || []);
  }
  /**
   * Once a restarted file's tracks are known: the audio and subtitles the
   * viewing had, and its external subtitles loaded again. Once per start.
   */
  restoreTracks() {
    const pending = this.pendingTracks;
    if (!pending || !this.fileLoaded || !this.rawTracks?.length) return;
    this.pendingTracks = null;
    const { select, reload } = trackCommands(pending.point, this.rawTracks);
    for (const command of select) this.send(command);
    for (const { file, secondary } of reload)
      this.addSubtitle(file, {
        ...pending.subs.get(file),
        secondary,
      });
  }
  /**
   * The watchdog: a playing (not paused) viewing whose position has not
   * moved for STALL_MS, or BUFFER_STALL_MS while MPV waits on the network,
   * is reported once until it moves again. Main reconnects, then moves to
   * the next source.
   */
  startWatchdog() {
    this.stopWatchdog();
    this.fileLoaded = false;
    this.lastMove = Date.now();
    this.lastPos = null;
    this.stallReported = false;
    this.noPictureSince = null;
    this.pictureReported = false;
    this.watchdog = setInterval(() => this.checkStall(), 2000);
    this.watchdog.unref?.();
  }
  stopWatchdog() {
    clearInterval(this.watchdog);
    this.watchdog = null;
  }
  /**
   * Keeps MPV's window at the surface's size and shown (electron/video-host.mjs
   * syncChild). A window that needs correcting on several checks in a row is
   * not taking it, and the viewing restarts once with the same settings: the
   * surface has its size by then, so MPV's new window starts right.
   */
  syncSurface() {
    if (!this.state.active || this.state.separate) return;
    const fixed = this.host?.syncChild?.() || null;
    if (fixed) this.onSurfaceFixed?.(fixed);
    if (this.surfaceWatch.note(!!fixed) === "restart") {
      this.onSurfaceFixed?.({ ...fixed, restart: true });
      this.restartSame()?.catch(() => {});
    }
  }
  /** This viewing's own MPV: its start and its process. */
  hangOwner() {
    const pid = this.child?.pid;
    return pid ? { session: this.startToken, pid } : null;
  }
  /**
   * MPV's window shares Riwaq's input queue (it is a child of Riwaq's
   * window). Whether its thread stopped pumping is reported, never acted on
   * by itself (core/window-life.mjs MpvHangProbe): main logs it and tells
   * the viewer the recovery key restarts the player as it was.
   */
  checkHang() {
    if (!this.state.active || this.state.separate) return;
    const owner = this.hangOwner();
    if (!owner) return;
    const verdict = this.hangProbe.note({
      owner,
      // Only MPV's own window of this process (video-host.mjs childHung).
      hung: !!this.host?.childHung?.(owner.pid),
      minimized: !!this.minimizedNow?.(),
    });
    if (verdict) this.onHung?.(verdict);
  }
  /** A minimise, restore, sleep, wake, lock or unlock: the chain starts over. */
  interruptHang() {
    this.hangProbe.interrupt();
  }
  /** Whether this viewing's MPV window is reported hung right now. */
  hangConfirmed() {
    return this.hangProbe.confirmed(this.hangOwner());
  }
  checkStall(now = Date.now()) {
    const state = this.state;
    if (!state.active) return;
    this.checkHang();
    // A hang recovery may have synchronously stopped this viewing.
    if (this.state !== state || !state.active) return;
    this.syncSurface();
    // A restart may have synchronously stopped this viewing.
    if (this.state !== state || !state.active) return;
    this.checkPicture(now);
    // A picture recovery may have synchronously stopped this viewing.
    if (this.state !== state || !state.active) return;
    const position = Number(state.position) || 0;
    if (!this.fileLoaded && !state.pause) {
      if (!this.stallReported && now - this.lastMove >= STARTUP_STALL_MS) {
        this.stallReported = true;
        this.onStall?.({
          videoId: this.videoId,
          buffering: true,
          position,
          startup: true,
        });
      }
      return;
    }
    if (state.pause || position !== this.lastPos) {
      this.lastPos = position;
      this.lastMove = now;
      if (!state.pause) this.stallReported = false;
      return;
    }
    const limit = state.cachePaused ? BUFFER_STALL_MS : STALL_MS;
    if (this.stallReported || now - this.lastMove < limit) return;
    this.stallReported = true;
    this.onStall?.({
      videoId: this.videoId,
      buffering: !!state.cachePaused,
      position,
    });
  }
  /** Segments from AniSkip for this viewing (core/skip-online.mjs). */
  setOnlineSegments(videoId, segments) {
    if (!this.state.active || this.videoId !== videoId) return;
    this.onlineSegments = Array.isArray(segments) ? segments : [];
    this.refreshSegments();
    this.onState(this.state);
  }
  /** Sends a command and resolves with whether MPV accepted it. */
  request(command, timeout = 3000) {
    return this.query(command, timeout).then((reply) => reply.ok);
  }
  /**
   * A command and MPV's answer: `{ ok, data }`. `ok` is true only for an
   * answer with error "success"; a timeout, a closed pipe or an error
   * answer is `{ ok: false }`.
   */
  query(command, timeout = 3000) {
    if (!this.socket?.writable) return Promise.resolve({ ok: false });
    const id = ++this.requestId;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ ok: false });
      }, timeout);
      this.pending.set(id, (reply) => {
        clearTimeout(timer);
        resolve(
          reply && reply.error === "success"
            ? { ok: true, data: reply.data }
            : { ok: false },
        );
      });
      this.socket.write(JSON.stringify({ command, request_id: id }) + "\n");
    });
  }
  /**
   * NVIDIA RTX Video (core/player-tuning.mjs): set once the decoder, the
   * picture height and its transfer are known, and again when they or the
   * settings change. Each candidate filter is tried until MPV accepts one;
   * MPV keeps the old chain when one cannot start.
   */
  refreshRtx() {
    const viewing = this.state;
    this.rtxRevision = (this.rtxRevision || 0) + 1;
    if (this.rtxJob?.viewing === viewing) return this.rtxJob.promise;
    const job = { viewing };
    this.rtxJob = job;
    job.promise = (async () => {
      let revision;
      do {
        revision = this.rtxRevision;
        await this.applyRtx();
      } while (
        this.state === viewing &&
        viewing.active &&
        revision !== this.rtxRevision
      );
    })().finally(() => {
      if (this.rtxJob === job) this.rtxJob = null;
    });
    return job.promise;
  }
  async applyRtx() {
    if (!this.state.active || this.state.live) return;
    const settings = this.compatibility
      ? this.settings || {}
      : this.settingsNow?.() || this.settings || {};
    const candidates = rtxFilters(settings, {
      decoder: this.state.decoder,
      height: this.state.height,
      transfer: this.state.transfer,
      separate: this.state.separate,
      displayHeight: this.displayHeight?.() || 0,
    });
    const wanted = JSON.stringify(candidates);
    if (wanted === this.rtxApplied) return;
    this.rtxApplied = wanted;
    const viewing = this.state;
    // MPV's video filter chain is touched only for RTX: a filter command on
    // a viewing that never asked for one can rebuild the chain and lose the
    // picture on some builds (the 0.37 report).
    if (!candidates.length && !this.rtxAdded) return;
    if (this.rtxAdded) {
      const removed = await this.request(["vf", "remove", "@riwaqrtx"]);
      if (this.state !== viewing) return;
      if (!removed) return;
      this.rtxAdded = false;
    }
    let status = null;
    if (candidates.length) {
      status = "unavailable";
      for (const filter of candidates) {
        if (this.state !== viewing || this.rtxApplied !== wanted) return;
        const added = await this.request(["vf", "add", filter]);
        if (this.state !== viewing) return;
        if (added) {
          this.rtxAdded = true;
          status = filter.includes("nvidia-true-hdr")
            ? filter.includes("scaling-mode")
              ? "upscale+hdr"
              : "hdr"
            : "upscale";
          break;
        }
      }
    }
    if (this.state !== viewing || this.rtxApplied !== wanted) return;
    if (this.state.rtx !== status) {
      this.state.rtx = status;
      this.onState(this.state);
    }
  }
  setSleep(minutes) {
    this.clearSleep();
    const ms = Math.max(1, Math.min(240, Math.round(minutes))) * 60000;
    this.state.sleepAt = Date.now() + ms;
    this.sleepTimer = setTimeout(() => {
      this.state.sleepAt = null;
      this.stop();
    }, ms);
  }
  /** Stop after this many episodes end (0 cancels), at most five. */
  setSleepEpisodes(count) {
    const n = Number.isInteger(count) ? Math.max(0, Math.min(5, count)) : 0;
    this.sleepEpisodes = n;
    this.state.sleepEpisodes = n;
  }
  clearSleep() {
    clearTimeout(this.sleepTimer);
    this.sleepTimer = null;
    this.state.sleepAt = null;
  }
  save() {
    if (this.state.live) return;
    if (this.meta && Number.isFinite(this.state.position)) {
      this.onProgress(
        this.meta,
        this.videoId,
        this.state.position,
        this.state.duration,
      );
      this.lastSaved = Date.now();
    }
  }
  send(command) {
    if (this.socket?.writable)
      this.socket.write(JSON.stringify({ command }) + "\n");
  }
  command({ action, value }) {
    if (!this.state.active) throw new Error("لا توجد مشاهدة حالية");
    if (action === "repairControls") {
      // Inside Riwaq's window MPV is not what hid the controls: the HUD page
      // is loaded again and the viewing goes on untouched. Unless MPV's own
      // window is reported hung: then the viewer's key restarts the player
      // from the same moment, as it was (paused stays paused).
      if (!this.state.separate) {
        if (this.hangConfirmed()) {
          this.onEvent?.({ type: "restartHung" });
          return this.restartSame() || Promise.resolve();
        }
        this.onEvent?.({ type: "reloadControls" });
        return Promise.resolve();
      }
      this.onEvent?.({ type: "recoverControls" });
      return this.restartSafe(1);
    }
    if (action === "repairVideo")
      return this.restartSafe(Math.min(2, (this.safeStage || 0) + 1));
    const number = Number(value);
    if (action === "pause") this.send(["cycle", "pause"]);
    else if (action === "seek" && Number.isFinite(number))
      this.send(["seek", Math.max(0, number), "absolute"]);
    else if (action === "seekBy" && Number.isFinite(number))
      this.send(["seek", Math.max(-600, Math.min(600, number)), "relative"]);
    else if (action === "volume" && Number.isFinite(number))
      this.send([
        "set_property",
        "volume",
        Math.max(
          0,
          Math.min(
            volumeMax(this.settingsNow?.() || this.settings || {}),
            number,
          ),
        ),
      ]);
    else if (action === "mute") this.send(["cycle", "mute"]);
    // In MPV's own true-HDR window, full screen is that window's.
    else if (action === "fullscreen")
      this.state.separate
        ? this.send(["cycle", "fullscreen"])
        : this.onFullscreen?.();
    else if (action === "exitFullscreen") this.onEscape?.();
    else if (
      action === "pictureMode" &&
      ["fit", "crop", "stretch"].includes(value)
    ) {
      this.state.pictureMode = value;
      this.state.fill = value === "crop";
      this.send(["set_property", "keepaspect", value !== "stretch"]);
      this.send(["set_property", "panscan", value === "crop" ? 1 : 0]);
      this.send(["set_property", "video-aspect-override", "-1"]);
      this.send(["set_property", "video-zoom", 0]);
      this.send(["set_property", "video-pan-x", 0]);
      this.send(["set_property", "video-pan-y", 0]);
    } else if (action === "fill") {
      this.state.pictureMode = value === true ? "crop" : "fit";
      this.send(["set_property", "keepaspect", true]);
      this.state.fill = value === true;
      this.send(["set_property", "panscan", this.state.fill ? 1 : 0]);
    } else if (action === "pip") {
      this.state.pip = !this.state.pip;
      this.applyController();
      // The mini player remains embedded while browsing the app.
    } else if (action === "subtitleDelay" && Number.isFinite(number))
      this.send([
        "set_property",
        "sub-delay",
        Math.max(-60, Math.min(60, number)),
      ]);
    else if (action === "subtitleSize" && Number.isFinite(number))
      this.send([
        "set_property",
        "sub-font-size",
        Math.max(18, Math.min(80, number)),
      ]);
    else if (action === "subtitlePosition" && Number.isFinite(number))
      this.send([
        "set_property",
        "sub-pos",
        Math.max(0, Math.min(150, number)),
      ]);
    else if (action === "subtitleStyle" && value && typeof value === "object")
      for (const [name, v] of styleProperties(value))
        this.send(["set_property", name, v]);
    else if (action === "subtitleVisible")
      this.send(["set_property", "sub-visibility", value !== false]);
    else if (action === "audioDelay" && Number.isFinite(number))
      this.send([
        "set_property",
        "audio-delay",
        Math.max(-30, Math.min(30, number)),
      ]);
    else if (
      ["brightness", "contrast", "saturation", "gamma"].includes(action) &&
      Number.isFinite(number)
    )
      this.send([
        "set_property",
        action,
        Math.max(-100, Math.min(100, number)),
      ]);
    else if (action === "speed" && Number.isFinite(number))
      this.send(["set_property", "speed", Math.max(0.25, Math.min(4, number))]);
    else if (action === "zoom" && Number.isFinite(number))
      this.send([
        "set_property",
        "video-zoom",
        Math.max(-1, Math.min(1.5, number)),
      ]);
    else if (action === "pan" && value && Number.isFinite(Number(value.x))) {
      this.send([
        "set_property",
        "video-pan-x",
        Math.max(-1, Math.min(1, Number(value.x))),
      ]);
      this.send([
        "set_property",
        "video-pan-y",
        Math.max(-1, Math.min(1, Number(value.y) || 0)),
      ]);
    } else if (
      action === "aspect" &&
      ["-1", "16:9", "4:3", "2.35:1", "1.85:1"].includes(value)
    ) {
      this.state.pictureMode =
        value === "-1" ? (this.state.fill ? "crop" : "fit") : "custom";
      this.send(["set_property", "keepaspect", true]);
      this.send(["set_property", "video-aspect-override", value]);
    } else if (
      ["sid", "aid"].includes(action) &&
      (value === "no" || Number.isInteger(value))
    )
      this.send(["set_property", action, value]);
    else if (
      action === "secondarySubtitle" &&
      (value === "no" || Number.isInteger(value))
    )
      this.send(["set_property", "secondary-sid", value]);
    else if (action === "chapter" && Number.isFinite(number))
      this.send(["add", "chapter", number > 0 ? 1 : -1]);
    else if (action === "skipSegment") {
      if (this.state.skip) this.send(["seek", this.state.skip.end, "absolute"]);
    } else if (action === "screenshot") this.send(["screenshot", "video"]);
    else if (action === "stats") {
      this.state.stats = value === undefined ? !this.state.stats : !!value;
    } else if (action === "shader") {
      const profile = PICTURE_PROFILES[value] ? value : "none";
      this.state.shader = profile;
      this.applyShader(profile);
    } else if (action === "glsl") {
      this.applyGlsl(typeof value === "string" ? value : "");
    } else if (action === "cycleShader") {
      // With a GLSL library the key steps through its presets (Anime4K's
      // modes, say); otherwise through MPV's own picture profiles.
      if (this.state.glslOptions?.length)
        this.applyGlsl(shaderCycle(this.state.glsl, this.state.glslOptions));
      else {
        const names = Object.keys(PICTURE_PROFILES);
        const next =
          names[(names.indexOf(this.state.shader) + 1) % names.length];
        this.state.shader = next;
        this.applyShader(next);
      }
    } else if (action === "abLoop") {
      this.toggleLoop(Number.isFinite(number) ? number : this.state.position);
    } else if (action === "clearLoop") {
      this.state.abLoop = null;
      this.send(["set_property", "ab-loop-a", "no"]);
      this.send(["set_property", "ab-loop-b", "no"]);
    } else if (action === "sleep") {
      if (Number.isFinite(number) && number > 0) this.setSleep(number);
      else this.clearSleep();
      this.setSleepEpisodes(0);
    } else if (action === "sleepEpisodes") {
      this.clearSleep();
      this.setSleepEpisodes(number);
    }
    this.onState(this.state);
    return this.state;
  }
  /**
   * The GLSL chain one viewing starts with, and the choices the HUD offers.
   * A compatibility retry plays none.
   */
  glslFor(settings, meta, options = {}) {
    const none = { id: "", label: "", files: [], options: [] };
    if (this.compatibility) return none;
    const library = this.shaderLibrary?.(settings) || {};
    const choices = shaderOptions(settings, library).map(
      ({ id, label, pack }) => ({ id, label, pack }),
    );
    return {
      ...resolveShaders(settings, library, {
        meta,
        join: joinPath,
        ...options,
      }),
      options: choices,
    };
  }
  /** A pick during the viewing (HUD, key or settings): applied at once. */
  applyGlsl(id, { force = true, settings = this.settings || {} } = {}) {
    if (this.compatibility || !this.state.active) return;
    const glsl = id
      ? this.glslFor(settings, this.meta, { preset: id, force })
      : { id: "", label: "", files: [], options: this.state.glslOptions };
    if (id && !glsl.id && !glsl.skipped) return;
    this.state.glsl = glsl.id;
    this.state.glslLabel = glsl.label;
    this.state.glslSkipped = glsl.skipped || "";
    this.state.glslOptions = glsl.options || [];
    this.send(["set_property", "glsl-shaders", glsl.files]);
  }
  applyShader(profile) {
    // MPV cannot swap a whole profile live, but the pieces that matter can be
    // set one by one on the running instance.
    const settings = {
      none: { scale: "bilinear", deband: "no", "sigmoid-upscaling": "no" },
      sharp: {
        scale: "ewa_lanczossharp",
        deband: "no",
        "sigmoid-upscaling": "no",
      },
      anime: {
        scale: "ewa_lanczossharp",
        deband: "yes",
        "sigmoid-upscaling": "yes",
      },
      film: { scale: "ewa_lanczos", deband: "yes", "sigmoid-upscaling": "no" },
      custom: {},
    }[profile];
    for (const [key, value] of Object.entries(settings || {}))
      this.send(["set_property", key, value]);
  }
  toggleLoop(at) {
    const loop = this.state.abLoop;
    if (!loop) {
      this.state.abLoop = { a: at, b: null };
      this.send(["set_property", "ab-loop-a", at]);
    } else if (loop.b === null) {
      if (at <= loop.a) return;
      this.state.abLoop = { a: loop.a, b: at };
      this.send(["set_property", "ab-loop-b", at]);
    } else {
      this.state.abLoop = null;
      this.send(["set_property", "ab-loop-a", "no"]);
      this.send(["set_property", "ab-loop-b", "no"]);
    }
  }
  subtitle(path, { secondary = false } = {}) {
    // The second line is set once MPV lists the file, by its own track ID
    // (a file with embedded tracks would make any fixed number wrong).
    if (secondary) this.pendingSecondary = path;
    this.send(["sub-add", path, secondary ? "auto" : "select"]);
  }
  disconnect() {
    const socket = this.socket;
    this.socket = null;
    socket?.destroy();
    for (const done of this.pending.values()) done(false);
    this.pending.clear();
  }
  async stop({ cancelStart = true } = {}) {
    if (cancelStart) this.startToken = (this.startToken || 0) + 1;
    const child = this.child;
    // A window of an MPV that is stopping is never presented or activated.
    this.presenting = null;
    this.clearSleep();
    this.stopWatchdog();
    clearTimeout(this.publishTimer);
    this.publishTimer = null;
    if (this.stopping) return this.stopping;
    if (!child) {
      this.disconnect();
      return;
    }
    this.save();
    const socket = this.socket;
    // Retire the viewing before an asynchronous exit: no more recovery or
    // late property events may act on it while Stop is in progress.
    this.state = { ...this.state, active: false, loading: false };
    this.host?.hide();
    this.onState(this.state);
    this.stopping = new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        child.removeListener("exit", finish);
        const retired = this.child === child;
        if (retired) this.child = null;
        if (this.socket === socket) this.disconnect();
        // The forced-stop timeout can retire MPV before its exit event. Publish
        // that transition too, so deferred account sync can resume now.
        if (retired) this.onState(this.state);
        resolve();
      };
      const timer = setTimeout(() => {
        child.kill();
        finish();
      }, 1500);
      child.once("exit", finish);
    });
    this.send(["quit"]);
    this.disconnect();
    try {
      await this.stopping;
    } finally {
      this.stopping = null;
    }
  }
}
