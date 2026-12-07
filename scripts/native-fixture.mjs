// Shared setup for the round-3 Windows fixtures (Codex's second 0.58
// review): scripts/test-hud-order-native.mjs, scripts/test-mpv-hang-f8.mjs
// and scripts/test-long-minimized.mjs. A fresh isolated profile, a local
// synthetic media file and addon (no network, no account), Riwaq under
// Playwright, and read-only Win32 queries about windows. Nothing here moves,
// raises or focuses Riwaq's windows: the tests must see what Riwaq itself
// does (Codex: "do not rely on an artificial window raise").
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { execFileSync, execSync, spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import koffi from "koffi";

if (process.platform !== "win32")
  throw new Error("The round-3 native fixtures run on Windows");

export const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  for (const candidate of [
    process.env.RIWAQ_PLAYWRIGHT,
    "playwright",
    join(execSync("npm root -g").toString().trim(), "playwright"),
  ].filter(Boolean)) {
    try {
      return require(candidate);
    } catch {}
  }
  throw new Error("Playwright must be installed (RIWAQ_PLAYWRIGHT or global)");
}

/** A 60 s synthetic Matroska file (SDR picture, silent audio) by MPV. */
export function mediaFixture(output) {
  mkdirSync(output, { recursive: true });
  const frame = Buffer.concat([
    Buffer.from("FRAME\n"),
    Buffer.alloc(320 * 180, 95),
    Buffer.alloc(160 * 90, 115),
    Buffer.alloc(160 * 90, 145),
  ]);
  writeFileSync(
    join(output, "video.y4m"),
    Buffer.concat([
      Buffer.from("YUV4MPEG2 W320 H180 F5:1 Ip A1:1 C420jpeg\n"),
      ...Array(300).fill(frame),
    ]),
  );
  const samples = Buffer.alloc(60 * 8000 * 2);
  const wav = Buffer.alloc(44);
  wav.write("RIFF");
  wav.writeUInt32LE(36 + samples.length, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples.length, 40);
  writeFileSync(join(output, "audio.wav"), Buffer.concat([wav, samples]));
  execFileSync(
    resolve("vendor/mpv/mpv.exe"),
    [
      "--no-config",
      "--ovc=ffv1",
      "--oac=pcm_s16le",
      "--of=matroska",
      "--o=" + join(output, "fixture.mkv"),
      "--audio-file=" + join(output, "audio.wav"),
      join(output, "video.y4m"),
    ],
    { timeout: 20000, windowsHide: true, stdio: "pipe" },
  );
  return readFileSync(join(output, "fixture.mkv"));
}

/**
 * A local addon serving the fixture as an SDR source ("1080p") and as a
 * source labelled HDR10 (which selects MPV's own window with hdrMode
 * "window"; the picture stays SDR: this tests windows, not HDR).
 */
export async function addonServer(video) {
  let base;
  const server = createServer((req, res) => {
    if (req.url.endsWith(".mkv")) {
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const start = range ? Number(range[1]) : 0;
      const end =
        range && range[2]
          ? Math.min(Number(range[2]), video.length - 1)
          : video.length - 1;
      if (start > end || start >= video.length) {
        res.writeHead(416, { "Content-Range": `bytes */${video.length}` });
        return res.end();
      }
      res.writeHead(range ? 206 : 200, {
        "Content-Type": "video/x-matroska",
        "Content-Length": end - start + 1,
        "Accept-Ranges": "bytes",
        ...(range
          ? { "Content-Range": `bytes ${start}-${end}/${video.length}` }
          : {}),
      });
      return res.end(video.subarray(start, end + 1));
    }
    const data =
      req.url === "/manifest.json"
        ? {
            id: "riwaq.round3-fixture",
            name: "Round 3 fixture",
            version: "1.0.0",
            resources: ["stream"],
            types: ["movie"],
            catalogs: [],
            idPrefixes: ["r3fix:"],
          }
        : {
            streams: [
              { name: "Fixture 1080p", url: base + "/sdr.mkv" },
              { name: "Fixture 2160p HDR10", url: base + "/hdr.mkv" },
            ],
          };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = "http://127.0.0.1:" + server.address().port;
  return { server, base };
}

/**
 * Riwaq from this checkout (built first) with a new profile folder, or,
 * with RIWAQ_PACKAGED_EXE naming a packaged Riwaq.exe (an unpacked build,
 * never the owner's installed copy), that packaged runtime. `extraEnv`
 * reaches the app only (native acceptance switches such as
 * RIWAQ_PRESENT_DELAY_MS).
 */
export async function launchRiwaq(playwright, dataDir, extraEnv = {}) {
  const env = { ...process.env, ...extraEnv, RIWAQ_DATA_DIR: dataDir };
  delete env.RIWAQ_SMOKE;
  delete env.ELECTRON_RUN_AS_NODE;
  const packaged = process.env.RIWAQ_PACKAGED_EXE;
  const app = await playwright._electron.launch({
    executablePath: packaged
      ? resolve(packaged)
      : resolve("node_modules/electron/dist/electron.exe"),
    args: packaged ? [] : ["."],
    cwd: process.cwd(),
    env,
    timeout: 20000,
  });
  const main = await app.firstWindow();
  main.setDefaultTimeout(10000);
  await main.waitForFunction(() => !!window.riwaq);
  await main.waitForSelector(".app", { timeout: 20000 });
  const welcome = main.locator("dialog.first-run[open]");
  if (await welcome.isVisible().catch(() => false))
    await welcome
      .getByRole("button", { name: "الدخول مباشرة، أكمل لاحقاً", exact: true })
      .click();
  const call = (method, args) =>
    main.evaluate(([m, a]) => window.riwaq.call(m, a), [method, args]);
  return { app, main, call };
}

export async function hudPage(app, main) {
  for (let i = 0; i < 100; i++) {
    const hud = app.windows().find((p) => p.url().endsWith("#hud"));
    if (hud) return hud;
    await main.waitForTimeout(100);
  }
  throw new Error("the HUD page did not navigate");
}

/** Waits for `check()` to be truthy; throws `label` after `ms`. */
export async function until(check, label, ms = 10000) {
  const start = Date.now();
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() - start > ms) throw new Error(label);
    await delay(100);
  }
}

/**
 * Starts a viewing of the fixture and waits for MPV and, unless `hud` is
 * false, for the HUD to cover it (over MPV's window it stays withdrawn
 * while another program is in front: core/window-life.mjs hudPolicy).
 */
export async function startViewing(call, { separate, hud = true }) {
  const { streams } = await call("streams", { type: "movie", id: "r3fix:a" });
  const source = streams.find((s) =>
    s.name.includes(separate ? "HDR10" : "1080p"),
  );
  await call("play", {
    key: source.key,
    meta: { id: "r3fix:a", type: "movie", name: "Round 3 fixture" },
    videoId: "r3fix:a",
  });
  await until(
    async () => {
      const d = await call("diagnostics");
      if (!hud) return d.controls.active && d.controls.separate === !!separate;
      return (
        d.controls.active &&
        d.controls.ready &&
        d.controls.visible &&
        d.controls.covered === !!separate
      );
    },
    "the HUD covers the viewing",
    30000,
  );
}

/** MPV processes started by `parent` (Riwaq's main process). */
export function mpvPids(parent) {
  const snapshot = processSnapshot(2, 0);
  if (!snapshot || snapshot === 0xffffffffffffffffn)
    throw new Error("Windows could not enumerate the owned processes");
  try {
    const match = [];
    const entry = { size: koffi.sizeof(ProcessEntry) };
    for (
      let valid = firstProcess(snapshot, entry);
      valid;
      valid = nextProcess(snapshot, entry)
    ) {
      if (entry.parent === parent) {
        const name = String.fromCharCode(...entry.name).split("\0", 1)[0];
        if (name.toLowerCase() === "mpv.exe") match.push(entry.pid);
      }
    }
    return match;
  } finally {
    closeSnapshot(snapshot);
  }
}

// --- Win32, read only (plus input the tests send themselves) -------------
const user32 = koffi.load("user32.dll");
const kernel32 = koffi.load("kernel32.dll");
const ProcessEntry = koffi.struct("R3ProcessEntry", {
  size: "uint32",
  usage: "uint32",
  pid: "uint32",
  heap: "uintptr_t",
  module: "uint32",
  threads: "uint32",
  parent: "uint32",
  priority: "int32",
  flags: "uint32",
  name: koffi.array("uint16", 260),
});
const processSnapshot = kernel32.func(
  "void * __stdcall CreateToolhelp32Snapshot(uint32 flags, uint32 pid)",
);
const firstProcess = kernel32.func(
  "bool __stdcall Process32FirstW(void *h, _Inout_ R3ProcessEntry *entry)",
);
const nextProcess = kernel32.func(
  "bool __stdcall Process32NextW(void *h, _Inout_ R3ProcessEntry *entry)",
);
const closeSnapshot = kernel32.func("bool __stdcall CloseHandle(void *h)");
user32.func("void * __stdcall SetThreadDpiAwarenessContext(intptr_t c)")(-4);
const sessionOf = kernel32.func(
  "bool __stdcall ProcessIdToSessionId(uint32 pid, _Out_ uint32 *session)",
);
const consoleSessionApi = kernel32.func(
  "uint32 __stdcall WTSGetActiveConsoleSessionId()",
);
const metricApi = user32.func("int __stdcall GetSystemMetrics(int i)");
/**
 * This process's Windows session against the console's, and whether it is
 * a remote session (numbers and a flag only; no user or machine names).
 */
export function sessionFacts() {
  const out = [0];
  const session = sessionOf(process.pid, out) ? out[0] : null;
  const consoleSession = consoleSessionApi();
  return {
    session,
    consoleSession: consoleSession === 0xffffffff ? null : consoleSession,
    remote: metricApi(0x1000) !== 0,
  };
}
const Point = koffi.struct("R3Point", { x: "long", y: "long" });
const Rect = koffi.struct("R3Rect", {
  left: "long",
  top: "long",
  right: "long",
  bottom: "long",
});
const fromPoint = user32.func("void * __stdcall WindowFromPoint(R3Point p)");
const ancestor = user32.func("void * __stdcall GetAncestor(void *h, uint32 f)");
const foregroundApi = user32.func("void * __stdcall GetForegroundWindow()");
const getWindow = user32.func("void * __stdcall GetWindow(void *h, uint32 c)");
const getTop = user32.func("void * __stdcall GetTopWindow(void *h)");
const exStyle = user32.func("long __stdcall GetWindowLongW(void *h, int i)");
const visibleApi = user32.func("bool __stdcall IsWindowVisible(void *h)");
const iconicApi = user32.func("bool __stdcall IsIconic(void *h)");
const isWindowApi = user32.func("bool __stdcall IsWindow(void *h)");
const hungApi = user32.func("bool __stdcall IsHungAppWindow(void *h)");
const sendMessageTimed = user32.func(
  "intptr_t __stdcall SendMessageTimeoutW(void *h, uint32 m, uintptr_t w, intptr_t l, uint32 flags, uint32 ms, void *out)",
);
const rectApi = user32.func(
  "bool __stdcall GetWindowRect(void *h, _Out_ R3Rect *r)",
);
const threadOf = user32.func(
  "uint32 __stdcall GetWindowThreadProcessId(void *h, _Out_ uint32 *pid)",
);
const postApi = user32.func(
  "bool __stdcall PostMessageW(void *h, uint32 m, uintptr_t w, intptr_t l)",
);
const showApi = user32.func("bool __stdcall ShowWindow(void *h, int cmd)");
const cursorApi = user32.func("bool __stdcall SetCursorPos(int x, int y)");
const cursorPosition = user32.func(
  "bool __stdcall GetCursorPos(_Out_ R3Point *point)",
);
const sendApi = user32.func(
  "uint32 __stdcall SendInput(uint32 n, void *input, int size)",
);
const scanOf = user32.func(
  "uint32 __stdcall MapVirtualKeyW(uint32 code, uint32 map)",
);
const findApi = user32.func(
  "void * __stdcall FindWindowExW(void *parent, void *after, str16 cls, str16 title)",
);
const controlId = user32.func("int __stdcall GetDlgCtrlID(void *h)");
const enabledApi = user32.func("bool __stdcall IsWindowEnabled(void *h)");
const textApi = user32.func(
  "int __stdcall GetWindowTextW(void *h, void *text, int chars)",
);
const classNameApi = user32.func(
  "int __stdcall GetClassNameW(void *h, void *name, int max)",
);
export const kernel = kernel32;

/** koffi 3 pointers are BigInt; handles travel as decimal strings. */
export const handleOf = (h) => (h ? String(h) : "0");
const H = (h) => (typeof h === "bigint" ? h : BigInt(h || 0));
/** A BrowserWindow's handle as a decimal string (Playwright main). */
export async function windowHandles(app) {
  return app.evaluate(({ BrowserWindow }) => {
    const handle = (w) =>
      w.getNativeWindowHandle().readBigUInt64LE().toString();
    const all = BrowserWindow.getAllWindows();
    const hud = all.find((w) => w.webContents.getURL().endsWith("#hud"));
    const main = all.find((w) => !w.webContents.getURL().endsWith("#hud"));
    return { main: main && handle(main), hud: hud && handle(hud) };
  });
}
/** MPV's own top-level window for a process, or null (the separate layout). */
export function mpvTopWindow(pid) {
  for (
    let h = findApi(null, null, "mpv", null), i = 0;
    h && i < 32;
    h = findApi(null, h, "mpv", null), i++
  ) {
    const out = [0];
    threadOf(h, out);
    if (!pid || out[0] === pid) return h;
  }
  return null;
}
export function pidOf(h) {
  const out = [0];
  threadOf(H(h), out);
  return out[0];
}
/** Root window at a physical screen point. */
export const rootAt = (p) => handleOf(ancestor(fromPoint(p), 2));
/** The deepest window Windows hit-tests at a physical screen point. */
export const windowAt = (p) => handleOf(fromPoint(p));
export const foreground = () => handleOf(foregroundApi());
export const isIconic = (h) => !!iconicApi(H(h));
export const isVisible = (h) => !!visibleApi(H(h));
export const isWindow = (h) => !!isWindowApi(H(h));
export const isHungWindow = (h) => !!hungApi(H(h));
export function ownedWindowAnswers(h, pid) {
  if (!isWindow(h) || pidOf(h) !== pid) return null;
  // WM_NULL, with abort-on-hung and error-on-exit, to this exact owned HWND.
  return !!sendMessageTimed(H(h), 0, 0, 0, 0x22, 100, null);
}
export const topmost = (h) => (exStyle(H(h), -20) & 0x8) !== 0;
/** A window's class name (never its title), or "". */
export function windowClass(h) {
  if (!h || h === "0") return "";
  const name = Buffer.alloc(130);
  const n = classNameApi(H(h), name, 64);
  return n > 0 ? name.toString("utf16le", 0, n * 2) : "";
}
/** A message box (class #32770) by its exact title, or "0". */
export const dialogWindow = (title) =>
  handleOf(findApi(null, null, "#32770", title));
export function windowRect(h) {
  const r = {};
  rectApi(H(h), r);
  return {
    x: r.left,
    y: r.top,
    width: r.right - r.left,
    height: r.bottom - r.top,
  };
}
/** Positions (0 = top) of the given handles in the top-level order. */
export function zOrder(named) {
  const want = new Map(
    Object.entries(named)
      .filter(([, h]) => h && h !== "0")
      .map(([k, h]) => [String(h), k]),
  );
  const at = {};
  let i = 0;
  for (let h = getTop(null); h && i < 4000; h = getWindow(h, 2), i++) {
    const name = want.get(handleOf(h));
    if (name) at[name] = i;
  }
  return at;
}
export const postSysCommand = (h, command) => postApi(H(h), 0x0112, command, 0);
export const SC_MINIMIZE = 0xf020;
export const SC_RESTORE = 0xf120;
/** ShowWindow(SW_SHOWNOACTIVATE): restored, but another program stays in front. */
export const restoreInactive = (h) => showApi(H(h), 4);
const mouse = (flags) => {
  const input = Buffer.alloc(40);
  input.writeUInt32LE(flags, 20);
  assert.equal(sendApi(1, input, input.length), 1, "Windows accepts input");
};
/** A real click at a physical point, only after hit-testing `expect`. */
export async function clickAt(p, expect, { beforeHit } = {}) {
  assert.ok(expect && expect !== "0", "the expected HWND is required");
  cursorApi(p.x + 3, p.y);
  await delay(30);
  cursorApi(p.x, p.y);
  await delay(120);
  await beforeHit?.();
  const pointer = {};
  if (!cursorPosition(pointer))
    return { sent: false, hit: null, pointer: null };
  const hit = rootAt(pointer);
  if (pointer.x !== p.x || pointer.y !== p.y || hit !== String(expect))
    return { sent: false, hit, pointer };
  mouse(2);
  await delay(70);
  mouse(4);
  await delay(200);
  return { sent: true, hit, pointer };
}
export async function keyPress(vk, expectedWindow, holdMs = 60) {
  if (!expectedWindow || foreground() !== expectedWindow) return false;
  const input = Buffer.alloc(40);
  input.writeUInt32LE(1, 0);
  input.writeUInt16LE(vk, 8);
  input.writeUInt16LE(scanOf(vk, 0), 10);
  assert.equal(sendApi(1, input, input.length), 1);
  await delay(holdMs);
  input.writeUInt32LE(2, 12);
  assert.equal(sendApi(1, input, input.length), 1);
  return true;
}
/** A control's centre on screen (physical pixels) in a Riwaq page. */
export async function screenPoint(app, page, locator) {
  const box = await locator.boundingBox();
  assert.ok(box, "the control has a rectangle");
  const hud = page.url().endsWith("#hud");
  return app.evaluate(
    ({ BrowserWindow, screen }, { point, hud }) => {
      const w = BrowserWindow.getAllWindows().find(
        (w) => w.webContents.getURL().endsWith("#hud") === hud,
      );
      const b = w.getContentBounds();
      const z = w.webContents.getZoomFactor();
      return screen.dipToScreenPoint({
        x: Math.round(b.x + point.x * z),
        y: Math.round(b.y + point.y * z),
      });
    },
    { point: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, hud },
  );
}

/**
 * An independent program: a WinForms window in its own PowerShell process,
 * with a strip to click (activation) and a button that counts real clicks.
 * `topmost` lets it stand over MPV's on-top window, as Codex's did.
 */
export async function foreignApp({ x, y, width, height, topmost }) {
  const controlDir = mkdtempSync(join(tmpdir(), "riwaq-foreground-"));
  const control = join(controlDir, "topmost");
  const script = `
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Application]::EnableVisualStyles()
$f = New-Object System.Windows.Forms.Form
$f.Text = 'Round 3 independent program'
$f.StartPosition = 'Manual'
$f.FormBorderStyle = 'FixedToolWindow'
$f.Bounds = New-Object System.Drawing.Rectangle(${x}, ${y}, ${width}, ${height})
$f.TopMost = $${topmost ? "true" : "false"}
$strip = New-Object System.Windows.Forms.Label
$strip.Text = 'activate'
$strip.Dock = 'Top'
$strip.Height = 60
$b = New-Object System.Windows.Forms.Button
$b.Text = 'independent'
$b.Dock = 'Fill'
$script:n = 0
$b.Add_Click({ $script:n++; [Console]::Out.WriteLine("CLICK $script:n"); [Console]::Out.Flush() })
$f.Controls.Add($b); $f.Controls.Add($strip)
$f.Add_Shown({ [Console]::Out.WriteLine("READY " + $f.Handle.ToInt64() + " " + $b.Handle.ToInt64() + " " + $strip.Handle.ToInt64()); [Console]::Out.Flush() })
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 80
$script:lastMode = ""
$timer.Add_Tick({
  if (Test-Path -LiteralPath $env:RIWAQ_FOREIGN_CONTROL) {
    try {
      $mode = [System.IO.File]::ReadAllText($env:RIWAQ_FOREIGN_CONTROL)
      if ($mode -ne $script:lastMode -and ($mode -eq "on" -or $mode -eq "off")) {
        $script:lastMode = $mode
        $f.TopMost = ($mode -eq "on")
        if ($mode -eq "on") { $f.BringToFront() }
      }
    } catch {}
  }
})
$timer.Start()
[System.Windows.Forms.Application]::Run($f)
`;
  const child = spawn(
    "powershell.exe",
    ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", script],
    {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: false,
      env: { ...process.env, RIWAQ_FOREIGN_CONTROL: control },
    },
  );
  const state = { clicks: 0, hwnd: null, button: null, child };
  let buffer = "";
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    for (let i; (i = buffer.indexOf("\n")) >= 0;) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      const ready = /^READY (\d+) (\d+) (\d+)/.exec(line);
      if (ready) [, state.hwnd, state.button, state.activation] = ready;
      const click = /^CLICK (\d+)/.exec(line);
      if (click) state.clicks = Number(click[1]);
    }
  });
  state.close = () => {
    child.kill();
    rmSync(control, { force: true });
    rmdirSync(controlDir);
  };
  try {
    await until(() => state.hwnd, "the independent program opened", 20000);
  } catch (error) {
    state.close();
    throw error;
  }
  state.handle = BigInt(state.hwnd);
  const centre = (handle) => {
    const r = windowRect(handle);
    return {
      x: r.x + Math.round(r.width / 2),
      y: r.y + Math.round(r.height / 2),
    };
  };
  state.strip = centre(state.activation);
  state.press = centre(state.button);
  state.setTopmost = (enabled) =>
    writeFileSync(control, enabled ? "on" : "off");
  return state;
}

const enumProc = koffi.proto("bool __stdcall R3EnumProc(void *h, intptr_t l)");
const enumWindows = user32.func(
  "bool __stdcall EnumWindows(R3EnumProc *cb, intptr_t l)",
);
const enumChildren = user32.func(
  "bool __stdcall EnumChildWindows(void *parent, R3EnumProc *cb, intptr_t l)",
);
/**
 * Every descendant of a message box, read only (round 7: a task dialog's
 * buttons sit below its DirectUIHWND, where GetDlgItem never looks).
 * Text is read only for Button controls, which in these rows carry the
 * test's own labels. scripts/fixtures/dialog-button.mjs picks the button.
 */
export function dialogDescendants(dialog) {
  const all = [];
  enumChildren(
    H(dialog),
    (h) => {
      if (all.length >= 200) return false;
      const cls = windowClass(h);
      let text = "";
      if (cls.toLowerCase() === "button") {
        const buffer = Buffer.alloc(130);
        const n = textApi(h, buffer, 64);
        text = n > 0 ? buffer.toString("utf16le", 0, n * 2) : "";
      }
      all.push({
        hwnd: handleOf(h),
        pid: pidOf(h),
        cls,
        id: controlId(h),
        text,
        visible: isVisible(h),
        enabled: !!enabledApi(h),
        root: handleOf(ancestor(h, 2)),
        rect: windowRect(h),
      });
      return true;
    },
    0,
  );
  return all;
}
export function mpvNativeWindow(pid, parent) {
  if (!parent) return handleOf(mpvTopWindow(pid));
  let found = "0";
  enumChildren(
    H(parent),
    (h) => {
      if (pidOf(h) !== pid || !isVisible(h)) return true;
      found = handleOf(h);
      return false;
    },
    0,
  );
  return found;
}
const titleLength = user32.func("int __stdcall GetWindowTextLengthW(void *h)");
const toScreen = user32.func(
  "bool __stdcall ClientToScreen(void *h, _Inout_ R3Point *p)",
);
/**
 * A process's top-level windows: its main window (unowned, titled) and the
 * windows that window owns (Riwaq's HUD). Read only.
 */
export function topWindowsOf(pid) {
  const all = [];
  enumWindows((h) => {
    const out = [0];
    threadOf(h, out);
    if (out[0] === pid) all.push(h);
    return true;
  }, 0);
  const main = all.find(
    (h) => !getWindow(h, 4) && titleLength(h) > 0 && visibleApi(h),
  );
  const owned = main
    ? all.filter((h) => handleOf(getWindow(h, 4)) === handleOf(main))
    : [];
  return { main: handleOf(main), owned: owned.map(handleOf) };
}
/** The client area's top-left corner on screen, in physical pixels. */
export function clientOrigin(h) {
  const p = { x: 0, y: 0 };
  toScreen(H(h), p);
  return p;
}
