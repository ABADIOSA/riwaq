import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import {
  Player,
  PRESENT_BACKOFF_MS,
  PRESENT_FAST,
  playerArgs,
} from "../electron/player.mjs";
import { DEFAULT_SETTINGS } from "../core/protocol.mjs";
import { mpvMayActivate, presentAction } from "../core/transition.mjs";

// 0.58 round 6. Codex's native runs showed MPV's own window taking the
// foreground from another program although round 5 had spawned it with
// `windowsHide` (its first show turned into SW_HIDE) and shown it with
// SW_SHOWNA. MPV 0.41.0 (w32_common.c update_window_state) shows a window
// that is not visible with SW_SHOW, which activates it, at every
// configuration: hiding it cannot hold. A separate start on Windows now
// asks MPV for a minimised window (`--window-minimized`, whose first show
// is SW_SHOWMINNOACTIVE), and Riwaq presents it: restored without
// activation, then brought forward only if Riwaq still holds the
// foreground at that moment.
//
// The window here is a model of what Windows reports; the native behaviour
// itself is measured by scripts/test-mpv-activation-native.mjs.

/**
 * A Player over a fake MPV. `win` holds each process's window as Win32
 * would report it; MPV's own first show happens before its idle answer
 * (player/video.c handle_force_window runs vo_reconfig synchronously), so
 * by default the window is minimised when MPV answers idle.
 */
function harness({
  fronts = ["other"],
  // What MPV answers to idle-active: an object, or null for no answer.
  idleReply = { error: "success", data: true },
  // The window MPV makes before answering idle (null: none yet).
  firstShow = { visible: true, minimized: true },
  activation = "activated",
  restores = true,
  presentDelayMs = 0,
} = {}) {
  const steps = [];
  const children = [];
  const windows = [];
  const win = new Map();
  let front = 0;
  const player = new Player({
    onState() {},
    onProgress() {},
    onEnded() {},
    presentDelayMs,
    windowFront() {
      const value = fronts[Math.min(front, fronts.length - 1)];
      front += 1;
      steps.push(`front:${value}`);
      return value;
    },
    windowState(pid) {
      const w = win.get(pid);
      return w ? { ...w } : null;
    },
    presentWindow(pid, action) {
      steps.push(`present:${pid}:${action}`);
      const w = win.get(pid);
      if (!w) return "missing";
      // Windows carries it out a little later (ShowWindowAsync).
      if (restores)
        setTimeout(() => {
          if (action === "restore" && w.minimized) w.minimized = false;
          if (action === "show" && !w.visible) w.visible = true;
        }, 20);
      return "queued";
    },
    activateWindow(pid) {
      steps.push(`activate:${pid}`);
      return activation;
    },
    onWindow(info) {
      windows.push(info);
    },
    spawnProcess(exe, args, options) {
      const child = new EventEmitter();
      child.pid = 4000 + children.length;
      child.args = args;
      child.options = options;
      child.exitCode = null;
      child.kill = () => {
        child.killed = true;
        queueMicrotask(() => {
          child.exitCode = 1;
          child.emit("exit", 1);
        });
      };
      children.push(child);
      steps.push(
        `spawn:${options.windowsHide ? "hidden" : "normal"}:${
          args.includes("--window-minimized=yes") ? "minimized" : "plain"
        }`,
      );
      return child;
    },
    connectSocket() {
      const socket = new EventEmitter();
      const child = children.at(-1);
      socket.writable = true;
      socket.destroy = () => {
        socket.writable = false;
      };
      const reply = (message) =>
        queueMicrotask(() =>
          socket.emit("data", Buffer.from(JSON.stringify(message) + "\n")),
        );
      socket.write = (line) => {
        const { command, request_id } = JSON.parse(line);
        if (command[0] === "quit")
          queueMicrotask(() => {
            child.exitCode = 0;
            child.emit("exit", 0);
          });
        if (command[0] === "get_property" && command[1] === "idle-active") {
          steps.push("idle?");
          if (firstShow) win.set(child.pid, { ...firstShow });
          if (idleReply) reply({ request_id, ...idleReply });
        }
        if (command[0] === "loadfile") {
          steps.push("loadfile");
          reply({ request_id, error: "success" });
          reply({ event: "file-loaded" });
        }
      };
      queueMicrotask(() => socket.emit("connect"));
      return socket;
    },
  });
  const args = {
    executable: process.execPath,
    settings: { ...DEFAULT_SETTINGS, hdrMode: "window" },
    url: "https://cdn.example/video.mkv",
    meta: { id: "tt1", name: "Test", type: "movie" },
    videoId: "tt1",
    separate: true,
  };
  return { player, steps, children, windows, args, win };
}

const shown = (h) => h.windows.filter((w) => w.kind === "mpv-shown");

test("presentAction: wait, restore a minimised window, show a hidden one only after the idle answer", () => {
  assert.equal(presentAction({ window: null, idle: true }), "wait");
  assert.equal(
    presentAction({ window: { visible: true, minimized: true } }),
    "restore",
  );
  // Minimised means MPV's own first show has happened: restored even
  // before the idle answer.
  assert.equal(
    presentAction({ window: { visible: true, minimized: true }, idle: false }),
    "restore",
  );
  // Hidden before the idle answer: Riwaq's show could be the first
  // ShowWindow of MPV's process, so it waits.
  assert.equal(
    presentAction({ window: { visible: false, minimized: false } }),
    "wait",
  );
  assert.equal(
    presentAction({
      window: { visible: false, minimized: false },
      idle: true,
    }),
    "show",
  );
  assert.equal(
    presentAction({ window: { visible: true, minimized: false } }),
    "shown",
  );
});

test("mpvMayActivate: Riwaq at the request and at presentation, nothing else", () => {
  for (const a of ["main", "hud", "mpv"]) {
    for (const b of ["main", "hud", "mpv"])
      assert.equal(mpvMayActivate(a, b), true, `${a} → ${b}`);
    // Round 7 review: an empty foreground ("none") or an unread one
    // ("unknown", null) is not Riwaq holding it, so it authorizes nothing.
    for (const b of ["none", "unknown", "other", "riwaq", null, undefined])
      assert.equal(mpvMayActivate(a, b), false, `${a} → ${b}`);
  }
  for (const a of ["other", "riwaq", "none", "unknown", null])
    for (const b of ["main", "hud", "mpv", "none", "other"])
      assert.equal(mpvMayActivate(a, b), false, `${a} → ${b}`);
});

test("playerArgs: only a minimised separate start asks MPV for a minimised window", () => {
  const base = {
    pipe: "p",
    settings: { ...DEFAULT_SETTINGS, hdrMode: "window" },
    title: "t",
    deferLoad: true,
  };
  assert.ok(
    playerArgs({ ...base, separate: true, minimized: true }).includes(
      "--window-minimized=yes",
    ),
  );
  assert.ok(
    !playerArgs({ ...base, separate: true }).some((a) =>
      a.startsWith("--window-minimized"),
    ),
  );
  // Never inside Riwaq's window (MPV ignores it under --wid, and Riwaq
  // never asks).
  assert.ok(
    !playerArgs({ ...base, host: "123", minimized: true }).some((a) =>
      a.startsWith("--window-minimized"),
    ),
  );
  // --ontop stays (the owner's choice).
  assert.ok(
    playerArgs({ ...base, separate: true, minimized: true }).includes(
      "--ontop=yes",
    ),
  );
});

test("behind another program: minimised start, restored without activation before the load", async () => {
  const h = harness({ fronts: ["other"] });
  await h.player.start(h.args);
  // The front is read as the start is asked for and at presentation, and
  // nowhere in between (no decision is carried from before the spawn).
  assert.deepEqual(h.steps.slice(0, 3), [
    "front:other",
    "spawn:hidden:minimized",
    "idle?",
  ]);
  assert.ok(h.steps.includes("present:4000:restore"));
  assert.ok(!h.steps.some((s) => s.startsWith("activate:")));
  assert.ok(
    h.steps.indexOf("present:4000:restore") < h.steps.indexOf("loadfile"),
  );
  const start = h.windows.find((w) => w.kind === "start");
  assert.equal(start.activate, false);
  assert.equal(start.front, "other");
  assert.deepEqual(
    shown(h).map((w) => [w.result, w.activate, w.front]),
    [["shown", false, "other"]],
  );
  await h.player.stop();
});

test("asked from Riwaq and Riwaq still in front at presentation: MPV is brought forward", async () => {
  for (const front of ["main", "hud", "mpv"]) {
    const h = harness({ fronts: [front, "main"] });
    await h.player.start(h.args);
    assert.ok(h.steps.includes("spawn:hidden:minimized"), front);
    assert.ok(h.steps.includes("activate:4000"), front);
    assert.ok(
      h.steps.indexOf("activate:4000") < h.steps.indexOf("loadfile"),
      front,
    );
    assert.deepEqual(
      shown(h).map((w) => [w.result, w.activate]),
      [["activated", true]],
      front,
    );
    await h.player.stop();
  }
  // The old MPV went and Windows handed the front to Riwaq's own window:
  // still Riwaq's start (a replacement within a viewing, autoplay).
  for (const after of ["main", "hud"]) {
    const h = harness({ fronts: ["mpv", after] });
    await h.player.start(h.args);
    assert.ok(h.steps.includes("activate:4000"), after);
    await h.player.stop();
  }
});

test("round 7: an empty or unread front at presentation never activates MPV", async () => {
  // The old MPV went and left nothing in front, a transition with no
  // foreground, the secure desktop, or a Win32 read that failed: the window
  // is presented quietly (on top, `--ontop`), and the viewer's first click
  // activates it. Nothing proves the viewer is still with Riwaq.
  for (const later of ["none", "unknown"]) {
    const h = harness({ fronts: ["mpv", later] });
    await h.player.start(h.args);
    assert.ok(!h.steps.some((s) => s.startsWith("activate:")), later);
    assert.deepEqual(
      shown(h).map((w) => [w.result, w.activate, w.front]),
      [["shown", false, later]],
      later,
    );
    await h.player.stop();
  }
  // The request itself made with nothing (or nothing readable) in front.
  for (const first of ["none", "unknown"]) {
    const h = harness({ fronts: [first, "main"] });
    await h.player.start(h.args);
    assert.ok(!h.steps.some((s) => s.startsWith("activate:")), first);
    await h.player.stop();
  }
  // A front that cannot be read at all (the reader throws, or answers
  // nothing) is logged as "unknown", never as an empty foreground.
  for (const broken of [
    () => {
      throw new Error("read failed");
    },
    () => null,
  ]) {
    const h = harness({ fronts: ["main"] });
    h.player.windowFront = broken;
    await h.player.start(h.args);
    assert.ok(!h.steps.some((s) => s.startsWith("activate:")));
    assert.deepEqual(
      shown(h).map((w) => [w.result, w.activate, w.front]),
      [["shown", false, "unknown"]],
    );
    await h.player.stop();
  }
});

test("12f: the viewer leaves after the request: the front read at presentation keeps MPV back", async () => {
  // Asked from Riwaq, then another program (or one of Riwaq's dialogs)
  // took the front before MPV's window was presented.
  for (const later of ["other", "riwaq"]) {
    const h = harness({ fronts: ["main", later] });
    await h.player.start(h.args);
    assert.ok(!h.steps.some((s) => s.startsWith("activate:")), later);
    assert.deepEqual(
      shown(h).map((w) => [w.result, w.activate, w.front]),
      [["shown", false, later]],
    );
    await h.player.stop();
  }
});

test("12f: a follow cannot present the pending window during the acceptance delay", async () => {
  const h = harness({ fronts: ["main", "other"], presentDelayMs: 300 });
  const starting = h.player.start(h.args);
  try {
    for (let i = 0; i < 20 && !h.steps.includes("idle?"); i++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.ok(h.steps.includes("idle?"));
    assert.equal(h.player.keepShown(), null);
    assert.equal(h.win.get(4000).minimized, true);
    assert.ok(!h.steps.includes("loadfile"));
    await starting;
    assert.deepEqual(
      shown(h).map((w) => [w.result, w.activate, w.front]),
      [["shown", false, "other"]],
    );
    assert.ok(h.steps.includes("present:4000:restore"));
    assert.ok(h.steps.includes("loadfile"));
  } finally {
    await starting;
    await h.player.stop();
  }
});

test("the pending start does not activate again after a follow confirms presentation", async () => {
  const h = harness({ fronts: ["main"], restores: false });
  const starting = h.player.start(h.args);
  try {
    for (let i = 0; i < 20 && !h.steps.includes("present:4000:restore"); i++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.ok(h.steps.includes("present:4000:restore"));
    h.win.set(4000, { visible: true, minimized: false });
    assert.equal(h.player.keepShown(), "activated");
    await starting;
    assert.equal(h.steps.filter((step) => step === "activate:4000").length, 1);
    assert.deepEqual(
      shown(h).map(({ result }) => result),
      ["activated"],
    );
  } finally {
    await starting;
    await h.player.stop();
  }
});

test("a front that cannot be read never activates MPV", async () => {
  for (const fronts of [[null], ["main", null], [null, "main"]]) {
    const h = harness({ fronts });
    await h.player.start(h.args);
    assert.ok(h.steps.includes("spawn:hidden:minimized"), String(fronts));
    assert.ok(!h.steps.some((s) => s.startsWith("activate:")));
    await h.player.stop();
  }
});

test("Windows refusing the activation is recorded as refused", async () => {
  const h = harness({ fronts: ["main"], activation: "refused" });
  await h.player.start(h.args);
  assert.deepEqual(
    shown(h).map((w) => [w.result, w.activate]),
    [["refused", true]],
  );
  await h.player.stop();
});

test("a failed or untrue idle answer is never taken for MPV's first show", async () => {
  for (const idleReply of [
    { error: "property unavailable" },
    { error: "success", data: false },
  ]) {
    // MPV's window is hidden, not minimised: Riwaq must not show it, since
    // its show could be the first ShowWindow of MPV's process.
    const h = harness({
      idleReply,
      firstShow: { visible: false, minimized: false },
    });
    await h.player.start(h.args);
    assert.ok(!h.steps.some((s) => s.startsWith("present:")));
    assert.equal(shown(h).at(-1).result, "unconfirmed");
    // The file still loads; the window is left for the follow.
    assert.ok(h.steps.includes("loadfile"));
    assert.equal(h.player.keepShown(), "waiting");
    assert.ok(!h.steps.some((s) => s.startsWith("present:")));
    await h.player.stop();
  }
  // A minimised window proves MPV's own show happened: restored even so.
  const h = harness({ idleReply: { error: "success", data: false } });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("present:4000:restore"));
  await h.player.stop();
});

test("a hidden window after a successful idle answer is shown without activation (SW_SHOWNA)", async () => {
  const h = harness({ firstShow: { visible: false, minimized: false } });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("present:4000:show"));
  assert.equal(shown(h).at(-1).result, "shown");
  await h.player.stop();
});

test("a window MPV makes late is presented by the follow, for this start only, and once", async () => {
  const h = harness({ firstShow: null });
  await h.player.start(h.args);
  assert.equal(shown(h).at(-1).result, "missing");
  assert.ok(h.steps.includes("loadfile"));
  // MPV makes it after the load (its configuration for the file).
  h.win.set(4000, { visible: true, minimized: true });
  assert.equal(h.player.keepShown(), "presenting");
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(h.player.keepShown(), "shown");
  // Presented once: a window the viewer minimises later stays minimised.
  h.win.set(4000, { visible: true, minimized: true });
  assert.equal(h.player.keepShown(), null);
  assert.equal(h.steps.filter((s) => s === "present:4000:restore").length, 1);
  await h.player.stop();
  assert.equal(h.player.keepShown(), null);
});

test("presentation requests are throttled and keep going at a slower pace", async () => {
  const h = harness({ restores: false });
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const started = h.player.start(h.args);
    // Let the start's looks run on real timers; Windows never restores.
    await started;
    const before = h.steps.filter((s) => s.startsWith("present:")).length;
    assert.ok(before >= 1 && before <= PRESENT_FAST, String(before));
    // Fast requests, then one per PRESENT_BACKOFF_MS.
    for (let i = 0; i < PRESENT_FAST; i++) {
      now += 400;
      h.player.keepShown();
    }
    const fast = h.steps.filter((s) => s.startsWith("present:")).length;
    assert.ok(fast <= PRESENT_FAST + 1, String(fast));
    now += 400;
    h.player.keepShown();
    assert.equal(h.steps.filter((s) => s.startsWith("present:")).length, fast);
    now += PRESENT_BACKOFF_MS;
    h.player.keepShown();
    assert.equal(
      h.steps.filter((s) => s.startsWith("present:")).length,
      fast + 1,
    );
  } finally {
    Date.now = realNow;
  }
  await h.player.stop();
});

test("a newer start while MPV's idle answer is awaited: the old window is never presented and its file never loads", async () => {
  const h = harness({ idleReply: null });
  const first = h.player.start(h.args);
  const rejected = assert.rejects(first);
  await new Promise((resolve) => setTimeout(resolve, 20));
  // The newer start waits for its own idle answer (none comes here).
  const second = h.player.start({ ...h.args, videoId: "tt2" });
  const secondDone = second.catch(() => {});
  await rejected;
  assert.equal(shown(h)[0].result, "gone");
  assert.ok(!h.steps.includes("present:4000:restore"));
  assert.ok(!h.steps.some((s) => s === "activate:4000"));
  // The follow never reaches back to the retired process: only the newer
  // start's window is presented.
  h.win.set(4000, { visible: true, minimized: true });
  h.player.keepShown();
  assert.ok(!h.steps.includes("present:4000:restore"));
  assert.ok(h.steps.includes("present:4001:restore"));
  await h.player.stop();
  await secondDone;
});

test("a stop while the start is under way: nothing is presented, activated or loaded after it", async () => {
  const h = harness({ idleReply: null, fronts: ["main"] });
  const started = h.player.start(h.args);
  const rejected = assert.rejects(started);
  await new Promise((resolve) => setTimeout(resolve, 20));
  await h.player.stop();
  await rejected;
  h.win.set(4000, { visible: true, minimized: true });
  assert.equal(h.player.keepShown(), null);
  assert.ok(!h.steps.some((s) => s.startsWith("present:")));
  assert.ok(!h.steps.some((s) => s.startsWith("activate:")));
  assert.ok(!h.steps.includes("loadfile"));
});

test("an MPV that exited is never presented again", async () => {
  const h = harness({ firstShow: null });
  await h.player.start(h.args);
  h.children[0].exitCode = 3;
  h.children[0].emit("exit", 3);
  assert.equal(h.player.presenting, null);
  h.win.set(4000, { visible: true, minimized: true });
  assert.equal(h.player.keepShown(), null);
  assert.ok(!h.steps.some((s) => s.startsWith("present:")));
});

test("an internal restart decides at its own presentation", async () => {
  // Asked from Riwaq first; the reconnect happens with another program in
  // front: that start's window is not brought forward.
  const h = harness({ fronts: ["main", "main", "other", "other"] });
  await h.player.start(h.args);
  h.player.state = { ...h.player.state, active: true, position: 30 };
  await h.player.restartSame();
  const starts = h.windows.filter((w) => w.kind === "start");
  assert.equal(starts[1].origin, "restart");
  assert.equal(starts[1].activate, false);
  assert.deepEqual(
    shown(h).map((w) => [w.result, w.activate]),
    [
      ["activated", true],
      ["shown", false],
    ],
  );
  await h.player.stop();
});

test("embedded starts and starts without a presenter are unchanged", async () => {
  let h = harness({ fronts: ["other"] });
  await h.player.start({ ...h.args, separate: false });
  assert.deepEqual(h.steps.slice(0, 1), ["spawn:normal:plain"]);
  assert.deepEqual(h.windows, []);
  assert.ok(!h.steps.includes("idle?"));
  await h.player.stop();
  // Not Windows: no presenter, MPV's own window as before.
  h = harness({ fronts: ["other"] });
  h.player.presentWindow = null;
  await h.player.start(h.args);
  assert.ok(h.steps.includes("spawn:normal:plain"));
  assert.ok(!h.steps.includes("idle?"));
  assert.equal(h.windows.find((w) => w.kind === "start").activate, true);
  await h.player.stop();
});

test("source: the idle answer's data is read, and no front is read between request and presentation", () => {
  const source = readFileSync(
    new URL("../electron/player.mjs", import.meta.url),
    "utf8",
  );
  const at = source.indexOf("  async presentAtStart(");
  const body = source.slice(at, source.indexOf("\n  }\n", at));
  assert.match(body, /reply\.ok && reply\.data === true/);
  const start = source.slice(
    source.indexOf("  async start({"),
    source.indexOf("  /** Who is in front (frontRole)"),
  );
  assert.equal(start.match(/this\.front\(\)/g)?.length, 1);
  assert.doesNotMatch(start, /frontAtSpawn/);
});
