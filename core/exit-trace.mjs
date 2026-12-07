/**
 * Why Riwaq's process ended, as Riwaq itself saw it (0.58 round 5). Codex's
 * fifth review saw Riwaq exit with code 0 during a long background spell,
 * without the harness closing it: the window had been restored by real
 * input moments before and was then destroyed. A clean exit has a path
 * (the window closed, Windows ending the session, an update, a relaunch);
 * this record names the path that ran, and the next start reads it.
 *
 * Only what Riwaq observed is recorded, as fixed words and times: never a
 * title, address, path or key. Time since the last input is not a cause and
 * is not recorded. A record that never reached `will-quit` says only that:
 * an exit Riwaq did not see (a crash of the main process, a termination
 * from outside, power loss).
 *
 * Kept on disk only for native verification runs (RIWAQ_EXIT_TRACE=1,
 * electron/main.mjs): the privacy policy says window events stay in memory,
 * and persisting them for everyone is the owner's decision (docs/Riwaq-
 * v0.58.0-Claude-Remediation-Round5-Result-AR.md).
 */
export const EXIT_REASONS = Object.freeze([
  // Riwaq's own close button (windowControl "close").
  "close-button",
  // Win32 asked the main window to close: WM_SYSCOMMAND SC_CLOSE (the
  // title bar, Alt+F4, the taskbar's Close) or a bare WM_CLOSE (another
  // program, or a script), seen with the trace's message hook.
  "sys-close",
  "wm-close",
  // The main window's close event, whatever asked for it.
  "window-close",
  // Windows ending the session (log off, restart, shut down).
  "query-session-end",
  "session-end",
  "power-shutdown",
  // Riwaq's own decisions to leave.
  "update-install",
  "relaunch",
  "startup-failed",
  // The main page's renderer ended.
  "renderer-gone",
  // An exception nothing caught in the main process.
  "uncaught",
  "before-quit",
]);
export const EXIT_MARKS = Object.freeze([
  "minimize",
  "restore",
  "suspend",
  "resume",
  "lock",
  "unlock",
  // Round 6: what asked for a restore, so a restore nobody asked of the
  // harness can be told apart. WM_SYSCOMMAND SC_RESTORE reached the main
  // window (the taskbar, the title bar, Alt+Tab, or another program posting
  // it), seen with the trace's message hook; another launch of Riwaq asked
  // this one to show itself; Riwaq showed itself (after a sign-in or a
  // Spotify link in the browser). A `restore` with none of these came by
  // another path (ShowWindow from outside, for one). None names a sender.
  "sys-restore",
  "second-instance",
  "own-show",
]);
const REASON = new Set(EXIT_REASONS);
const MARK = new Set(EXIT_MARKS);
const MAX_REASONS = 16;
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const iso = (v) => (typeof v === "string" && ISO.test(v) ? v : null);
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9a-z.]{1,24})?$/i;

/** A stored record, checked field by field; anything else is dropped. */
export function cleanExitRecord(value) {
  if (!value || typeof value !== "object") return null;
  const started = iso(value.started);
  if (!started) return null;
  const reasons = Array.isArray(value.reasons)
    ? value.reasons
        .filter((r) => r && REASON.has(r.reason) && iso(r.at))
        .slice(-MAX_REASONS)
        .map((r) => ({ reason: r.reason, at: r.at }))
    : [];
  const marks = Object.create(null);
  if (value.marks && typeof value.marks === "object")
    for (const kind of EXIT_MARKS) {
      const m = value.marks[kind];
      const at = iso(m?.at);
      const count = Number(m?.count);
      if (at && Number.isInteger(count) && count > 0 && count < 1e6)
        marks[kind] = { at, count };
    }
  return {
    started,
    version:
      typeof value.version === "string" && VERSION.test(value.version)
        ? value.version
        : null,
    reasons,
    marks: { ...marks },
    ended: iso(value.ended),
  };
}

/**
 * The record of this run. `previous` is the last run's record as read at
 * start, with `seen` (whether that run reached will-quit). `save` is called
 * with the JSON text after every change (main writes it; tests collect it).
 */
export class ExitTrace {
  constructor({ version = "", now = () => Date.now(), save = () => {} } = {}) {
    this.now = now;
    this.save = save;
    this.previous = null;
    this.current = cleanExitRecord({
      started: this.stamp(),
      version,
      reasons: [],
      marks: {},
    });
  }
  stamp() {
    return new Date(this.now()).toISOString();
  }
  /** Reads the last run's text (or null) and writes this run's start. */
  begin(text) {
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }
    const last = cleanExitRecord(parsed);
    this.previous = last ? { ...last, seen: !!last.ended } : null;
    this.write();
    return this.previous;
  }
  note(reason) {
    if (!REASON.has(reason)) return false;
    const reasons = this.current.reasons;
    // The same path twice in a row is one entry (close events repeat).
    if (reasons.at(-1)?.reason === reason) return true;
    reasons.push({ reason, at: this.stamp() });
    if (reasons.length > MAX_REASONS) reasons.shift();
    this.write();
    return true;
  }
  mark(kind) {
    if (!MARK.has(kind)) return false;
    const m = this.current.marks[kind];
    this.current.marks[kind] = { at: this.stamp(), count: (m?.count || 0) + 1 };
    this.write();
    return true;
  }
  /** will-quit: the run ended through Electron's own quit. */
  end() {
    this.current.ended = this.stamp();
    this.write();
  }
  text() {
    return JSON.stringify(this.current);
  }
  write() {
    try {
      this.save(this.text());
    } catch {
      /* A diagnostic never stops Riwaq. */
    }
  }
  summary() {
    return {
      previous: this.previous,
      current: cleanExitRecord(this.current),
    };
  }
}
