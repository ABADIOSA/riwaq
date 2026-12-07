// An independent foreground observer for the native fixtures (0.58 round 7
// review: in 12f the 20 ms samples saw the switch to the independent
// program while the in-process WinEvent hook reported nothing, so where the
// verdict started from was unproven).
//
// The hook runs in its own Node process (foreground-observer-child.mjs):
// a read-only, out-of-context EVENT_SYSTEM_FOREGROUND hook, an
// accessibility event hook, never an input hook (no keystroke, pointer
// position or text is read). That process does nothing but pump its own
// message queue, so a fixture that awaits Playwright, sends input or
// enumerates processes can no longer delay or lose its events. It writes
// one JSON line per event, a heartbeat every 100 ms with the foreground it
// reads itself, `ready` once Windows accepted the hook and its queue ran,
// and `end` after a last drain when asked to stop.
//
// This module holds the parent's side and the pure analysis, so the
// verdicts are tested on any system (tests/foreground-trace.test.mjs):
// whether the trace covers the interval a verdict needs (started before the
// request, still pumping without long gaps, ended after it), and how a
// restore's foreground changes are classified for scenario 3.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The observer's own entry point (Windows only: it loads user32). */
export const OBSERVER_CHILD = fileURLToPath(
  new URL("./foreground-observer-child.mjs", import.meta.url),
);
/** A heartbeat gap longer than this means the observer was not pumping. */
export const MAX_GAP_MS = 400;
/** How long the parent waits for `ready`. */
export const READY_MS = 5000;
/** At most this many lines are kept, so a runaway observer stays bounded. */
export const LINE_LIMIT = 20000;

// GetTickCount values, compared across the 32-bit rollover.
export const tickAfter = (tick, since) => (tick - since) >>> 0 < 0x80000000;
export const tickDelta = (later, earlier) => (later - earlier) >>> 0;

const HWND = /^\d{1,20}$/;
const CLASS = /^[\x20-\x7e]{0,64}$/;
const tickOk = (n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;

/**
 * One line from the observer, checked field by field; anything else is
 * null. Only handles, process IDs, window classes (never titles) and tick
 * counts are kept.
 */
export function parseObserverLine(line) {
  let v;
  try {
    v = JSON.parse(line);
  } catch {
    return null;
  }
  if (!v || typeof v !== "object" || !tickOk(v.tick)) return null;
  const hwnd = (h) => (typeof h === "string" && HWND.test(h) ? h : "0");
  const pid = (p) => (Number.isInteger(p) && p >= 0 ? p : 0);
  const cls = (c) => (typeof c === "string" && CLASS.test(c) ? c : "");
  switch (v.t) {
    case "ready":
    case "beat":
    case "end":
      return {
        t: v.t,
        tick: v.tick,
        seq: Number.isInteger(v.seq) ? v.seq : 0,
        fg: hwnd(v.fg),
        pid: pid(v.pid),
        ...(v.t === "end" && { events: pid(v.events) }),
      };
    case "fg":
      return {
        t: "fg",
        tick: v.tick,
        seq: Number.isInteger(v.seq) ? v.seq : 0,
        hwnd: hwnd(v.hwnd),
        pid: pid(v.pid),
        cls: cls(v.cls),
        root: v.root === true,
        recv: tickOk(v.recv) ? v.recv : v.tick,
      };
    case "error":
      return {
        t: "error",
        tick: v.tick,
        reason: /^[a-z-]{1,32}$/.test(v.reason) ? v.reason : "unknown",
      };
    default:
      return null;
  }
}

/**
 * Whether a trace can carry a verdict for the interval [fromTick, toTick]:
 * the hook was accepted before `fromTick`, the observer pumped throughout
 * (no heartbeat gap above `maxGapMs`, events numbered without a hole), and
 * it stopped only after `toTick`. `reason` names the first problem:
 * not-started, hook-refused, started-late, ended-early, heartbeat-gap,
 * sequence-gap, truncated, or null.
 */
export function observerVerdict(
  trace,
  { fromTick, toTick, maxGapMs = MAX_GAP_MS } = {},
) {
  const fail = (reason, extra = {}) => ({ complete: false, reason, ...extra });
  if (!trace) return fail("not-started");
  if (trace.errors?.length) return fail(trace.errors[0].reason || "error");
  if (!trace.ready) return fail("not-started");
  if (trace.truncated) return fail("truncated");
  if (tickOk(fromTick) && !tickAfter(fromTick, trace.ready.tick))
    return fail("started-late", {
      lateMs: tickDelta(trace.ready.tick, fromTick),
    });
  if (!trace.end) return fail("ended-early");
  if (tickOk(toTick) && !tickAfter(trace.end.tick, toTick))
    return fail("ended-early");
  // The heartbeat covers the whole interval the observer ran.
  const marks = [trace.ready, ...trace.beats, trace.end].map((b) => b.tick);
  let gap = 0;
  for (let i = 1; i < marks.length; i++)
    gap = Math.max(gap, tickDelta(marks[i], marks[i - 1]));
  if (gap > maxGapMs) return fail("heartbeat-gap", { gapMs: gap });
  // Events are numbered by the observer; a hole means a line was lost.
  const seqs = trace.events.map((e) => e.seq);
  for (let i = 1; i < seqs.length; i++)
    if (seqs[i] !== seqs[i - 1] + 1) return fail("sequence-gap");
  if (
    Number.isInteger(trace.end.events) &&
    trace.end.events !== trace.events.length
  )
    return fail("sequence-gap");
  return { complete: true, reason: null, gapMs: gap };
}

/**
 * Starts the observer and waits for `ready`. Answers `{ ok: false, reason }`
 * when it cannot start (not Windows, the hook refused, no answer in time);
 * otherwise `{ ok: true, readyTick, stop }`, where `stop()` asks it to drain
 * and end, and answers the trace: `{ ready, end, events, beats, errors,
 * truncated, exitCode }`. Nothing here reads a title, a key or a pointer.
 */
export async function startForegroundObserver({
  readyMs = READY_MS,
  stopMs = 3000,
  platform = process.platform,
  spawnChild,
} = {}) {
  if (!spawnChild) {
    if (platform !== "win32") return { ok: false, reason: "not-windows" };
    spawnChild = (args) =>
      spawn(process.execPath, [OBSERVER_CHILD, ...args], {
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
  }
  const dir = mkdtempSync(join(tmpdir(), "riwaq-foreground-observer-"));
  const stopFile = join(dir, "stop");
  const trace = {
    ready: null,
    end: null,
    events: [],
    beats: [],
    errors: [],
    truncated: false,
    exitCode: null,
  };
  let lines = 0;
  let buffered = "";
  let child;
  try {
    child = spawnChild([stopFile]);
  } catch {
    rmSync(dir, { recursive: true, force: true });
    return { ok: false, reason: "spawn-failed" };
  }
  const exited = new Promise((done) => {
    child.on("exit", (code) => {
      trace.exitCode = code;
      done(code);
    });
    child.on("error", () => done(null));
  });
  let onReady;
  const readyOrError = new Promise((done) => (onReady = done));
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffered += chunk;
    let nl;
    while ((nl = buffered.indexOf("\n")) >= 0) {
      const line = buffered.slice(0, nl);
      buffered = buffered.slice(nl + 1);
      if (++lines > LINE_LIMIT) {
        trace.truncated = true;
        continue;
      }
      const v = parseObserverLine(line);
      if (!v) continue;
      if (v.t === "ready") {
        trace.ready = v;
        onReady("ready");
      } else if (v.t === "beat") trace.beats.push(v);
      else if (v.t === "fg") trace.events.push(v);
      else if (v.t === "end") trace.end = v;
      else if (v.t === "error") {
        trace.errors.push(v);
        onReady(v.reason);
      }
    }
  });
  child.stderr.resume();
  const timer = setTimeout(() => onReady("no-answer"), readyMs);
  const first = await Promise.race([readyOrError, exited.then(() => "exited")]);
  clearTimeout(timer);
  const cleanup = async () => {
    try {
      writeFileSync(stopFile, "");
    } catch {}
    const late = setTimeout(() => child.kill(), stopMs);
    await exited;
    clearTimeout(late);
    rmSync(dir, { recursive: true, force: true });
  };
  if (first !== "ready") {
    await cleanup();
    return { ok: false, reason: first, trace };
  }
  let stopped = null;
  return {
    ok: true,
    readyTick: trace.ready.tick,
    /** Events and beats so far (a live view, not a copy). */
    trace,
    stop() {
      stopped ??= cleanup().then(() => trace);
      return stopped;
    },
  };
}

/**
 * The foreground over time from both sources, oldest first: the observer's
 * events and its own heartbeat reads, and the fixture's samples (each
 * `{ tick, hwnd }`), named by `role(hwnd)`. Consecutive repeats are folded.
 */
export function foregroundTimeline(
  { events = [], beats = [], samples = [] },
  role,
) {
  const all = [
    ...events.map((e) => ({
      tick: e.recv ?? e.tick,
      at: e.tick,
      hwnd: e.hwnd,
      source: "event",
    })),
    ...beats.map((b) => ({
      tick: b.tick,
      at: b.tick,
      hwnd: b.fg,
      source: "beat",
    })),
    ...samples.map((s) => ({
      tick: s.tick,
      at: s.tick,
      hwnd: s.hwnd,
      source: "sample",
    })),
  ].sort((a, b) => (tickAfter(a.at, b.at) ? (a.at === b.at ? 0 : 1) : -1));
  const out = [];
  for (const x of all) {
    const who = role(x.hwnd);
    if (out.length && out.at(-1).who === who && out.at(-1).hwnd === x.hwnd)
      continue;
    out.push({ at: x.at, hwnd: x.hwnd, who, source: x.source });
  }
  return out;
}

/**
 * Scenario 3 (an inactive restore of Riwaq's main window while another
 * program is in front): which of Riwaq's windows took the foreground, in
 * what order, and whether Riwaq's own log shows the focus being passed.
 *
 * - `timeline`: foregroundTimeline after the restore request, roles
 *   main, hud, independent, other, none.
 * - `transitions`: the diagnostic's transition entries since the minimise
 *   (`focus` with `front` and `origin`, `window` with `result`).
 *
 * Answers `{ origin, firstRiwaq, focus }`:
 * - "stayed-inactive": no window of Riwaq's held the foreground.
 * - "main-then-hud": the main window came to the front first (Windows' own
 *   activation: nothing in Riwaq activates its main window on a restore)
 *   and Riwaq's placement then passed the keyboard to the HUD, as its rule
 *   allows once the main window holds the foreground.
 * - "main-only": the main window came to the front and kept it.
 * - "hud-direct": the HUD came to the front with no main window before it
 *   and no focus transfer by Riwaq: an activation by Windows or Electron.
 * - "hud-by-riwaq-unseen-main": Riwaq's log shows a focus transfer read
 *   from "main" that the trace did not see (shorter than the samples).
 * - "mpv-direct": the viewing's own MPV window (separate layout) came to
 *   the front first.
 */
export function classifyRestore({ timeline = [], transitions = [] }) {
  const riwaq = timeline.filter(
    (x) => x.who === "main" || x.who === "hud" || x.who === "mpv",
  );
  const firstRiwaq = riwaq[0]?.who ?? null;
  const focus = transitions.filter(
    (t) => t.kind === "focus" && t.result === "taken",
  );
  const fromMain = focus.some((t) => t.front === "main");
  let origin;
  if (!firstRiwaq) origin = "stayed-inactive";
  else if (firstRiwaq === "mpv") origin = "mpv-direct";
  else if (firstRiwaq === "main")
    origin = riwaq.some((x) => x.who === "hud") ? "main-then-hud" : "main-only";
  else if (fromMain) origin = "hud-by-riwaq-unseen-main";
  else origin = "hud-direct";
  return {
    origin,
    firstRiwaq,
    focus: focus.map((t) => ({
      front: t.front ?? null,
      origin: t.origin ?? null,
      at: t.at ?? null,
    })),
  };
}
