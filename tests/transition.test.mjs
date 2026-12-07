// A viewing's window transitions (0.58 round 5, core/transition.mjs): the
// placement order with re-entry, the foreground read again before the focus
// and the handoff, MPV's activation rule, Riwaq's own dialogs over MPV's
// on-top window, and the bounded, sanitized records. Models only: the
// native acceptance is Codex's Windows run (docs/Riwaq-v0.58.0-Codex-
// Round6-Verification-Handoff-AR.md).
import test from "node:test";
import assert from "node:assert/strict";
import {
  NativeInputCounts,
  PlacementGate,
  TRACED_MESSAGES,
  TRANSITION_LIMIT,
  TransitionLog,
  cleanInputReport,
  dialogPlan,
  mpvMayActivate,
  runPlacement,
} from "../core/transition.mjs";
import { focusFrom, hudPolicy } from "../core/window-life.mjs";

/**
 * A placement environment: the foreground is a list read one entry per
 * `front()` call (the last one repeats), and every step is recorded.
 */
function env({ plan, separate = false, fronts = ["main"], overlay } = {}) {
  const steps = [];
  let i = 0;
  const e = {
    steps,
    decide: () => {
      steps.push("decide");
      return { plan, separate, overlay: true };
    },
    overlay: (on) => {
      steps.push(`overlay(${on})`);
      overlay?.();
    },
    withdraw: (p, handoff) => steps.push(`withdraw(${handoff})`),
    apply: () => {
      steps.push("apply");
      return true;
    },
    front: () => {
      const f = fronts[Math.min(i, fronts.length - 1)];
      i += 1;
      steps.push(`front:${f}`);
      return f;
    },
    focus: () => steps.push("focus"),
    cover: () => steps.push("cover"),
  };
  return e;
}

const shown = (over = {}) => ({
  show: true,
  topmost: false,
  stack: null,
  focus: false,
  covered: false,
  handoff: false,
  reason: null,
  ...over,
});

test("focusFrom: the HUD takes the focus only from Riwaq's main window, or over MPV's own window from that window too", () => {
  for (const front of ["hud", "main", "mpv", "riwaq", "other", "none"]) {
    assert.equal(focusFrom({ front }), front === "main", front);
    assert.equal(
      focusFrom({ separate: true, front }),
      front === "main" || front === "mpv",
      front,
    );
    // hudPolicy decides with the same rule.
    assert.equal(
      hudPolicy({ needed: true, visible: true, front }).focus,
      focusFrom({ front }),
    );
  }
});

test("runPlacement: a placement made inside setOverlay acts, and the outer one stops with its older plan", () => {
  const gate = new PlacementGate();
  const inner = env({ plan: shown({ focus: true }), fronts: ["main", "hud"] });
  let nested = null;
  const outer = env({
    plan: shown({ focus: true }),
    fronts: ["main"],
    overlay: () => {
      nested = runPlacement(gate, inner);
    },
  });
  const result = runPlacement(gate, outer);
  assert.equal(result.superseded, true);
  // The outer placement decided and set the overlay, nothing more.
  assert.deepEqual(outer.steps, ["decide", "overlay(true)"]);
  // The inner one carried out its own plan to the end.
  assert.equal(nested.focus, "taken");
  assert.deepEqual(inner.steps, [
    "decide",
    "overlay(true)",
    "apply",
    "front:main",
    "focus",
    "front:hud",
    "cover",
  ]);
  // Without re-entry nothing is superseded.
  const plain = env({ plan: shown() });
  assert.equal(runPlacement(gate, plain).superseded, undefined);
  assert.deepEqual(plain.steps, ["decide", "overlay(true)", "apply", "cover"]);
});

test("runPlacement: the focus moves only if the foreground read right before still allows it, and Windows' answer is recorded", () => {
  const gate = new PlacementGate();
  // Taken: the HUD is in front afterwards.
  let e = env({ plan: shown({ focus: true }), fronts: ["main", "hud"] });
  assert.equal(runPlacement(gate, e).focus, "taken");
  // Refused: Windows kept the main window in front (the F8 report: decision
  // focus:true, the HUD never focused).
  e = env({ plan: shown({ focus: true }), fronts: ["main", "main"] });
  assert.equal(runPlacement(gate, e).focus, "refused");
  assert.ok(e.steps.includes("focus"));
  // The front moved to another program between the plan and the transfer:
  // nothing is taken from it.
  for (const front of ["other", "riwaq", "none", "hud"]) {
    e = env({ plan: shown({ focus: true }), fronts: [front] });
    assert.equal(runPlacement(gate, e).focus, "front-changed", front);
    assert.ok(!e.steps.includes("focus"), front);
    assert.ok(e.steps.includes("cover"), front);
  }
  // Over MPV's window MPV's own foreground still allows it; inside Riwaq's
  // window it does not.
  e = env({ plan: shown({ focus: true }), separate: true, fronts: ["mpv"] });
  assert.notEqual(runPlacement(gate, e).focus, "front-changed");
  e = env({ plan: shown({ focus: true }), fronts: ["mpv"] });
  assert.equal(runPlacement(gate, e).focus, "front-changed");
  // A plan without focus never reads the foreground for it.
  e = env({ plan: shown() });
  assert.equal(runPlacement(gate, e).focus, null);
  assert.ok(!e.steps.some((s) => s.startsWith("front:")));
});

test("runPlacement: a withdrawal hands the foreground back only if the HUD still holds it", () => {
  const gate = new PlacementGate();
  const withdraw = (over) => ({
    show: false,
    topmost: false,
    stack: null,
    focus: false,
    covered: false,
    handoff: false,
    reason: "silent",
    ...over,
  });
  let e = env({ plan: withdraw({ handoff: true }), fronts: ["hud"] });
  assert.equal(runPlacement(gate, e).handoff, "done");
  assert.ok(e.steps.includes("withdraw(true)"));
  e = env({ plan: withdraw({ handoff: true }), fronts: ["other"] });
  assert.equal(runPlacement(gate, e).handoff, "front-changed");
  assert.ok(e.steps.includes("withdraw(false)"));
  e = env({ plan: withdraw() });
  assert.equal(runPlacement(gate, e).handoff, null);
  assert.ok(!e.steps.some((s) => s.startsWith("front:")));
  assert.ok(!e.steps.includes("apply") && !e.steps.includes("cover"));
});

test("runPlacement: a refused order neither moves the focus nor covers MPV's controller", () => {
  const e = env({ plan: shown({ focus: true, covered: true }) });
  e.apply = () => {
    e.steps.push("apply");
    return false;
  };
  const result = runPlacement(new PlacementGate(), e);
  assert.equal(result.failed, true);
  assert.ok(!e.steps.includes("focus") && !e.steps.includes("cover"));
});

test("mpvMayActivate: MPV's window may take the foreground only from Riwaq's own windows", () => {
  for (const front of ["main", "hud", "mpv"])
    assert.equal(mpvMayActivate(front, front), true, front);
  for (const front of ["other", "riwaq", "none", undefined, ""])
    assert.equal(mpvMayActivate(front, front), false, String(front));
  // Round 6: the second read is the one made at presentation. Without it
  // (never read, or unreadable) the window is never brought forward.
  for (const front of ["main", "hud", "mpv"]) {
    assert.equal(mpvMayActivate(front), false, `${front}, no second read`);
    assert.equal(mpvMayActivate(front, null), false, `${front}, unreadable`);
  }
  // Read again at presentation: a viewer who moved to another program (or
  // a dialog of Riwaq's that came up) meanwhile gets a quiet start. Round 7
  // review: nothing in front ("none") or an unread front ("unknown") no
  // longer keeps the answer either; only Riwaq's own windows do.
  assert.equal(mpvMayActivate("mpv", "none"), false);
  assert.equal(mpvMayActivate("mpv", "unknown"), false);
  assert.equal(mpvMayActivate("mpv", "main"), true);
  assert.equal(mpvMayActivate("hud", "main"), true);
  assert.equal(mpvMayActivate("main", "other"), false);
  assert.equal(mpvMayActivate("mpv", "riwaq"), false);
  assert.equal(mpvMayActivate("other", "main"), false);
  assert.equal(mpvMayActivate("none", "main"), false);
});

test("dialogPlan: a verified dialog of Riwaq's is above MPV's on-top window exactly while it holds the foreground and that window covers the screen", () => {
  const d = 10n;
  const main = 1n;
  const base = {
    covered: true,
    front: "riwaq",
    foreground: d,
    dialog: true,
    owner: main,
    main,
    hud: 7n,
  };
  const up = (handle) => ({ handle, exists: true, topmost: true });
  // Lifted when it holds the front over a covering MPV window, owned by
  // the main window or by none (the page-recovery question).
  assert.deepEqual(dialogPlan(base), {
    hold: d,
    lift: d,
    lower: [],
    forget: [],
  });
  assert.equal(dialogPlan({ ...base, owner: null }).lift, d);
  // Not newly while it stays lifted, but still held in the band (MPV's
  // window returns to the top of the band whenever MPV configures it).
  assert.deepEqual(dialogPlan({ ...base, lifted: [up(d)] }), {
    hold: d,
    lift: null,
    lower: [],
    forget: [],
  });
  // Lowered once it leaves the front, the cover ends, or Riwaq quits.
  for (const over of [
    { front: "mpv", foreground: 2n, dialog: false },
    { front: "hud", foreground: 3n, dialog: false },
    { front: "other", foreground: 4n, dialog: false },
    { front: "main", foreground: 5n, dialog: false },
    { front: "none", foreground: null, dialog: false },
    { covered: false },
    { closing: true },
  ])
    assert.deepEqual(
      dialogPlan({ ...base, lifted: [up(d)], ...over }),
      { hold: null, lift: null, lower: [d], forget: [] },
      JSON.stringify(over, (k, v) => (typeof v === "bigint" ? `${v}` : v)),
    );
  // Never without a covering MPV window, never another program's window,
  // never a window the HUD owns (already above the HUD), never a window of
  // Riwaq's process that is not a verified system dialog or is owned by
  // another of its windows, never one topmost by itself.
  for (const over of [
    { covered: false },
    { front: "other" },
    { front: "main" },
    { owner: 7n },
    { dialog: false },
    { owner: 99n },
    { topmost: true },
  ])
    assert.deepEqual(
      dialogPlan({ ...base, ...over }),
      { hold: null, lift: null, lower: [], forget: [] },
      JSON.stringify(over, (k, v) => (typeof v === "bigint" ? `${v}` : v)),
    );
});

test("dialogPlan: each lifted dialog is kept until Windows shows it lowered or gone, and A then B never forgets A", () => {
  const a = 10n;
  const b = 11n;
  const base = {
    covered: true,
    front: "riwaq",
    dialog: true,
    owner: 1n,
    main: 1n,
  };
  // A lifted; then B takes the front with A still open: B goes up, A is
  // asked down and stays tracked.
  let plan = dialogPlan({
    ...base,
    foreground: b,
    lifted: [{ handle: a, exists: true, topmost: true }],
  });
  assert.deepEqual(plan, { hold: b, lift: b, lower: [a], forget: [] });
  // The posted lowering has not taken effect yet: asked again, never
  // forgotten on the strength of the request.
  plan = dialogPlan({
    ...base,
    foreground: b,
    lifted: [
      { handle: a, exists: true, topmost: true },
      { handle: b, exists: true, topmost: true },
    ],
  });
  assert.deepEqual(plan.lower, [a]);
  assert.deepEqual(plan.forget, []);
  // Windows shows A lowered: forgotten. B closes (destroyed): forgotten as
  // gone, nothing to lower; the viewer is back in MPV's window.
  plan = dialogPlan({
    ...base,
    front: "mpv",
    foreground: 2n,
    dialog: false,
    lifted: [
      { handle: a, exists: true, topmost: false },
      { handle: b, exists: false, topmost: false },
    ],
  });
  assert.deepEqual(plan, {
    hold: null,
    lift: null,
    lower: [],
    forget: [
      { handle: a, reason: "lowered" },
      { handle: b, reason: "gone" },
    ],
  });
  // A dialog that comes back to the front while still being lowered is
  // held again, not lowered and not lifted anew.
  plan = dialogPlan({
    ...base,
    foreground: a,
    topmost: true,
    lifted: [{ handle: a, exists: true, topmost: true }],
  });
  assert.deepEqual(plan, { hold: a, lift: null, lower: [], forget: [] });
  // The viewing ends or Riwaq quits with both open: both asked down.
  for (const over of [{ covered: false }, { closing: true }])
    assert.deepEqual(
      dialogPlan({
        ...base,
        foreground: b,
        ...over,
        lifted: [
          { handle: a, exists: true, topmost: true },
          { handle: b, exists: true, topmost: true },
        ],
      }).lower,
      [a, b],
    );
});

test("TransitionLog: bounded, words and numbers only, placements counted rather than repeated", () => {
  let now = 0;
  const log = new TransitionLog({ limit: 5, now: () => now });
  assert.equal(log.add("unknown"), false);
  log.add("start", {
    mode: "separate",
    origin: "viewer",
    front: "other",
    activate: false,
    view: 3,
    title: "secret title",
    url: "https://example.com/token",
    reason: "Has Spaces",
    hud: -1,
  });
  const [entry] = log.list();
  assert.deepEqual(Object.keys(entry).sort(), [
    "activate",
    "at",
    "front",
    "kind",
    "mode",
    "origin",
    "view",
  ]);
  for (let i = 0; i < 4; i++) {
    now += 10;
    log.add("placement", { show: true, reason: "shown", front: "main" });
  }
  assert.equal(log.list().filter((e) => e.kind === "placement").length, 1);
  assert.equal(log.summary().counts.placement, 4);
  log.add("placement", { show: false, reason: "silent", front: "main" });
  assert.equal(log.list().filter((e) => e.kind === "placement").length, 2);
  for (let i = 0; i < 10; i++) log.add("stop", { view: i });
  assert.equal(log.list().length, 5);
  assert.equal(TRANSITION_LIMIT, 80);
});

test("cleanInputReport and NativeInputCounts keep counts and flags only", () => {
  assert.equal(cleanInputReport(null), null);
  assert.deepEqual(
    cleanInputReport({
      down: 3.7,
      up: -1,
      click: "2",
      key: Infinity,
      lastDownMs: 120.4,
      visible: true,
      focused: "yes",
      frame: true,
      target: "إيقاف المشاهدة",
      x: 400,
    }),
    {
      down: 3,
      up: 0,
      click: 2,
      key: 0,
      seq: 0,
      lastDownMs: 120,
      visible: true,
      focused: false,
      frame: true,
    },
  );
  let now = 1000;
  const counts = new NativeInputCounts({ now: () => now });
  assert.equal(counts.note(0x0200), false); // WM_MOUSEMOVE is not counted
  counts.note(TRACED_MESSAGES.mouseActivate);
  counts.note(TRACED_MESSAGES.activate, 2); // WA_CLICKACTIVE
  counts.note(TRACED_MESSAGES.parentNotify, 0x0204); // a right press: no
  counts.note(TRACED_MESSAGES.parentNotify, 0x0201);
  now = 1500;
  counts.note(TRACED_MESSAGES.buttonDown);
  counts.note(TRACED_MESSAGES.activate, 0); // WA_INACTIVE
  const snap = counts.snapshot();
  assert.deepEqual(snap.counts, {
    mouseActivate: 1,
    activate: 1,
    parentNotify: 1,
    buttonDown: 1,
  });
  assert.equal(snap.ago.buttonDown, 0);
  assert.equal(snap.ago.mouseActivate, 500);
  assert.equal(snap.lastActivate, "inactive");
  counts.reset();
  assert.deepEqual(counts.snapshot().counts, {});
});

test("the HUD page's input probe counts presses, clicks and keys, and asks for one frame per report", async () => {
  const { installInputProbe, inputReport } =
    await import("../src/lib/input-probe.js");
  const listeners = {};
  const target = {
    addEventListener: (type, fn, options) => {
      assert.equal(options.capture, true);
      assert.equal(options.passive, true);
      listeners[type] = fn;
    },
  };
  installInputProbe(target);
  installInputProbe(target); // once only
  for (const type of ["pointerdown", "pointerup", "click", "keydown"])
    listeners[type]();
  listeners.pointerdown();
  const frames = [];
  const doc = { visibilityState: "visible", hasFocus: () => true };
  const first = inputReport(doc, (fn) => frames.push(fn));
  assert.equal(first.down, 2);
  assert.equal(first.up, 1);
  assert.equal(first.click, 1);
  assert.equal(first.key, 1);
  assert.equal(first.visible, true);
  assert.equal(first.focused, true);
  assert.equal(first.frame, true);
  assert.ok(first.lastDownMs >= 0);
  assert.equal(frames.length, 1);
  // The frame asked at the previous report never ran: reported as such.
  const hidden = { visibilityState: "hidden", hasFocus: () => false };
  const second = inputReport(hidden, (fn) => frames.push(fn));
  assert.equal(second.frame, false);
  assert.equal(second.visible, false);
  // Once it runs, the next report says so.
  for (const fn of frames) fn();
  const third = inputReport(doc, () => {});
  assert.equal(third.frame, true);
  // Each report carries its own number on the page (round 6).
  assert.deepEqual([first.seq, second.seq, third.seq], [1, 2, 3]);
  assert.deepEqual(
    Object.keys(cleanInputReport(second)).sort(),
    Object.keys(second).sort(),
  );
});

// Round 7 review, scenario 3: an inactive restore left the HUD holding the
// foreground on Codex's Windows runs. The log now says what the focus
// transfer acted on and what asked for the placement, and records the main
// window's own changes with who Win32 had in front.
test("runPlacement reports the read each focus transfer and handoff acted on", () => {
  const gate = new PlacementGate();
  let e = env({ plan: shown({ focus: true }), fronts: ["main", "hud"] });
  let result = runPlacement(gate, e);
  assert.deepEqual([result.focus, result.focusFront], ["taken", "main"]);
  e = env({ plan: shown({ focus: true }), fronts: ["other"] });
  result = runPlacement(gate, e);
  assert.deepEqual(
    [result.focus, result.focusFront],
    ["front-changed", "other"],
  );
  e = env({ plan: shown({ focus: true }), fronts: ["unknown"] });
  result = runPlacement(gate, e);
  assert.deepEqual(
    [result.focus, result.focusFront],
    ["front-changed", "unknown"],
  );
  assert.ok(!e.steps.includes("focus"), "an unread front moves nothing");
  e = env({ plan: shown() });
  result = runPlacement(gate, e);
  assert.deepEqual([result.focus, result.focusFront], [null, null]);
  const withdraw = {
    ...shown({ show: false, handoff: true }),
    reason: "silent",
  };
  result = runPlacement(gate, env({ plan: withdraw, fronts: ["hud"] }));
  assert.deepEqual([result.handoff, result.handoffFront], ["done", "hud"]);
  result = runPlacement(gate, env({ plan: withdraw, fronts: ["main"] }));
  assert.deepEqual(
    [result.handoff, result.handoffFront],
    ["front-changed", "main"],
  );
});

test("TransitionLog keeps the main window's changes and a placement's origin as words", () => {
  const log = new TransitionLog({ now: () => 0 });
  assert.equal(
    log.add("window", { result: "restore", front: "other", view: 3 }),
    true,
  );
  log.add("focus", {
    result: "taken",
    front: "main",
    origin: "restore",
    hud: 2,
  });
  // Anything that is not a short lower-case word is left out.
  log.add("window", { result: "Restore", front: "C:\\Users\\x" });
  const [win, focus, bad] = log.list();
  assert.deepEqual(
    [win.kind, win.result, win.front, win.view],
    ["window", "restore", "other", 3],
  );
  assert.deepEqual(
    [focus.result, focus.front, focus.origin],
    ["taken", "main", "restore"],
  );
  assert.equal(bad.result, undefined);
  assert.equal(bad.front, undefined);
});

test("main logs the main window's changes and each transfer's read and origin", async () => {
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const main = readFileSync(
    fileURLToPath(new URL("../electron/main.mjs", import.meta.url)),
    "utf8",
  );
  for (const event of ["minimize", "restore", "focus", "blur"])
    assert.match(
      main,
      new RegExp(
        `window\\.on\\("${event}", \\(\\) => \\{\\n\\s+windowTransition\\("${event}"\\);`,
      ),
      event,
    );
  assert.match(main, /front: result\.focusFront,\n\s+origin,/);
  assert.match(main, /front: result\.handoffFront,\n\s+origin,/);
  // The restore passes name their reason; MPV's follow-up names itself.
  assert.match(main, /placeHud\(reason\);/);
  assert.match(main, /placeHud\("follow"\);/);
  assert.match(main, /placeHud\("hud-returned"\)/);
  // Words only: no handle, title or address goes into the entry.
  const fn = main.slice(
    main.indexOf("function windowTransition("),
    main.indexOf("function viewingMode("),
  );
  assert.doesNotMatch(fn, /Handle|getTitle|getURL/);
});
