import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  ChildHang,
  CrashGuard,
  HangWatch,
  HudKeeper,
  LIFE_LIMIT,
  LifeLog,
  RESTORE_PASSES,
  SettlePasses,
} from "../core/window-life.mjs";
import { Player } from "../electron/player.mjs";

const read = (p) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");

// Issue #162: the whole window stopped answering clicks after a minimise.

/**
 * A model of Win32's owned windows (not Windows itself): an owner's
 * minimise hides every visible owned window and marks it; its restore shows
 * the marked ones again with SW_SHOWNOACTIVATE (DefWindowProc's handling of
 * WM_SHOWWINDOW with SW_PARENTOPENING). Hiding an owned window that is
 * already hidden changes nothing, so its mark stays. `restoreOrder` says
 * whether Windows re-shows owned windows before or after WM_SIZE (Electron's
 * "restore" event); the fix must hold either way.
 */
function ownedWindows({ restoreOrder = "after" } = {}) {
  const events = [];
  const hud = {
    style: false,
    hiddenPopup: false,
    destroyed: false,
    listeners: [],
    isVisible() {
      // Electron reads WS_VISIBLE on the window itself.
      return !this.destroyed && this.style && !owner.minimized;
    },
    showInactive() {
      this.style = true;
      this.hiddenPopup = false;
      for (const f of this.listeners) f();
    },
    hide() {
      // SetWindowPos(SWP_HIDEWINDOW) on a hidden window: no change.
      if (this.style) this.style = false;
    },
    on(name, f) {
      if (name === "show") this.listeners.push(f);
    },
    destroy() {
      this.destroyed = true;
      this.style = false;
      this.hiddenPopup = false;
    },
  };
  const owner = {
    minimized: false,
    onRestore: [],
    minimize() {
      if (hud.style && !hud.destroyed) {
        hud.style = false;
        hud.hiddenPopup = true;
      }
      this.minimized = true;
      events.push("minimize");
    },
    restore() {
      const popups = () => {
        if (hud.hiddenPopup && !hud.destroyed) {
          hud.hiddenPopup = false;
          hud.style = true;
          for (const f of hud.listeners) f();
        }
      };
      this.minimized = false;
      if (restoreOrder === "before") popups();
      for (const f of this.onRestore) f();
      if (restoreOrder === "after") popups();
      events.push("restore");
    },
  };
  return { hud, owner, events };
}

test("0.57's placement leaves an invisible HUD over the window after a viewing ends while minimised", () => {
  for (const restoreOrder of ["before", "after"]) {
    const { hud, owner } = ownedWindows({ restoreOrder });
    let viewing = true;
    // electron/main.mjs placeHud in 0.57.0: hide only a visible HUD.
    const place = () => {
      const show = viewing && !owner.minimized;
      if (!show) {
        if (hud.isVisible()) hud.hide();
        return;
      }
      if (!hud.isVisible()) hud.showInactive();
    };
    owner.onRestore.push(place);
    place();
    assert.equal(hud.isVisible(), true, "the HUD covers the viewing");
    owner.minimize();
    place();
    viewing = false; // the film ended while Riwaq was minimised
    place();
    owner.restore();
    if (restoreOrder === "after")
      assert.equal(
        hud.isVisible(),
        true,
        "Windows brings the HUD back over no viewing: every click lands in it",
      );
  }
});

test("the HUD keeper closes or hides a HUD that would come back over nothing", () => {
  for (const restoreOrder of ["before", "after"])
    for (const path of ["ended", "unhealthy"]) {
      const { hud, owner } = ownedWindows({ restoreOrder });
      const keeper = new HudKeeper();
      let viewing = true;
      let healthy = true;
      let current = hud;
      // The fixed placement: what main asked is recorded either way.
      const place = () => {
        if (!current || current.destroyed) return;
        const show = viewing && healthy && !owner.minimized;
        if (!show) {
          keeper.showing(false);
          if (current.isVisible()) current.hide();
          return;
        }
        keeper.showing(true);
        if (!current.isVisible()) current.showInactive();
      };
      const passes = [];
      hud.on("show", () => {
        if (keeper.appeared() === "stale") passes.push(place);
      });
      owner.onRestore.push(() => passes.push(place, place));
      place();
      owner.minimize();
      keeper.ownerMinimized();
      place();
      if (path === "ended") {
        viewing = false;
        place();
        if (keeper.viewingEnded({ minimized: owner.minimized }) === "retire")
          current.destroy();
        assert.equal(keeper.retired, true);
      } else {
        // A paused viewing whose HUD missed its heartbeat while hidden.
        healthy = false;
        place();
      }
      owner.restore();
      // The scheduled passes (RESTORE_PASSES) and the "show" listener.
      while (passes.length) passes.shift()();
      assert.equal(
        hud.isVisible(),
        false,
        `${path}, popups ${restoreOrder} WM_SIZE: nothing left over the window`,
      );
      if (path === "unhealthy") {
        // The page reports again: the HUD covers the paused viewing.
        healthy = true;
        place();
        assert.equal(hud.isVisible(), true);
      }
    }
});

test("the keeper never retires a HUD that was not shown, or while restored", () => {
  const keeper = new HudKeeper();
  keeper.ownerMinimized();
  assert.equal(keeper.viewingEnded({ minimized: true }), null);
  keeper.showing(true);
  assert.equal(keeper.viewingEnded({ minimized: false }), null);
  keeper.ownerMinimized();
  keeper.ownerRestored();
  assert.equal(keeper.viewingEnded({ minimized: true }), null);
  assert.equal(keeper.appeared(), null, "a HUD main shows is expected");
  keeper.showing(false);
  assert.equal(keeper.appeared(), "stale");
  keeper.recreated();
  assert.equal(keeper.retired, false);
});

test("restore passes run in order, a newer kick replaces the rest, and focus never cuts them short", () => {
  const queue = [];
  const timers = {
    setTimeout: (f, ms) => {
      const t = { f, ms, cleared: false };
      queue.push(t);
      return t;
    },
    clearTimeout: (t) => {
      if (t) t.cleared = true;
    },
  };
  const runs = [];
  const passes = new SettlePasses({
    run: (reason, index, total) => runs.push([reason, index, total]),
    timers,
  });
  passes.kick("restore");
  assert.deepEqual(
    queue.map((t) => t.ms),
    [...RESTORE_PASSES],
  );
  assert.equal(passes.busy, true);
  queue[0].f();
  passes.kick("unlock");
  assert.equal(queue.slice(0, 4).filter((t) => !t.cleared).length, 1);
  for (const t of queue.slice(4)) t.f();
  assert.deepEqual(runs, [
    ["restore", 0, 4],
    ["unlock", 0, 4],
    ["unlock", 1, 4],
    ["unlock", 2, 4],
    ["unlock", 3, 4],
  ]);
  assert.equal(passes.busy, false);
  // A pass that throws does not stop the next.
  const odd = new SettlePasses({
    run: () => {
      throw new Error("x");
    },
    timers,
  });
  odd.kick("restore", [0]);
  assert.doesNotThrow(() => queue.at(-1).f());
});

test("the lifecycle log is bounded and keeps no text beyond a reason word", () => {
  let now = Date.UTC(2026, 10, 30);
  const log = new LifeLog({ now: () => now });
  assert.equal(log.add("restore", { ms: 41.6 }), true);
  assert.equal(log.add("nonsense"), false);
  log.add("renderer-gone", { reason: "crashed" });
  log.add("renderer-gone", { reason: "C:\\Users\\me\\secret token" });
  const items = log.list();
  assert.equal(items[0].ms, 42);
  assert.equal(items[1].reason, "crashed");
  assert.equal(items[2].reason, undefined, "free text never enters");
  for (let i = 0; i < 100; i++) {
    now += 1000;
    log.add("restore", { ms: i });
  }
  assert.equal(log.list().length, LIFE_LIMIT);
  const summary = log.summary();
  assert.equal(summary.counts.restore, 101);
  assert.equal(summary.restoreMs.samples, 20);
  assert.equal(summary.restoreMs.max, 99);
  assert.equal(summary.restoreMs.last, 99);
  assert.equal(summary.recent.length, 12);
  assert.doesNotMatch(JSON.stringify(summary), /Users|token/);
});

test("a renderer crash reloads the page, a clean exit does not, and a crash loop gives up", () => {
  let now = 0;
  const guard = new CrashGuard({ now: () => now });
  assert.equal(guard.decide({ reason: "clean-exit" }), "none");
  assert.equal(guard.decide({}), "none");
  assert.equal(guard.decide({ reason: "crashed" }), "reload");
  assert.equal(guard.decide({ reason: "oom" }), "reload");
  assert.equal(guard.decide({ reason: "killed" }), "reload");
  assert.equal(guard.decide({ reason: "crashed" }), "give-up");
  now = 5 * 60000 + 1;
  assert.equal(guard.decide({ reason: "crashed" }), "reload");
});

test("a hang is waited for, offered a reload once when it lasts, and forgotten when it ends", () => {
  let now = 0;
  const watch = new HangWatch({ now: () => now });
  assert.equal(watch.step(), null);
  watch.unresponsive();
  assert.equal(watch.hung, true);
  now = 10000;
  assert.equal(watch.step(), null, "a short stall comes back by itself");
  now = 15000;
  assert.equal(watch.step(), "ask");
  now = 30000;
  assert.equal(watch.step(), null, "asked once per hang");
  assert.equal(watch.responsive(), 30000);
  assert.equal(watch.hung, false);
  watch.unresponsive();
  now = 46000;
  assert.equal(watch.step(), "ask", "a new hang may ask again");
});

test("a hung MPV window restarts the viewing, then stops it, and is not judged while minimised", () => {
  const hang = new ChildHang();
  assert.equal(hang.note({ hung: true }), null);
  assert.equal(hang.note({ hung: false }), null, "it pumped again");
  assert.equal(hang.note({ hung: true }), null);
  assert.equal(hang.note({ hung: true, minimized: true }), null);
  assert.equal(hang.note({ hung: true }), "restart");
  hang.restarted();
  assert.equal(hang.note({ hung: true }), null);
  assert.equal(hang.note({ hung: true }), "stop");
  hang.reset();
  hang.note({ hung: true });
  assert.equal(
    hang.note({ hung: true }),
    "restart",
    "a new viewing starts over",
  );
});

test("the player's watchdog checks MPV's window, paused or not, before anything else", () => {
  let hung = false;
  const verdicts = [];
  const player = new Player({
    onState: () => {},
    host: { childHung: () => hung, syncChild: () => null },
  });
  player.send = () => {};
  player.onHung = (v) => verdicts.push(v);
  player.state = { active: true, pause: true, position: 10, segments: [] };
  player.fileLoaded = true;
  player.lastMove = Date.now();
  player.checkStall();
  hung = true;
  player.checkStall();
  player.minimizedNow = () => true;
  player.checkStall();
  assert.deepEqual(verdicts, [], "minimised: nobody is clicking");
  player.minimizedNow = () => false;
  player.checkStall();
  assert.deepEqual(verdicts, ["restart"]);
  // MPV's own HDR window is not a child of Riwaq's: nothing to hold.
  player.state = { ...player.state, separate: true };
  player.checkStall();
  player.checkStall();
  assert.deepEqual(verdicts, ["restart"]);
});

test("main wires the keeper, the passes and the page's crash and hang handling", () => {
  const main = read("electron/main.mjs");
  // The HUD records what main asked before Windows can show it again.
  const place = main.slice(main.indexOf("function placeHud()"));
  const hideBranch = place.slice(place.indexOf("if (!show) {"));
  assert.match(
    hideBranch.slice(0, 600),
    /hudKeeper\.showing\(false\);\n\s+if \(hud\.isVisible\(\)\) hud\.hide\(\);/,
  );
  assert.match(
    hideBranch.slice(0, 700),
    /if \(hud\.isAlwaysOnTop\(\)\) hud\.setAlwaysOnTop\(false\)/,
  );
  assert.match(
    place,
    /hudKeeper\.showing\(true\);\n\s+if \(!hud\.isVisible\(\)\) hud\.showInactive\(\);/,
  );
  assert.match(
    main,
    /hud\.on\("show", \(\) => \{\n\s+if \(hudKeeper\.appeared\(\) !== "stale"\) return;/,
  );
  // The minimise records the HUD before placing it.
  const minimize = main.slice(main.indexOf('window.on("minimize"'));
  assert.ok(
    minimize.indexOf("hudKeeper.ownerMinimized()") <
      minimize.indexOf("placeHud()"),
  );
  assert.match(
    main,
    /hudKeeper\.viewingEnded\(\{ minimized: window\.isMinimized\(\) \}\)/,
  );
  assert.match(
    main,
    /window\.on\("restore", \(\) => \{\n\s+windowPasses\.kick\("restore"\);/,
  );
  for (const event of ["resume", "unlock-screen", "suspend", "lock-screen"])
    assert.match(main, new RegExp(`powerMonitor\\.on\\("${event}"`));
  // Recovery is a crash's, a hang is asked about; nothing is global.
  assert.match(main, /window\.webContents\.on\("render-process-gone"/);
  assert.match(main, /window\.webContents\.on\("unresponsive"/);
  assert.match(main, /window\.webContents\.on\("responsive"/);
  assert.doesNotMatch(main, /disableHardwareAcceleration/);
  assert.doesNotMatch(main, /setIgnoreMouseEvents/);
  // The questions have no parent window: a hung or covered page is never
  // also disabled by them.
  const ask = main.slice(main.indexOf("function askReload()"));
  assert.match(ask.slice(0, 400), /dialog\n\s+\.showMessageBox\(\{/);
  const gone = main.slice(
    main.indexOf('window.webContents.on("render-process-gone"'),
  );
  assert.match(gone.slice(0, 1200), /dialog\n\s+\.showMessageBox\(\{/);
  // Only the HUD runs without background throttling.
  assert.equal(main.match(/backgroundThrottling: false/g).length, 1);
  // A re-check never takes focus from another application.
  const reconcile = main.slice(
    main.indexOf("function reconcileWindow("),
    main.indexOf("let probing = false;"),
  );
  assert.doesNotMatch(reconcile, /\.focus\(\)|moveTop|setAlwaysOnTop\(true/);
  // The HUD stays focusable (docs/PLAYER-INPUT-2026-10-15.md).
  assert.match(main, /focusable: true,/);
});

test("the full diagnostic reports the window's life in counts and times only", async () => {
  const { runDiagnostics } = await import("../electron/diagnose.mjs");
  const deps = {
    app: {
      getVersion: () => "0.58.0",
      isPackaged: false,
      getGPUInfo: async () => ({}),
      getLocale: () => "ar",
      getPath: () => "/tmp/riwaq-test",
    },
    client: {
      state: { settings: { serverUrl: "http://127.0.0.1:11470" }, addons: [] },
      updates: { publicState: () => ({}) },
      integrations: { get: () => null },
      profiles: { list: () => [] },
    },
    executable: () => "/nonexistent/mpv.exe",
    safeStorage: { isEncryptionAvailable: () => true },
    screen: { getAllDisplays: () => [] },
    errors: { list: () => [] },
    fetcher: async () => {
      throw new Error("offline");
    },
    run: async () => ({ code: 1, stdout: "", stderr: "" }),
  };
  const check = async (life) => {
    deps.lifecycle = life && (() => life);
    const report = await runDiagnostics(deps);
    return report.checks.find((c) => c.id === "window-life");
  };
  assert.equal((await check(null)).status, "skip");
  const log = new LifeLog();
  log.add("minimize");
  log.add("restore", { ms: 80 });
  let c = await check({ ...log.summary(), hung: false });
  assert.equal(c.status, "ok");
  assert.match(c.detail, /80 ms/);
  log.add("hud-returned");
  c = await check({ ...log.summary(), hung: false });
  assert.equal(c.status, "ok", "a corrected HUD is not a problem");
  log.add("restore-stalled", { ms: 5000 });
  c = await check({ ...log.summary(), hung: false });
  assert.equal(c.status, "warn");
  c = await check({ ...log.summary(), hung: true });
  assert.equal(c.status, "warn");
});
