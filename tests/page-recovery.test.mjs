import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CrashGuard,
  HangWatch,
  PageRecovery,
  RELOAD_DELAY_MS,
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

function fakeContents() {
  const contents = new EventEmitter();
  contents.destroyed = false;
  contents.reloads = 0;
  contents.crashes = 0;
  contents.isDestroyed = () => contents.destroyed;
  contents.reload = () => contents.reloads++;
  contents.forcefullyCrashRenderer = () => contents.crashes++;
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
    crash: (reason = "crashed") =>
      contents.emit("render-process-gone", {}, { reason, exitCode: 1 }),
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

test("a long hang asks once, and the answer reloads a still-hung page", async () => {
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
  assert.equal(s.contents.reloads, 1);
  // Its own forced end is not a crash: no second reload, nothing counted.
  s.crash("killed");
  await s.time.advance(5000);
  assert.equal(s.contents.reloads, 1);
  assert.equal(s.recovery.crashGuard.times.length, 0);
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
