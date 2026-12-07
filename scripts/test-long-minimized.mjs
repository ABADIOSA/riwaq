// Issue #162's long minimised spell on Windows, observed without keeping
// the page awake (Codex's second 0.58 review: the 17-minute and 4-minute
// attempts lost their Playwright connection, and the independent Win32
// observer found the window no longer minimised after two minutes; its
// recorded exit code 0 came after the observer's own WM_CLOSE).
//
// What this harness separates, each in its own field of the result:
// - the process: its own `exit` event and a liveness check at every
//   observation, and `harnessClosed`, set only if this script sends a
//   close request or terminates its own process;
// - the window: exists, minimised, visible, and who has the foreground,
//   read through Win32 only (no message is sent to Riwaq's windows);
// - the DevTools connection: used only to set up and after the spell, one
//   short connection per call; a failure is recorded with whether the
//   process was alive at that moment;
// - the clock: wall time against monotonic time, so a sleep of the
//   machine shows as a gap;
// - the outcome: a real restore (WM_SYSCOMMAND SC_RESTORE, the taskbar's
//   path), then the first real click (SendInput after Windows hit-tests
//   the intended window) and its effect, and Riwaq's own life log.
// - Windows' own events (round 4, scripts/fixtures/window-events.mjs): a
//   WinEvent hook limited to Riwaq's process records minimise start/end,
//   show, hide, destroy and Riwaq taking the foreground as they happen,
//   with the session input-idle interval. `classification`
//   names what ended the run (`exit`, `unexpectedRestore`,
//   `windowGoneBeforeHarnessClose`, `sleepGapMs`, DevTools failures while
//   the process lived). Riwaq itself never sends WM_SYSCOMMAND.
// - Round 5: the first click is recorded in layers. Riwaq runs with
//   RIWAQ_INPUT_TRACE=1 and RIWAQ_EXIT_TRACE=1 (`--no-trace` turns both
//   off): `firstInput.layers` says whether the click was sent (attempted),
//   which window Windows hit-tested (native hit), whether the HUD's own
//   window received the press (WM_POINTERDOWN/WM_LBUTTONDOWN counts and
//   activation, main's message hook), whether its page saw pointer events
//   (the HUD's passive counters, document visibility and focus, whether its
//   last frame ran) and whether the action happened. `exitTrace` is the
//   run's own record of which quit path ran (core/exit-trace.mjs), read from
//   its data folder after the process ended. No input is monitored outside
//   Riwaq's own windows.
// - Round 6: the page layer says `verdict` (seen, missing, unreported) from
//   the HUD report's own number (`seq`) and its age at main (`ageMs`), so a
//   late heartbeat is no longer read as a missing press. `classification`
//   names `restorePaths`: the exit trace's restore marks (`restore`, and
//   what asked for it: `sys-restore` for WM_SYSCOMMAND SC_RESTORE,
//   `second-instance`, `own-show`), so a restore with none of the three
//   asking marks came by another path (ShowWindow from outside, for one).
// It never sleeps, locks or wakes the machine: on an isolated Windows
// machine an operator may do that during the spell (see the handoff), and
// the result shows the gap and Riwaq's suspend/resume/lock/unlock counts.
//
// Build first (npm run build).
//   node scripts/test-long-minimized.mjs --mode browse --minutes 60 --dedicated
//   node scripts/test-long-minimized.mjs --mode paused --minutes 60 --foreign --dedicated
//   node scripts/test-long-minimized.mjs --mode paused-separate --minutes 60 --dedicated
// Round 7: `--dedicated` is the operator's statement that this is a
// dedicated, authorized Windows session (required from ten minutes);
// `failed` names each condition a FAIL missed (scripts/fixtures/
// long-verdict.mjs), and a traced viewing run passes only when the page saw
// the first press in a fresh report from the same HUD generation.
// Results: .cache/long-minimized/<mode>-<time>.json, rewritten at every
// observation, so an interrupted run keeps what it saw.
import { spawn } from "node:child_process";
import { createServer as netServer } from "node:net";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cleanExitRecord } from "../core/exit-trace.mjs";
import {
  addonServer,
  clickAt,
  clientOrigin,
  delay,
  foreground,
  foreignApp,
  isIconic,
  isVisible,
  isWindow,
  mediaFixture,
  postSysCommand,
  rootAt,
  SC_MINIMIZE,
  SC_RESTORE,
  sessionFacts,
  topWindowsOf,
  topmost,
} from "./native-fixture.mjs";
import { idleMs, watchWindowEvents } from "./fixtures/window-events.mjs";
import { longVerdict, mayStart } from "./fixtures/long-verdict.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const mode = arg("mode", "browse");
if (!["browse", "paused", "paused-separate"].includes(mode))
  throw new Error("--mode browse | paused | paused-separate");
const holdMs = Number(arg("minutes", "60")) * 60000;
const intervalMs = Number(arg("interval", "15")) * 1000;
const foreign = process.argv.includes("--foreign");
// Round 7: a spell of ten minutes or more is run only in a dedicated,
// authorized Windows session (never the owner's active one, which this
// harness would keep minimised for an hour); the operator says so.
const dedicated = process.argv.includes("--dedicated");
const allowed = mayStart({ holdMs, dedicated });
if (!allowed.ok) {
  console.error(
    allowed.reason === "needs-dedicated-session"
      ? "A spell of ten minutes or more runs only in a dedicated, authorized Windows session, never the owner's active one. Add --dedicated to state that this session is one."
      : "--minutes must be a positive number",
  );
  process.exit(2);
}
const output = resolve(".cache/long-minimized");
mkdirSync(output, { recursive: true });
const file = join(
  output,
  `${mode}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
);
const result = {
  mode,
  holdMs,
  intervalMs,
  foreign,
  // Session numbers and flags only (no user, machine or window names).
  environment: { dedicated, ...sessionFacts() },
  pass: false,
  process: { pid: null, exit: null, harnessClosed: false },
  cdp: [],
  observations: [],
  events: [],
};
const record = () => writeFileSync(file, JSON.stringify(result, null, 2));
const event = (kind, data = {}) => {
  result.events.push({
    kind,
    atMs: Math.round(performance.now() - t0),
    ...data,
  });
  record();
};
const t0 = performance.now();

// --- Riwaq, started directly so its exit is ours to see ------------------
const port = await new Promise((done) => {
  const s = netServer().listen(0, "127.0.0.1", () => {
    const p = s.address().port;
    s.close(() => done(p));
  });
});
const trace = !process.argv.includes("--no-trace");
const env = {
  ...process.env,
  RIWAQ_DATA_DIR: mkdtempSync(join(output, `profile-${mode}-`)),
};
// Windows treats environment keys as case-insensitive.
const traceKeys = ["RIWAQ_INPUT_TRACE", "RIWAQ_EXIT_TRACE"];
for (const key of Object.keys(env))
  if (traceKeys.includes(key.toUpperCase())) delete env[key];
if (trace) for (const key of traceKeys) env[key] = "1";
delete env.RIWAQ_SMOKE;
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(
  resolve("node_modules/electron/dist/electron.exe"),
  [
    ".",
    `--remote-debugging-port=${port}`,
    "--remote-debugging-address=127.0.0.1",
  ],
  { cwd: process.cwd(), env, stdio: "ignore", windowsHide: false },
);
result.process.pid = child.pid;
result.windowEvents = [];
let stopEvents = () => {};
try {
  stopEvents = watchWindowEvents(child.pid, (e) => {
    result.windowEvents.push({
      atMs: Math.round(performance.now() - t0),
      ...e,
      afterHarnessClose: result.process.harnessClosed,
    });
    record();
  });
  result.windowEventsAvailable = true;
} catch (error) {
  result.windowEventsAvailable = false;
  result.windowEventsError = error.message;
}
child.on("exit", (code, signal) => {
  result.process.exit = {
    code,
    signal,
    atMs: Math.round(performance.now() - t0),
    afterHarnessClose: result.process.harnessClosed,
  };
  record();
});
const alive = () => {
  if (result.process.exit || child.exitCode !== null || child.signalCode)
    return false;
  try {
    process.kill(child.pid, 0);
    return true;
  } catch {
    return false;
  }
};

// --- DevTools: one short connection per call, never during the spell ----
let id = 0;
async function target(kind) {
  const list = await fetch(`http://127.0.0.1:${port}/json/list`, {
    signal: AbortSignal.timeout(2000),
  }).then((r) => r.json());
  return list.find(
    (t) =>
      t.type === "page" &&
      t.url.includes("index.html") &&
      t.url.endsWith("#hud") === (kind === "hud"),
  );
}
async function evaluate(expression, kind = "main") {
  const entry = { atMs: Math.round(performance.now() - t0), kind };
  try {
    const t = await target(kind);
    if (!t) throw new Error("no page");
    const value = await new Promise((done, fail) => {
      const ws = new WebSocket(t.webSocketDebuggerUrl);
      const mine = ++id;
      const limit = setTimeout(() => {
        ws.close();
        fail(new Error("timed out"));
      }, 10000);
      ws.addEventListener("open", () =>
        ws.send(
          JSON.stringify({
            id: mine,
            method: "Runtime.evaluate",
            params: { expression, returnByValue: true, awaitPromise: true },
          }),
        ),
      );
      ws.addEventListener("error", () => {
        clearTimeout(limit);
        fail(new Error("connection failed"));
      });
      ws.addEventListener("message", (m) => {
        const data = JSON.parse(m.data);
        if (data.id !== mine) return;
        clearTimeout(limit);
        ws.close();
        if (data.error || data.result?.exceptionDetails)
          fail(new Error("evaluation failed"));
        else done(data.result.result.value);
      });
    });
    entry.ok = true;
    result.cdp.push(entry);
    return value;
  } catch (error) {
    entry.ok = false;
    entry.error = error.message;
    entry.processAlive = alive();
    result.cdp.push(entry);
    record();
    throw error;
  }
}
const call = (method, args) =>
  evaluate(
    `window.riwaq.call(${JSON.stringify(method)}, ${JSON.stringify(args ?? null)})`,
  );
async function until(check, label, ms = 20000) {
  const start = Date.now();
  for (;;) {
    if (!alive()) throw new Error(`Riwaq exited before: ${label}`);
    const value = await Promise.resolve(check()).catch(() => null);
    if (value) return value;
    if (Date.now() - start > ms) throw new Error(label);
    await delay(250);
  }
}

/** The first real click after the restore, and whether it acted. */
async function firstInput(windows) {
  const paused = mode !== "browse";
  const kind = paused ? "hud" : "main";
  const hwnd = paused ? windows.owned[0] : windows.main;
  const selector = paused
    ? '[title="تشغيل أو إيقاف مؤقت (Space)"]'
    : "nav.riwaq-destinations > button:nth-of-type(2)";
  const actionObserved = () =>
    paused
      ? evaluate(
          `window.riwaq.call("hudSnapshot").then((s) => s.player.pause === false)`,
          "hud",
        )
      : evaluate(
          `document.querySelector(${JSON.stringify(selector)})?.getAttribute("aria-current") === "page"`,
        );
  if (await actionObserved())
    throw new Error("the first-click action was already in effect");
  const box = await evaluate(
    `(() => {
      const target = document.querySelector(${JSON.stringify(selector)});
      const r = target?.getBoundingClientRect();
      if (!r?.width || !r.height) throw new Error("the first-click target is not laid out");
      window.riwaqLongInput = [];
      for (const type of ["pointerdown", "pointerup", "click"])
        document.addEventListener(type, (event) => {
          window.riwaqLongInput.push({ type, target: target.contains(event.target) });
        }, { capture: true, once: true });
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return { x, y, dpr: devicePixelRatio, domHit: target.contains(document.elementFromPoint(x, y)) };
    })()`,
    kind,
  );
  const origin = clientOrigin(hwnd);
  const point = {
    x: Math.round(origin.x + box.x * box.dpr),
    y: Math.round(origin.y + box.y * box.dpr),
  };
  // The HUD's own layers before the click (main's diagnostics).
  const inputNow = async () => {
    const sampleRequestedAt = Date.now();
    return call("diagnostics")
      .then((d) =>
        d.controls ? { controls: d.controls, sampleRequestedAt } : null,
      )
      .catch(() => null);
  };
  const began = performance.now();
  let inputBefore = null;
  let foregroundBefore;
  const click = await clickAt(point, hwnd, {
    beforeHit: async () => {
      if (paused) inputBefore = await inputNow();
      foregroundBefore = foreground();
    },
  });
  const clickFinishedAt = click.sent ? Date.now() : null;
  const acted =
    click.sent &&
    (await until(actionObserved, "the first click acted", 10000).catch(
      () => false,
    ));
  // The page reports with its heartbeat (about once a second). An increased
  // sequence can still come from a report sent during the native click or
  // before it. Subtract its age from the start of the diagnostic request
  // to get a conservative bound for when main received that report.
  let inputAfter = null;
  const sameHud = () =>
    inputBefore &&
    inputAfter &&
    Number.isInteger(inputBefore.controls.generation) &&
    Number.isInteger(inputBefore.controls.viewing) &&
    inputBefore.controls.generation === inputAfter.controls.generation &&
    inputBefore.controls.viewing === inputAfter.controls.viewing;
  const reportFreshness = () => {
    const seqBefore = inputBefore?.controls.input?.dom?.seq;
    const report = inputAfter?.controls.input?.dom;
    if (
      clickFinishedAt === null ||
      !sameHud() ||
      !Number.isInteger(seqBefore) ||
      !Number.isInteger(report?.seq) ||
      !Number.isFinite(report?.ageMs) ||
      report.ageMs < 0
    )
      return null;
    return (
      report.seq > seqBefore &&
      inputAfter.sampleRequestedAt - report.ageMs > clickFinishedAt
    );
  };
  const delta = (key, layer) => {
    const a = inputAfter?.controls.input?.[layer];
    const b = inputBefore?.controls.input?.[layer];
    if (!sameHud() || !a || !b) return null;
    const pick = (o) => (layer === "native" ? o.counts?.[key] : o[key]) || 0;
    const change = pick(a) - pick(b);
    return change >= 0 ? change : null;
  };
  if (paused) {
    inputAfter = await inputNow();
    if (click.sent && inputBefore?.controls.input?.dom)
      await until(
        async () => {
          const next = await inputNow();
          if (!next) return false;
          inputAfter = next;
          return (
            !sameHud() ||
            (reportFreshness() === true &&
              ["down", "up", "click"].every((key) => delta(key, "dom") > 0))
          );
        },
        "the HUD reported the click in its heartbeat",
        3500,
      ).catch(() => false);
  }
  const events = await evaluate("window.riwaqLongInput", kind).catch(
    () => null,
  );
  // A HUD BrowserWindow can persist across a renderer reload. The fixture's
  // listeners survive only in the renderer document that existed at setup.
  const sameDocument = Array.isArray(events);
  const input = inputAfter?.controls.input;
  const seqBefore = inputBefore?.controls.input?.dom?.seq;
  const seqAfter = input?.dom?.seq;
  const fresh = sameDocument ? reportFreshness() : null;
  const pageSaw =
    fresh === true &&
    ["down", "up", "click"].some((key) => delta(key, "dom") > 0);
  const layers = paused
    ? {
        attempted: click.sent,
        nativeHit: click.hit === hwnd ? "hud" : click.hit,
        traced: !!input?.trace,
        sameHud: !!sameHud(),
        sameDocument,
        hudWindow: input?.native
          ? {
              pointerDown: delta("pointerDown", "native"),
              pointerUp: delta("pointerUp", "native"),
              buttonDown: delta("buttonDown", "native"),
              buttonUp: delta("buttonUp", "native"),
              parentNotify: delta("parentNotify", "native"),
              mouseActivate: delta("mouseActivate", "native"),
              activate: delta("activate", "native"),
              lastActivate: input.native.lastActivate,
            }
          : null,
        page: input?.dom
          ? {
              down: delta("down", "dom"),
              up: delta("up", "dom"),
              click: delta("click", "dom"),
              heartbeatSawInput: pageSaw || null,
              // Only a fresh report after a sent click can establish an
              // observation. Otherwise the renderer's side is unknown.
              verdict: pageSaw ? "seen" : fresh ? "missing" : "unreported",
              fresh,
              reports:
                sameHud() &&
                sameDocument &&
                Number.isInteger(seqBefore) &&
                Number.isInteger(seqAfter) &&
                seqAfter >= seqBefore
                  ? seqAfter - seqBefore
                  : null,
              ageMs: Number.isFinite(input.dom.ageMs) ? input.dom.ageMs : null,
              visible: input.dom.visible,
              focused: input.dom.focused,
              frame: input.dom.frame,
            }
          : null,
        action: !!acted,
      }
    : null;
  return {
    layers,
    target: paused ? "hud play" : "main Discover",
    hit: click.hit === hwnd ? kind : click.hit,
    sent: click.sent,
    pointer: click.pointer,
    acted: !!acted,
    domHit: box.domHit,
    foregroundBefore,
    foregroundAfter: foreground(),
    events,
    ms: Math.round(performance.now() - began),
  };
}

let fixture;
let other;
try {
  // Setup.
  await until(() => target("main"), "Riwaq's page", 30000);
  await until(
    () => evaluate("!!document.querySelector('.app')"),
    "the interface",
    30000,
  );
  if ((await call("init")).onboarding?.required) {
    await until(
      () =>
        evaluate(`(() => {
        const button = [...document.querySelectorAll('dialog.first-run[open] button')]
          .find((element) => element.textContent.trim() === 'الدخول مباشرة، أكمل لاحقاً');
        if (!button) return false;
        button.click();
        return true;
      })()`),
      "the isolated first-run guide can be skipped",
    );
  }
  await until(
    async () =>
      !(await call("init")).onboarding?.required &&
      !(await evaluate("!!document.querySelector('dialog.first-run[open]')")),
    "the isolated profile has completed the first-run guide",
  );
  if (mode !== "browse") {
    fixture = await addonServer(mediaFixture(join(output, "media")));
    await call("settings", {
      hdrMode: "window",
      autoFullscreen: false,
      playerOverlay: true,
      seekThumbnails: "off",
    });
    await call("install", { url: fixture.base + "/manifest.json" });
    const { streams } = await call("streams", { type: "movie", id: "r3fix:a" });
    const source = streams.find((s) =>
      s.name.includes(mode === "paused-separate" ? "HDR10" : "1080p"),
    );
    await call("play", {
      key: source.key,
      meta: { id: "r3fix:a", type: "movie", name: "Round 3 fixture" },
      videoId: "r3fix:a",
    });
    await until(
      async () => {
        const { controls } = await call("diagnostics");
        return (
          controls.ready &&
          controls.active &&
          controls.separate === (mode === "paused-separate")
        );
      },
      "the viewing and its controls",
      40000,
    );
    if (
      !(await evaluate(
        `window.riwaq.call("hudSnapshot").then((s) => s.player.pause)`,
        "hud",
      ))
    )
      await call("playerCommand", { action: "pause" });
    await until(
      () =>
        evaluate(
          `window.riwaq.call("hudSnapshot").then((s) => s.player.pause === true)`,
          "hud",
        ),
      "MPV acknowledges pause before minimization",
    );
  }
  const windows = await until(() => {
    const w = topWindowsOf(child.pid);
    return w.main !== "0" && w;
  }, "Riwaq's main window");
  result.windows = windows;

  // Minimise through the title bar's path, then (optionally) another
  // program in front, activated by a real click.
  event("harness requested minimise");
  postSysCommand(windows.main, SC_MINIMIZE);
  await until(() => isIconic(windows.main), "minimised", 10000);
  event("minimised");
  if (foreign) {
    // Expose the disposable fixture for the native activation click. It
    // returns to the normal band for the observation interval.
    other = await foreignApp({
      x: 200,
      y: 200,
      width: 320,
      height: 200,
      topmost: true,
    });
    other.setTopmost(true);
    await until(
      () => rootAt(other.strip) === other.hwnd,
      "the independent activation strip is reachable",
    );
    result.foreignActivation = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const click = await clickAt(other.strip, other.hwnd);
      result.foreignActivation.push({ ...click, foreground: foreground() });
      record();
      if (click.sent && foreground() === other.hwnd) break;
    }
    if (!result.foreignActivation.some((click) => click.sent))
      throw new Error(
        "the independent window did not receive the activation click",
      );
    await until(
      () => foreground() === other.hwnd,
      "the independent program owns the foreground",
    );
    other.setTopmost(false);
    await until(
      () => !topmost(other.hwnd) && foreground() === other.hwnd,
      "the ordinary independent program keeps the foreground",
    );
    event("independent program in front", {
      foreground: foreground() === other.hwnd,
    });
  }

  // The spell: Win32 reads only. Nothing is asked of Riwaq's page.
  const start = { mono: performance.now(), wall: Date.now() };
  let last = { ...start };
  let state = "minimised";
  for (;;) {
    const now = { mono: performance.now(), wall: Date.now() };
    const exists = isWindow(windows.main);
    const front = foreground();
    const o = {
      atMs: Math.round(now.mono - start.mono),
      wallMs: now.wall - start.wall,
      alive: alive(),
      exists,
      iconic: exists && isIconic(windows.main),
      visible: exists && isVisible(windows.main),
      idleMs: idleMs(),
      foreground:
        front === windows.main || windows.owned.includes(front)
          ? "riwaq"
          : other && front === other.hwnd
            ? "independent"
            : "other",
    };
    // A sleep stops the monotonic clock's progress against the wall's.
    const gap = now.wall - last.wall - (now.mono - last.mono);
    if (gap > 30000) {
      o.clockGapMs = Math.round(gap);
      event("clock gap (sleep?)", { ms: Math.round(gap) });
    }
    last = now;
    result.observations.push(o);
    const next = !o.alive
      ? "exited"
      : !o.exists
        ? "window-gone"
        : o.iconic
          ? "minimised"
          : "not-minimised";
    if (next !== state) {
      event(`unexpected: ${next}`, { foreground: o.foreground });
      state = next;
    }
    record();
    if (!o.alive || o.atMs >= holdMs) break;
    await delay(Math.min(intervalMs, holdMs - o.atMs));
  }
  result.heldMs = Math.round(performance.now() - start.mono);
  if (!alive()) throw new Error("Riwaq's process ended during the spell");

  // The restore and the first real input.
  const restoring = performance.now();
  if (isIconic(windows.main)) {
    event("harness requested restore");
    postSysCommand(windows.main, SC_RESTORE);
  }
  await until(() => !isIconic(windows.main), "restored", 10000);
  result.restoreMs = Math.round(performance.now() - restoring);
  await delay(1800); // the settle passes
  if (mode !== "browse")
    result.pausedAfterRestore = await evaluate(
      `window.riwaq.call("hudSnapshot").then((s) => s.player.pause === true)`,
      "hud",
    );
  const after = topWindowsOf(child.pid);
  result.firstInput = await firstInput(after);
  // Riwaq's own account of the spell (counts and times only).
  const life = await evaluate(
    `window.riwaq.call("diagnoseRun", { rendererErrors: [] }).then((r) => (r.report.checks.find((c) => c.id === "window-life") || {}).data || null)`,
  ).catch((e) => ({ error: e.message }));
  result.lifeLog = life;
  if (mode !== "browse")
    result.viewing = await call("diagnostics")
      .then((d) => ({ active: d.controls.active, visible: d.controls.visible }))
      .catch((e) => ({ error: e.message }));
  const verdict = longVerdict({
    mode,
    trace,
    foreign,
    windowEventsAvailable: result.windowEventsAvailable,
    unexpectedRestore: classify().unexpectedRestore,
    unexpectedEvents: result.events.some((e) =>
      e.kind.startsWith("unexpected"),
    ),
    observations: result.observations,
    firstInput: result.firstInput,
    pausedAfterRestore: result.pausedAfterRestore,
    viewing: result.viewing,
  });
  result.pass = verdict.pass;
  result.failed = verdict.reasons;
} catch (error) {
  result.error = error.message;
} finally {
  other?.close();
  fixture?.server.close();
  // An external exit may be visible to the liveness check before Node
  // emits the child's exit event. Attribute only a close we actually send.
  if (alive()) {
    const main = topWindowsOf(child.pid).main;
    if (main !== "0" && postSysCommand(main, 0xf060)) {
      result.process.harnessClosed = true;
      event("harness requested close");
    }
  }
  for (let i = 0; i < 60 && alive(); i++) await delay(250);
  if (alive() && child.kill()) {
    result.process.harnessClosed = true;
    event("harness terminated its process");
  }
  stopEvents();
  // This directory was created exclusively for this invocation. A trace
  // there can only describe this run; incomplete and missing are distinct.
  if (trace)
    try {
      const raw = JSON.parse(
        readFileSync(
          join(env.RIWAQ_DATA_DIR, "logs", "exit-trace.json"),
          "utf8",
        ),
      );
      const clean = cleanExitRecord(raw);
      if (
        !clean ||
        !Array.isArray(raw.reasons) ||
        raw.reasons.length !== clean.reasons.length ||
        !raw.marks ||
        typeof raw.marks !== "object" ||
        Array.isArray(raw.marks) ||
        Object.keys(raw.marks).length !== Object.keys(clean.marks).length ||
        raw.ended !== clean.ended
      ) {
        result.exitTrace = { error: "invalid trace" };
      } else {
        result.exitTrace = clean;
      }
    } catch (error) {
      result.exitTrace = { error: error.code || error.name };
    }
  result.classification = classify();
  if (result.classification.unexpectedRestore) {
    result.pass = false;
    result.failed = [
      ...new Set([...(result.failed || []), "unexpected-restore"]),
    ];
  }
  record();
  console.log(
    `${result.pass ? "PASS" : "FAIL"} ${mode}: held ${Math.round((result.heldMs || 0) / 1000)} s` +
      (result.error ? ` (${result.error})` : ""),
  );
  console.log(file);
  process.exitCode = result.pass ? 0 : 1;
}

/** What ended the run, from the records above (no guess about senders). */
function classify() {
  const at = (test) => result.events.find(test)?.atMs ?? null;
  const restoreAsked = at((e) => e.kind === "harness requested restore");
  const closeAsked = at((e) =>
    /^harness (requested close|terminated)/.test(e.kind),
  );
  const main = result.windows?.main;
  const ev = result.windowEvents || [];
  const first = (kind) => ev.find((e) => e.kind === kind && e.hwnd === main);
  const restored = first("minimize-end");
  const destroyed = first("destroy");
  const exit = result.process.exit;
  return {
    eventsAvailable: !!result.windowEventsAvailable,
    exit: !exit
      ? "not observed"
      : exit.afterHarnessClose
        ? "after a harness close or termination request"
        : "without a harness close",
    exitCode: exit?.code ?? null,
    // An earlier restore and the session's input-idle interval are evidence
    // of timing, without identifying who initiated the restore.
    unexpectedRestore:
      restored && (restoreAsked === null || restored.atMs < restoreAsked)
        ? { atMs: restored.atMs, idleMs: restored.idleMs }
        : null,
    windowGoneBeforeHarnessClose:
      destroyed && (closeAsked === null || destroyed.atMs < closeAsked)
        ? { atMs: destroyed.atMs, idleMs: destroyed.idleMs }
        : null,
    sleepGapMs:
      result.events.find((e) => e.kind.startsWith("clock gap"))?.ms ?? null,
    devtoolsFailuresWhileAlive: result.cdp.filter(
      (c) => !c.ok && c.processAlive,
    ).length,
    riwaqLifeLogRead: !!result.lifeLog && !result.lifeLog.error,
    // Message categories report observations, without identifying senders.
    quitTrace: !trace
      ? "disabled"
      : !result.exitTrace?.started
        ? "unavailable"
        : result.exitTrace.ended
          ? "complete"
          : "incomplete",
    quitPaths: result.exitTrace?.started
      ? result.exitTrace.reasons.map((r) => r.reason)
      : null,
    quitSeen: result.exitTrace?.started ? !!result.exitTrace.ended : null,
    // Round 6: the paths Riwaq saw ask for a restore (core/exit-trace.mjs
    // marks: SC_RESTORE through Win32, another launch of Riwaq, Riwaq's own
    // show), each with its count and last time. The harness's own restore
    // after the spell is SC_RESTORE too, so only marks before it say
    // anything about an unexpected restore. No sender is named.
    restorePaths: result.exitTrace?.started
      ? Object.fromEntries(
          ["restore", "sys-restore", "second-instance", "own-show"]
            .filter((k) => result.exitTrace.marks[k])
            .map((k) => [k, result.exitTrace.marks[k]]),
        )
      : null,
  };
}
