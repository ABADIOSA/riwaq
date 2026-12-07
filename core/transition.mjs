/**
 * A viewing's window transitions, coordinated (0.58 round 5, docs/Riwaq-
 * v0.58.0-Claude-Remediation-Round5-Result-AR.md). Pure logic: main
 * (electron/main.mjs) supplies the windows through small callbacks, so the
 * order of every step can be tested without Electron or Windows.
 *
 * What round 5 found in Codex's native runs and what this module holds:
 *
 * - A placement (core/window-life.mjs hudPolicy) was decided from one read
 *   of the foreground, then carried out after `player.setOverlay`, which can
 *   publish the viewing's state and place the HUD again from inside the
 *   first placement. The outer placement then finished with its older plan.
 *   `runPlacement` numbers placements; one that was overtaken stops.
 * - The focus transfer and the handoff to the main window acted on that
 *   earlier read. They now read the foreground again right before acting,
 *   and the result of the focus transfer is recorded (taken or refused):
 *   Electron's request is not proof that Windows moved the foreground.
 * - MPV's own window took the foreground from another program when a
 *   viewing was replaced behind it (`mpvMayActivate`).
 * - A dialog of Riwaq's own that holds the foreground lay under MPV's
 *   on-top window and the HUD (`dialogPlan`).
 *
 * `TransitionLog` keeps the steps for the diagnostic: words, flags and
 * small numbers only (no titles, handles, addresses or paths).
 */
import { focusFrom } from "./window-life.mjs";

/** How many transition steps the diagnostic keeps. */
export const TRANSITION_LIMIT = 80;

const KINDS = new Set([
  // A start of MPV: its layout, who asked (viewer or internal), who was in
  // front as it was asked for, and whether MPV may activate its own window
  // (false for every separate start on Windows since round 6: it starts
  // minimised and Riwaq presents it).
  "start",
  // MPV's own window presented by Riwaq (round 6): restored or shown
  // without activation, then activated only if Riwaq still held the
  // foreground (`activate`). Results: shown, activated, refused (Windows
  // kept another window in front), unconfirmed (no successful idle
  // answer), missing (not found in time), gone (superseded).
  "mpv-shown",
  "hud-created",
  "hud-closed",
  // A placement whose decision differs from the previous one.
  "placement",
  // A placement overtaken by one made inside it (setOverlay re-entry).
  "superseded",
  // The focus transfer: taken, refused (Windows kept another window in
  // front), or front-changed (not attempted: the front moved meanwhile).
  "focus",
  // Withdrawing a HUD that held the foreground: done, or front-changed.
  "handoff",
  // F8 in MPV's own window: the controls are made again, inside Riwaq.
  "recover",
  "dialog-lift",
  "dialog-lower",
  "stop",
  // Riwaq's main window minimised, restored, activated (focus) or
  // deactivated (blur), with who Win32 says is in front at that moment
  // (round 7 review, scenario 3).
  "window",
]);
const WORDS = ["mode", "origin", "front", "reason", "result"];
const NUMBERS = ["hud", "view", "ms", "count"];
const WORD = /^[a-z][a-z-]{0,23}$/;

/**
 * A ring of recent transition steps, newest last, with a count per kind.
 * A placement or focus step identical to the previous one of its kind is
 * counted, not stored again (placements run several times a second).
 */
export class TransitionLog {
  constructor({ limit = TRANSITION_LIMIT, now = () => Date.now() } = {}) {
    this.limit = limit;
    this.now = now;
    this.items = [];
    this.counts = Object.create(null);
    this.last = Object.create(null);
  }
  add(kind, data = {}) {
    if (!KINDS.has(kind)) return false;
    const entry = { at: new Date(this.now()).toISOString(), kind };
    for (const key of WORDS)
      if (typeof data[key] === "string" && WORD.test(data[key]))
        entry[key] = data[key];
    for (const key of NUMBERS) {
      const n = Number(data[key]);
      if (Number.isFinite(n) && n >= 0 && n < 1e9) entry[key] = Math.round(n);
    }
    for (const key of ["activate", "show", "focus", "handoff"])
      if (typeof data[key] === "boolean") entry[key] = data[key];
    this.counts[kind] = (this.counts[kind] || 0) + 1;
    if (kind === "placement" || kind === "focus") {
      const { at, ...shape } = entry;
      const key = JSON.stringify(shape);
      if (this.last[kind] === key) return true;
      this.last[kind] = key;
    }
    this.items.push(entry);
    if (this.items.length > this.limit) this.items.shift();
    return true;
  }
  list() {
    return this.items.map((e) => ({ ...e }));
  }
  summary() {
    return { counts: { ...this.counts }, recent: this.list().slice(-30) };
  }
}

/**
 * Numbers the placements. A placement asks `begin()` for its number and,
 * after any step that can place the HUD again from inside it, whether it is
 * still the newest (`current`).
 */
export class PlacementGate {
  constructor() {
    this.seq = 0;
  }
  begin() {
    this.seq += 1;
    return this.seq;
  }
  current(token) {
    return token === this.seq;
  }
}

/**
 * One placement of the HUD, in order (main's placeHud):
 *
 * 1. `decide()` reads the windows and returns `{ plan, overlay }`
 *    (plan from hudPolicy, `separate` from the viewing).
 * 2. `overlay(on)`: the theater layout follows the HUD's readiness. This may
 *    publish the viewing's state and run another placement inside this one;
 *    if it did, that newer placement already acted and this one stops.
 * 3. A withdrawal: the handoff to the main window happens only if the HUD
 *    still holds the foreground now (`front()` read again).
 * 4. A shown HUD: `apply(plan)` (bounds, order), then, if the plan asks for
 *    the focus, the foreground is read again: the focus moves only if the
 *    rule still allows it (core/window-life.mjs focusFrom), and the
 *    foreground is read once more to record whether Windows moved it.
 * 5. `cover(plan)`: MPV's own controller steps aside only for a HUD that
 *    covers it.
 *
 * Returns what happened, for the transition log and the tests.
 */
export function runPlacement(gate, env) {
  const token = gate.begin();
  const { plan, overlay, separate } = env.decide();
  env.overlay(overlay);
  if (!gate.current(token)) return { plan, superseded: true };
  if (!plan.show) {
    let handoff = null;
    let handoffFront = null;
    if (plan.handoff) {
      handoffFront = env.front();
      handoff = handoffFront === "hud" ? "done" : "front-changed";
      env.withdraw(plan, handoff === "done");
    } else env.withdraw(plan, false);
    return { plan, handoff, handoffFront };
  }
  if (env.apply(plan) === false) return { plan, failed: true };
  let focus = null;
  // The read the transfer acted on, for the transition log.
  let focusFront = null;
  if (plan.focus) {
    focusFront = env.front();
    if (focusFrom({ separate: !!separate, front: focusFront })) {
      env.focus();
      focus = env.front() === "hud" ? "taken" : "refused";
    } else focus = "front-changed";
  }
  env.cover(plan);
  return { plan, focus, focusFront };
}

/**
 * Whether Riwaq may bring its own MPV window to the foreground once that
 * window is shown: only when Riwaq (its main window, the HUD or the
 * viewing's MPV) held the foreground as the start was asked for, and still
 * does at the moment of presentation (`now`, read right before the call),
 * so the foreground passes from Riwaq to Riwaq's own player. Another
 * program, one of Riwaq's dialogs, no foreground window ("none"), or a
 * front that could not be read ("unknown", null, or no second read at
 * all) at either read: MPV's window is shown without activation.
 *
 * Round 7 review (Codex's V8): an activation Windows first answered
 * "refused" still moved the foreground to MPV a moment later. Windows'
 * foreground lock is therefore no boundary, and an activation is asked
 * only when Riwaq's ownership of the foreground is read, never when it
 * cannot be established. "None" used to keep the first answer, for an old
 * MPV that exits holding the foreground; it is also what Win32 reports
 * while the viewer switches to another program, and none of the 63
 * presentations recorded in round 7's native evidence had nothing in
 * front ("other", "riwaq", "hud" or "main"). With nothing in front MPV's window
 * is shown, on top and without activation; the viewer's first click on it
 * or the controls activates it.
 *
 * Round 6 (Codex's native runs): the decision used to be made before the
 * spawn and handed to MPV, whose own first show then activated whatever
 * the foreground had become meanwhile. MPV 0.41.0 shows its window with
 * ShowWindow(SW_SHOW) whenever it is not visible (w32_common.c
 * update_window_state, at every configuration), which activates it, and
 * has no option against that on Windows (`--focus-on` is macOS-only). So
 * MPV's own window now never activates itself (`--window-minimized`, see
 * `presentAction`), and this rule is asked at presentation, not at spawn.
 *
 * Who asked (the viewer or Riwaq itself: autoplay, a failover, a reconnect)
 * is not part of the rule: a viewer's play is asked from Riwaq's own
 * window, so it is in front then; an internal restart behind another
 * program is not.
 */
export function mpvMayActivate(atRequest, now) {
  const riwaq = (front) =>
    front === "main" || front === "hud" || front === "mpv";
  return riwaq(atRequest) && riwaq(now);
}

/**
 * One step of presenting a separate viewing's MPV window (0.58 round 6).
 *
 * MPV 0.41.0 (w32_common.c) creates its own window hidden, and at each
 * configuration (`update_window_state`) shows it if it is not visible:
 * with SW_SHOW, which activates it, unless `--window-minimized` is on, when
 * the show is SW_SHOWMINNOACTIVE, which never activates. Every separate
 * start on Windows therefore asks MPV for a minimised window, and Riwaq
 * restores it without activation (SW_SHOWNOACTIVATE). Once it is visible,
 * MPV finds it so and never shows it again (`is_visible`). Hiding the
 * window, round 5's approach, cannot hold: MPV shows a hidden window again
 * at its next configuration, with SW_SHOW.
 *
 * `window` is MPV's window as Win32 reports it (`{ visible, minimized }`),
 * or null when it is not found yet. `idle` is whether MPV answered its
 * idle-active request successfully: the core thread runs the idle
 * window's configuration synchronously (player/video.c
 * handle_force_window, vo_reconfig through mp_dispatch_run) before it
 * reads any IPC request, so after that answer MPV's own first show has
 * happened.
 *
 * Answers: "wait" (nothing to do yet), "restore" (minimised: MPV's own
 * first show has happened, since only a show minimises), "show" (hidden
 * after MPV's first show, which only a STARTUPINFO override that turned it
 * into SW_HIDE could cause: shown with SW_SHOWNA, which Codex's A2 run saw
 * leave the foreground alone), or "shown" (visible and not minimised).
 * A hidden window before the idle answer is never touched: Riwaq's show
 * could otherwise be the first ShowWindow of MPV's process.
 */
export function presentAction({ window = null, idle = false } = {}) {
  if (!window) return "wait";
  if (window.minimized) return "restore";
  if (!window.visible) return idle ? "show" : "wait";
  return "shown";
}

/**
 * A dialog of Riwaq's own (the page-recovery question, a file chooser, a
 * confirmation) that holds the foreground during a viewing in MPV's own
 * on-top window lies beneath that window, which stays on top (`--ontop`,
 * the owner's choice). It is lifted into the topmost band, without
 * activation, exactly while it holds the foreground and MPV's window
 * covers the screen; then it goes back to the normal band. 0.58 round 6
 * (Codex's code review of round 5's rule):
 *
 * - Identity is verified, not inferred from the process: the window in
 *   front must be a system dialog (`dialog`: Win32 class "#32770", the
 *   class of message boxes, task dialogs and file choosers) of Riwaq's
 *   process (front "riwaq"), owned by Riwaq's main window or by no window
 *   (the page-recovery question has no parent). Any other window of the
 *   process is never moved. A window the HUD owns (the subtitle save
 *   dialog) is already above the HUD and is never touched; one that is
 *   topmost by itself is left as it is (never tracked, never lowered).
 * - Each window Riwaq lifted is tracked by its own handle (`lifted`:
 *   `[{ handle, exists, topmost }]`, read from Win32 at this follow), so a
 *   second dialog (A then B) never makes Riwaq forget the first.
 * - A window is forgotten only once Windows shows it lowered (no longer
 *   topmost) or gone; a lowering posted with SWP_ASYNCWINDOWPOS is a
 *   request, not proof, so it is asked again at each follow until then.
 *
 * Answer: `{ hold, lift, lower, forget }`: the window that should be in
 * the topmost band now (asked again at each follow: MPV puts its window
 * back on top of the band whenever it configures it, w32_common.c
 * update_window_state), whether it is newly lifted (to track), the tracked
 * windows to lower now, and the tracked windows to forget with why
 * (`lowered` or `gone`).
 */
export function dialogPlan({
  covered = false,
  front = "none",
  foreground = null,
  dialog = false,
  owner = null,
  topmost = false,
  main = null,
  hud = null,
  lifted = [],
  closing = false,
} = {}) {
  const ownedByHud = !!hud && owner === hud;
  const ownedHere = owner == null || (!!main && owner === main);
  const wanted =
    !closing &&
    covered &&
    front === "riwaq" &&
    dialog === true &&
    !!foreground &&
    !ownedByHud &&
    ownedHere
      ? foreground
      : null;
  const known = !!wanted && lifted.some((w) => w.handle === wanted);
  const hold = wanted && (known || !topmost) ? wanted : null;
  const lower = [];
  const forget = [];
  for (const w of lifted) {
    if (w.handle === hold) continue;
    if (!w.exists) forget.push({ handle: w.handle, reason: "gone" });
    else if (!w.topmost) forget.push({ handle: w.handle, reason: "lowered" });
    else lower.push(w.handle);
  }
  return { hold, lift: hold && !known ? hold : null, lower, forget };
}

/** Clamped counter for input reports: a non-negative integer, or 0. */
const count = (n) =>
  Number.isFinite(Number(n)) && Number(n) >= 0
    ? Math.min(1e9, Math.floor(Number(n)))
    : 0;
const age = (n) =>
  Number.isFinite(Number(n)) && Number(n) >= 0
    ? Math.min(864e5, Math.round(Number(n)))
    : null;

/**
 * What the HUD page reports of its own input with its heartbeat (src/lib/
 * input-probe.js): counts of pointer presses, releases, clicks and keys the
 * page received, how long ago the last press was, whether its document is
 * visible and focused, whether its last frame callback ran, and the
 * report's own number on that page (`seq`, round 6). Counts and flags
 * only: no positions, targets or keys.
 */
export function cleanInputReport(report) {
  if (!report || typeof report !== "object") return null;
  return {
    down: count(report.down),
    up: count(report.up),
    click: count(report.click),
    key: count(report.key),
    // The report's number on its page (round 6): freshness, not input.
    seq: count(report.seq),
    lastDownMs: age(report.lastDownMs),
    visible: report.visible === true,
    focused: report.focused === true,
    frame: report.frame === true,
  };
}

/**
 * Win32 messages main may count on the HUD's own window when input tracing
 * is on (RIWAQ_INPUT_TRACE=1, a diagnostic for native runs; off by default,
 * because Electron runs the hook's script inside the window procedure).
 */
export const TRACED_MESSAGES = Object.freeze({
  activate: 0x0006,
  mouseActivate: 0x0021,
  buttonDown: 0x0201,
  buttonUp: 0x0202,
  parentNotify: 0x0210,
  pointerDown: 0x0246,
  pointerUp: 0x0247,
});

/**
 * Counts of those messages on one HUD window. `parentNotify` counts only a
 * child window's left press (WM_PARENTNOTIFY with WM_LBUTTONDOWN), which is
 * how a press that Chromium's child window received shows on the HUD's own
 * window. `activate` counts activations (WA_ACTIVE, WA_CLICKACTIVE) and
 * keeps the last kind.
 */
export class NativeInputCounts {
  constructor({ now = () => Date.now() } = {}) {
    this.now = now;
    this.reset();
  }
  reset() {
    this.counts = Object.create(null);
    this.lastAt = Object.create(null);
    this.lastActivate = null;
  }
  note(message, low = 0) {
    const name = Object.keys(TRACED_MESSAGES).find(
      (key) => TRACED_MESSAGES[key] === message,
    );
    if (!name) return false;
    if (name === "parentNotify" && (low & 0xffff) !== 0x0201) return false;
    if (name === "activate") {
      const kind = low & 0xffff;
      if (kind === 0) {
        this.lastActivate = "inactive";
        return true;
      }
      this.lastActivate = kind === 2 ? "click" : "active";
    }
    this.counts[name] = (this.counts[name] || 0) + 1;
    this.lastAt[name] = this.now();
    return true;
  }
  snapshot() {
    const now = this.now();
    const ago = Object.create(null);
    for (const [key, at] of Object.entries(this.lastAt)) ago[key] = now - at;
    return {
      counts: { ...this.counts },
      ago: { ...ago },
      lastActivate: this.lastActivate,
    };
  }
}
