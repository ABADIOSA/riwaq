import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { Player, QUIET_SHOW_TRIES } from "../electron/player.mjs";
import { DEFAULT_SETTINGS } from "../core/protocol.mjs";

// 0.58 round 5: MPV's own window took the foreground from another program
// when a viewing was replaced behind it (Codex's scenario 12). A start of
// the separate layout is quiet unless Riwaq is in front: MPV's first
// ShowWindow is turned into SW_HIDE (windowsHide) and Riwaq shows the window
// without activation after MPV's idle window exists, before the file loads.

function harness({ fronts = [], shows = [], idleReply = true } = {}) {
  const steps = [];
  const children = [];
  const windows = [];
  let front = 0;
  let show = 0;
  const player = new Player({
    onState() {},
    onProgress() {},
    onEnded() {},
    windowFront() {
      const value = fronts[Math.min(front, fronts.length - 1)];
      front += 1;
      steps.push(`front:${value}`);
      return value;
    },
    showWindow(pid) {
      const value = shows[Math.min(show, shows.length - 1)] ?? "shown";
      show += 1;
      steps.push(`show:${pid}:${value}`);
      return value;
    },
    onWindow(info) {
      windows.push(info);
    },
    spawnProcess(exe, args, options) {
      const child = new EventEmitter();
      child.pid = 4000 + children.length;
      child.kill = () => {
        child.killed = true;
        queueMicrotask(() => child.emit("exit", 1));
      };
      children.push(child);
      steps.push(`spawn:${options.windowsHide ? "hidden" : "normal"}`);
      return child;
    },
    connectSocket() {
      const socket = new EventEmitter();
      const child = children.at(-1);
      socket.writable = true;
      socket.destroy = () => {
        socket.writable = false;
      };
      socket.write = (line) => {
        const { command, request_id } = JSON.parse(line);
        if (command[0] === "quit") queueMicrotask(() => child.emit("exit", 0));
        if (command[0] === "get_property" && command[1] === "idle-active") {
          steps.push("idle?");
          if (idleReply)
            queueMicrotask(() =>
              socket.emit(
                "data",
                Buffer.from(
                  JSON.stringify({ request_id, error: "success", data: true }) +
                    "\n",
                ),
              ),
            );
        }
        if (command[0] === "loadfile") {
          steps.push("loadfile");
          queueMicrotask(() =>
            socket.emit(
              "data",
              Buffer.from(
                JSON.stringify({ request_id, error: "success" }) +
                  "\n" +
                  JSON.stringify({ event: "file-loaded" }) +
                  "\n",
              ),
            ),
          );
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
  return { player, steps, children, windows, args };
}

test("a separate start behind another program is quiet: hidden first show, shown without activation before the load", async () => {
  const h = harness({ fronts: ["other"] });
  await h.player.start(h.args);
  assert.deepEqual(h.steps, [
    "front:other",
    "front:other",
    "spawn:hidden",
    "idle?",
    "show:4000:shown",
    "loadfile",
  ]);
  assert.deepEqual(
    h.windows.map((w) => [w.kind, w.activate ?? w.result]),
    [
      ["start", false],
      ["mpv-shown", "shown"],
    ],
  );
  assert.equal(h.windows[0].front, "other");
  assert.equal(h.windows[0].origin, "play");
  await h.player.stop();
});

test("a separate start from Riwaq's own window keeps MPV's activation", async () => {
  for (const front of ["main", "hud", "mpv"]) {
    const h = harness({ fronts: [front] });
    await h.player.start(h.args);
    assert.ok(h.steps.includes("spawn:normal"), front);
    assert.ok(!h.steps.some((s) => s.startsWith("show:")), front);
    assert.ok(!h.steps.includes("idle?"), front);
    assert.equal(h.windows[0].activate, true);
    // Never shown by Riwaq afterwards either.
    assert.equal(h.player.keepShown(), null);
    await h.player.stop();
  }
});

test("the front is read again right before the spawn", async () => {
  // The viewer moved to another program while the old MPV was closing.
  let h = harness({ fronts: ["mpv", "other"] });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("spawn:hidden"));
  await h.player.stop();
  // The old MPV went and left nothing in front: still Riwaq's start.
  h = harness({ fronts: ["mpv", "none"] });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("spawn:normal"));
  await h.player.stop();
  // A dialog of Riwaq's own came up: MPV does not take it from the dialog.
  h = harness({ fronts: ["main", "riwaq"] });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("spawn:hidden"));
  await h.player.stop();
});

test("an internal restart behind another program is quiet and says so", async () => {
  const h = harness({ fronts: ["main", "main", "other"] });
  await h.player.start(h.args);
  h.player.state = { ...h.player.state, active: true, position: 30 };
  await h.player.restartSame();
  const second = h.windows.filter((w) => w.kind === "start")[1];
  assert.equal(second.origin, "restart");
  assert.equal(second.activate, false);
  await h.player.stop();
});

test("embedded starts and unreadable fronts never change how MPV starts", async () => {
  let h = harness({ fronts: ["other"] });
  await h.player.start({ ...h.args, separate: false });
  assert.deepEqual(h.steps.slice(0, 1), ["spawn:normal"]);
  assert.deepEqual(h.windows, []);
  await h.player.stop();
  h = harness({ fronts: [null] });
  await h.player.start(h.args);
  assert.ok(h.steps.includes("spawn:normal"));
  assert.ok(!h.steps.includes("idle?"));
  await h.player.stop();
});

test("a window MPV has not made yet is looked for a bounded number of times", async () => {
  const h = harness({
    fronts: ["other"],
    shows: ["missing", "missing", "shown"],
  });
  await h.player.start(h.args);
  const shows = h.steps.filter((s) => s.startsWith("show:"));
  assert.equal(shows.length, 3);
  assert.ok(h.steps.indexOf("show:4000:shown") < h.steps.indexOf("loadfile"));
  await h.player.stop();
  const never = harness({ fronts: ["other"], shows: ["missing"] });
  await never.player.start(never.args);
  assert.equal(
    never.steps.filter((s) => s.startsWith("show:")).length,
    QUIET_SHOW_TRIES,
  );
  assert.equal(never.windows.at(-1).result, "missing");
  // It still loads: the follow (keepShown) shows the window once MPV makes it.
  assert.ok(never.steps.includes("loadfile"));
  await never.player.stop();
});

test("a newer start while the quiet window is awaited never loads the old file", async () => {
  const h = harness({ fronts: ["other"], idleReply: false });
  const first = h.player.start(h.args);
  const rejected = assert.rejects(first);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const second = h.player.start({ ...h.args, videoId: "tt2" });
  await rejected;
  // The old start's wait ends with the newer start (its socket is retired).
  await second.catch(() => {});
  assert.equal(
    h.windows.filter((w) => w.kind === "mpv-shown")[0].result,
    "gone",
  );
  await h.player.stop();
});

test("keepShown shows only a quietly started window, only after MPV's idle reply, never a minimised one", async () => {
  const h = harness({
    fronts: ["other"],
    shows: ["shown", "visible", "minimized", "shown"],
  });
  await h.player.start(h.args);
  assert.equal(h.player.keepShown(), "visible");
  assert.equal(h.player.keepShown(), "minimized");
  assert.equal(h.player.keepShown(), "shown");
  assert.deepEqual(
    h.windows.filter((w) => w.kind === "mpv-shown").map((w) => w.result),
    ["shown", "late"],
  );
  await h.player.stop();
  assert.equal(h.player.keepShown(), null);
  const source = readFileSync(
    new URL("../electron/player.mjs", import.meta.url),
    "utf8",
  );
  // The ready mark is set only after the idle reply, so Riwaq's show is
  // never the first ShowWindow of MPV's process.
  const quietly = source.slice(source.indexOf("  async showQuietly("));
  assert.ok(
    quietly.indexOf('"idle-active"') < quietly.indexOf("this.showWindow("),
  );
  assert.ok(
    quietly.indexOf('"idle-active"') <
      quietly.indexOf("this.quietReady = child"),
  );
});
