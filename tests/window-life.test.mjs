import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CrashGuard,
  HangWatch,
  HudKeeper,
  LIFE_LIMIT,
  LifeLog,
  RESTORE_PASSES,
  SettlePasses,
} from "../core/window-life.mjs";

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
  assert.equal(log.add("restore-frame", { ms: 41.6 }), true);
  assert.equal(log.add("nonsense"), false);
  log.add("renderer-gone", { reason: "crashed" });
  log.add("renderer-gone", { reason: "C:\\Users\\me\\secret token" });
  const items = log.list();
  assert.equal(items[0].ms, 42);
  assert.equal(items[1].reason, "crashed");
  assert.equal(items[2].reason, undefined, "free text never enters");
  for (let i = 0; i < 100; i++) {
    now += 1000;
    log.add("restore-frame", { ms: i });
  }
  assert.equal(log.list().length, LIFE_LIMIT);
  const summary = log.summary();
  assert.equal(summary.counts["restore-frame"], 101);
  assert.equal(summary.frameMs.samples, 20);
  assert.equal(summary.frameMs.max, 99);
  assert.equal(summary.frameMs.last, 99);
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

test("main wires the keeper, the passes and the page's crash and hang handling", () => {
  const main = read("electron/main.mjs");
  // The HUD records what main asked before Windows can show it again; the
  // one withdrawal path (round 4, hudPolicy) hands off, hides, and leaves
  // the topmost band.
  const place = main.slice(main.indexOf("function placeHud("));
  // Round 5: a withdrawn plan goes to withdrawHud through runPlacement
  // (core/transition.mjs), which first reads again whether the HUD still
  // holds the foreground (tests/transition.test.mjs).
  assert.match(
    place,
    /withdraw: \(plan, handoff\) => withdrawHud\(plan, handoff\),/,
  );
  const hideBranch = main.slice(main.indexOf("function withdrawHud("));
  assert.match(
    hideBranch.slice(0, 800),
    /hudKeeper\.showing\(false\);\n\s+if \(hud && !hud\.isDestroyed\(\)\) \{\n(\s+\/\/.*\n)*\s+if \(handoff\) handFront\(\);\n\s+if \(hud\.isVisible\(\)\) hud\.hide\(\);/,
  );
  assert.match(
    hideBranch.slice(0, 800),
    /if \(hud\.isAlwaysOnTop\(\)\) hud\.setAlwaysOnTop\(false\)/,
  );
  assert.match(
    place,
    /hudKeeper\.showing\(true\);[\s\S]{0,300}applyHudOrder\(hud, plan, \{/,
  );
  assert.match(
    main,
    /own\.on\("show", \(\) => \{\n\s+if \(!current\(\) \|\| hudKeeper\.appeared\(\) !== "stale"\) return;/,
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
    /window\.on\("restore", \(\) => \{\n\s+windowTransition\("restore"\);\n\s+lifeLog\.add\("restore"\);\n\s+player\?\.interruptHang\(\);\n\s+windowPasses\.kick\("restore"\);/,
  );
  for (const event of ["resume", "unlock-screen", "suspend", "lock-screen"])
    assert.match(main, new RegExp(`powerMonitor\\.on\\("${event}"`));
  // Recovery is a crash's, a hang is asked about; nothing is global. The
  // page's recovery lives in electron/page-recovery.mjs (its behaviour is
  // driven in tests/page-recovery.test.mjs).
  const wiring = read("electron/page-recovery.mjs");
  assert.match(wiring, /contents\.on\("render-process-gone"/);
  assert.match(wiring, /contents\.on\("unresponsive"/);
  assert.match(wiring, /contents\.on\("responsive"/);
  assert.doesNotMatch(main, /disableHardwareAcceleration/);
  assert.doesNotMatch(main, /setIgnoreMouseEvents/);
  // The questions have no parent window: a hung or covered page is never
  // also disabled by them.
  for (const box of wiring.split("dialog\n").slice(1))
    assert.match(box, /^\s+\.showMessageBox\(\{\n\s+type:/);
  // Only the HUD runs without background throttling.
  assert.equal(main.match(/backgroundThrottling: false/g).length, 1);
  // A re-check never takes focus from another application.
  const reconcile = main.slice(
    main.indexOf("function reconcileWindow("),
    main.indexOf("const restoreProbe = new RestoreProbe("),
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
  log.add("restore");
  log.add("restore-frame", { ms: 80 });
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

// Round 7 review (Codex): a failed Win32 read fell back to Electron's
// recorded focus flags, and an unread front was logged as "none".
test("frontFor: on Windows only Win32 names the front; a failed read is unknown, never Electron's flags", async () => {
  const { frontFor, hudPolicy, mayAskNow, focusFrom } =
    await import("../core/window-life.mjs");
  const ids = { main: 11n, hud: 22n, mpv: 33n, own: 100 };
  const fg = (handle, pid = 999) => ({ handle, pid, owner: null });
  // Read and named.
  assert.equal(frontFor({ native: true, read: () => fg(11n), ids }), "main");
  assert.equal(frontFor({ native: true, read: () => fg(22n), ids }), "hud");
  assert.equal(frontFor({ native: true, read: () => fg(33n), ids }), "mpv");
  assert.equal(
    frontFor({ native: true, read: () => fg(44n, 100), ids }),
    "riwaq",
  );
  assert.equal(frontFor({ native: true, read: () => fg(44n), ids }), "other");
  // An empty foreground read successfully stays "none".
  assert.equal(
    frontFor({ native: true, read: () => fg(null, 0), ids }),
    "none",
  );
  // A read that throws or answers nothing usable is "unknown", and the
  // Electron flags given beside it are never consulted (a stale "main").
  let asked = 0;
  const stale = () => {
    asked += 1;
    return { main: true, hud: true };
  };
  for (const read of [
    () => {
      throw new Error("koffi");
    },
    () => null,
    () => undefined,
    () => "main",
    () => 0,
  ])
    assert.equal(
      frontFor({ native: true, read, ids, flags: stale }),
      "unknown",
    );
  assert.equal(asked, 0, "Electron's flags never stand in for Win32");
  // Elsewhere only the flags exist; a throwing one is unknown too.
  assert.equal(frontFor({ flags: () => ({ main: true }) }), "main");
  assert.equal(frontFor({ flags: () => ({ hud: true, main: true }) }), "hud");
  assert.equal(frontFor({ flags: () => ({ riwaq: true }) }), "riwaq");
  assert.equal(frontFor({ flags: () => ({}) }), "other");
  assert.equal(
    frontFor({
      flags: () => {
        throw new Error("destroyed");
      },
    }),
    "unknown",
  );

  // What an unknown front allows: nothing.
  assert.equal(focusFrom({ separate: true, front: "unknown" }), false);
  assert.equal(focusFrom({ separate: false, front: "unknown" }), false);
  assert.equal(mayAskNow({ front: "unknown" }), false);
  const ready = { needed: true, exists: true, loaded: true, usable: true };
  for (const visible of [false, true]) {
    const plan = hudPolicy({
      ...ready,
      separate: true,
      visible,
      topmost: visible,
      front: "unknown",
    });
    assert.deepEqual(
      [plan.show, plan.topmost, plan.focus, plan.handoff, plan.reason],
      [false, false, false, false, "unknown-front"],
      `separate, visible ${visible}`,
    );
  }
  // Inside Riwaq's window the HUD stays where it is, never focused.
  const inside = hudPolicy({ ...ready, separate: false, front: "unknown" });
  assert.equal(inside.show, true);
  assert.equal(inside.focus, false);
  assert.equal(inside.topmost, false);
  // "none" read successfully keeps round 4's answer: one already over MPV
  // stays, a new one stays withdrawn.
  assert.equal(
    hudPolicy({
      ...ready,
      separate: true,
      visible: true,
      topmost: true,
      front: "none",
    }).show,
    true,
  );
  assert.equal(
    hudPolicy({ ...ready, separate: true, front: "none" }).reason,
    "no-front",
  );
});

test("main reads the front through frontFor and the diagnostic names an unread front", () => {
  const main = read("electron/main.mjs");
  assert.match(main, /return frontFor\(\{\n\s+native: true,/);
  // Electron's flags only off Windows.
  assert.match(
    main,
    /function hudFront\(native\) \{\n\s+if \(process\.platform === "win32"\)\n\s+return frontFor\(\{[\s\S]+?\}\);\n\s+return frontFor\(\{\n\s+flags:/,
  );
  const player = read("electron/player.mjs");
  assert.doesNotMatch(player, /front: front \|\| "none"/);
  assert.doesNotMatch(player, /frontAtRequest \|\| "none"/);
  const diagnose = read("electron/diagnose.mjs");
  assert.match(diagnose, /c\.decision\?\.reason === "unknown-front"/);
});
