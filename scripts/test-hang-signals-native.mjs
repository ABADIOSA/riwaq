// What each hang signal says about a window that stops answering (round 4
// of the 0.58 remediation: Codex's F8 run saw MPV's window refuse 14 to 19
// WM_NULL messages while suspended, yet Riwaq's diagnostic probe never
// reported a hang, so the probe's positive branch was never observed).
//
// Riwaq's probe (core/window-life.mjs MpvHangProbe, fed by video-host.mjs
// childHung) asks IsHungAppWindow, which only reads what Windows already
// knows and sends nothing to MPV's thread. Microsoft documents that a window
// counts as not responding when its thread "is not waiting for input, is not
// in startup processing, and has not called PeekMessage within the internal
// timeout period of 5 seconds". A thread suspended while idle in its message
// wait is, as far as Windows knows, still waiting for input. The test
// harnesses' own probe (native-fixture.mjs ownedWindowAnswers) sends WM_NULL
// with a 100 ms limit, which any thread that is not pumping fails.
//
// This script measures both signals, on Windows, against a disposable
// WinForms window in a PowerShell process the script starts itself (never
// MPV, never another program):
//   - idle: both must say it answers;
//   - busy: its window thread sleeps 12 s inside a timer callback (not in a
//     message wait): the expected positive control for IsHungAppWindow;
//   - suspended: the same idle process suspended for 12 s with
//     NtSuspendProcess (only this script's own child, checked by process ID
//     and window owner, always resumed or ended in `finally`): the condition
//     Codex's F8 run created.
// It writes .cache/hang-signals-native/result.json. It changes nothing in
// Riwaq and is evidence about Windows' signals only, not about MPV's own
// hang modes or about Riwaq's probe end to end.
//   node scripts/test-hang-signals-native.mjs
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import koffi from "koffi";
import {
  delay,
  isHungWindow,
  isWindow,
  ownedWindowAnswers,
  pidOf,
  until,
} from "./native-fixture.mjs";

const output = resolve(".cache/hang-signals-native");
mkdirSync(output, { recursive: true });
const kernel = koffi.load("kernel32.dll");
const nt = koffi.load("ntdll.dll");
const open = kernel.func(
  "void * __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)",
);
const closeHandle = kernel.func("bool __stdcall CloseHandle(void *h)");
const wait = kernel.func(
  "uint32 __stdcall WaitForSingleObject(void *h, uint32 timeout)",
);
const terminate = kernel.func(
  "bool __stdcall TerminateProcess(void *h, uint32 exitCode)",
);
const suspend = nt.func("int32 __stdcall NtSuspendProcess(void *h)");
const resume = nt.func("int32 __stdcall NtResumeProcess(void *h)");
// SYNCHRONIZE | PROCESS_SUSPEND_RESUME | PROCESS_TERMINATE
const ACCESS = 0x100000 | 0x0800 | 0x0001;
const HOLD_MS = 12000;
const SAMPLE_MS = 500;

/** The disposable window: a timer reads a control file for "sleep <ms>". */
function disposableWindow() {
  const dir = mkdtempSync(join(tmpdir(), "riwaq-hang-signals-"));
  const control = join(dir, "command");
  const script = `
Add-Type -AssemblyName System.Windows.Forms
$f = New-Object System.Windows.Forms.Form
$f.Text = 'Riwaq hang signal fixture'
$f.StartPosition = 'Manual'
$f.Bounds = New-Object System.Drawing.Rectangle(40, 40, 360, 200)
$f.Add_Shown({ [Console]::Out.WriteLine("READY " + $f.Handle.ToInt64()); [Console]::Out.Flush() })
$t = New-Object System.Windows.Forms.Timer
$t.Interval = 80
$script:last = ""
$t.Add_Tick({
  if (Test-Path -LiteralPath $env:RIWAQ_HANG_CONTROL) {
    try {
      $c = [System.IO.File]::ReadAllText($env:RIWAQ_HANG_CONTROL)
      if ($c -ne $script:last) {
        $script:last = $c
        if ($c -match '^sleep (\\d+) ') { [System.Threading.Thread]::Sleep([int]$Matches[1]) }
      }
    } catch {}
  }
})
$t.Start()
[System.Windows.Forms.Application]::Run($f)
`;
  const child = spawn(
    "powershell.exe",
    ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", script],
    {
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: false,
      env: { ...process.env, RIWAQ_HANG_CONTROL: control },
    },
  );
  const state = { child, hwnd: null };
  let buffer = "";
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    const ready = /READY (\d+)/.exec(buffer);
    if (ready) state.hwnd = ready[1];
  });
  state.command = (text) => writeFileSync(control, `${text} ${Date.now()}`);
  state.close = () => {
    child.kill();
    rmSync(control, { force: true });
    rmdirSync(dir);
  };
  return state;
}

/** Both signals every half second for `ms`; first failure times kept. */
async function sample(win, ms) {
  const started = Date.now();
  const rows = [];
  while (Date.now() - started < ms) {
    const at = Date.now() - started;
    const answers = ownedWindowAnswers(win.hwnd, win.child.pid);
    const hung = isHungWindow(win.hwnd);
    rows.push({ at, answers, hung });
    await delay(SAMPLE_MS);
  }
  const first = (test) => rows.find(test)?.at ?? null;
  return {
    samples: rows.length,
    wmNullFailed: rows.filter((r) => r.answers === false).length,
    isHungTrue: rows.filter((r) => r.hung).length,
    firstWmNullFailureMs: first((r) => r.answers === false),
    firstIsHungMs: first((r) => r.hung),
    rows,
  };
}

const result = { when: new Date().toISOString(), cases: {} };
const save = () =>
  writeFileSync(join(output, "result.json"), JSON.stringify(result, null, 2));
const win = disposableWindow();
let handle = null;
let suspended = false;
const release = () => {
  if (!handle) return "not-held";
  let how = "not-suspended";
  if (suspended) {
    how = resume(handle) === 0 ? "resumed" : "resume-failed";
    suspended = false;
    if (how === "resume-failed" && wait(handle, 0) !== 0)
      how = terminate(handle, 1) ? "terminated" : "failed";
  }
  closeHandle(handle);
  handle = null;
  return how;
};
process.on("exit", () => {
  release();
  try {
    win.child.kill();
  } catch {}
});
try {
  await until(() => win.hwnd, "the disposable window opened", 20000);
  if (pidOf(win.hwnd) !== win.child.pid)
    throw new Error("the fixture window does not belong to its own process");
  await delay(1500);
  result.cases.idle = await sample(win, 3000);
  console.log("idle:", summary(result.cases.idle));

  win.command(`sleep ${HOLD_MS}`);
  result.cases.busy = await sample(win, HOLD_MS - 500);
  console.log("busy:", summary(result.cases.busy));
  await until(
    () => ownedWindowAnswers(win.hwnd, win.child.pid) === true,
    "the busy window answers again",
    10000,
  );

  // Only this script's own child, by its process ID, and only while the
  // window it opened still belongs to it.
  handle = open(ACCESS, false, win.child.pid);
  if (!handle || !isWindow(win.hwnd) || pidOf(win.hwnd) !== win.child.pid)
    throw new Error("the fixture process could not be verified");
  const bound = setTimeout(release, HOLD_MS + 8000);
  if (suspend(handle) !== 0) throw new Error("NtSuspendProcess failed");
  suspended = true;
  try {
    result.cases.suspended = await sample(win, HOLD_MS);
  } finally {
    clearTimeout(bound);
    result.cases.suspended = {
      ...result.cases.suspended,
      cleanup: release(),
    };
  }
  console.log("suspended:", summary(result.cases.suspended));
  const { idle, busy, suspended: held } = result.cases;
  result.reading = {
    idleHealthy: idle.wmNullFailed === 0 && idle.isHungTrue === 0,
    busyIsHung: busy.isHungTrue > 0,
    busyWmNullFails: busy.wmNullFailed > 0,
    suspendedWmNullFails: held.wmNullFailed > 0,
    suspendedIsHung: held.isHungTrue > 0,
  };
  console.log(JSON.stringify(result.reading, null, 2));
} finally {
  release();
  save();
  win.close();
}

function summary(c) {
  return `${c.samples} samples, WM_NULL failed ${c.wmNullFailed} (first ${c.firstWmNullFailureMs} ms), IsHungAppWindow ${c.isHungTrue} (first ${c.firstIsHungMs} ms)`;
}
