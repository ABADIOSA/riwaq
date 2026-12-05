// 0.58 round 6, P1: whether the pinned MPV's own window (the separate,
// true-HDR layout) takes the foreground from the program in front, measured
// on MPV alone, outside Riwaq, with Riwaq's own code: playerArgs (the same
// command line), core/transition.mjs presentAction and mpvMayActivate, and
// electron/video-host.mjs mpvWindowState, presentMpvWindow and
// activateMpvWindow (the same Win32 calls main makes).
//
// Codex's round 6 probe showed MPV 0.41.0 shown and activated on the same
// tick, before its idle answer, although spawned with windowsHide. MPV
// (w32_common.c update_window_state) shows a window that is not visible
// with SW_SHOW, which activates it, at every configuration; with
// --window-minimized the show is SW_SHOWMINNOACTIVE. Windows applies a
// launcher's STARTUPINFO show command only to a process's first SW_SHOW or
// SW_SHOWNORMAL (an undocumented rule, Raymond Chen, The Old New Thing,
// 2010-03-01), which is why round 5's hidden start came back with SW_SHOW.
//
// Variants, each with a new MPV process, the foreground sampled every 10 ms
// and Windows' own foreground and window events (an accessibility WinEvent
// hook, out of context; no input hook):
//   V0 round5            windowsHide, not minimised, Riwaq's SW_SHOWNA
//                        after idle: the round 5 start (expected to steal)
//   V1 default           Node's default STARTUPINFO, not minimised (expected
//                        to steal: the round 4 start)
//   V2 minimised-idle    --window-minimized, windowsHide, no media loaded
//   V3 present-then-load minimised, presented (SW_SHOWNOACTIVATE) after the
//                        idle answer, then the file loads (what Riwaq does)
//   V4 load-then-present minimised, the file loads (its picture configured
//                        while minimised), presented after
//   V5 explicit          a window of this process (Riwaq's stand-in) in
//                        front at the request and at presentation: presented,
//                        then brought forward by activateMpvWindow
//   V6 leave-during      asked from the stand-in, the viewer clicks the
//                        program after the spawn and before presentation
//                        (scenario 12f's interval): never brought forward
//   V7 minimised-default --window-minimized with Node's default STARTUPINFO
//                        (observational: why windowsHide stays on)
//   V8 forced-activation activateMpvWindow with the program in front,
//                        bypassing mpvMayActivate (observational: whether
//                        Windows' own foreground lock refuses it)
// V0, V1, V7 and V8 are evidence, not acceptance. V2-V6 must pass: no
// foreground change to MPV except in V5, where it must happen; after
// presentation the window is visible, not minimised, topmost, and covers
// the primary screen; presented playback variants configure video output
// (vo-configured, video-out-params) and advance position.
//
// Windows only, on an isolated desktop session (it moves the pointer and
// clicks; never during the owner's own session). Bundled MPV
// (node scripts/fetch-mpv.mjs). No Electron, no network.
//   node scripts/test-mpv-activation-native.mjs
//   MPV_ACTIVATION_ONLY=V3,V6 node scripts/test-mpv-activation-native.mjs
// Results: .cache/mpv-activation-native/result.json
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { join, resolve } from "node:path";
import koffi from "koffi";
import { DEFAULT_SETTINGS } from "../core/protocol.mjs";
import { mpvMayActivate, presentAction } from "../core/transition.mjs";
import { playerArgs } from "../electron/player.mjs";
import {
  activateMpvWindow,
  mpvWindowState,
  presentMpvWindow,
} from "../electron/video-host.mjs";
import {
  watchForegroundEvents,
  watchWindowEvents,
  windowTick,
} from "./fixtures/window-events.mjs";
import {
  clickAt,
  delay,
  foreground,
  foreignApp,
  isIconic,
  isVisible,
  mediaFixture,
  mpvTopWindow,
  pidOf,
  rootAt,
  topmost,
  until,
  windowRect,
} from "./native-fixture.mjs";

assert.equal(process.platform, "win32", "Windows only");
// The executable Codex's round 6 evidence recorded for the pinned release.
const PINNED_EXE =
  "3ad8364b572bffc7980c5c4bb11b952b2dd2429c203971ebed890d214b6e07c1";
const output = resolve(".cache/mpv-activation-native");
mkdirSync(output, { recursive: true });
const executable = resolve("vendor/mpv/mpv.exe");
const exeHash = createHash("sha256")
  .update(readFileSync(executable))
  .digest("hex");
mediaFixture(join(output, "media"));
const media = join(output, "media", "fixture.mkv");
const only = (process.env.MPV_ACTIVATION_ONLY || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const user32 = koffi.load("user32.dll");
const kernel32 = koffi.load("kernel32.dll");
const metrics = user32.func("int __stdcall GetSystemMetrics(int index)");
const moduleOf = kernel32.func("void * __stdcall GetModuleHandleW(str16 name)");
const symbolOf = kernel32.func(
  "void * __stdcall GetProcAddress(void *module, str name)",
);
const windowClass = koffi.struct("RiwaqActivationWindowClass", {
  style: "uint32",
  procedure: "void *",
  classExtra: "int",
  windowExtra: "int",
  instance: "void *",
  icon: "void *",
  cursor: "void *",
  background: "void *",
  menuName: "str16",
  className: "str16",
});
const registerClass = user32.func("RegisterClassW", "uint16", [
  koffi.pointer(windowClass),
]);
const unregisterClass = user32.func(
  "bool __stdcall UnregisterClassW(str16 name, void *instance)",
);
const createWindow = user32.func(
  "void * __stdcall CreateWindowExW(uint32 ex, str16 cls, str16 name, uint32 style, int x, int y, int w, int h, void *parent, void *menu, void *inst, void *param)",
);
const destroyWindow = user32.func("bool __stdcall DestroyWindow(void *h)");
const positionWindow = user32.func(
  "bool __stdcall SetWindowPos(void *h, intptr_t after, int x, int y, int w, int hgt, uint32 flags)",
);
const screen = () => ({ width: metrics(0), height: metrics(1) });

/** One JSON IPC connection to MPV: requests by id, nothing else kept. */
class Ipc {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    let buffer = "";
    socket.on("data", (chunk) => {
      buffer += chunk.toString();
      for (let i; (i = buffer.indexOf("\n")) >= 0;) {
        const line = buffer.slice(0, i);
        buffer = buffer.slice(i + 1);
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          continue;
        }
        const done = this.pending.get(message.request_id);
        if (done) {
          this.pending.delete(message.request_id);
          done(message);
        }
      }
    });
    socket.on("error", () => {});
  }
  request(command, ms = 20000) {
    const id = ++this.id;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ error: "timeout" });
      }, ms);
      this.pending.set(id, (reply) => {
        clearTimeout(timer);
        resolve(reply);
      });
      this.socket.write(JSON.stringify({ command, request_id: id }) + "\n");
    });
  }
  async get(name) {
    const reply = await this.request(["get_property", name], 3000);
    return reply.error === "success" ? reply.data : null;
  }
}

function connect(pipe) {
  return until(
    () =>
      new Promise((resolve) => {
        const socket = net.createConnection(pipe);
        const timer = setTimeout(() => socket.destroy(), 250);
        socket.on("error", () => {});
        socket.once("close", () => {
          clearTimeout(timer);
          resolve(null);
        });
        socket.once("connect", () => {
          clearTimeout(timer);
          resolve(socket);
        });
      }),
    "MPV's pipe did not open",
    8000,
  );
}

const VARIANTS = [
  {
    id: "V0",
    name: "round5",
    evidence: true,
    minimized: false,
    windowsHide: true,
    front: "program",
    present: "show-after-idle",
  },
  {
    id: "V1",
    name: "default",
    evidence: true,
    minimized: false,
    windowsHide: false,
    front: "program",
    present: "none",
  },
  {
    id: "V2",
    name: "minimised-idle",
    minimized: true,
    windowsHide: true,
    front: "program",
    present: "none",
    idleOnly: true,
  },
  {
    id: "V3",
    name: "present-then-load",
    minimized: true,
    windowsHide: true,
    front: "program",
    present: "before-load",
  },
  {
    id: "V4",
    name: "load-then-present",
    minimized: true,
    windowsHide: true,
    front: "program",
    present: "after-load",
  },
  {
    id: "V5",
    name: "explicit",
    minimized: true,
    windowsHide: true,
    front: "stand-in",
    present: "before-load",
    expectActivated: true,
  },
  {
    id: "V6",
    name: "leave-during",
    minimized: true,
    windowsHide: true,
    front: "stand-in",
    leave: true,
    present: "before-load",
  },
  {
    id: "V7",
    name: "minimised-default",
    evidence: true,
    minimized: true,
    windowsHide: false,
    front: "program",
    present: "none",
  },
  {
    id: "V8",
    name: "forced-activation",
    evidence: true,
    minimized: true,
    windowsHide: true,
    front: "program",
    present: "before-load",
    force: true,
  },
];

const report = {
  description:
    "Pinned MPV alone: whether its own window takes the foreground, with Riwaq's command line and presentation",
  exeHash,
  pinned: exeHash === PINNED_EXE,
  screen: screen(),
  variants: [],
};

let program;
let standIn = null;
let standInClass = null;
const standInRect = { x: 560, y: 120, width: 420, height: 300 };
try {
  program = await foreignApp({
    x: 30,
    y: 120,
    width: 460,
    height: 310,
    topmost: true,
  });
  // A top-level window of this process: Riwaq's main window, as far as
  // Windows' foreground rules are concerned (activateMpvWindow is called
  // from the process in front). WindowFromPoint deliberately skips static
  // text controls, so use a normal top-level window with DefWindowProcW.
  const className = "RiwaqActivationFixture";
  const instance = moduleOf(null);
  const procedure = symbolOf(moduleOf("user32.dll"), "DefWindowProcW");
  assert.ok(
    instance && procedure,
    "the stand-in window procedure was not found",
  );
  assert.ok(
    registerClass({
      style: 0,
      procedure,
      classExtra: 0,
      windowExtra: 0,
      instance,
      icon: null,
      cursor: null,
      background: 6n, // COLOR_WINDOW + 1
      menuName: null,
      className,
    }),
    "the stand-in window class could not be registered",
  );
  standInClass = { className, instance };
  const handle = createWindow(
    0x0080, // WS_EX_TOOLWINDOW
    className,
    "Riwaq stand-in",
    0x00cf0000, // WS_OVERLAPPEDWINDOW, initially hidden
    standInRect.x,
    standInRect.y,
    standInRect.width,
    standInRect.height,
    null,
    null,
    instance,
    null,
  );
  assert.ok(handle, "the stand-in window could not be made");
  standIn = { handle, hwnd: String(handle) };
  assert.ok(pidOf(standIn.hwnd) === process.pid, "stand-in HWND ownership");
  for (const variant of VARIANTS) {
    if (only.length && !only.includes(variant.id)) continue;
    const result = await runVariant(variant);
    report.variants.push(result);
    console.log(
      `${result.pass === null ? "info" : result.pass ? "ok  " : "FAIL"} ${variant.id} ${variant.name}` +
        (result.error ? ` (${result.error})` : ""),
    );
    await delay(800);
  }
} catch (error) {
  report.error = error.message;
} finally {
  program?.close();
  if (standIn) destroyWindow(standIn.handle);
  if (standInClass)
    unregisterClass(standInClass.className, standInClass.instance);
  writeFileSync(join(output, "result.json"), JSON.stringify(report, null, 2));
  console.log(join(output, "result.json"));
  const failed =
    !!report.error ||
    !report.pinned ||
    report.variants.some((v) => v.pass === false);
  if (failed) process.exitCode = 1;
}

/** Who holds the foreground, by window: program, stand-in, mpv, none, other. */
function who(handle, pid) {
  const h = handle && handle !== "0" ? String(handle) : null;
  if (!h) return "none";
  if (h === String(program.hwnd)) return "program";
  if (standIn && h === standIn.hwnd) return "stand-in";
  if (pid && pidOf(h) === pid) return "mpv";
  return "other";
}

/** core/window-life.mjs frontRole, as Riwaq would name the same window. */
function roleOf(front) {
  if (front === "stand-in") return "main";
  if (front === "mpv") return "mpv";
  if (front === "none") return "none";
  return "other";
}

async function bringFront(target) {
  // Unlike the WinForms process, Node does not otherwise pump Win32
  // messages for the window it owns before startup tracing begins.
  const stopPump =
    target === "stand-in" ? watchWindowEvents(process.pid, () => {}) : null;
  try {
    return await activateFixture(target);
  } finally {
    stopPump?.();
  }
}

async function activateFixture(target) {
  const hwnd = target === "program" ? program.hwnd : standIn.hwnd;
  const expectedPid = target === "program" ? program.child.pid : process.pid;
  const checkOwner = () =>
    assert.ok(pidOf(hwnd) === expectedPid, `${target}: HWND ownership changed`);
  checkOwner();
  const before = foreground();
  if (target === "stand-in") {
    standIn.setup = null;
    // HWND_TOPMOST, with NOSIZE | NOMOVE | NOACTIVATE | SHOWWINDOW. Only
    // expose our exact owned fixture. Foreground must come from the click.
    assert.ok(positionWindow(standIn.handle, -1, 0, 0, 0, 0, 0x0053));
  }
  const rect = target === "stand-in" ? windowRect(hwnd) : null;
  const point =
    target === "program"
      ? program.strip
      : {
          x: rect.x + Math.round(rect.width / 2),
          y: rect.y + Math.round(rect.height / 2),
        };
  if (target === "stand-in") {
    await until(
      () => {
        const hit = rootAt(point);
        const visible = isVisible(hwnd);
        const onTop = topmost(hwnd);
        standIn.setup = { visible, topmost: onTop, hit: who(hit) };
        return visible && hit === hwnd;
      },
      "stand-in: its owned activation point is not hittable",
      1500,
    );
    assert.ok(
      foreground() === before,
      "stand-in: foreground changed before its click",
    );
  }
  const click = await clickAt(point, hwnd, { beforeHit: checkOwner });
  assert.ok(click.sent, `${target}: its click point hit ${who(click.hit)}`);
  await until(
    () => who(foreground()) === target,
    `${target} did not take the foreground through a real click`,
    2500,
  );
  return {
    target,
    before: who(before),
    hit: who(click.hit),
    after: who(foreground()),
    ...(target === "stand-in" && { standInSetup: standIn.setup }),
  };
}

async function runVariant(variant) {
  const out = {
    id: variant.id,
    name: variant.name,
    evidence: !!variant.evidence,
    flags: {
      minimized: variant.minimized,
      windowsHide: variant.windowsHide,
      front: variant.front,
      leave: !!variant.leave,
      present: variant.present,
      idleOnly: !!variant.idleOnly,
    },
    timeline: [],
    dropped: 0,
  };
  const record = (event) => {
    if (out.timeline.length < 400) out.timeline.push(event);
    else out.dropped++;
  };
  let child;
  let exited;
  let ipc;
  let socket;
  let stopFront;
  let stopOwn;
  let sampler;
  let phase = "initial-foreground";
  try {
    out.initialActivation = await bringFront(variant.front);
    const intent = roleOf(who(foreground()));
    out.intent = intent;
    phase = "startup";
    const pipe = `\\\\.\\pipe\\riwaq-activation-${randomUUID()}`;
    const args = playerArgs({
      pipe,
      settings: { ...DEFAULT_SETTINGS, hdrMode: "window" },
      title: `Riwaq activation ${variant.id}`,
      separate: true,
      deferLoad: true,
      minimized: variant.minimized,
    });
    out.minimisedArg = args.includes("--window-minimized=yes");
    stopFront = watchForegroundEvents(({ hwnd, windowsTick }) =>
      record({
        kind: "foreground",
        tick: windowsTick,
        front: who(hwnd, child?.pid),
      }),
    );
    out.spawnTick = windowTick();
    child = spawn(executable, args, {
      windowsHide: variant.windowsHide,
      stdio: "ignore",
      shell: false,
    });
    exited = new Promise((resolve) => {
      child.once("exit", () => resolve(true));
      child.once("error", () => resolve(true));
    });
    assert.ok(child.pid, "MPV did not start");
    stopOwn = watchWindowEvents(child.pid, ({ kind, windowsTick }) =>
      record({ kind: `mpv:${kind}`, tick: windowsTick }),
    );
    const look = () => {
      const h = mpvTopWindow(child.pid);
      const hwnd = h ? String(h) : null;
      return {
        exists: !!hwnd,
        visible: !!hwnd && isVisible(hwnd),
        minimized: !!hwnd && isIconic(hwnd),
        front: who(foreground(), child.pid),
      };
    };
    let last;
    sampler = setInterval(() => {
      const now = look();
      const key = JSON.stringify(now);
      if (key === last) return;
      last = key;
      record({ kind: "sample", tick: windowTick(), ...now });
    }, 10);
    socket = await connect(pipe);
    ipc = new Ipc(socket);
    const idle = await ipc.request(["get_property", "idle-active"]);
    out.idle = {
      tick: windowTick(),
      ok: idle.error === "success",
      data: idle.data ?? null,
    };
    out.atIdle = look();
    const idleOk = out.idle.ok && out.idle.data === true;

    if (variant.leave) {
      // Between the spawn and the presentation: scenario 12f's interval.
      phase = "leave-before-presentation";
      out.leaveTick = windowTick();
      out.leaveActivation = await bringFront("program");
      out.atLeave = look();
    }

    const present = async () => {
      const began = windowTick();
      const requests = [];
      let action = "wait";
      for (let i = 0; i < 30; i++) {
        const state = mpvWindowState(child.pid);
        action = presentAction({ window: state, idle: idleOk });
        if (action === "shown") break;
        if (action === "restore" || action === "show")
          requests.push(presentMpvWindow(child.pid, action));
        await delay(100);
      }
      const front = roleOf(who(foreground(), child.pid));
      const allowed = mpvMayActivate(intent, front);
      let activation = null;
      if (action === "shown" && (allowed || variant.force))
        activation = activateMpvWindow(child.pid);
      return {
        began,
        ms: windowTick() - began,
        action,
        requests,
        frontAtPresentation: front,
        allowed,
        activation,
        after: look(),
      };
    };
    phase = "presentation-and-playback";
    if (variant.present === "show-after-idle") {
      // Round 5: SW_SHOWNA of a window windowsHide kept hidden, if it still
      // is (MPV may already have shown it itself).
      const state = mpvWindowState(child.pid);
      out.presentation = {
        before: state,
        request:
          state && !state.visible
            ? presentMpvWindow(child.pid, "show")
            : "none",
      };
    } else if (variant.present === "before-load")
      out.presentation = await present();

    if (variant.idleOnly) {
      await delay(1200);
    } else {
      const loaded = await ipc.request(["loadfile", media]);
      out.load = { ok: loaded.error === "success", tick: windowTick() };
      const picture = await until(
        async () =>
          (await ipc.get("vo-configured")) === true &&
          ((await ipc.get("video-out-params"))?.w || 0) > 0,
        "",
        15000,
      ).catch(() => false);
      out.pictureConfigured = !!picture;
      out.configuredWhileMinimised = picture ? look().minimized : null;
      if (variant.present === "after-load") out.presentation = await present();
      const p1 = Number(await ipc.get("time-pos"));
      await delay(1200);
      const p2 = Number(await ipc.get("time-pos"));
      out.positionMoved = Number.isFinite(p1) && Number.isFinite(p2) && p2 > p1;
    }
    const h = mpvTopWindow(child.pid);
    out.final = {
      ...look(),
      topmost: h ? topmost(String(h)) : null,
      rect: h ? windowRect(String(h)) : null,
      screen: screen(),
    };
    await delay(600);
  } catch (error) {
    out.error = error.message;
    out.errorPhase = phase;
    out.failedTarget =
      phase === "initial-foreground"
        ? variant.front
        : phase === "leave-before-presentation"
          ? "program"
          : null;
    if (out.failedTarget === "stand-in") out.standInSetup = standIn.setup;
  } finally {
    clearInterval(sampler);
    stopOwn?.();
    stopFront?.();
    if (exited) {
      if (socket?.writable) socket.write('{"command":["quit"]}\n');
      if (!(await Promise.race([exited, delay(1500).then(() => false)]))) {
        child.kill();
        await Promise.race([exited, delay(1500)]);
      }
      socket?.destroy();
    }
  }
  const tookFront = out.timeline.some((e) => e.front === "mpv");
  const lostProgram = out.timeline.some(
    (e) =>
      (e.kind === "foreground" || e.kind === "sample") &&
      e.front !== "program" &&
      e.front !== "stand-in",
  );
  out.tookFront = tookFront;
  if (variant.evidence) {
    out.pass = null; // evidence only
    out.reproduced = tookFront;
    return out;
  }
  const covers =
    !!out.final?.rect &&
    out.final.rect.width >= out.final.screen.width &&
    out.final.rect.height >= out.final.screen.height;
  const presented =
    variant.present === "none"
      ? out.final?.minimized === true && out.final?.visible === true
      : out.final?.visible === true &&
        out.final?.minimized === false &&
        out.final?.topmost === true &&
        covers;
  out.checks = {
    noError: !out.error,
    idle: out.idle?.ok === true && out.idle?.data === true,
    minimisedAtIdle: !out.atIdle?.exists || out.atIdle?.minimized === true,
    foreground: variant.expectActivated
      ? out.presentation?.activation === "activated" &&
        out.final?.front === "mpv"
      : !tookFront && !lostProgram && !out.presentation?.activation,
    presented,
    ...(!variant.idleOnly && {
      picture:
        out.load?.ok === true && out.pictureConfigured && out.positionMoved,
    }),
    ...(variant.present === "after-load" && {
      pictureConfiguredWhileMinimised: out.configuredWhileMinimised === true,
    }),
    leaveBeforePresentation: variant.leave
      ? out.atLeave?.minimized === true &&
        out.presentation?.frontAtPresentation === "other" &&
        out.presentation?.allowed === false
      : true,
  };
  out.pass = Object.values(out.checks).every(Boolean);
  return out;
}
