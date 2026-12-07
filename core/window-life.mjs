/**
 * The main window's life after being minimised, locked or put to sleep
 * (issue #162). Pure logic, so it can be tested without Electron; main
 * (electron/main.mjs) wires it to the windows.
 *
 * The cause found by analysis: the player HUD is a transparent window that
 * the main window OWNS. Windows hides owned windows when their owner is
 * minimised and shows them again, by itself, when the owner is restored
 * (WM_SHOWWINDOW with SW_PARENTCLOSING / SW_PARENTOPENING). Main hides the
 * HUD only `if (hud.isVisible())`, and an owned window hidden by its owner
 * is not visible, so a viewing that ended while Riwaq was minimised left the
 * HUD marked to come back. On restore it came back over the window as an
 * invisible, click-eating layer: the page painted, but no click reached it.
 * `HudKeeper` remembers what main itself asked for, retires a HUD that
 * would return over nothing, and re-checks the windows a few times after a
 * restore. See docs/ISSUE-162-MINIMIZE-FREEZE.md.
 */

/** Re-checks after a restore, in ms: Windows re-shows owned windows during it. */
export const RESTORE_PASSES = Object.freeze([0, 150, 500, 1500]);
/** No answer from the restored page within this is reported as a stall. */
export const RESTORE_STALL_MS = 5000;
/** The page's own wait for a frame callback before it answers without one. */
export const RESTORE_FRAME_MS = 2500;
/** How many lifecycle events the diagnostic keeps. */
export const LIFE_LIMIT = 40;

const KINDS = new Set([
  "minimize",
  // The restore itself; the probe that follows records one of the next five.
  "restore",
  "restore-frame",
  "restore-no-frame",
  "restore-stalled",
  "restore-merged",
  "restore-cancelled",
  "suspend",
  "resume",
  "lock",
  "unlock",
  "hud-returned",
  "hud-retired",
  "unresponsive",
  "responsive",
  "renderer-gone",
  "renderer-reload",
  // An explicit recovery of a hung page (PageRecovery.recover): loaded in a
  // new renderer, gave up (a restart is offered), or ended by something else.
  "renderer-restored",
  "renderer-recovery-failed",
  "renderer-recovery-cancelled",
  "gpu-gone",
  "mpv-hung",
  "mpv-restart",
]);

/**
 * A ring of recent window events, newest last. Only event names, times and
 * small numbers (milliseconds, a reason word): no titles, addresses or paths.
 */
export class LifeLog {
  constructor({ limit = LIFE_LIMIT, now = () => Date.now() } = {}) {
    this.limit = limit;
    this.now = now;
    this.items = [];
    this.counts = Object.create(null);
    this.restores = [];
  }
  add(kind, data = {}) {
    if (!KINDS.has(kind)) return false;
    const entry = { at: new Date(this.now()).toISOString(), kind };
    const ms = Number(data.ms);
    if (Number.isFinite(ms) && ms >= 0) entry.ms = Math.round(ms);
    if (typeof data.reason === "string" && /^[a-z-]{1,24}$/.test(data.reason))
      entry.reason = data.reason;
    this.items.push(entry);
    if (this.items.length > this.limit) this.items.shift();
    this.counts[kind] = (this.counts[kind] || 0) + 1;
    if (kind === "restore-frame" && entry.ms !== undefined) {
      this.restores.push(entry.ms);
      if (this.restores.length > 20) this.restores.shift();
    }
    return true;
  }
  list() {
    return this.items.map((e) => ({ ...e }));
  }
  /**
   * What the diagnostic shows: counts, and the time from each restore to
   * the restored page's next frame callback (requestAnimationFrame). That
   * callback means the page's main thread runs and a frame was scheduled; it
   * is not the moment a new picture reached the screen, and it does not
   * measure whether input reaches the window (core/window-life.mjs
   * RestoreProbe; the native restore test measures clicks).
   */
  summary() {
    const sorted = [...this.restores].sort((a, b) => a - b);
    const pick = (q) =>
      sorted.length
        ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
        : null;
    return {
      counts: { ...this.counts },
      frameMs: {
        last: this.restores.length ? this.restores.at(-1) : null,
        median: pick(0.5),
        max: sorted.length ? sorted.at(-1) : null,
        samples: sorted.length,
      },
      recent: this.list().slice(-12),
    };
  }
}

/**
 * Runs `run(reason, index)` at each delay after a kick; a newer kick
 * replaces the remaining passes. Timers are injected for tests.
 */
export class SettlePasses {
  constructor({
    run,
    delays = RESTORE_PASSES,
    timers = { setTimeout, clearTimeout },
  } = {}) {
    this.run = run;
    this.delays = delays;
    this.timers = timers;
    this.pending = [];
  }
  kick(reason = "restore", delays = this.delays) {
    this.cancel();
    delays.forEach((delay, index) => {
      const timer = this.timers.setTimeout(() => {
        this.pending = this.pending.filter((t) => t !== timer);
        try {
          this.run?.(reason, index, delays.length);
        } catch {
          /* A pass must never break the next. */
        }
      }, delay);
      timer?.unref?.();
      this.pending.push(timer);
    });
  }
  get busy() {
    return this.pending.length > 0;
  }
  cancel() {
    for (const timer of this.pending) this.timers.clearTimeout(timer);
    this.pending = [];
  }
}

/**
 * Measures, after a restore, how long the restored page takes to run a
 * frame callback (Codex's 0.58 review, P2: a diagnostic, named for what it
 * measures). `ask()` runs in the page: it answers "frame" from
 * requestAnimationFrame, or "timer" after RESTORE_FRAME_MS without one (the
 * page runs but schedules no frame: still covered, hidden or throttled).
 * Each restore records exactly one outcome:
 * - `restore-frame` (ms): a frame callback ran;
 * - `restore-no-frame` (ms): the page answered without one;
 * - `restore-stalled` (ms): no answer within RESTORE_STALL_MS;
 * - `restore-merged`: a probe of an earlier restore was still out, and this
 *   restore is counted in it, not measured on its own;
 * - `restore-cancelled` (reason): the page went away or reloaded
 *   (`page`), or the window was minimised again before the answer
 *   (`minimized`); no time is recorded for it.
 */
export class RestoreProbe {
  constructor({
    ask,
    minimized = () => false,
    log = () => {},
    stalled = () => {},
    now = () => performance.now(),
    stallMs = RESTORE_STALL_MS,
    timers = { setTimeout, clearTimeout },
  } = {}) {
    Object.assign(this, { ask, minimized, log, stalled, now, stallMs, timers });
    this.out = null;
  }
  async run() {
    if (this.out) {
      this.log("restore-merged");
      return "merged";
    }
    const began = this.now();
    let timer;
    const out = Promise.race([
      Promise.resolve()
        .then(() => this.ask())
        .then(
          (answer) =>
            answer === "frame" || answer === "timer" ? answer : "page",
          () => "page",
        ),
      new Promise((done) => {
        timer = this.timers.setTimeout(() => done("stalled"), this.stallMs);
      }),
    ]);
    this.out = out;
    try {
      const answer = await out;
      const ms = this.now() - began;
      if (answer === "page") this.log("restore-cancelled", { reason: "page" });
      else if (this.minimized())
        this.log("restore-cancelled", { reason: "minimized" });
      else if (answer === "stalled") {
        this.log("restore-stalled", { ms });
        this.stalled(ms);
      } else
        this.log(answer === "frame" ? "restore-frame" : "restore-no-frame", {
          ms,
        });
      return answer;
    } finally {
      this.timers.clearTimeout(timer);
      this.out = null;
    }
  }
}

/**
 * Who holds the foreground, by Win32 (electron/video-host.mjs
 * foregroundWindow), never by Electron's own focus flags: Codex's native
 * runs of the 0.58 candidate saw the HUD raised over a program that Win32
 * reported in front (native/separate-ordinary-and-dialog.json), and main's
 * placement had read who was in front from `isFocused()`.
 *
 * - "hud", "main": Riwaq's HUD or main window (the handles main holds).
 * - "mpv": the viewing's own MPV window, found by MPV's process (separate
 *   layout); an embedded MPV is a child, so its foreground is "main".
 * - "riwaq": another window of Riwaq's own process (a dialog, a menu).
 * - "other": any window of another program.
 * - "none": no foreground window (a switch in progress, the lock screen).
 * - "unknown": Win32 could not be read (`frontFor`). Never a front that
 *   allows anything.
 *
 * Handles compare by value (koffi 3 gives BigInt pointers).
 */
export function frontRole({ handle, pid, main, hud, mpv, own } = {}) {
  if (!handle) return "none";
  if (hud && handle === hud) return "hud";
  if (main && handle === main) return "main";
  if (mpv && handle === mpv) return "mpv";
  if (own && pid === own) return "riwaq";
  return "other";
}

/**
 * Who is in front for one decision (main's hudFront), 0.58 round 7 review:
 * on Windows (`native`) only from Win32 (`read()`, electron/video-host.mjs
 * foregroundWindow). A read that throws or answers nothing usable is
 * "unknown", never Electron's own focus flags: those are the state
 * Electron last recorded, not who holds the foreground now, and a stale
 * "main" would let a placement hand the focus to the HUD, MPV's window be
 * activated or a question open while another program is in front. An
 * empty foreground read successfully stays "none".
 *
 * Elsewhere (tests, development on another system) Electron's flags are
 * all there is: `flags()` answers `{ hud, main, mpv, riwaq }`.
 */
export function frontFor({ native = false, read, ids = {}, flags } = {}) {
  if (native) {
    let fg;
    try {
      fg = read();
    } catch {
      return "unknown";
    }
    if (!fg || typeof fg !== "object") return "unknown";
    return frontRole({ ...fg, ...ids });
  }
  let f = {};
  try {
    f = flags?.() || {};
  } catch {
    return "unknown";
  }
  if (f.hud) return "hud";
  if (f.main) return "main";
  if (f.mpv) return "mpv";
  return f.riwaq ? "riwaq" : "other";
}

/** Riwaq itself is in front: its main window, its HUD or its MPV window. */
export const RIWAQ_FRONT = Object.freeze(["hud", "main", "mpv"]);

/**
 * Whether the HUD may take the focus with `front` in front: inside Riwaq's
 * window only from the main window; over MPV's own window from the main
 * window or that MPV window. Never from the HUD itself (it has it), another
 * program, one of Riwaq's dialogs or nothing. hudPolicy decides with it, and
 * a placement asks it again with the foreground read right before the
 * transfer (core/transition.mjs runPlacement).
 */
export function focusFrom({ separate = false, front = "none" } = {}) {
  return separate ? front === "main" || front === "mpv" : front === "main";
}

/**
 * The HUD's whole lifecycle in one decision (0.58 round 4, docs/Riwaq-
 * v0.58.0-Claude-Remediation-Round4-Result-AR.md). Every placement asks it:
 * a player update, the HUD's load and heartbeat, the 400 ms follow-up of
 * MPV's own window, the re-checks after a restore, a wake or an unlock, a
 * blur, a reload, a recreation, the end of a viewing and the start of
 * quitting. It separates what the 0.58 candidate folded together:
 *
 *   should exist → loaded → reported for this viewing (usable) → needed by
 *   the viewing (where it can stand) → allowed in front → shown → ordered →
 *   focused.
 *
 * Inputs:
 * - `enabled`: the HUD setting; `closing`: Riwaq began to quit or its
 *   window to close (nothing is shown, raised or focused from then on).
 * - `needed`: a viewing needs controls where the HUD can stand (core/hud.mjs
 *   hudVisible and a rectangle: active, not the mini player, the surface
 *   shown or the separate layout, not minimised).
 * - `exists`, `loaded`, `usable`: a HUD window, its page loaded, and its
 *   heartbeat for this viewing (HudHealth.usable). A HUD whose page is
 *   loading or has not yet reported is withdrawn, never left on screen as
 *   an empty layer.
 * - `visible`, `topmost`: the HUD as it is now.
 * - `front`: `frontRole`; `mainShown`: the main window is shown and not
 *   minimised (so it can take the focus back).
 *
 * The answer (`show: false` is the one withdrawal path in main):
 * - Inside Riwaq's window (embedded): shown, never topmost and never
 *   raised; the main window owns it, so Windows keeps it above that window
 *   and under whatever program is in front. Before it is shown, and when it
 *   leaves the topmost band after a separate viewing, it is stacked directly
 *   above the main window (`stack: "owner"`): a hidden window keeps an old
 *   place in the order, and leaving the topmost band (HWND_NOTOPMOST) puts a
 *   window over every normal window, the program in front included.
 * - Over MPV's own window (separate): that window is on top (`--ontop`, the
 *   owner's choice), so the HUD must be too, and a topmost HUD can stand
 *   over a program in front. It is therefore shown, topmost and raised
 *   (`stack: "top"`) only while Riwaq is in front (`RIWAQ_FRONT`), and
 *   withdrawn while another program is: hidden windows are never
 *   hit-tested, so no ordering of Windows' can give it that program's
 *   clicks, and MPV's own controller stands in (`covered: false`). With no
 *   foreground window, or one of Riwaq's dialogs in front, a HUD already
 *   standing over MPV stays without being raised or focused, and one that
 *   is not is not shown. A front Win32 could not report ("unknown")
 *   withdraws it.
 * - `focus`: the HUD takes the focus only from Riwaq's main window or, in
 *   the separate layout, its MPV window, so the first press on the controls
 *   is not eaten by an activation (docs/PLAYER-INPUT-2026-10-15.md); never
 *   from another program or one of Riwaq's dialogs.
 * - `handoff`: withdrawing a HUD that holds the foreground hands it to the
 *   main window first (only while that window is shown and Riwaq is not
 *   quitting). Hiding or destroying the active window lets Windows pick
 *   another, which can be another program's; Riwaq then no longer counts
 *   as in front, and a separate HUD would wait for the viewer to come back.
 *   That is the likely cause of the separate HUD that never came back after
 *   its page reloaded (Codex's native run: ready, not visible, not
 *   focused; which window Windows chose was not recorded, and `front` in
 *   the diagnostic now is). The handoff keeps the foreground Riwaq already
 *   had; it never takes it from another program.
 * - `reason`: why it is withdrawn, for the diagnostic.
 * Apart from that handoff, nothing here focuses, shows, restores or raises
 * the main window.
 */
export function hudPolicy({
  enabled = true,
  closing = false,
  needed = false,
  separate = false,
  exists = true,
  loaded = true,
  usable = true,
  visible = false,
  topmost = false,
  front = "none",
  mainShown = true,
} = {}) {
  const withdraw = (reason) => ({
    show: false,
    topmost: false,
    stack: null,
    focus: false,
    covered: false,
    handoff: front === "hud" && mainShown && !closing,
    reason,
  });
  if (closing) return withdraw("closing");
  if (!enabled) return withdraw("disabled");
  if (!exists) return withdraw("missing");
  if (!needed) return withdraw("not-needed");
  if (!loaded) return withdraw("loading");
  if (!usable) return withdraw("silent");
  if (!separate)
    return {
      show: true,
      topmost: false,
      stack: visible && !topmost ? null : "owner",
      focus: focusFrom({ separate: false, front }),
      covered: false,
      handoff: false,
      reason: null,
    };
  if (RIWAQ_FRONT.includes(front))
    return {
      show: true,
      topmost: true,
      stack: "top",
      focus: focusFrom({ separate: true, front }),
      covered: true,
      handoff: false,
      reason: null,
    };
  if (front === "other") return withdraw("other-front");
  // Win32 could not be read (frontFor): a topmost HUD might stand over a
  // program in front, so it is withdrawn and MPV's controller stands in.
  if (front === "unknown") return withdraw("unknown-front");
  if (visible && topmost)
    return {
      show: true,
      topmost: true,
      stack: null,
      focus: false,
      covered: true,
      handoff: false,
      reason: null,
    };
  return withdraw(front === "riwaq" ? "dialog-front" : "no-front");
}

/**
 * Whether a question about the main page (PageRecovery) may be asked now:
 * Riwaq's own process holds the foreground (Win32, not Electron's flags:
 * Codex's native run had the question asked while MPV held it, and it
 * opened under MPV's window), and no true-HDR window of MPV's covers the
 * screen. MPV's window stays on top (`--ontop`), so a question asked during
 * such a viewing would open beneath it; it waits until the viewing ends,
 * MPV's window is minimised, or Riwaq comes to the front again.
 */
export function mayAskNow({ front = "none", covered = false } = {}) {
  return !covered && ["hud", "main", "riwaq"].includes(front);
}

/**
 * What main asked of the HUD, apart from what Windows did to it.
 *
 * - `showing(true|false)`: main showed it, or decided it must be hidden.
 * - `ownerMinimized()`: called when the main window minimises. A HUD main
 *   had shown is now hidden by Windows and will come back on restore.
 * - `viewingEnded({ minimized })`: "retire" when that HUD would come back
 *   over no viewing; main destroys it (and creates a hidden one later).
 * - `ownerRestored()`: the chance of a return is over once the passes ran.
 * - `appeared()`: the HUD became visible. "stale" when main did not ask for
 *   it: main places it again, which hides it unless a viewing needs it.
 */
export class HudKeeper {
  constructor() {
    this.wanted = false;
    this.mayReturn = false;
    this.retired = false;
  }
  showing(wanted) {
    this.wanted = !!wanted;
    if (wanted) this.mayReturn = false;
  }
  ownerMinimized() {
    if (this.wanted) this.mayReturn = true;
  }
  viewingEnded({ minimized } = {}) {
    if (minimized && this.mayReturn) {
      this.mayReturn = false;
      this.wanted = false;
      this.retired = true;
      return "retire";
    }
    return null;
  }
  /** Main recreated the HUD it retired (hidden), or no longer needs to. */
  recreated() {
    this.retired = false;
  }
  ownerRestored() {
    this.mayReturn = false;
  }
  appeared() {
    return this.wanted ? null : "stale";
  }
}

/**
 * The main page's renderer went away. A clean exit (the window closing) is
 * left alone; a crash, a kill or an out-of-memory loads the page again, at
 * most `limit` times in `windowMs`, so a page that crashes at load cannot
 * loop. Everything the page shows lives in main, so a reload loses nothing
 * but scroll positions. A hang is not a crash: see `HangWatch`.
 */
export class CrashGuard {
  constructor({
    limit = 3,
    windowMs = 5 * 60000,
    now = () => Date.now(),
  } = {}) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.times = [];
  }
  decide(details = {}) {
    const reason = String(details.reason || "");
    if (!reason || reason === "clean-exit") return "none";
    const now = this.now();
    this.times = this.times.filter((t) => now - t < this.windowMs);
    if (this.times.length >= this.limit) return "give-up";
    this.times.push(now);
    return "reload";
  }
}

/**
 * The main page stopped answering (Chromium's `unresponsive`). Short stalls
 * come back by themselves (`responsive`); one that lasts `askAfter` more is
 * offered a reload, once per hang. `step()` is called by a timer.
 */
export class HangWatch {
  constructor({ askAfter = 15000, now = () => Date.now() } = {}) {
    this.askAfter = askAfter;
    this.now = now;
    this.since = null;
    this.asked = false;
  }
  unresponsive() {
    if (this.since === null) {
      this.since = this.now();
      this.asked = false;
    }
  }
  responsive() {
    const lasted = this.since === null ? 0 : this.now() - this.since;
    this.since = null;
    this.asked = false;
    return lasted;
  }
  get hung() {
    return this.since !== null;
  }
  /** Whether the hang has outlasted the grace and was not asked about yet. */
  due() {
    if (this.since === null || this.asked) return false;
    return this.now() - this.since >= this.askAfter;
  }
  /** "ask" once when the hang has outlasted the grace, otherwise null. */
  step() {
    if (!this.due()) return null;
    this.asked = true;
    return "ask";
  }
}

/** The delay between a crash and the reload it asks for, in ms. */
export const RELOAD_DELAY_MS = 250;
/** How long the forced end of a hung renderer may take to be reported. */
export const TERMINATE_MS = 3000;
/** How long the reload of an explicit recovery may take to finish. */
export const RECOVER_LOAD_MS = 15000;
/** Reloads one explicit recovery may try before it offers a restart. */
export const RECOVER_ATTEMPTS = 2;

/**
 * The main page's recovery after a crash or a long hang (issue #162,
 * Codex's 0.58 reviews, P1): one owner for every timer and question, so none
 * of them outlives what it was made for.
 *
 * - The target is the window and its contents (`attach`). Another target,
 *   or the window closing (`detach`), ends everything the old one started.
 * - `shutdown()` is final: it cancels the pending reload, the hang timer,
 *   every question and an explicit recovery in progress, and from then on
 *   nothing reloads, asks or relaunches. Quitting waits for the player,
 *   downloads and the account to settle, which can take seconds; the page
 *   stays reloadable all that time, so the check cannot rest on the moment
 *   the crash arrived.
 * - Two generations: `page` ends at a crash, a reload, a new target and
 *   shutdown, and owns the delayed reload after a crash and the question
 *   that offers a restart; `hang` ends at `responsive`, a crash, a reload, a
 *   new target and shutdown, and owns the hang timer and the reload
 *   question. A late callback checks the generation it was made in, so a
 *   question answered after the page came back reloads nothing, and the
 *   late answer of an older question never clears a newer one (each holds
 *   its own token).
 * - A question is asked only while `canAsk()` (main: Riwaq is shown, not
 *   minimised, and one of its windows has the focus), so it never jumps in
 *   front of another program; it waits for `foreground()` instead.
 * - The reload itself never focuses anything, and is the only effect apart
 *   from a relaunch the viewer chose: playback, downloads and saved data
 *   live in main and are left alone.
 *
 * Reloading a hung page (the viewer's "reload", `recover`) is an owned
 * operation, `this.op` (Codex's second 0.58 review, P1). 0.58's candidate
 * asked Chromium to end the hung renderer and reloaded in the same breath;
 * on Windows (Electron 44.9.3) that reload was lost, the exit arrived after
 * it, was taken as the recovery's own and consumed, and the page stayed
 * crashed. Now each step waits for the one before it:
 *
 *   terminating → (render-process-gone observed) → terminated
 *     → (RELOAD_DELAY_MS, the path an ordinary crash already takes) →
 *   reloading → (did-finish-load in a live renderer) → restored
 *
 * - The operation is registered before the renderer is ended, so an exit
 *   reported while `terminate` is still running is recognised; a renderer
 *   already gone skips the ending.
 * - Only the operation's own target, in `terminating` or `terminated`, may
 *   take an exit as its own; nothing it takes counts against the crash
 *   budget. Once a reload has been issued, including while waiting to
 *   retry it, a renderer crash ends the operation and is judged normally.
 * - Every step is bounded: no reported exit within TERMINATE_MS (and the
 *   renderer still alive) fails; a reload that did not finish within
 *   RECOVER_LOAD_MS, or failed to load, is tried again after the delay, at
 *   most RECOVER_ATTEMPTS reloads in all. A failure offers a restart (the
 *   same deferred question as repeated crashes, worded for this case),
 *   which a later successful load closes again; nothing loops.
 * - One operation at a time: a second request while one runs is refused.
 *   A new target, the window closing, shutdown and any `endPage` cancel it,
 *   and every timer checks that its operation is still the current one.
 * - While it runs, hang reports of the dying or loading page start nothing.
 */
export class PageRecovery {
  constructor({
    reload,
    terminate,
    crashed = () => false,
    askReload,
    askRestart,
    relaunch,
    alive = (target) => !!target,
    canAsk = () => true,
    log = () => {},
    crashGuard = new CrashGuard(),
    hangWatch = new HangWatch(),
    reloadDelay = RELOAD_DELAY_MS,
    terminateMs = TERMINATE_MS,
    loadMs = RECOVER_LOAD_MS,
    attempts = RECOVER_ATTEMPTS,
    stepMs = 1000,
    now = () => Date.now(),
    timers = { setTimeout, clearTimeout, setInterval, clearInterval },
  } = {}) {
    Object.assign(this, {
      effects: { reload, terminate, askReload, askRestart, relaunch },
      crashed,
      alive,
      canAsk,
      log,
      crashGuard,
      hangWatch,
      reloadDelay,
      terminateMs,
      loadMs,
      attempts,
      stepMs,
      now,
      timers,
    });
    this.target = null;
    this.closing = false;
    this.page = 0;
    this.hang = 0;
    this.reloadTimer = null;
    this.hangTimer = null;
    // The explicit recovery in progress, and the last one's number.
    this.op = null;
    this.ops = 0;
    // A restart question waiting for Riwaq to be in front: { page, why }.
    this.pendingRestart = null;
    this.prompts = { reload: null, restart: null };
  }
  /** Whether `target` is still what this recovery looks after. */
  owns(target) {
    return (
      !this.closing && !!target && this.target === target && this.alive(target)
    );
  }
  /** Whether the target's renderer is gone (Electron's `isCrashed`). */
  dead(target) {
    try {
      return !!this.crashed(target);
    } catch {
      return false;
    }
  }
  attach(target) {
    if (this.target === target) return;
    this.endPage();
    this.target = target;
  }
  detach(target) {
    if (this.target !== target) return;
    this.endPage();
    this.target = null;
  }
  shutdown() {
    if (this.closing) return;
    this.closing = true;
    this.endPage();
  }
  /**
   * Ends the page's episode: the pending reload, the hang, any question and
   * an explicit recovery in progress.
   */
  endPage() {
    this.page++;
    this.timers.clearTimeout(this.reloadTimer);
    this.reloadTimer = null;
    this.pendingRestart = null;
    this.close("restart");
    this.endHang();
    if (this.op) this.endRecovery(this.op, "cancelled");
  }
  endHang() {
    this.hang++;
    this.timers.clearInterval(this.hangTimer);
    this.hangTimer = null;
    this.close("reload");
    this.hangWatch.responsive();
  }
  close(kind) {
    const prompt = this.prompts[kind];
    this.prompts[kind] = null;
    prompt?.controller.abort();
  }
  /** `render-process-gone`. Returns what was decided, for the log and tests. */
  gone(target, details = {}) {
    if (this.target !== target) return "ignored";
    const reason = String(details.reason || "");
    this.log("renderer-gone", { reason });
    const op = this.op;
    if (op && op.target === target) {
      // The exit an explicit recovery asked for, or a repeat report of it
      // before its reload: never a crash of its own.
      if (op.state === "terminating" || op.state === "terminated") {
        this.terminated(op);
        return "expected";
      }
      // The new renderer died while loading: an ordinary crash, below.
      this.endRecovery(op, "crashed");
    }
    // A restart question already on screen may still stand for this crash.
    const restart = this.prompts.restart;
    this.prompts.restart = null;
    this.endPage();
    // Quitting ends the page too; nothing is reloaded or asked then.
    const action = this.closing ? "closing" : this.crashGuard.decide(details);
    if (action === "give-up" && restart && !restart.controller.signal.aborted) {
      restart.page = this.page;
      this.prompts.restart = restart;
    } else restart?.controller.abort();
    if (action === "reload") {
      const page = this.page;
      const timer = this.timers.setTimeout(() => {
        if (this.reloadTimer !== timer) return;
        this.reloadTimer = null;
        if (this.page !== page || !this.owns(target)) return;
        this.reloadNow(target, "crash");
      }, this.reloadDelay);
      timer?.unref?.();
      this.reloadTimer = timer;
    } else if (action === "give-up" && !this.prompts.restart)
      this.offerRestart("crashes");
    return action;
  }
  /**
   * Loads the page again in a fresh renderer: at once after a crash (whose
   * renderer is already gone), through `recover` for a hung page.
   */
  reloadNow(target, why) {
    if (why === "hang") return this.recover(target);
    if (!this.owns(target)) return false;
    this.log("renderer-reload", { reason: why });
    this.endPage();
    this.effects.reload?.(target, why);
    return true;
  }
  /**
   * The viewer chose to reload a hung page: end its renderer, wait for that
   * exit to be reported, then reload, then wait for the page to load (see
   * the class comment). Returns false when refused (another target, quitting,
   * or a recovery already running).
   */
  recover(target) {
    if (!this.owns(target) || this.op) return false;
    this.log("renderer-reload", { reason: "hang" });
    this.endPage();
    const op = {
      id: ++this.ops,
      target,
      state: "terminating",
      tries: 0,
      timer: null,
      began: this.now(),
    };
    this.op = op;
    if (this.dead(target)) {
      this.terminated(op);
      return true;
    }
    try {
      this.effects.terminate?.(target);
    } catch {
      /* Judged below and by the deadline: a renderer may already be gone. */
    }
    // The exit may have been reported during `terminate` itself.
    if (this.op === op && op.state === "terminating")
      this.arm(op, this.terminateMs, () => {
        if (this.dead(op.target)) this.terminated(op);
        else this.failRecovery(op, "terminate");
      });
    return true;
  }
  /** The recovery's renderer is gone: its reload follows after the delay. */
  terminated(op) {
    if (this.op !== op || op.state !== "terminating") return;
    op.state = "terminated";
    this.arm(op, this.reloadDelay, () => this.reloadFor(op));
  }
  reloadFor(op) {
    if (this.op !== op) return;
    if (!this.owns(op.target)) {
      this.endRecovery(op, "cancelled");
      return;
    }
    op.state = "reloading";
    op.tries++;
    if (op.tries > 1) this.log("renderer-reload", { reason: "retry" });
    try {
      this.effects.reload?.(op.target, "hang");
    } catch {
      /* The deadline below judges it. */
    }
    if (this.op === op && op.state === "reloading")
      this.arm(op, this.loadMs, () => this.reloadFailed(op));
  }
  /** The reload did not finish in time, or failed to load. */
  reloadFailed(op) {
    if (this.op !== op || op.state !== "reloading") return;
    if (!this.owns(op.target)) {
      this.endRecovery(op, "cancelled");
      return;
    }
    if (op.tries < this.attempts) {
      op.state = "waiting-retry";
      this.arm(op, this.reloadDelay, () => this.reloadFor(op));
      return;
    }
    this.failRecovery(op, "reload");
  }
  /** `did-finish-load`: an explicit recovery's reload in a live renderer. */
  loaded(target) {
    if (this.target !== target || this.dead(target)) return false;
    const op = this.op;
    if (!op) {
      // The page loaded after all: a failed recovery's restart question no
      // longer stands.
      if (this.pendingRestart?.why === "failed") this.pendingRestart = null;
      if (this.prompts.restart?.why === "failed") this.close("restart");
      return false;
    }
    if (op.target !== target || op.state !== "reloading") return false;
    this.log("renderer-restored", { ms: this.now() - op.began });
    this.endRecovery(op);
    return true;
  }
  /** `did-fail-load` of the main frame (not an aborted navigation). */
  loadFailed(target) {
    const op = this.op;
    if (!op || op.target !== target || op.state !== "reloading") return false;
    this.reloadFailed(op);
    return true;
  }
  /** Every step of the operation holds one timer, replaced at each step. */
  arm(op, ms, fn) {
    this.timers.clearTimeout(op.timer);
    const timer = this.timers.setTimeout(() => {
      if (this.op !== op || op.timer !== timer) return;
      op.timer = null;
      fn();
    }, ms);
    timer?.unref?.();
    op.timer = timer;
  }
  endRecovery(op, outcome) {
    if (this.op !== op) return;
    this.timers.clearTimeout(op.timer);
    op.timer = null;
    this.op = null;
    op.state = outcome || "restored";
    if (outcome) this.log("renderer-recovery-cancelled", { reason: outcome });
  }
  /** A bounded end: the page did not come back; a restart is offered. */
  failRecovery(op, why) {
    if (this.op !== op) return;
    this.timers.clearTimeout(op.timer);
    op.timer = null;
    this.op = null;
    op.state = "failed";
    this.log("renderer-recovery-failed", { reason: why });
    this.offerRestart("failed");
  }
  unresponsive(target) {
    // A recovery in progress owns the page until it loads or ends.
    if (!this.owns(target) || this.op) return false;
    this.hangWatch.unresponsive();
    if (!this.hangTimer) {
      const hang = this.hang;
      this.hangTimer = this.timers.setInterval(() => {
        if (this.hang !== hang) return;
        this.step();
      }, this.stepMs);
      this.hangTimer?.unref?.();
    }
    return true;
  }
  /** Returns how long the page was hung, in ms (null for another target). */
  responsive(target) {
    if (this.target !== target) return null;
    const lasted = this.hangWatch.hung
      ? this.hangWatch.now() - this.hangWatch.since
      : 0;
    this.endHang();
    return lasted;
  }
  /** The hang timer's tick: asks once the hang has lasted, when allowed. */
  step() {
    if (
      this.closing ||
      this.op ||
      !this.hangWatch.hung ||
      !this.owns(this.target)
    ) {
      this.endHang();
      return null;
    }
    if (this.prompts.reload || !this.hangWatch.due()) return null;
    if (!this.canAsk()) return "deferred";
    this.hangWatch.asked = true;
    this.ask("reload", { hang: this.hang, target: this.target });
    return "ask";
  }
  /** Riwaq came to the front: a question that waited may be asked now. */
  foreground() {
    if (this.closing) return;
    const waiting = this.pendingRestart;
    if (waiting && waiting.page === this.page) this.offerRestart(waiting.why);
    if (this.hangTimer) this.step();
  }
  /** `why`: "crashes" (too many in a row) or "failed" (a recovery failed). */
  offerRestart(why = "crashes") {
    if (this.closing || this.prompts.restart) return;
    if (!this.canAsk()) {
      this.pendingRestart = { page: this.page, why };
      return;
    }
    this.pendingRestart = null;
    this.ask("restart", { page: this.page, target: this.target, why });
  }
  ask(kind, bound) {
    const controller = new AbortController();
    const prompt = { kind, controller, ...bound };
    this.prompts[kind] = prompt;
    const ask =
      kind === "reload" ? this.effects.askReload : this.effects.askRestart;
    Promise.resolve()
      .then(() => ask?.({ signal: controller.signal, why: bound.why }))
      .then(
        (yes) => this.answered(prompt, !!yes),
        () => this.answered(prompt, false),
      );
  }
  answered(prompt, yes) {
    // Only this question's own slot is cleared: a newer one keeps its own.
    if (this.prompts[prompt.kind] === prompt) this.prompts[prompt.kind] = null;
    if (!yes || prompt.controller.signal.aborted || this.closing) return;
    if (prompt.kind === "reload") {
      if (prompt.hang !== this.hang || !this.hangWatch.hung) return;
      this.recover(prompt.target);
      return;
    }
    if (prompt.page !== this.page || !this.owns(prompt.target)) return;
    this.closing = true;
    this.endPage();
    this.effects.relaunch?.();
  }
}

/** Samples in a row before MPV's window is reported hung (2 s apart). */
export const HANG_CONFIRM = 3;
/** A longer gap between samples (sleep, a throttled timer) starts over. */
export const HANG_MAX_GAP_MS = 5000;

/**
 * Whether MPV's window inside Riwaq's has stopped pumping messages
 * (IsHungAppWindow), as a diagnostic only (Codex's 0.58 review, P1).
 *
 * MPV's `--wid` window is a child of Riwaq's, so the two threads share an
 * input queue (CLAUDE.md, "Player controls freezing"). 0.58's first
 * candidate restarted the viewing on two hung samples and stopped it on a
 * second hang. That was dropped:
 * - the signal is about message pumping, not playback: MPV's window thread
 *   waiting on a message it sent to Riwaq's own busy window reads as hung;
 * - Windows also reports ghost windows, and a sample taken around a
 *   minimise, a sleep or a lock could join one taken long after;
 * - the cause #162 was traced to (the HUD returning over the window,
 *   confirmed on Windows by Codex) is fixed without it, and no hung MPV
 *   window has been observed;
 * - the restart started a paused viewing playing.
 *
 * So a hang is only reported: once per episode, after `confirm` samples in
 * a row from the same viewing and the same MPV process, each within
 * `maxGap` of the last, with no minimise, restore, sleep, wake, lock,
 * unlock, new viewing, new process or shutdown between them
 * (`interrupt`). Main logs it and tells the viewer that the recovery key
 * restarts the player from the same moment, as it was; nothing stops or
 * restarts by itself.
 */
export class MpvHangProbe {
  constructor({
    confirm = HANG_CONFIRM,
    maxGap = HANG_MAX_GAP_MS,
    now = () => performance.now(),
  } = {}) {
    this.confirm = confirm;
    this.maxGap = maxGap;
    this.now = now;
    this.owner = null;
    this.interrupt();
  }
  /** A new viewing or MPV process: earlier samples never count for it. */
  begin(owner) {
    this.owner = owner ? `${owner.session}:${owner.pid}` : null;
    this.interrupt();
  }
  /** Anything that breaks the chain of samples (and ends a reported hang). */
  interrupt() {
    this.seen = 0;
    this.last = null;
    this.reported = false;
  }
  /** Whether a hang of this viewing's own MPV is reported and not over. */
  confirmed(owner) {
    return (
      this.reported &&
      !!owner &&
      this.owner === `${owner.session}:${owner.pid}` &&
      this.now() - this.last <= this.maxGap
    );
  }
  /**
   * One sample. Returns "hung" once per episode, "recovered" when a
   * reported hang ends, otherwise null.
   */
  note({ owner, hung, minimized } = {}) {
    if (!owner || this.owner !== `${owner.session}:${owner.pid}`) return null;
    // While minimised nobody is clicking, and Windows may report windows it
    // hid; the chain starts over after the restore.
    if (minimized) {
      this.interrupt();
      return null;
    }
    const now = this.now();
    if (this.last !== null && now - this.last > this.maxGap) this.interrupt();
    this.last = now;
    if (!hung) {
      const was = this.reported;
      this.seen = 0;
      this.reported = false;
      return was ? "recovered" : null;
    }
    this.seen++;
    if (this.reported || this.seen < this.confirm) return null;
    this.reported = true;
    return "hung";
  }
}
