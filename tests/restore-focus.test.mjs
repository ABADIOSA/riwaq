import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  LifeLog,
  RESTORE_STALL_MS,
  RestoreProbe,
  hudPolicy,
} from "../core/window-life.mjs";

// Codex's 0.58 review, P2: the restore probe measures a frame callback, not
// a picture on screen, and must say so; a merged or cancelled measurement
// must not be read as a time; the re-checks after a restore go through
// placeHud, which can focus or raise the HUD, and must never do either over
// another program.

function probeWith({ answer, minimized = () => false } = {}) {
  let now = 0;
  const timers = [];
  const log = new LifeLog();
  const stalls = [];
  const probe = new RestoreProbe({
    ask: answer,
    minimized,
    log: (kind, data) => log.add(kind, data),
    stalled: (ms) => stalls.push(ms),
    now: () => now,
    timers: {
      setTimeout: (fn, ms) => {
        const t = { fn, at: now + ms };
        timers.push(t);
        return t;
      },
      clearTimeout: (t) => {
        const i = timers.indexOf(t);
        if (i >= 0) timers.splice(i, 1);
      },
    },
  });
  return {
    probe,
    log,
    stalls,
    tick(ms) {
      now += ms;
      for (const t of [...timers])
        if (t.at <= now) {
          timers.splice(timers.indexOf(t), 1);
          t.fn();
        }
    },
    get pending() {
      return timers.length;
    },
  };
}
const kinds = (log) => log.list().map((e) => e.kind);

test("a frame callback is recorded as one, with its time", async () => {
  let answer;
  const p = probeWith({ answer: () => new Promise((r) => (answer = r)) });
  const run = p.probe.run();
  p.tick(37);
  await Promise.resolve();
  answer("frame");
  assert.equal(await run, "frame");
  assert.deepEqual(kinds(p.log), ["restore-frame"]);
  assert.equal(p.log.list()[0].ms, 37);
  assert.equal(p.log.summary().frameMs.max, 37);
  assert.equal(p.pending, 0);
});

test("a page that answers without a frame, or not at all, is told apart", async () => {
  const quiet = probeWith({ answer: async () => "timer" });
  await quiet.probe.run();
  assert.deepEqual(kinds(quiet.log), ["restore-no-frame"]);
  assert.equal(
    quiet.log.summary().frameMs.samples,
    0,
    "not counted as a frame",
  );
  const stuck = probeWith({ answer: () => new Promise(() => {}) });
  const run = stuck.probe.run();
  await Promise.resolve();
  stuck.tick(RESTORE_STALL_MS);
  assert.equal(await run, "stalled");
  assert.deepEqual(kinds(stuck.log), ["restore-stalled"]);
  assert.deepEqual(stuck.stalls, [RESTORE_STALL_MS]);
});

test("a restore during a probe is merged, and a gone page or a new minimise cancels it", async () => {
  let answer;
  const p = probeWith({ answer: () => new Promise((r) => (answer = r)) });
  const first = p.probe.run();
  assert.equal(await p.probe.run(), "merged");
  await Promise.resolve();
  answer("frame");
  await first;
  assert.deepEqual(kinds(p.log), ["restore-merged", "restore-frame"]);
  // The page went away or reloaded while the probe was out.
  const gone = probeWith({
    answer: async () => {
      throw new Error("Script failed to execute");
    },
  });
  await gone.probe.run();
  assert.deepEqual(gone.log.list(), [
    { at: gone.log.list()[0].at, kind: "restore-cancelled", reason: "page" },
  ]);
  // Minimised again before the answer: no time is recorded.
  const again = probeWith({
    answer: async () => "frame",
    minimized: () => true,
  });
  await again.probe.run();
  assert.equal(again.log.list()[0].reason, "minimized");
  assert.equal(again.log.list()[0].ms, undefined);
  assert.equal(again.log.summary().frameMs.samples, 0);
});

test("a timeout after minimising again does not count as a renderer stall", async () => {
  let minimized = false;
  const p = probeWith({
    answer: () => new Promise(() => {}),
    minimized: () => minimized,
  });
  const run = p.probe.run();
  await Promise.resolve();
  minimized = true;
  p.tick(RESTORE_STALL_MS);
  await run;
  assert.deepEqual(kinds(p.log), ["restore-cancelled"]);
  assert.equal(p.log.list()[0].reason, "minimized");
  assert.deepEqual(p.stalls, []);
});

test("the HUD takes the focus only from Riwaq's own windows, and no placement raises it over another program", () => {
  // Another program (or nothing) is in front: no focus, no raise, on any
  // placement (Codex's second 0.58 review, P2: the 400 ms follow-up used to
  // raise; round 4: who is in front comes from Win32, not Electron).
  for (const separate of [false, true])
    for (const visible of [false, true])
      for (const topmost of [false, true])
        for (const front of ["other", "none", "riwaq"]) {
          const plan = hudPolicy({
            needed: true,
            separate,
            visible,
            topmost,
            front,
          });
          assert.equal(plan.focus, false);
          assert.equal(plan.handoff, false);
          assert.notEqual(
            plan.stack,
            "top",
            `${separate} ${visible} ${topmost}`,
          );
          if (separate)
            assert.equal(
              plan.show,
              front !== "other" && visible && topmost,
              `${front} ${visible} ${topmost}`,
            );
        }
  // Riwaq's main window is in front: the HUD takes the focus before the
  // first press (docs/PLAYER-INPUT-2026-10-15.md).
  const main = hudPolicy({ needed: true, visible: true, front: "main" });
  assert.equal(main.show && main.focus, true);
  assert.equal(main.stack, null);
  // Already focused: nothing to transfer.
  assert.equal(hudPolicy({ needed: true, front: "hud" }).focus, false);
  // MPV's own window counts only in the separate layout.
  assert.equal(hudPolicy({ needed: true, front: "mpv" }).focus, false);
  for (const front of ["mpv", "main"]) {
    const plan = hudPolicy({ needed: true, separate: true, front });
    assert.equal(plan.stack, "top");
    assert.equal(plan.focus, true);
  }
  const held = hudPolicy({ needed: true, separate: true, front: "hud" });
  assert.equal(held.stack, "top");
  assert.equal(held.focus, false);
});

test("main's placement and re-checks follow the plan, and nothing restore-driven raises the main window", () => {
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  const place = main.slice(
    main.indexOf("function placeHud("),
    main.indexOf("function reconcileWindow("),
  );
  // Every focus and every change of the HUD's order comes from the plan,
  // and the main window takes the front only through the plan's handoff.
  // Round 5: the transfer and the handoff run inside core/transition.mjs
  // runPlacement, only when the plan asks and the foreground read again
  // right before still allows it (tests/transition.test.mjs).
  assert.equal(place.match(/hud\.focus\(\)/g).length, 1);
  assert.match(place, /focus: \(\) => \{\n\s+try \{\n\s+hud\.focus\(\);/);
  assert.match(place, /applyHudOrder\(hud, plan, \{/);
  assert.equal(place.match(/handFront\(\)/g).length, 1);
  assert.match(place, /if \(handoff\) handFront\(\);/);
  assert.doesNotMatch(place, /window\.focus\(\)/);
  assert.doesNotMatch(
    place,
    /hud\.moveTop\(\)|setAlwaysOnTop\(true|setAlwaysOnTop\(separate/,
  );
  const reconcile = main.slice(
    main.indexOf("function reconcileWindow("),
    main.indexOf("const restoreProbe = new RestoreProbe("),
  );
  assert.match(reconcile, /placeHud\(reason\);/);
  assert.doesNotMatch(
    reconcile,
    /window\.(focus|show|restore|moveTop)\(|setAlwaysOnTop\(true/,
  );
  // The HUD stays focusable and MPV never drags (CLAUDE.md invariants).
  assert.match(main, /focusable: true,/);
  const player = readFileSync(
    fileURLToPath(new URL("../electron/player.mjs", import.meta.url)),
    "utf8",
  );
  assert.match(player, /"--window-dragging=no"/);
  assert.doesNotMatch(main, /disableHardwareAcceleration/);
  assert.equal(main.match(/backgroundThrottling: false/g).length, 1);
});
