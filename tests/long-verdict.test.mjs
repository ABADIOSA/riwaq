// Issue #162's long minimised spell (scripts/test-long-minimized.mjs) is run
// only in a dedicated Windows session, and its verdict names every layer
// that lost the first press (scripts/fixtures/long-verdict.mjs).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  DEDICATED_FROM_MS,
  longVerdict,
  mayStart,
} from "../scripts/fixtures/long-verdict.mjs";

const read = (path) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

const seen = {
  sent: true,
  hit: "hud",
  acted: true,
  layers: { sameHud: true, sameDocument: true, page: { verdict: "seen" } },
};
const good = {
  mode: "paused",
  trace: true,
  foreign: true,
  windowEventsAvailable: true,
  unexpectedRestore: false,
  unexpectedEvents: false,
  observations: [{ foreground: "independent" }, { foreground: "independent" }],
  firstInput: seen,
  pausedAfterRestore: true,
  viewing: { active: true },
};

test("an hour-long spell starts only on the operator's dedicated-session statement", () => {
  assert.equal(DEDICATED_FROM_MS, 600000);
  assert.deepEqual(mayStart({ holdMs: 60 * 60000, dedicated: false }), {
    ok: false,
    reason: "needs-dedicated-session",
  });
  assert.deepEqual(mayStart({ holdMs: 60 * 60000, dedicated: true }), {
    ok: true,
  });
  // A short rehearsal needs no statement.
  assert.deepEqual(mayStart({ holdMs: 2 * 60000, dedicated: false }), {
    ok: true,
  });
  assert.equal(mayStart({ holdMs: NaN, dedicated: true }).reason, "minutes");
  assert.equal(mayStart({ holdMs: 0, dedicated: true }).reason, "minutes");
});

test("a traced viewing run passes only when the page saw the press", () => {
  assert.deepEqual(longVerdict(good), { pass: true, reasons: [] });
  for (const [verdict, reason] of [
    ["missing", "page-missing"],
    ["unreported", "page-unreported"],
    [undefined, "page-unreported"],
  ]) {
    const result = longVerdict({
      ...good,
      firstInput: {
        ...seen,
        layers: { ...seen.layers, page: verdict ? { verdict } : null },
      },
    });
    assert.equal(result.pass, false);
    assert.deepEqual(result.reasons, [reason]);
  }
  // A different HUD generation or a reloaded page proves nothing about the press.
  assert.deepEqual(
    longVerdict({
      ...good,
      firstInput: { ...seen, layers: { ...seen.layers, sameHud: false } },
    }).reasons,
    ["hud-changed"],
  );
  assert.deepEqual(
    longVerdict({
      ...good,
      firstInput: { ...seen, layers: { ...seen.layers, sameDocument: false } },
    }).reasons,
    ["hud-page-reloaded"],
  );
  // `--no-trace` judges the action alone.
  assert.equal(
    longVerdict({
      ...good,
      trace: false,
      firstInput: { ...seen, layers: null },
    }).pass,
    true,
  );
});

test("every lost layer is named", () => {
  const result = longVerdict({
    ...good,
    windowEventsAvailable: false,
    unexpectedRestore: true,
    unexpectedEvents: true,
    observations: [{ foreground: "independent" }, { foreground: "riwaq-hud" }],
    firstInput: { sent: false, acted: false, layers: null },
    pausedAfterRestore: false,
    viewing: { active: false },
  });
  assert.equal(result.pass, false);
  assert.deepEqual(result.reasons, [
    "window-events-unavailable",
    "unexpected-restore",
    "unexpected-event",
    "independent-lost-foreground",
    "first-press-not-sent",
    "first-press-did-not-act",
    "not-paused-after-restore",
    "viewing-ended",
    "hud-changed",
  ]);
  assert.deepEqual(
    longVerdict({ ...good, firstInput: { ...seen, hit: "4242" } }).reasons,
    ["first-press-missed-window"],
  );
});

test("browsing needs the main window's press to act, with no HUD layers", () => {
  assert.deepEqual(
    longVerdict({
      ...good,
      mode: "browse",
      foreign: false,
      firstInput: { sent: true, hit: "main", acted: true, layers: null },
      pausedAfterRestore: undefined,
      viewing: undefined,
    }),
    { pass: true, reasons: [] },
  );
});

test("the harness uses this verdict and the session statement", () => {
  const harness = read("../scripts/test-long-minimized.mjs");
  assert.match(harness, /mayStart\(\{ holdMs, dedicated \}\)/);
  assert.match(harness, /result\.pass = verdict\.pass;/);
  assert.match(harness, /environment: \{ dedicated, \.\.\.sessionFacts\(\) \}/);
  // It never sleeps, locks or wakes the machine itself.
  assert.doesNotMatch(
    harness,
    /SetSuspendState|LockWorkStation|SetThreadExecutionState/,
  );
});
