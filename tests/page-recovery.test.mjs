import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CrashGuard,
  HangWatch,
  LifeLog,
  PageRecovery,
  RECOVER_ATTEMPTS,
  RECOVER_LOAD_MS,
  RELOAD_DELAY_MS,
  TERMINATE_MS,
  mayAskNow,
} from "../core/window-life.mjs";
import { wirePageRecovery } from "../electron/page-recovery.mjs";

// Codex's 0.58 review, P1: the main page's recovery after a crash or a long
// hang must never run during shutdown, outlive its window or contents, or
// let an older question act on a newer episode. These tests drive the real
// wiring (electron/page-recovery.mjs) with a fake clock, fake windows and a
// fake dialog that honours AbortSignal as Electron's does.

/** A deterministic clock: timers run only when `advance` passes them. */
function clock() {
  let now = 0;
  let next = 1;
  const timers = new Map();
  const add = (fn, ms, every) => {
    const id = { id: next++, unref() {} };
    timers.set(id, { at: now + ms, fn, every });
    return id;
  };
  return {
    now: () => now,
    timers: {
      setTimeout: (fn, ms) => add(fn, ms, 0),
      clearTimeout: (id) => timers.delete(id),
      setInterval: (fn, ms) => add(fn, ms, ms),
      clearInterval: (id) => timers.delete(id),
    },
    get pending() {
      return timers.size;
    },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        let due = null;
        for (const [id, t] of timers)
          if (t.at <= end && (!due || t.at < timers.get(due).at)) due = id;
        if (!due) break;
        const t = timers.get(due);
        now = t.at;
        if (t.every) t.at += t.every;
        else timers.delete(due);
        t.fn();
        // Let answered questions settle between ticks.
        await flush();
      }
      now = end;
      await flush();
    },
  };
}
const flush = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

/** Records every method called on an object (a window or its contents). */
function recorded(target, calls, name) {
  return new Proxy(target, {
    get(obj, key) {
      const value = obj[key];
      if (typeof value !== "function" || typeof key === "symbol") return value;
      return (...args) => {
        if (!["on", "emit", "once", "removeListener"].includes(key))
          calls.push(`${name}.${key}`);
        return value.apply(obj, args);
      };
    },
  });
}

/**
 * A page's contents. `forcefullyCrashRenderer` marks the renderer dead but
 * reports nothing by itself (Electron reports the exit later, as
 * `render-process-gone`); a test emits that report when it wants it.
 * `reload` starts a new renderer.
 */
function fakeContents() {
  const contents = new EventEmitter();
  contents.destroyed = false;
  contents.reloads = 0;
  contents.crashes = 0;
  contents.crashed = false;
  contents.isDestroyed = () => contents.destroyed;
  contents.isCrashed = () => contents.crashed;
  contents.reload = () => {
    contents.reloads++;
    contents.crashed = false;
  };
  contents.forcefullyCrashRenderer = () => {
    contents.crashes++;
    contents.crashed = true;
  };
  return contents;
}

function fakeWindow() {
  const win = new EventEmitter();
  win.destroyed = false;
  win.visible = true;
  win.minimized = false;
  win.webContents = fakeContents();
  win.isDestroyed = () => win.destroyed;
  win.isVisible = () => win.visible;
  win.isMinimized = () => win.minimized;
  win.destroy = () => {
    win.destroyed = true;
    win.webContents.destroyed = true;
  };
  return win;
}

/** Electron's showMessageBox: an aborted signal answers with `cancelId`. */
function fakeDialog() {
  const shown = [];
  return {
    shown,
    showMessageBox(options) {
      let answer;
      const promise = new Promise((resolve) => (answer = resolve));
      const entry = {
        options,
        answer: (response) => answer({ response, checkboxChecked: false }),
        open: true,
      };
      promise.then(() => (entry.open = false));
      options.signal?.addEventListener("abort", () =>
        entry.answer(options.cancelId),
      );
      shown.push(entry);
      return promise;
    },
  };
}

function setup({ foreground = () => true } = {}) {
  const time = clock();
  const win = fakeWindow();
  const contents = win.webContents;
  const dialog = fakeDialog();
  const log = [];
  let relaunches = 0;
  const recovery = wirePageRecovery({
    window: win,
    dialog,
    foreground,
    log: (kind, data) => log.push({ kind, ...data }),
    relaunch: () => relaunches++,
    timers: time.timers,
  });
  // The guard and the watch read the same clock as the timers.
  recovery.crashGuard.now = time.now;
  recovery.hangWatch.now = time.now;
  recovery.now = time.now;
  return {
    time,
    win,
    contents,
    dialog,
    log,
    recovery,
    get relaunches() {
      return relaunches;
    },
    crash: (reason = "crashed") => {
      contents.crashed = true;
      contents.emit("render-process-gone", {}, { reason, exitCode: 1 });
    },
    /** The exit report of a renderer already marked dead. */
    exit: (reason = "killed") =>
      contents.emit("render-process-gone", {}, { reason, exitCode: 1 }),
    finish: () => contents.emit("did-finish-load"),
    /** A hang asked about; returns the open question. */
    async hangAsked() {
      contents.emit("unresponsive");
      await time.advance(16000);
      return dialog.shown.at(-1);
    },
  };
}

test("a crash reloads the page after its delay, and only once", async () => {
  const s = setup();
  s.crash();
  await s.time.advance(RELOAD_DELAY_MS - 1);
  assert.equal(s.contents.reloads, 0);
  await s.time.advance(1);
  assert.equal(s.contents.reloads, 1);
  await s.time.advance(10000);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.contents.crashes, 0, "a crashed page is not killed again");
  assert.deepEqual(
    s.log.map((e) => e.kind),
    ["renderer-gone", "renderer-reload"],
  );
});

test("a clean exit is left alone", async () => {
  const s = setup();
  s.crash("clean-exit");
  await s.time.advance(5000);
  assert.equal(s.contents.reloads, 0);
});

test("a crash followed by quitting before the delay never reloads, however long quitting takes", async () => {
  const s = setup();
  s.crash();
  await s.time.advance(100);
  // before-quit: the player, downloads and the account settle for seconds.
  s.recovery.shutdown();
  await s.time.advance(30000);
  assert.equal(s.contents.reloads, 0);
  assert.equal(s.time.pending, 0, "no timer is left behind");
  // A crash while quitting (the renderer exiting with the app) is ignored.
  s.crash("killed");
  await s.time.advance(30000);
  assert.equal(s.contents.reloads, 0);
  assert.equal(s.dialog.shown.length, 0);
});

test("closing the main window counts as quitting", async () => {
  const s = setup();
  s.crash();
  s.win.emit("close");
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 0);
  s.win.destroy();
  s.win.emit("closed");
  s.contents.emit("unresponsive");
  await s.time.advance(60000);
  assert.equal(s.dialog.shown.length, 0);
});

test("a hang during shutdown starts no timer and asks nothing", async () => {
  const s = setup();
  s.recovery.shutdown();
  s.contents.emit("unresponsive");
  await s.time.advance(120000);
  assert.equal(s.time.pending, 0);
  assert.equal(s.dialog.shown.length, 0);
  assert.equal(s.contents.reloads, 0);
});

test("a long hang asks once, and the answer ends the renderer, waits for its exit, then reloads", async () => {
  const s = setup();
  s.contents.emit("unresponsive");
  await s.time.advance(14000);
  assert.equal(s.dialog.shown.length, 0, "short hangs are waited for");
  await s.time.advance(2000);
  assert.equal(s.dialog.shown.length, 1);
  const ask = s.dialog.shown[0];
  assert.equal(ask.options.signal instanceof AbortSignal, true);
  assert.equal(ask.options.cancelId, 0, "closing it means wait");
  await s.time.advance(30000);
  assert.equal(s.dialog.shown.length, 1, "asked once per hang");
  ask.answer(1);
  await flush();
  assert.equal(s.contents.crashes, 1, "the hung renderer is ended first");
  // Codex's second 0.58 review, P1: a reload sent in the same breath was
  // lost on Windows. Nothing is reloaded before the exit is reported.
  assert.equal(s.contents.reloads, 0, "no reload before the exit");
  await s.time.advance(TERMINATE_MS - 1);
  assert.equal(s.contents.reloads, 0);
  s.exit("killed");
  assert.equal(s.contents.reloads, 0, "not inside the exit report");
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  // Its own forced end is not a crash: nothing counted, nothing more.
  await s.time.advance(60000);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.recovery.crashGuard.times.length, 0);
  assert.equal(s.recovery.op, null);
  assert.equal(s.time.pending, 0, "no timer is left behind");
  assert.deepEqual(
    s.log.map((e) => e.kind),
    ["unresponsive", "renderer-reload", "renderer-gone", "renderer-restored"],
  );
});

test("shutting down closes an open question, and its late answer does nothing", async () => {
  const s = setup();
  s.contents.emit("unresponsive");
  await s.time.advance(16000);
  const ask = s.dialog.shown[0];
  s.recovery.shutdown();
  await flush();
  assert.equal(ask.options.signal.aborted, true);
  assert.equal(ask.open, false, "the question was closed");
  ask.answer(1);
  await flush();
  assert.equal(s.contents.reloads, 0);
  assert.equal(s.contents.crashes, 0);
});

test("an older question answered late cannot clear or act for a newer hang", async () => {
  const s = setup();
  // Hang A asks; the page answers again before the viewer does.
  s.contents.emit("unresponsive");
  await s.time.advance(16000);
  const a = s.dialog.shown[0];
  // Electron resolves an aborted box asynchronously: hold A's answer back.
  const realAnswer = a.answer;
  a.answer = () => {};
  s.contents.emit("responsive");
  assert.deepEqual(s.log.at(-1), { kind: "responsive", ms: 16000 });
  // Hang B, asked about in turn.
  s.contents.emit("unresponsive");
  await s.time.advance(16000);
  assert.equal(s.dialog.shown.length, 2);
  const b = s.dialog.shown[1];
  assert.equal(s.recovery.prompts.reload?.controller.signal, b.options.signal);
  // A's late answer, even "reload", touches nothing of B's.
  realAnswer(1);
  await flush();
  assert.equal(s.contents.reloads, 0);
  assert.equal(
    s.recovery.prompts.reload?.controller.signal,
    b.options.signal,
    "B's question is still the open one",
  );
  b.answer(1);
  await flush();
  assert.equal(s.contents.crashes, 1, "B's recovery ends the renderer");
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
});

test("a reload chosen after the page came back is not done", async () => {
  const s = setup();
  s.contents.emit("unresponsive");
  await s.time.advance(16000);
  const ask = s.dialog.shown[0];
  ask.answer = (() => {
    const real = ask.answer;
    // The viewer clicks "reload" at the moment the page answers.
    s.contents.emit("responsive");
    return real;
  })();
  ask.answer(1);
  await flush();
  assert.equal(s.contents.reloads, 0);
});

test("a destroyed or replaced page is never reloaded by an older timer", async () => {
  const destroyed = setup();
  destroyed.crash();
  destroyed.win.destroy();
  await destroyed.time.advance(1000);
  assert.equal(destroyed.contents.reloads, 0);

  const replaced = setup();
  replaced.crash();
  replaced.win.webContents = fakeContents();
  await replaced.time.advance(1000);
  assert.equal(replaced.contents.reloads, 0);
  assert.equal(replaced.win.webContents.reloads, 0);

  // A new target (a recreated window) ends what the old one started.
  const moved = setup();
  moved.crash();
  moved.recovery.attach({ window: fakeWindow(), contents: fakeContents() });
  await moved.time.advance(1000);
  assert.equal(moved.contents.reloads, 0);
  // Events from the old contents no longer count.
  moved.contents.emit("unresponsive");
  await moved.time.advance(60000);
  assert.equal(moved.dialog.shown.length, 0);
});

test("crashes reload three times in five minutes, then one question offers a restart", async () => {
  const s = setup();
  for (let i = 0; i < 3; i++) {
    s.crash();
    await s.time.advance(1000);
  }
  assert.equal(s.contents.reloads, 3);
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 3, "no reload loop");
  assert.equal(s.dialog.shown.length, 1);
  assert.equal(s.dialog.shown[0].options.cancelId, 1);
  // Further crashes keep the same question instead of stacking new ones.
  s.crash();
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.dialog.shown.length, 1);
  assert.equal(s.dialog.shown[0].open, true);
  s.dialog.shown[0].answer(0);
  await flush();
  assert.equal(s.relaunches, 1);
  // A relaunch is a shutdown: nothing more happens here.
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 3);
});

test("the restart question closes on quit, and its late answer does not relaunch", async () => {
  const s = setup();
  for (let i = 0; i < 4; i++) {
    s.crash();
    await s.time.advance(1000);
  }
  const ask = s.dialog.shown[0];
  s.recovery.shutdown();
  await flush();
  assert.equal(ask.options.signal.aborted, true);
  ask.answer(0);
  await flush();
  assert.equal(s.relaunches, 0);
});

test("recovery is available again once the crash window has passed", async () => {
  const s = setup();
  for (let i = 0; i < 4; i++) {
    s.crash();
    await s.time.advance(1000);
  }
  assert.equal(s.contents.reloads, 3);
  s.dialog.shown[0].answer(1); // "Close"
  await flush();
  await s.time.advance(5 * 60000);
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 4);
});

test("minimised behind another program, nothing is asked until Riwaq is in front", async () => {
  let front = false;
  const s = setup({ foreground: () => front });
  s.win.minimized = true;
  // A crash still reloads: it takes no focus and shows nothing.
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 1);
  // A long hang waits for the viewer to come back.
  s.contents.emit("unresponsive");
  await s.time.advance(120000);
  assert.equal(s.dialog.shown.length, 0);
  s.win.minimized = false;
  s.win.emit("restore");
  await flush();
  assert.equal(s.dialog.shown.length, 0, "restored but another app has focus");
  front = true;
  s.win.emit("focus");
  await flush();
  assert.equal(s.dialog.shown.length, 1);
  // The same holds for the restart question.
  const t = setup({ foreground: () => false });
  for (let i = 0; i < 4; i++) {
    t.crash();
    await t.time.advance(1000);
  }
  assert.equal(t.dialog.shown.length, 0);
  t.recovery.canAsk = () => true;
  t.win.emit("focus");
  await flush();
  assert.equal(t.dialog.shown.length, 1);
  // A deferred restart question does not survive a quit.
  const u = setup({ foreground: () => false });
  for (let i = 0; i < 4; i++) {
    u.crash();
    await u.time.advance(1000);
  }
  u.recovery.shutdown();
  u.recovery.canAsk = () => true;
  u.win.emit("focus");
  await flush();
  assert.equal(u.dialog.shown.length, 0);
});

test("a question waits while MPV's own true-HDR window covers the screen, and is asked once that viewing ends (round 4)", async () => {
  // Codex's final review: the reload question opened beneath MPV's on-top
  // window (dialog 48, MPV 11 in the order) while MPV held the foreground.
  // main asks mayAskNow with Win32's foreground and whether MPV's own
  // window covers the screen; the end of a viewing calls foreground().
  let front = "hud";
  let covered = true;
  const s = setup({ foreground: () => mayAskNow({ front, covered }) });
  s.contents.emit("unresponsive");
  await s.time.advance(120000);
  assert.equal(s.dialog.shown.length, 0, "not under MPV's window");
  // MPV holds the front: Riwaq could not bring a question forward anyway.
  front = "mpv";
  s.win.emit("focus");
  await flush();
  assert.equal(s.dialog.shown.length, 0);
  // The viewing ends: MPV's window is gone and Riwaq's window has the front.
  covered = false;
  front = "main";
  s.recovery.foreground();
  await flush();
  assert.equal(s.dialog.shown.length, 1, "asked once nothing covers it");
  // "Wait" closes it; the page still hangs, and nothing loops or reloads.
  s.dialog.shown[0].answer(0);
  await flush();
  assert.equal(s.contents.reloads, 0);
  // Another program in front is never interrupted by the question.
  const t = setup({ foreground: () => mayAskNow({ front: "other" }) });
  t.contents.emit("unresponsive");
  await t.time.advance(120000);
  t.recovery.foreground();
  await flush();
  assert.equal(t.dialog.shown.length, 0);
});

test("main asks with Win32's foreground and MPV's covering window, and re-asks at the end of a viewing", () => {
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  assert.match(main, /foreground: recoveryMayAsk,/);
  const ask = main.slice(
    main.indexOf("function recoveryMayAsk("),
    main.indexOf("function separateHudRect("),
  );
  assert.match(
    ask,
    /const covered = separateCovers\(\);\n\s+return mayAskNow\(\{ front: hudFront\(covered\), covered: !!covered \}\);/,
  );
  // The diagnostic reports the same answer the recovery would get.
  assert.match(main, /recoveryMayAsk: recoveryMayAsk\(\),/);
  assert.doesNotMatch(
    main,
    /foreground: \(\) => !!BrowserWindow\.getFocusedWindow\(\)/,
  );
  assert.match(main, /if \(ended\) pageRecovery\?\.foreground\(\);/);
});

test("recovery touches only the page: no focus, no raise, nothing of the viewing or the data", async () => {
  const s = setup();
  s.crash();
  await s.time.advance(1000);
  s.contents.emit("unresponsive");
  await s.time.advance(16000);
  s.dialog.shown[0].answer(1);
  await flush();
  const touched = new Set();
  // Record what the wiring may call on the window and its contents.
  const calls = [];
  const win = recorded(fakeWindow(), calls, "window");
  const time = clock();
  const recovery = wirePageRecovery({
    window: win,
    dialog: fakeDialog(),
    timers: time.timers,
    relaunch: () => calls.push("relaunch"),
  });
  recovery.crashGuard.now = time.now;
  recovery.hangWatch.now = time.now;
  win.webContents.emit("render-process-gone", {}, { reason: "oom" });
  await time.advance(1000);
  for (const c of calls) touched.add(c);
  for (const forbidden of [
    "window.focus",
    "window.show",
    "window.moveTop",
    "window.setAlwaysOnTop",
    "window.restore",
  ])
    assert.equal(touched.has(forbidden), false, forbidden);
  assert.equal(win.webContents.reloads, 1);
  // The dialog never takes the window as its parent.
  assert.equal(typeof s.dialog.shown[0].options.title, "string");
  assert.equal(s.dialog.shown[0].options.window, undefined);
});

test("PageRecovery's generations: a page timer survives a responsive event, a hang does not survive a crash", async () => {
  const time = clock();
  const reloads = [];
  const target = {};
  const recovery = new PageRecovery({
    timers: time.timers,
    crashGuard: new CrashGuard({ now: time.now }),
    hangWatch: new HangWatch({ now: time.now }),
    reload: (who, why) => reloads.push(why),
    askReload: () => new Promise(() => {}),
  });
  recovery.attach(target);
  recovery.unresponsive(target);
  recovery.gone(target, { reason: "crashed" });
  assert.equal(recovery.hangWatch.hung, false, "the crash ended the hang");
  // Chromium may report the dead renderer as responsive again.
  recovery.responsive(target);
  await time.advance(1000);
  assert.deepEqual(reloads, ["crash"]);
  assert.equal(time.pending, 0);
});

// Codex's second 0.58 review, P1: the viewer's "reload" of a hung page is
// an owned operation (core/window-life.mjs PageRecovery.recover). These
// drive it through the real wiring with the deterministic clock, and check
// what Electron would be asked to do at each step.

/** Starts an explicit recovery the way the viewer's answer does. */
async function chooseReload(s) {
  const ask = await s.hangAsked();
  ask.answer(1);
  await flush();
  return ask;
}

test("explicit recovery 1: the expected exit is followed by exactly one reload, and the page counts as restored only once it loads", async () => {
  const s = setup();
  await chooseReload(s);
  assert.equal(s.recovery.op.state, "terminating");
  s.exit();
  assert.equal(s.recovery.op.state, "terminated");
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.recovery.op.state, "reloading");
  assert.equal(s.contents.reloads, 1);
  // Loading takes a while; nothing else happens meanwhile.
  await s.time.advance(RECOVER_LOAD_MS - 1);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  assert.equal(s.recovery.op, null);
  assert.equal(s.log.at(-1).kind, "renderer-restored");
  assert.equal(
    s.log.at(-1).ms,
    16000 + RELOAD_DELAY_MS + RECOVER_LOAD_MS - 1 - 16000,
  );
  await s.time.advance(120000);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.contents.crashes, 1);
  assert.equal(s.dialog.shown.length, 1, "no restart question");
});

test("explicit recovery 2: an exit reported while the renderer is still being ended is the recovery's own", async () => {
  const s = setup();
  // Electron may report the exit inside forcefullyCrashRenderer itself.
  const kill = s.contents.forcefullyCrashRenderer;
  s.contents.forcefullyCrashRenderer = () => {
    kill();
    s.exit("killed");
  };
  await chooseReload(s);
  assert.equal(s.recovery.op.state, "terminated");
  assert.equal(s.contents.reloads, 0, "the reload still waits its turn");
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  await s.time.advance(TERMINATE_MS + RECOVER_LOAD_MS);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.recovery.crashGuard.times.length, 0);
  assert.equal(s.dialog.shown.length, 1);
});

test("explicit recovery 3: a late exit report is waited for, up to its deadline", async () => {
  const s = setup();
  await chooseReload(s);
  await s.time.advance(2500);
  assert.equal(s.contents.reloads, 0);
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  assert.equal(s.log.at(-1).kind, "renderer-restored");
});

test("explicit recovery 4: a renderer that is already gone is not ended again, and its later report is not a crash", async () => {
  const s = setup();
  const ask = await s.hangAsked();
  // It died on its own while the question was open, unreported so far.
  s.contents.crashed = true;
  ask.answer(1);
  await flush();
  assert.equal(s.contents.crashes, 0, "nothing to end");
  assert.equal(s.recovery.op.state, "terminated");
  s.exit("crashed");
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  assert.equal(s.recovery.crashGuard.times.length, 0);
});

test("explicit recovery 5: no exit by the deadline fails without a reload, and a restart is offered; an unreported death still reloads", async () => {
  const s = setup();
  // forcefullyCrashRenderer did nothing: the renderer lives on, hung.
  s.contents.forcefullyCrashRenderer = () => s.contents.crashes++;
  await chooseReload(s);
  await s.time.advance(TERMINATE_MS);
  assert.equal(s.recovery.op, null);
  assert.equal(s.contents.reloads, 0, "a live renderer is never reloaded over");
  assert.deepEqual(s.log.at(-1), {
    kind: "renderer-recovery-failed",
    reason: "terminate",
  });
  await flush();
  const restart = s.dialog.shown.at(-1);
  assert.equal(s.dialog.shown.length, 2);
  assert.equal(restart.options.cancelId, 1);
  assert.equal(restart.options.message, "تعذّرت إعادة تحميل واجهة رِواق");
  await s.time.advance(60000);
  assert.equal(s.dialog.shown.length, 2, "asked once");

  // Dead but never reported: the deadline finds it dead and goes on.
  const t = setup();
  await chooseReload(t);
  await t.time.advance(TERMINATE_MS);
  assert.equal(t.recovery.op.state, "terminated");
  await t.time.advance(RELOAD_DELAY_MS);
  assert.equal(t.contents.reloads, 1);
  t.finish();
  assert.equal(t.log.at(-1).kind, "renderer-restored");
});

test("explicit recovery 6: a reload that fails or never finishes is tried once more, then a restart is offered; nothing loops", async () => {
  const failed = setup();
  await chooseReload(failed);
  failed.exit();
  await failed.time.advance(RELOAD_DELAY_MS);
  assert.equal(failed.contents.reloads, 1);
  // A main-frame failure (not an aborted navigation) counts at once.
  failed.contents.emit("did-fail-load", {}, -3, "ERR_ABORTED", "x", true);
  assert.equal(failed.recovery.op.state, "reloading", "-3 is ignored");
  failed.contents.emit(
    "did-fail-load",
    {},
    -6,
    "ERR_FILE_NOT_FOUND",
    "x",
    true,
  );
  await failed.time.advance(RELOAD_DELAY_MS);
  assert.equal(failed.contents.reloads, 2);
  assert.equal(failed.log.at(-1).reason, "retry");
  failed.contents.emit(
    "did-fail-load",
    {},
    -6,
    "ERR_FILE_NOT_FOUND",
    "x",
    true,
  );
  await flush();
  assert.equal(failed.recovery.op, null);
  assert.deepEqual(failed.log.at(-1), {
    kind: "renderer-recovery-failed",
    reason: "reload",
  });
  assert.equal(
    failed.dialog.shown.at(-1).options.message,
    "تعذّرت إعادة تحميل واجهة رِواق",
  );
  await failed.time.advance(10 * 60000);
  assert.equal(failed.contents.reloads, RECOVER_ATTEMPTS, "bounded");

  const stalled = setup();
  await chooseReload(stalled);
  stalled.contents.reload = () => {
    stalled.contents.reloads++; // A new renderer that never finishes.
  };
  stalled.exit();
  await stalled.time.advance(RELOAD_DELAY_MS + RECOVER_LOAD_MS);
  assert.equal(stalled.contents.reloads, 1);
  await stalled.time.advance(RELOAD_DELAY_MS);
  assert.equal(stalled.contents.reloads, 2);
  await stalled.time.advance(RECOVER_LOAD_MS);
  assert.equal(stalled.recovery.op, null);
  assert.equal(stalled.dialog.shown.length, 2, "one restart question");
  await stalled.time.advance(10 * 60000);
  assert.equal(stalled.contents.reloads, 2);
  // The page loads after all: the failure's question no longer stands.
  const restart = stalled.dialog.shown.at(-1);
  stalled.contents.crashed = false;
  stalled.finish();
  await flush();
  assert.equal(restart.options.signal.aborted, true);
  restart.answer(0);
  await flush();
  assert.equal(stalled.relaunches, 0);
});

test("explicit recovery 7: a second request while one runs is refused; one ending, one reload", async () => {
  const s = setup();
  await chooseReload(s);
  assert.equal(s.recovery.reloadNow(s.recovery.target, "hang"), false);
  assert.equal(s.recovery.recover(s.recovery.target), false);
  assert.equal(s.contents.crashes, 1);
  s.exit();
  assert.equal(s.recovery.recover(s.recovery.target), false);
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.recovery.recover(s.recovery.target), false);
  s.finish();
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.contents.crashes, 1);
});

test("explicit recovery 8: repeated exit reports before the reload are one exit; none is a crash", async () => {
  const s = setup();
  await chooseReload(s);
  s.exit("killed");
  s.exit("crashed");
  s.exit("killed");
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 1);
  s.finish();
  await s.time.advance(10000);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.recovery.crashGuard.times.length, 0);
});

test("explicit recovery 9: quitting while the exit is awaited reloads nothing, ever", async () => {
  const s = setup();
  await chooseReload(s);
  s.recovery.shutdown();
  assert.equal(s.recovery.op, null);
  assert.equal(s.log.at(-1).kind, "renderer-recovery-cancelled");
  s.exit();
  await s.time.advance(10 * 60000);
  assert.equal(s.contents.reloads, 0);
  assert.equal(s.time.pending, 0);
  assert.equal(s.dialog.shown.length, 1, "no restart question while quitting");
  assert.equal(s.recovery.crashGuard.times.length, 0);
});

test("explicit recovery 10: quitting between the exit and its reload reloads nothing", async () => {
  const s = setup();
  await chooseReload(s);
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS - 1);
  // before-quit, as main sends it, or the main window closing.
  s.win.emit("close");
  await s.time.advance(10 * 60000);
  assert.equal(s.contents.reloads, 0);
  assert.equal(s.time.pending, 0);
});

test("explicit recovery 11: a destroyed window is never reloaded, at any step", async () => {
  for (const step of ["terminating", "terminated", "reloading"]) {
    const s = setup();
    await chooseReload(s);
    if (step !== "terminating") s.exit();
    if (step === "reloading") await s.time.advance(RELOAD_DELAY_MS);
    const reloads = s.contents.reloads;
    s.win.destroy();
    s.exit();
    await s.time.advance(RELOAD_DELAY_MS + RECOVER_LOAD_MS * 3);
    assert.equal(s.contents.reloads, reloads, step);
    s.win.emit("closed");
    assert.equal(s.recovery.op, null, step);
    assert.equal(s.dialog.shown.length, 1, `${step}: nothing asked`);
  }
});

test("explicit recovery 12: replaced contents are never reloaded by the old operation", async () => {
  const s = setup();
  await chooseReload(s);
  s.exit();
  // The window now hosts other contents (a recreated page).
  const other = fakeContents();
  s.win.webContents = other;
  await s.time.advance(RELOAD_DELAY_MS + RECOVER_LOAD_MS);
  assert.equal(s.contents.reloads, 0);
  assert.equal(other.reloads, 0);
  assert.equal(s.recovery.op, null);
  assert.equal(s.log.at(-1).kind, "renderer-recovery-cancelled");
});

test("explicit recovery 13: an old exit after a newer operation began is not the newer one's", async () => {
  const time = clock();
  const reloads = [];
  const ended = [];
  const dead = new Set();
  const recovery = new PageRecovery({
    timers: time.timers,
    now: time.now,
    crashGuard: new CrashGuard({ now: time.now }),
    hangWatch: new HangWatch({ now: time.now }),
    terminate: (who) => {
      ended.push(who.name);
      dead.add(who);
    },
    crashed: (who) => dead.has(who),
    reload: (who) => {
      reloads.push(who.name);
      dead.delete(who);
    },
  });
  const a = { name: "a" };
  const b = { name: "b" };
  recovery.attach(a);
  assert.equal(recovery.recover(a), true);
  const first = recovery.op;
  // A new target (a recreated window) cancels A's operation.
  recovery.attach(b);
  assert.equal(first.state, "cancelled");
  assert.equal(recovery.recover(b), true);
  // A's exit arrives late: not B's, and not a crash of B's either.
  assert.equal(recovery.gone(a, { reason: "killed" }), "ignored");
  assert.equal(recovery.op.state, "terminating");
  await time.advance(RELOAD_DELAY_MS * 4);
  assert.deepEqual(reloads, []);
  assert.equal(recovery.gone(b, { reason: "killed" }), "expected");
  await time.advance(RELOAD_DELAY_MS);
  assert.deepEqual(reloads, ["b"]);
  assert.equal(recovery.loaded(b), true);
  assert.deepEqual(ended, ["a", "b"]);
  assert.equal(recovery.crashGuard.times.length, 0);
  // B's done: a stale timer of A's operation cannot act.
  await time.advance(RECOVER_LOAD_MS * 4);
  assert.deepEqual(reloads, ["b"]);
  assert.equal(time.pending, 0);
});

test("explicit recovery 14: the crash budget is untouched by recoveries and still guards real crashes", async () => {
  const s = setup();
  for (let i = 0; i < 4; i++) {
    await chooseReload(s);
    s.exit();
    await s.time.advance(RELOAD_DELAY_MS);
    s.finish();
  }
  assert.equal(s.contents.reloads, 4);
  assert.equal(s.recovery.crashGuard.times.length, 0);
  // Three real crashes still reload, the fourth offers a restart.
  for (let i = 0; i < 3; i++) {
    s.crash();
    await s.time.advance(1000);
  }
  assert.equal(s.contents.reloads, 7);
  s.crash();
  await s.time.advance(1000);
  assert.equal(s.contents.reloads, 7);
  assert.equal(
    s.dialog.shown.at(-1).options.message,
    "توقفت واجهة رِواق أكثر من مرة",
  );
});

test("explicit recovery 15: after a recovery, an ordinary crash reloads as before; a crash of the reloading page is a crash", async () => {
  const s = setup();
  await chooseReload(s);
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS);
  s.finish();
  s.crash();
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 2);
  assert.equal(s.recovery.crashGuard.times.length, 1);

  // The new renderer dies while loading: not mistaken for the expected exit.
  const t = setup();
  await chooseReload(t);
  t.exit();
  await t.time.advance(RELOAD_DELAY_MS);
  assert.equal(t.recovery.op.state, "reloading");
  t.crash("crashed");
  assert.equal(t.recovery.op, null);
  assert.deepEqual(t.log.at(-1), {
    kind: "renderer-recovery-cancelled",
    reason: "crashed",
  });
  assert.equal(t.recovery.crashGuard.times.length, 1, "counted as a crash");
  await t.time.advance(RELOAD_DELAY_MS);
  assert.equal(t.contents.reloads, 2, "and reloaded like one");
});

test("a renderer crash while an explicit reload is waiting to retry consumes crash budget", async () => {
  const s = setup();
  await chooseReload(s);
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS);
  await s.time.advance(RECOVER_LOAD_MS);
  s.crash();
  assert.equal(s.recovery.crashGuard.times.length, 1);
  assert.equal(s.recovery.op, null);
  await s.time.advance(RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 2);
  assert.equal(s.log.at(-1).reason, "crash");
});

test("a synchronous main-frame reload failure preserves the scheduled retry", async () => {
  const s = setup();
  const reload = s.contents.reload.bind(s.contents);
  s.contents.reload = () => {
    reload();
    if (s.contents.reloads === 1)
      s.contents.emit("did-fail-load", {}, -6, "ERR_FILE_NOT_FOUND", "x", true);
  };
  await chooseReload(s);
  s.exit();
  await s.time.advance(2 * RELOAD_DELAY_MS);
  assert.equal(s.contents.reloads, 2);
  s.finish();
  assert.equal(s.log.at(-1).kind, "renderer-restored");
});

test("explicit recovery 16: an open question is closed by a crash, a quit and the page answering; none of them reloads", async () => {
  for (const close of ["crash", "quit", "responsive"]) {
    const s = setup();
    const ask = await s.hangAsked();
    if (close === "crash") s.crash();
    if (close === "quit") s.recovery.shutdown();
    if (close === "responsive") s.contents.emit("responsive");
    await flush();
    assert.equal(ask.options.signal.aborted, true, close);
    assert.equal(ask.open, false, close);
    ask.answer(1);
    await flush();
    assert.equal(s.contents.crashes, 0, close);
    assert.equal(s.recovery.op, null, close);
  }
});

test("explicit recovery 17: an old question's late 'reload' never starts a recovery for a newer hang or a recovered page", async () => {
  const s = setup();
  const a = await s.hangAsked();
  const answerA = a.answer;
  a.answer = () => {}; // Electron answers an aborted box later.
  s.contents.emit("responsive");
  const b = await s.hangAsked();
  answerA(1);
  await flush();
  assert.equal(s.recovery.op, null);
  assert.equal(s.contents.crashes, 0);
  b.answer(1);
  await flush();
  assert.equal(s.recovery.op.state, "terminating");
  s.exit();
  await s.time.advance(RELOAD_DELAY_MS);
  s.finish();
  // B's own answer arriving twice does nothing more.
  b.answer(1);
  await flush();
  assert.equal(s.contents.crashes, 1);
  assert.equal(s.contents.reloads, 1);
});

test("explicit recovery 18: the page answering before the viewer confirms means no recovery; a hang during one asks nothing", async () => {
  const s = setup();
  const ask = await s.hangAsked();
  s.contents.emit("responsive");
  ask.answer(1);
  await flush();
  assert.equal(s.recovery.op, null);
  assert.equal(s.contents.crashes, 0);
  // While a recovery runs, the dying or loading page's hang reports start
  // nothing: no timer, no second question.
  const t = setup();
  await chooseReload(t);
  t.contents.emit("unresponsive");
  await t.time.advance(TERMINATE_MS - 1);
  t.exit();
  t.contents.emit("unresponsive");
  await t.time.advance(RELOAD_DELAY_MS + 30000);
  assert.equal(t.dialog.shown.length, 1);
  assert.equal(t.recovery.hangTimer, null);
});

test("explicit recovery: the effects on a live page, in order, never touching the window", async () => {
  const calls = [];
  const time = clock();
  const win = recorded(fakeWindow(), calls, "window");
  const contents = win.webContents;
  win.webContents = recorded(contents, calls, "contents");
  const dialog = fakeDialog();
  const recovery = wirePageRecovery({
    window: win,
    dialog,
    timers: time.timers,
    relaunch: () => calls.push("relaunch"),
  });
  recovery.hangWatch.now = time.now;
  win.webContents.emit("unresponsive");
  await time.advance(16000);
  calls.length = 0;
  dialog.shown[0].answer(1);
  await flush();
  win.webContents.emit("render-process-gone", {}, { reason: "killed" });
  await time.advance(RELOAD_DELAY_MS);
  win.webContents.emit("did-finish-load");
  assert.deepEqual(
    calls.filter((c) => !/is(Destroyed|Visible|Minimized)$/.test(c)),
    [
      "contents.isCrashed",
      "contents.forcefullyCrashRenderer",
      "contents.reload",
      "contents.isCrashed",
    ],
  );
});

test("the life log keeps the recovery's own entries", () => {
  const life = new LifeLog();
  for (const kind of [
    "renderer-restored",
    "renderer-recovery-failed",
    "renderer-recovery-cancelled",
  ])
    assert.equal(life.add(kind, { reason: "reload", ms: 1 }), true, kind);
});

test("main shuts the recovery down before quitting settles anything", () => {
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  const quit = main.slice(main.indexOf('app.on("before-quit"'));
  assert.ok(
    quit.indexOf("pageRecovery?.shutdown()") <
      quit.indexOf("event.preventDefault()"),
  );
  assert.match(main, /pageRecovery = wirePageRecovery\(\{/);
  // The old scattered state is gone: one owner for every timer and question.
  for (const gone of ["hangPrompt", "reloadingPage", "hangTimer", "askReload"])
    assert.doesNotMatch(main, new RegExp(`\\b${gone}\\b`));
});
