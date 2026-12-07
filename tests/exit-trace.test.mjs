import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  EXIT_REASONS,
  ExitTrace,
  cleanExitRecord,
} from "../core/exit-trace.mjs";

// 0.58 round 5: Codex saw Riwaq exit with code 0 during a long background
// spell, the window restored by real input moments before. The exit trace
// names the path that ran (native runs only) and the next start reads it.

test("ExitTrace: the next start reads which path ended the last run", () => {
  let now = Date.parse("2026-12-03T03:00:00.000Z");
  const saved = [];
  const first = new ExitTrace({
    version: "0.58.0",
    now: () => now,
    save: (t) => saved.push(t),
  });
  assert.equal(first.begin(null), null);
  first.mark("minimize");
  now += 195000;
  first.mark("restore");
  now += 14000;
  first.note("sys-close");
  first.note("window-close");
  first.note("window-close"); // repeated, one entry
  first.note("before-quit");
  first.end();
  const second = new ExitTrace({ version: "0.58.0", now: () => now });
  const previous = second.begin(saved.at(-1));
  assert.equal(previous.seen, true);
  assert.deepEqual(
    previous.reasons.map((r) => r.reason),
    ["sys-close", "window-close", "before-quit"],
  );
  assert.equal(previous.marks.minimize.count, 1);
  assert.equal(previous.marks.restore.at, "2026-12-03T03:03:15.000Z");
});

test("ExitTrace: a run that never reached will-quit is reported as unseen, never given a cause", () => {
  const saved = [];
  const run = new ExitTrace({ save: (t) => saved.push(t) });
  run.begin(null);
  run.mark("suspend");
  const next = new ExitTrace();
  const previous = next.begin(saved.at(-1));
  assert.equal(previous.seen, false);
  assert.deepEqual(previous.reasons, []);
  assert.equal(previous.ended, null);
});

test("cleanExitRecord keeps fixed words and times only", () => {
  const record = cleanExitRecord({
    started: "2026-12-03T03:00:00.000Z",
    version: "0.58.0",
    reasons: [
      { reason: "window-close", at: "2026-12-03T03:00:01.000Z" },
      { reason: "C:\\Users\\someone", at: "2026-12-03T03:00:02.000Z" },
      { reason: "uncaught", at: "yesterday" },
    ],
    marks: { minimize: { at: "2026-12-03T03:00:00.500Z", count: 2 }, x: {} },
    title: "a film",
    ended: "not a time",
  });
  assert.deepEqual(record.reasons, [
    { reason: "window-close", at: "2026-12-03T03:00:01.000Z" },
  ]);
  assert.deepEqual(Object.keys(record.marks), ["minimize"]);
  assert.equal(record.ended, null);
  assert.equal("title" in record, false);
  assert.equal(cleanExitRecord({ started: "x" }), null);
  assert.equal(new ExitTrace().begin("{not json"), null);
  assert.equal(new ExitTrace().note("idle"), false);
  assert.ok(!EXIT_REASONS.includes("idle"), "time since input is not a cause");
});

test("main writes the exit trace only when RIWAQ_EXIT_TRACE=1, and every quit path names itself", () => {
  const main = readFileSync(
    new URL("../electron/main.mjs", import.meta.url),
    "utf8",
  );
  assert.match(
    main,
    /const exitTraceOn = process\.env\.RIWAQ_EXIT_TRACE === "1";/,
  );
  assert.match(main, /if \(!exitTraceOn \|\| exitTrace\) return;/);
  // The window hooks exist only with the trace on.
  const hooks = main.slice(main.indexOf("if (exitTraceOn && process.platform"));
  assert.match(hooks.slice(0, 400), /hookWindowMessage\(0x0010/);
  for (const reason of [
    "close-button",
    "window-close",
    "query-session-end",
    "session-end",
    "power-shutdown",
    "update-install",
    "relaunch",
    "startup-failed",
    "renderer-gone",
    "uncaught",
    "before-quit",
    "sys-close",
    "wm-close",
  ])
    assert.match(main, new RegExp(`exitNote\\("${reason}"\\)`), reason);
  assert.match(
    main,
    /app\.on\("will-quit", \(\) => \{\s*exitTrace\?\.end\(\);/,
  );
  // Nothing about closing changes: the trace only records.
  assert.match(main, /app\.on\("window-all-closed", \(\) => app\.quit\(\)\);/);
});

test("ExitTrace (round 6): the paths that asked for a restore are marked, only inside the trace's own hook or at Riwaq's own show", () => {
  let now = Date.parse("2026-12-04T03:00:00.000Z");
  const saved = [];
  const run = new ExitTrace({ now: () => now, save: (t) => saved.push(t) });
  run.begin(null);
  for (const kind of ["sys-restore", "second-instance", "own-show"]) {
    now += 1000;
    run.mark(kind);
  }
  run.mark("sys-restore");
  const back = cleanExitRecord(JSON.parse(saved.at(-1)));
  assert.equal(back.marks["sys-restore"].count, 2);
  assert.equal(back.marks["second-instance"].count, 1);
  assert.equal(back.marks["own-show"].at, "2026-12-04T03:00:03.000Z");
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  // SC_RESTORE is read inside the trace's WM_SYSCOMMAND hook, which exists
  // only with RIWAQ_EXIT_TRACE=1.
  const hooks = main.slice(main.indexOf("if (exitTraceOn && process.platform"));
  assert.match(
    hooks.slice(0, 900),
    /if \(command === 0xf120\) exitMark\("sys-restore"\);/,
  );
  assert.match(
    main,
    /app\.on\("second-instance", \(\) => \{[\s\S]{0,120}exitMark\("second-instance"\);/,
  );
  assert.equal(
    main.match(/exitMark\("own-show"\);\n\s+window\?\.show\(\);/g)?.length,
    2,
  );
});
