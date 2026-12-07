// The independent foreground observer used by the native fixtures (0.58
// round 7 review): its lines, when a trace may carry a verdict, its start
// and stop with a stand-in process, and scenario 3's classification. The
// observer itself (scripts/fixtures/foreground-observer-child.mjs) needs
// Windows; everything it reports is judged here.
import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  MAX_GAP_MS,
  classifyRestore,
  foregroundTimeline,
  observerVerdict,
  parseObserverLine,
  startForegroundObserver,
  tickAfter,
} from "../scripts/fixtures/foreground-trace.mjs";

const line = (v) => JSON.stringify(v);

test("observer lines keep handles, process IDs, classes and ticks only", () => {
  assert.deepEqual(
    parseObserverLine(
      line({
        t: "fg",
        tick: 1000,
        recv: 1003,
        seq: 1,
        hwnd: "1313774",
        pid: 21756,
        cls: "WindowsForms10.Window",
        root: true,
        title: "never kept",
      }),
    ),
    {
      t: "fg",
      tick: 1000,
      seq: 1,
      hwnd: "1313774",
      pid: 21756,
      cls: "WindowsForms10.Window",
      root: true,
      recv: 1003,
    },
  );
  // A class with characters outside printable ASCII, a handle that is not
  // a number, a negative process ID: neutral values, never the text.
  const odd = parseObserverLine(
    line({ t: "fg", tick: 5, seq: 1, hwnd: "x", pid: -1, cls: "ä\n" }),
  );
  assert.equal(odd.hwnd, "0");
  assert.equal(odd.pid, 0);
  assert.equal(odd.cls, "");
  for (const bad of [
    "not json",
    line({ t: "fg" }),
    line({ t: "fg", tick: -1 }),
    line({ t: "fg", tick: 2 ** 32 }),
    line({ t: "key", tick: 1 }),
    line(null),
  ])
    assert.equal(parseObserverLine(bad), null, bad);
  assert.equal(
    parseObserverLine(line({ t: "error", tick: 1, reason: "Hook Refused!" }))
      .reason,
    "unknown",
  );
});

const beatsFrom = (from, to, step = 100) => {
  const out = [];
  for (let t = from + step, i = 1; t < to; t += step, i++)
    out.push({ t: "beat", tick: t >>> 0, seq: i, fg: "1", pid: 1 });
  return out;
};
const traceOf = ({ ready = 1000, end = 5000, events = [], beats } = {}) => ({
  ready: ready === null ? null : { t: "ready", tick: ready },
  end: end === null ? null : { t: "end", tick: end, events: events.length },
  beats: beats ?? beatsFrom(ready ?? 0, end ?? 0),
  events,
  errors: [],
  truncated: false,
});

test("a trace carries a verdict only if it started before, pumped throughout and ended after", () => {
  const events = [
    { t: "fg", tick: 2000, seq: 1, hwnd: "7" },
    { t: "fg", tick: 2500, seq: 2, hwnd: "8" },
  ];
  assert.deepEqual(
    observerVerdict(traceOf({ events }), { fromTick: 1500, toTick: 4000 })
      .complete,
    true,
  );
  assert.equal(observerVerdict(null).reason, "not-started");
  assert.equal(
    observerVerdict(traceOf({ ready: null }), { fromTick: 1500 }).reason,
    "not-started",
  );
  // Ready only after the request: a switch before it could be missing.
  const late = observerVerdict(traceOf({ ready: 1600 }), {
    fromTick: 1500,
    toTick: 4000,
  });
  assert.equal(late.reason, "started-late");
  assert.equal(late.lateMs, 100);
  // Stopped before the end of the interval, or never said it ended.
  assert.equal(
    observerVerdict(traceOf({ end: 3900 }), { fromTick: 1500, toTick: 4000 })
      .reason,
    "ended-early",
  );
  assert.equal(
    observerVerdict(traceOf({ end: null }), { fromTick: 1500 }).reason,
    "ended-early",
  );
  // The observer stopped pumping for a moment.
  const gap = traceOf();
  gap.beats = gap.beats.filter((b) => b.tick < 2000 || b.tick > 2000 + 500);
  const v = observerVerdict(gap, { fromTick: 1500, toTick: 4000 });
  assert.equal(v.reason, "heartbeat-gap");
  assert.ok(v.gapMs > MAX_GAP_MS);
  // An event line lost between two others, or fewer lines than it sent.
  assert.equal(
    observerVerdict(
      traceOf({
        events: [
          { tick: 2000, seq: 1 },
          { tick: 2100, seq: 3 },
        ],
      }),
      { fromTick: 1500, toTick: 4000 },
    ).reason,
    "sequence-gap",
  );
  const short = traceOf({ events: [{ tick: 2000, seq: 1 }] });
  short.end.events = 2;
  assert.equal(
    observerVerdict(short, { fromTick: 1500, toTick: 4000 }).reason,
    "sequence-gap",
  );
  const refused = traceOf();
  refused.errors = [{ t: "error", reason: "hook-refused" }];
  assert.equal(observerVerdict(refused).reason, "hook-refused");
  const truncated = traceOf();
  truncated.truncated = true;
  assert.equal(observerVerdict(truncated).reason, "truncated");
});

test("tick comparisons hold across GetTickCount's rollover", () => {
  const before = 0xfffffff0;
  const after = 0x10;
  assert.equal(tickAfter(after, before), true);
  assert.equal(tickAfter(before, after), false);
  const t = traceOf({ ready: before, end: after, beats: [] });
  t.beats = [{ tick: 0xffffffff >>> 0 }, { tick: 0x5 }];
  assert.equal(
    observerVerdict(t, { fromTick: 0xfffffff8, toTick: 0x8 }).complete,
    true,
  );
});

/** A stand-in for the observer's process. */
function fakeChild(script) {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.killed = false;
  child.kill = () => {
    child.killed = true;
    child.stdout.end();
    setImmediate(() => child.emit("exit", null));
  };
  setImmediate(() => script(child));
  return child;
}

test("the observer is used only once it says ready, and stops after a drain", async () => {
  let stopFile;
  const run = await startForegroundObserver({
    spawnChild: ([file]) => {
      stopFile = file;
      return fakeChild((child) => {
        child.stdout.write(
          line({ t: "ready", tick: 100, seq: 0, fg: "9" }) + "\n",
        );
        child.stdout.write(
          line({ t: "fg", tick: 150, seq: 1, hwnd: "7", pid: 4 }) +
            "\n" +
            line({ t: "beat", tick: 200, seq: 1, fg: "7" }),
        );
        child.stdout.write("\n");
        const poll = setInterval(() => {
          if (!existsSync(stopFile)) return;
          clearInterval(poll);
          child.stdout.write(
            line({ t: "end", tick: 260, seq: 2, events: 1, fg: "7" }) + "\n",
          );
          child.stdout.end();
          setImmediate(() => child.emit("exit", 0));
        }, 5);
      });
    },
  });
  assert.equal(run.ok, true);
  assert.equal(run.readyTick, 100);
  const trace = await run.stop();
  assert.equal(await run.stop(), trace, "stop is idempotent");
  assert.equal(trace.exitCode, 0);
  assert.equal(trace.events.length, 1);
  assert.equal(trace.beats.length, 1);
  assert.equal(trace.end.events, 1);
  assert.equal(existsSync(stopFile), false, "its folder is removed");
  assert.equal(
    observerVerdict(trace, { fromTick: 120, toTick: 250 }).complete,
    true,
  );
});

test("an observer that refuses, exits or never answers is reported, not used", async () => {
  const refused = await startForegroundObserver({
    spawnChild: () =>
      fakeChild((child) => {
        child.stdout.write(
          line({ t: "error", tick: 1, reason: "hook-refused" }) + "\n",
        );
        child.stdout.end();
        setImmediate(() => child.emit("exit", 2));
      }),
  });
  assert.deepEqual([refused.ok, refused.reason], [false, "hook-refused"]);
  const exited = await startForegroundObserver({
    spawnChild: () =>
      fakeChild((child) => {
        child.stdout.end();
        child.emit("exit", 3);
      }),
  });
  assert.deepEqual([exited.ok, exited.reason], [false, "exited"]);
  let silent;
  const quiet = await startForegroundObserver({
    readyMs: 50,
    stopMs: 50,
    spawnChild: () => (silent = fakeChild(() => {})),
  });
  assert.deepEqual([quiet.ok, quiet.reason], [false, "no-answer"]);
  assert.equal(silent.killed, true, "a silent observer is ended");
  assert.deepEqual(await startForegroundObserver({ platform: "linux" }), {
    ok: false,
    reason: "not-windows",
  });
});

test("the observer process hooks foreground events only, out of context, and never reads text or input", () => {
  const child = readFileSync(
    fileURLToPath(
      new URL(
        "../scripts/fixtures/foreground-observer-child.mjs",
        import.meta.url,
      ),
    ),
    "utf8",
  );
  assert.match(
    child,
    /setHook\(\s*EVENT_SYSTEM_FOREGROUND,\s*EVENT_SYSTEM_FOREGROUND,\s*null,\s*proc,\s*0,\s*0,\s*WINEVENT_OUTOFCONTEXT,/,
  );
  assert.match(child, /const WINEVENT_OUTOFCONTEXT = 0x0000;/);
  for (const never of [
    "SetWindowsHookEx",
    "GetWindowText",
    "GetCursorPos",
    "GetAsyncKeyState",
    "GetKeyState",
    "SendInput",
    "SetForegroundWindow",
  ])
    assert.ok(!child.includes(never), never);
  assert.match(child, /unhook\(hook\);/);
});

const roles = { 11: "main", 22: "hud", 33: "independent", 0: "none" };
const role = (h) => roles[h] || "other";

test("the timeline merges events, heartbeats and samples in Windows' order", () => {
  const tl = foregroundTimeline(
    {
      events: [
        { tick: 1010, recv: 1030, hwnd: "11" },
        { tick: 1020, recv: 1031, hwnd: "22" },
      ],
      beats: [
        { tick: 1000, fg: "33" },
        { tick: 1100, fg: "22" },
      ],
      samples: [{ tick: 1005, hwnd: "33" }],
    },
    role,
  );
  assert.deepEqual(
    tl.map((x) => x.who),
    ["independent", "main", "hud"],
  );
});

test("scenario 3: a restore is classified by which of Riwaq's windows came first", () => {
  const tl = (...who) => who.map((w, i) => ({ at: 1000 + i, who: w }));
  assert.equal(
    classifyRestore({ timeline: tl("independent") }).origin,
    "stayed-inactive",
  );
  const viaMain = classifyRestore({
    timeline: tl("independent", "main", "hud"),
    transitions: [
      { kind: "focus", result: "taken", front: "main", origin: "restore" },
    ],
  });
  assert.equal(viaMain.origin, "main-then-hud");
  assert.deepEqual(viaMain.focus, [
    { front: "main", origin: "restore", at: null },
  ]);
  assert.equal(
    classifyRestore({ timeline: tl("independent", "main") }).origin,
    "main-only",
  );
  assert.equal(
    classifyRestore({ timeline: tl("independent", "hud") }).origin,
    "hud-direct",
  );
  assert.equal(
    classifyRestore({
      timeline: tl("independent", "hud"),
      transitions: [{ kind: "focus", result: "taken", front: "main" }],
    }).origin,
    "hud-by-riwaq-unseen-main",
  );
  assert.equal(
    classifyRestore({ timeline: tl("independent", "mpv", "hud") }).origin,
    "mpv-direct",
  );
  // A refused or skipped transfer is not a transfer.
  assert.equal(
    classifyRestore({
      timeline: tl("independent", "hud"),
      transitions: [{ kind: "focus", result: "front-changed", front: "other" }],
    }).origin,
    "hud-direct",
  );
});
