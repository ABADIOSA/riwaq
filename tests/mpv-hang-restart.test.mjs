import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  HANG_CONFIRM,
  HANG_MAX_GAP_MS,
  MpvHangProbe,
} from "../core/window-life.mjs";
import {
  findTrack,
  restartCommands,
  restartPoint,
  trackCommands,
} from "../core/restart-state.mjs";
import { Player } from "../electron/player.mjs";
import { DEFAULT_SETTINGS } from "../core/protocol.mjs";

// Codex's 0.58 review, P1: the MPV watchdog restarted a paused viewing
// playing, could join samples across a minimise or a sleep, did not bind the
// window it judged to the viewing's own MPV, and stopped a viewing on a
// second report. It is now a diagnostic (MpvHangProbe), and every restart of
// the same viewing carries its state over (core/restart-state.mjs).

const owner = { session: 7, pid: 4242 };

test("a hang is reported once, after three samples in a row of the same MPV", () => {
  let now = 0;
  const probe = new MpvHangProbe({ now: () => now });
  probe.begin(owner);
  const sample = (hung, extra = {}) => {
    now += 2000;
    return probe.note({ owner, hung, ...extra });
  };
  assert.equal(HANG_CONFIRM, 3);
  assert.equal(sample(true), null);
  assert.equal(sample(true), null);
  assert.equal(sample(true), "hung");
  assert.equal(probe.confirmed(owner), true);
  assert.equal(sample(true), null, "reported once per episode");
  assert.equal(sample(false), "recovered");
  assert.equal(probe.confirmed(owner), false);
  // A false positive that clears between samples never reaches a report.
  assert.equal(sample(true), null);
  assert.equal(sample(false), null);
  assert.equal(sample(true), null);
  assert.equal(sample(true), null);
});

test("samples of another viewing or a retired MPV never count", () => {
  let now = 0;
  const probe = new MpvHangProbe({ now: () => now });
  probe.begin(owner);
  const retired = { session: 7, pid: 1111 };
  const older = { session: 6, pid: 4242 };
  for (let i = 0; i < 10; i++) {
    now += 2000;
    assert.equal(probe.note({ owner: retired, hung: true }), null);
    assert.equal(probe.note({ owner: older, hung: true }), null);
    assert.equal(probe.note({ owner: null, hung: true }), null);
  }
  assert.equal(probe.confirmed(retired), false);
  // Two samples of this MPV, then a new viewing: they do not carry over.
  probe.note({ owner, hung: true });
  probe.note({ owner, hung: true });
  const next = { session: 8, pid: 5555 };
  probe.begin(next);
  now += 2000;
  assert.equal(probe.note({ owner: next, hung: true }), null);
  assert.equal(probe.note({ owner, hung: true }), null);
});

test("an expired hang report cannot authorize recovery or suppress a new report", () => {
  let now = 0;
  const probe = new MpvHangProbe({ now: () => now });
  probe.begin(owner);
  const sample = (elapsed = 2000) => {
    now += elapsed;
    return probe.note({ owner, hung: true });
  };
  sample();
  sample();
  assert.equal(sample(), "hung");
  now += HANG_MAX_GAP_MS + 1;
  assert.equal(probe.confirmed(owner), false);
  assert.equal(sample(0), null);
  assert.equal(sample(), null);
  assert.equal(sample(), "hung");
});

test("a minimise, a restore, a sleep or a lock between samples starts the chain over", () => {
  let now = 0;
  const probe = new MpvHangProbe({ now: () => now });
  probe.begin(owner);
  const sample = (hung, extra = {}) => {
    now += 2000;
    return probe.note({ owner, hung, ...extra });
  };
  // Minimised: not judged, and the chain is broken.
  sample(true);
  sample(true);
  assert.equal(sample(true, { minimized: true }), null);
  assert.equal(sample(true), null);
  assert.equal(sample(true), null);
  assert.equal(sample(true), "hung");
  // Restore, wake, unlock: main interrupts the probe.
  probe.interrupt();
  assert.equal(probe.confirmed(owner), false);
  sample(true);
  sample(true);
  probe.interrupt();
  assert.equal(sample(true), null);
  assert.equal(sample(true), null);
  // A sleep the app never heard of: the gap alone starts over.
  now += HANG_MAX_GAP_MS + 1;
  assert.equal(probe.note({ owner, hung: true }), null);
  assert.equal(sample(true), null);
  assert.equal(sample(true), "hung");
});

/** A fake MPV over the player's real IPC, with a process ID. */
function harness({ failSpawnAfter = Infinity } = {}) {
  const children = [];
  const sockets = [];
  const commands = [];
  const starts = [];
  let pid = 100;
  const hung = new Set();
  const player = new Player({
    onState() {},
    onProgress() {},
    onEnded() {},
    host: {
      childHung: (p) => hung.has(p),
      syncChild: () => null,
      prepare() {},
      hide() {},
    },
    spawnProcess(exe, args) {
      const child = new EventEmitter();
      child.pid = ++pid;
      child.kill = () => queueMicrotask(() => child.emit("exit", 1));
      children.push(child);
      starts.push(args);
      if (children.length > failSpawnAfter)
        queueMicrotask(() => child.emit("error", new Error("spawn")));
      return child;
    },
    connectSocket() {
      const socket = new EventEmitter();
      const child = children.at(-1);
      const index = sockets.length;
      socket.writable = true;
      socket.destroy = () => (socket.writable = false);
      socket.write = (line) => {
        const { command, request_id } = JSON.parse(line);
        commands.push({ socket: index, command });
        if (command[0] === "quit") queueMicrotask(() => child.emit("exit", 0));
        if (command[0] === "loadfile")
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
      };
      sockets.push(socket);
      // A process that never started has no pipe to connect to.
      queueMicrotask(() =>
        socket.emit(children.length <= failSpawnAfter ? "connect" : "error"),
      );
      return socket;
    },
  });
  const say = (index, name, data) =>
    sockets[index].emit(
      "data",
      Buffer.from(
        JSON.stringify({ event: "property-change", name, data }) + "\n",
      ),
    );
  const args = {
    executable: process.execPath,
    settings: DEFAULT_SETTINGS,
    url: "https://cdn.example/video.mkv",
    meta: { id: "tt1", name: "Test", type: "movie" },
    videoId: "tt1",
  };
  return { player, children, sockets, commands, starts, args, say, hung };
}

const TRACKS = [
  { id: 1, type: "video", codec: "h264" },
  { id: 1, type: "audio", lang: "eng", codec: "aac", selected: false },
  { id: 2, type: "audio", lang: "ara", codec: "ac3", selected: true },
  { id: 1, type: "sub", lang: "eng", codec: "subrip", selected: false },
  {
    id: 2,
    type: "sub",
    lang: "ara",
    codec: "subrip",
    title: "عربي",
    selected: true,
    external: true,
    "external-filename": "https://subs.example/a.srt",
  },
  {
    id: 3,
    type: "sub",
    lang: "fra",
    codec: "ass",
    selected: false,
    "main-selection": 1,
  },
];
const NEW_FILE_TRACKS = TRACKS.filter((t) => !t.external).map((t) => ({
  ...t,
  selected: t.type === "video",
  "main-selection": undefined,
}));

/** A paused viewing at 600 s, 1.5×, volume 42, muted, Arabic audio, an
 * addon subtitle, a French second line and a 0.3 s subtitle delay. */
async function pausedViewing(h) {
  await h.player.start(h.args);
  h.player.addSubtitle("https://subs.example/a.srt", {
    key: "sub-key-1",
    label: "عربي",
    lang: "ara",
  });
  h.say(0, "time-pos", 600);
  h.say(0, "pause", true);
  h.say(0, "speed", 1.5);
  h.say(0, "volume", 42);
  h.say(0, "mute", true);
  h.say(0, "sub-delay", 0.3);
  h.say(0, "audio-delay", -0.1);
  h.say(0, "track-list", TRACKS);
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

test("a restart of a paused viewing opens paused, at the same speed, volume, mute and delays", async () => {
  const h = harness();
  await pausedViewing(h);
  await h.player.restartSame();
  const next = h.commands.filter((c) => c.socket === 1).map((c) => c.command);
  const load = next.findIndex((c) => c[0] === "loadfile");
  const before = next.slice(0, load);
  for (const expected of [
    ["set_property", "pause", true],
    ["set_property", "speed", 1.5],
    ["set_property", "volume", 42],
    ["set_property", "mute", true],
    ["set_property", "sub-delay", 0.3],
    ["set_property", "audio-delay", -0.1],
  ])
    assert.deepEqual(
      before.find((c) => c[1] === expected[1]),
      expected,
      `${expected[1]} is set before the file loads`,
    );
  // Nothing anywhere asks MPV to play.
  for (const { command } of h.commands) {
    assert.notDeepEqual(command, ["set_property", "pause", false]);
    assert.notDeepEqual(command, ["cycle", "pause"]);
  }
  assert.equal(h.player.state.pause, true, "the controls show paused at once");
  assert.ok(h.starts[1].includes("--start=600"), "from the same moment");
  assert.equal(h.player.state.videoId, "tt1");
  await h.player.stop();
});

test("a restart selects the same tracks and reloads the addon subtitle with its key, title, and language", async () => {
  const h = harness();
  await pausedViewing(h);
  await h.player.restartSame();
  const before = h.commands.length;
  // The new file's own tracks arrive after it loaded.
  h.say(1, "track-list", NEW_FILE_TRACKS);
  const after = h.commands.slice(before).map((c) => c.command);
  assert.deepEqual(
    after.find((c) => c[1] === "aid"),
    ["set_property", "aid", 2],
  );
  assert.deepEqual(
    after.find((c) => c[1] === "secondary-sid"),
    ["set_property", "secondary-sid", 3],
  );
  assert.deepEqual(
    after.find((c) => c[0] === "sub-add"),
    ["sub-add", "https://subs.example/a.srt", "select", "عربي", "ara"],
  );
  assert.equal(
    h.player.externalSubs.get("https://subs.example/a.srt")?.key,
    "sub-key-1",
    "the addon subtitle keeps its opaque key",
  );
  // Once per start: a later track list (the subtitle arriving) adds nothing.
  const count = h.commands.length;
  h.say(1, "track-list", TRACKS);
  assert.equal(
    h.commands
      .slice(count)
      .filter((c) => ["sub-add", "set_property"].includes(c.command[0])).length,
    0,
  );
  // No address reaches the state the pages see.
  assert.doesNotMatch(JSON.stringify(h.player.state), /subs\.example/);
  await h.player.stop();
});

test("subtitles turned off stay off, and a track that cannot be told apart is left to MPV", () => {
  const point = restartPoint({
    tracks: [
      { id: 1, type: "sub", lang: "eng", selected: false },
      { id: 1, type: "audio", lang: "eng", codec: "aac", selected: true },
    ],
  });
  assert.equal(point.subtitle, false);
  const { select } = trackCommands(point, [
    { id: 1, type: "audio", lang: "eng", codec: "aac" },
    { id: 1, type: "sub", lang: "eng" },
  ]);
  assert.deepEqual(select, [
    ["set_property", "aid", 1],
    ["set_property", "sid", "no"],
  ]);
  // Two candidates with the same language, title and codec: no guess.
  assert.equal(
    findTrack(
      [
        { id: 4, type: "audio", lang: "eng", codec: "aac" },
        { id: 5, type: "audio", lang: "eng", codec: "aac" },
      ],
      { id: 9, type: "audio", lang: "eng", title: "", codec: "aac" },
    ),
    null,
  );
  // A playing viewing restarts playing, with nothing to change.
  assert.deepEqual(restartCommands({ pause: false, speed: 1 }), []);
});

test("if track numbers move, a different titled track does not inherit the selection", () => {
  const ref = {
    id: 1,
    type: "audio",
    lang: "eng",
    codec: "aac",
    title: "Main",
  };
  const tracks = [
    { ...ref, title: "Commentary" },
    { ...ref, id: 2 },
  ];
  assert.equal(findTrack(tracks, ref), 2);
});

test("every automatic and viewer-asked restart keeps a paused viewing paused", async () => {
  // The surface that would not take its size (core/surface.mjs).
  const surface = harness();
  await pausedViewing(surface);
  let fixes = 0;
  surface.player.host.syncChild = () => ({
    resize: true,
    width: 10,
    height: 10,
    n: ++fixes,
  });
  surface.player.state.separate = false;
  for (let i = 0; i < 3; i++) surface.player.syncSurface();
  await flush();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(surface.children.length, 2, "the surface restarted MPV");
  assert.ok(
    surface.commands.some(
      (c) =>
        c.socket === 1 && c.command[1] === "pause" && c.command[2] === true,
    ),
  );
  surface.player.host.syncChild = () => null;
  await surface.player.stop();
  // "The picture is missing" (restartSafe) asked by the viewer.
  const safe = harness();
  await pausedViewing(safe);
  await safe.player.command({ action: "repairVideo" });
  assert.ok(
    safe.commands.some(
      (c) =>
        c.socket === 1 && c.command[1] === "pause" && c.command[2] === true,
    ),
  );
  assert.equal(safe.player.state.pause, true);
  await safe.player.stop();
});

test("the watchdog only reports a hang of this viewing's own MPV, and never restarts or stops by itself", async () => {
  const h = harness();
  await h.player.start(h.args);
  const verdicts = [];
  const effects = [];
  h.player.onHung = (v) => verdicts.push(v);
  const start = h.player.start.bind(h.player);
  const stop = h.player.stop.bind(h.player);
  h.player.start = (...a) => (effects.push("start"), start(...a));
  h.player.stop = (...a) => (effects.push("stop"), stop(...a));
  const pid = h.children[0].pid;
  // A window of another process is hung: not this viewing's.
  h.hung.add(pid + 99);
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.deepEqual(verdicts, []);
  h.hung.add(pid);
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.deepEqual(verdicts, ["hung"], "reported once");
  assert.deepEqual(effects, [], "nothing restarts or stops by itself");
  assert.equal(h.player.state.active, true);
  h.hung.delete(pid);
  h.player.checkHang();
  assert.deepEqual(verdicts, ["hung", "recovered"]);
  // MPV's own HDR window is not a child of Riwaq's: not judged.
  h.hung.add(pid);
  h.player.state.separate = true;
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.deepEqual(verdicts, ["hung", "recovered"]);
  h.player.state.separate = false;
  // Minimised: not judged, and the chain starts over.
  h.player.minimizedNow = () => true;
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.deepEqual(verdicts, ["hung", "recovered"]);
  h.player.minimizedNow = () => false;
  h.player.start = start;
  h.player.stop = stop;
  await h.player.stop();
  // After Stop nothing of that viewing is judged.
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.deepEqual(verdicts, ["hung", "recovered"]);
});

test("the recovery key restarts a reported hang as it was; otherwise it only reloads the controls", async () => {
  const h = harness();
  await pausedViewing(h);
  const events = [];
  h.player.onEvent = (e) => events.push(e.type);
  await h.player.command({ action: "repairControls" });
  assert.deepEqual(events, ["reloadControls"]);
  assert.equal(h.children.length, 1, "a healthy MPV is left alone");
  h.hung.add(h.children[0].pid);
  for (let i = 0; i < 3; i++) h.player.checkHang();
  assert.equal(h.player.hangConfirmed(), true);
  await h.player.command({ action: "repairControls" });
  assert.deepEqual(events, ["reloadControls", "restartHung"]);
  assert.equal(h.children.length, 2);
  assert.equal(h.player.state.pause, true, "still paused after the restart");
  assert.equal(h.player.hangConfirmed(), false, "a new MPV starts unjudged");
  // The retired MPV's window, still hung, never counts for the new one.
  for (let i = 0; i < 6; i++) h.player.checkHang();
  assert.equal(h.player.hangConfirmed(), false);
  await h.player.stop();
});

test("a restart that fails ends the viewing with a sentence, once", async () => {
  const h = harness({ failSpawnAfter: 1 });
  await pausedViewing(h);
  await assert.rejects(h.player.restartSame());
  assert.equal(h.player.state.active, false);
  assert.equal(h.player.state.error, "تعذّر تشغيل MPV");
  assert.equal(h.children.length, 2, "no retry loop");
  // A restart asked after the viewing ended does nothing.
  assert.equal(h.player.restartSame(), null);
});

test("main reports a hang and breaks the chain at every lifecycle change", () => {
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  const hung = main.slice(main.indexOf("player.onHung = (verdict) => {"));
  const body = hung.slice(0, hung.indexOf("\n      };"));
  assert.doesNotMatch(body, /restartSame|\.stop\(|playbackRequest\.cancel/);
  for (const event of [
    'powerMonitor.on("suspend"',
    'powerMonitor.on("resume"',
    'powerMonitor.on("lock-screen"',
    'powerMonitor.on("unlock-screen"',
    'window.on("minimize"',
    'window.on("restore"',
    'app.on("before-quit"',
  ]) {
    const at = main.indexOf(event);
    assert.ok(at > 0, event);
    assert.match(
      main.slice(at, at + 300),
      /player\?\.interruptHang\(\)/,
      `${event} interrupts the hang probe`,
    );
  }
});
