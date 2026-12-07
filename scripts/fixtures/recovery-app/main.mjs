// The main page's recovery in real Electron (Codex's second 0.58 review,
// P1), extended from Codex's recovery-file-app. Each scenario opens a small
// synthetic page the way Riwaq's main window loads its own (a local file,
// sandboxed, context-isolated), wires it with the repository's
// electron/page-recovery.mjs (or the module RIWAQ_RECOVERY_MODULE names, for
// a before run), drives one recovery path and records every webContents
// event with its time. Started by scripts/test-page-recovery-native.mjs.
//
// No Riwaq profile, credentials or media are used: the profile folder is a
// new temporary one and the page is fixture.html.
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { app, BrowserWindow } from "electron";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const modulePath =
  process.env.RIWAQ_RECOVERY_MODULE ||
  here("../../../electron/page-recovery.mjs");
const { wirePageRecovery } = await import(pathToFileURL(modulePath).href);
const page = here("./fixture.html");
const resultPath = process.env.RIWAQ_RECOVERY_RESULT;
const only = (process.env.RIWAQ_RECOVERY_ONLY || "").split(",").filter(Boolean);

app.setPath("userData", process.env.RIWAQ_RECOVERY_PROFILE);
app.on("window-all-closed", () => {});
const results = [];
const save = () =>
  resultPath && writeFileSync(resultPath, JSON.stringify(results, null, 2));

/** Resolves with the promise's value, or `fallback` after `ms`. */
const within = (promise, ms, fallback = "timeout") =>
  Promise.race([
    Promise.resolve(promise).catch((e) => `error: ${e?.message || e}`),
    sleep(ms).then(() => fallback),
  ]);
async function until(check, ms = 8000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await check()) return true;
    await sleep(50);
  }
  return false;
}

/**
 * One window wired with the recovery under test. The dialog is a stand-in
 * that honours the abort signal like Electron's (a real native box was
 * verified by Codex's "real dialogs" run): `answers` says what it replies.
 */
async function open(name, { answers = {} } = {}) {
  const w = new BrowserWindow({
    width: 560,
    height: 420,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  const c = w.webContents;
  const began = Date.now();
  const events = [];
  const note = (event, data = {}) =>
    events.push({ t: Date.now() - began, event, ...data });
  const asked = [];
  const recovery = wirePageRecovery({
    window: w,
    foreground: () => true,
    log: (kind, data) => note(`log:${kind}`, data),
    logError: () => {},
    relaunch: () => note("relaunch"),
    t: (s) => s,
    dialog: {
      showMessageBox(options) {
        const kind = options.cancelId === 0 ? "reload" : "restart";
        asked.push(kind);
        note(`ask:${kind}`, { message: options.message });
        return new Promise((resolve) => {
          const cancel = () => resolve({ response: options.cancelId });
          options.signal?.addEventListener("abort", cancel);
          const answer = answers[kind];
          if (answer !== undefined)
            setTimeout(() => resolve({ response: answer }), 50);
        });
      },
    },
  });
  for (const event of [
    "did-start-loading",
    "did-stop-loading",
    "did-finish-load",
    "unresponsive",
    "responsive",
  ])
    c.on(event, () => note(`electron:${event}`));
  c.on("did-fail-load", (_e, code) => note("electron:did-fail-load", { code }));
  c.on("render-process-gone", (_e, d) =>
    note("electron:render-process-gone", { reason: d?.reason }),
  );
  w.showInactive();
  await w.loadFile(page);
  events.length = 0;
  const state = () => ({
    crashed: w.isDestroyed() ? null : c.isCrashed(),
    loading: w.isDestroyed() ? null : c.isLoading(),
    budget: recovery.crashGuard.times.length,
    op: recovery.op?.state ?? null,
  });
  const seen = (event, after = -1) =>
    events.findIndex((e, i) => i > after && e.event === event);
  return { name, w, c, recovery, events, note, asked, state, seen };
}

/**
 * Whether the page in the current renderer answers and takes a click
 * through Chromium's input path (sendInputEvent), read back from the page.
 */
async function interact(c) {
  const box = await within(
    c.executeJavaScript(
      "JSON.stringify(document.getElementById('press').getBoundingClientRect())",
    ),
    2000,
  );
  if (typeof box !== "string" || !box.startsWith("{"))
    return { answered: false, box };
  const r = JSON.parse(box);
  const x = Math.round(r.x + r.width / 2);
  const y = Math.round(r.y + r.height / 2);
  const before = await within(c.executeJavaScript("window.clicks"), 2000);
  c.sendInputEvent({ type: "mouseMove", x, y });
  c.sendInputEvent({ type: "mouseDown", x, y, button: "left", clickCount: 1 });
  c.sendInputEvent({ type: "mouseUp", x, y, button: "left", clickCount: 1 });
  const clicked = await until(
    async () =>
      (await within(c.executeJavaScript("window.clicks"), 1000)) === before + 1,
    3000,
  );
  return { answered: true, inputClick: clicked };
}

/** A blocked main thread that reports entry before it stops answering. */
async function block(c, ms) {
  let entered = false;
  const marker = (event) => {
    if (event.message === "riwaq-fixture-busy") entered = true;
  };
  c.on("console-message", marker);
  try {
    await c.executeJavaScript(
      `setTimeout(() => { console.log("riwaq-fixture-busy"); const end = performance.now() + ${ms}; while (performance.now() < end) {} }, 30); true`,
    );
    return await until(() => entered, 8000);
  } finally {
    c.off("console-message", marker);
  }
}

/** The renderer came back: an exit, then a new load, finished and alive. */
async function restored(s, { exitBefore = true } = {}) {
  const ok = await until(() => {
    const gone = s.seen("electron:render-process-gone");
    const finish = s.seen("electron:did-finish-load", exitBefore ? gone : -1);
    return (!exitBefore || gone >= 0) && finish >= 0 && !s.c.isCrashed();
  }, 10000);
  return ok;
}

const scenarios = {
  // The viewer's "reload" after a hang, as the dialog's answer calls it.
  async "explicit-recovery"(s, out) {
    s.recovery.reloadNow(s.recovery.target, "hang");
    out.restored = await restored(s);
    out.startedAfterExit =
      s.seen(
        "electron:did-start-loading",
        s.seen("electron:render-process-gone"),
      ) >= 0;
    out.interaction = out.restored ? await interact(s.c) : null;
    out.state = s.state();
    out.pass =
      out.restored &&
      out.startedAfterExit &&
      out.interaction?.inputClick === true &&
      out.state.budget === 0 &&
      !out.state.crashed;
  },
  // The same, while the page's main thread is really blocked.
  async "busy-renderer-recovery"(s, out) {
    out.entered = await block(s.c, 20000);
    out.blocked =
      out.entered &&
      (await within(s.c.executeJavaScript("1"), 1000)) === "timeout";
    s.recovery.reloadNow(s.recovery.target, "hang");
    out.restored = await restored(s);
    out.interaction = out.restored ? await interact(s.c) : null;
    out.state = s.state();
    out.pass =
      out.blocked &&
      out.restored &&
      out.interaction?.inputClick === true &&
      out.state.budget === 0;
  },
  // The whole path: a real blocked page, Chromium's own `unresponsive`,
  // the question, the answer. Chromium raises `unresponsive` only when input
  // is not acknowledged; a host that never raises it is recorded as such.
  async "native-hang-dialog"(s, out) {
    s.recovery.hangWatch.askAfter = 500;
    s.recovery.stepMs = 100;
    out.entered = await block(s.c, 25000);
    const start = Date.now();
    while (!s.asked.length && Date.now() - start < 15000) {
      s.c.sendInputEvent({
        type: "mouseDown",
        x: 60,
        y: 60,
        button: "left",
        clickCount: 1,
      });
      s.c.sendInputEvent({
        type: "mouseUp",
        x: 60,
        y: 60,
        button: "left",
        clickCount: 1,
      });
      s.c.sendInputEvent({ type: "keyDown", keyCode: "A" });
      s.c.sendInputEvent({ type: "keyUp", keyCode: "A" });
      await sleep(300);
    }
    out.unresponsive = s.seen("electron:unresponsive") >= 0;
    out.asked = s.asked.slice();
    if (!out.asked.includes("reload")) {
      out.status = "not-produced";
      out.pass = null;
      return;
    }
    out.restored = await restored(s);
    out.interaction = out.restored ? await interact(s.c) : null;
    out.state = s.state();
    out.pass =
      out.restored &&
      out.interaction?.inputClick === true &&
      out.state.budget === 0;
  },
  // Already crashed when the recovery starts (its exit not yet handled).
  async "already-crashed"(s, out) {
    s.c.forcefullyCrashRenderer();
    s.recovery.reloadNow(s.recovery.target, "hang");
    out.restored = await restored(s);
    out.interaction = out.restored ? await interact(s.c) : null;
    out.state = s.state();
    out.pass =
      out.restored &&
      out.interaction?.inputClick === true &&
      out.state.budget === 0;
  },
  // An ordinary crash: reloaded once, counted once.
  async "ordinary-crash"(s, out) {
    s.c.forcefullyCrashRenderer();
    out.restored = await restored(s);
    out.interaction = out.restored ? await interact(s.c) : null;
    out.state = s.state();
    out.pass =
      out.restored &&
      out.interaction?.inputClick === true &&
      out.state.budget === 1;
  },
  // Quitting while the exit is awaited: no reload, ever.
  async "shutdown-terminating"(s, out) {
    s.recovery.reloadNow(s.recovery.target, "hang");
    s.recovery.shutdown();
    await sleep(3000);
    out.state = s.state();
    out.started = s.seen("electron:did-start-loading") >= 0;
    out.pass =
      !out.started && out.state.crashed === true && out.state.op === null;
  },
  // Quitting between the exit and its reload: no reload.
  async "shutdown-before-reload"(s, out) {
    s.recovery.reloadNow(s.recovery.target, "hang");
    await until(() => s.seen("electron:render-process-gone") >= 0, 3000);
    s.recovery.shutdown();
    await sleep(3000);
    out.state = s.state();
    out.started = s.seen("electron:did-start-loading") >= 0;
    out.pass =
      !out.started && out.state.crashed === true && out.state.op === null;
  },
  // Another target (a recreated window) replaces this one mid-recovery.
  async "target-replaced"(s, out) {
    s.recovery.reloadNow(s.recovery.target, "hang");
    await until(() => s.seen("electron:render-process-gone") >= 0, 3000);
    s.recovery.attach({ window: s.w, contents: s.c, replaced: true });
    await sleep(3000);
    out.state = s.state();
    out.started = s.seen("electron:did-start-loading") >= 0;
    out.pass = !out.started && out.state.op === null;
  },
  // The window destroyed mid-recovery: nothing throws, nothing reloads.
  async "window-destroyed"(s, out) {
    s.recovery.reloadNow(s.recovery.target, "hang");
    s.w.destroy();
    await sleep(3000);
    out.state = s.state();
    out.pass = out.state.op === null;
  },
};

app
  .whenReady()
  .then(async () => {
    for (const [name, run] of Object.entries(scenarios)) {
      if (only.length && !only.includes(name)) continue;
      const s = await open(name);
      const out = { name };
      try {
        await run(s, out);
      } catch (error) {
        out.pass = false;
        out.error = String(error?.stack || error);
      } finally {
        out.events = s.events.slice();
        out.asked = out.asked || s.asked.slice();
        try {
          s.recovery.shutdown();
          if (!s.w.isDestroyed()) s.w.destroy();
        } catch {}
        results.push(out);
        save();
      }
    }
    app.exit(0);
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
