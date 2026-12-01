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
/** A frame later than this after a restore is reported as a stall. */
export const RESTORE_STALL_MS = 5000;
/** How many lifecycle events the diagnostic keeps. */
export const LIFE_LIMIT = 40;

const KINDS = new Set([
  "minimize",
  "restore",
  "restore-stalled",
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
  "gpu-gone",
  "mpv-hung",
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
    if (kind === "restore" && entry.ms !== undefined) {
      this.restores.push(entry.ms);
      if (this.restores.length > 20) this.restores.shift();
    }
    return true;
  }
  list() {
    return this.items.map((e) => ({ ...e }));
  }
  /** What the diagnostic shows: counts and restore latencies. */
  summary() {
    const sorted = [...this.restores].sort((a, b) => a - b);
    const pick = (q) =>
      sorted.length
        ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
        : null;
    return {
      counts: { ...this.counts },
      restoreMs: {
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
  /** "ask" once when the hang has outlasted the grace, otherwise null. */
  step() {
    if (this.since === null || this.asked) return null;
    if (this.now() - this.since < this.askAfter) return null;
    this.asked = true;
    return "ask";
  }
}

/**
 * MPV's window inside Riwaq's is a child of another process, so the two
 * threads share one input queue: if MPV's window thread stops pumping
 * messages, no click reaches Riwaq either (CLAUDE.md, "Player controls
 * freezing"). Windows calls a window hung after five seconds without
 * pumping (IsHungAppWindow, which sends no message). Seen hung on
 * `confirm` checks in a row while Riwaq is not minimised, the viewing is
 * restarted from the same moment (the old MPV is killed, which frees the
 * queue); a second hang in the same viewing stops it.
 */
export class ChildHang {
  constructor({ confirm = 2 } = {}) {
    this.confirm = confirm;
    this.reset();
  }
  reset() {
    this.seen = 0;
    this.acted = 0;
  }
  /** Keeps the per-viewing count across the restart it asked for. */
  restarted() {
    this.seen = 0;
  }
  note({ hung, minimized } = {}) {
    if (!hung) {
      this.seen = 0;
      return null;
    }
    // While minimised nobody is clicking; the check resumes on restore.
    if (minimized) return null;
    this.seen++;
    if (this.seen < this.confirm) return null;
    this.seen = 0;
    this.acted++;
    return this.acted === 1 ? "restart" : "stop";
  }
}
