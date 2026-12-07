// The independent foreground observer's own process (Windows only), started
// by foreground-trace.mjs startForegroundObserver. Its only work is to pump
// its message queue for one read-only, out-of-context EVENT_SYSTEM_FOREGROUND
// hook (an accessibility event hook, not an input hook: no keystroke,
// pointer position or window text is read) and to write what it sees:
//
//   {"t":"ready","tick":…,"seq":0,"fg":"…","pid":…}  the hook is installed
//   {"t":"fg","tick":…,"recv":…,"seq":n,"hwnd":"…","pid":…,"cls":"…","root":true}
//   {"t":"beat","tick":…,"seq":n,"fg":"…","pid":…}   every 100 ms
//   {"t":"end","tick":…,"seq":n,"fg":"…","pid":…,"events":n}
//   {"t":"error","tick":…,"reason":"hook-refused"}
//
// `tick` of an event is Windows' own event time (GetTickCount clock); `recv`
// is when this process received it. It stops when the stop file (argv[2])
// exists or its parent is gone, after one more drain, and unhooks before it
// exits.
import { existsSync, writeSync } from "node:fs";

let koffi;
try {
  koffi = (await import("koffi")).default;
} catch {
  writeSync(1, JSON.stringify({ t: "error", tick: 0, reason: "load" }) + "\n");
  process.exit(3);
}
const user32 = koffi.load("user32.dll");
const kernel32 = koffi.load("kernel32.dll");
const Proc = koffi.proto(
  "void __stdcall RiwaqForegroundObserverProc(void *hook, uint32 event, void *hwnd, long object, long child, uint32 thread, uint32 time)",
);
const setHook = user32.func(
  "void * __stdcall SetWinEventHook(uint32 min, uint32 max, void *module, RiwaqForegroundObserverProc *proc, uint32 pid, uint32 tid, uint32 flags)",
);
const unhook = user32.func("bool __stdcall UnhookWinEvent(void *hook)");
const peek = user32.func(
  "bool __stdcall PeekMessageW(void *msg, void *hwnd, uint32 min, uint32 max, uint32 remove)",
);
const translate = user32.func("bool __stdcall TranslateMessage(void *msg)");
const dispatch = user32.func("intptr_t __stdcall DispatchMessageW(void *msg)");
const wait = user32.func(
  "uint32 __stdcall MsgWaitForMultipleObjects(uint32 count, void *handles, bool all, uint32 ms, uint32 mask)",
);
const foreground = user32.func("void * __stdcall GetForegroundWindow()");
const threadProcess = user32.func(
  "uint32 __stdcall GetWindowThreadProcessId(void *hwnd, _Out_ uint32 *pid)",
);
const className = user32.func(
  "int __stdcall GetClassNameW(void *hwnd, void *name, int chars)",
);
const ancestor = user32.func(
  "void * __stdcall GetAncestor(void *hwnd, uint32 flags)",
);
const ticks = kernel32.func("uint32 __stdcall GetTickCount()");

const EVENT_SYSTEM_FOREGROUND = 0x0003;
const WINEVENT_OUTOFCONTEXT = 0x0000;
const QS_ALLINPUT = 0x04ff;
const stopFile = process.argv[2];
const parent = process.ppid;

const line = (v) => writeSync(1, JSON.stringify(v) + "\n");
// koffi 3 answers pointers as BigInt values (as scripts/native-fixture.mjs).
const handle = (h) => (h ? String(h) : "0");
const pidOf = (h) => {
  if (!h) return 0;
  const out = [0];
  threadProcess(h, out);
  return out[0] >>> 0;
};
const classOf = (h) => {
  if (!h) return "";
  const name = Buffer.alloc(130);
  const n = className(h, name, 64);
  return n > 0 ? name.toString("utf16le", 0, n * 2) : "";
};
const front = () => {
  const h = foreground();
  return { fg: handle(h), pid: pidOf(h) };
};

let seq = 0;
const proc = koffi.register(
  (hook, event, hwnd, object, child, thread, time) => {
    if (event !== EVENT_SYSTEM_FOREGROUND || object !== 0 || child !== 0)
      return;
    seq += 1;
    try {
      line({
        t: "fg",
        tick: time >>> 0,
        recv: ticks(),
        seq,
        hwnd: handle(hwnd),
        pid: pidOf(hwnd),
        cls: classOf(hwnd)
          .replace(/[^\x20-\x7e]/g, "?")
          .slice(0, 64),
        root: !!hwnd && handle(ancestor(hwnd, 2)) === handle(hwnd),
      });
    } catch {}
  },
  koffi.pointer(Proc),
);

const hook = setHook(
  EVENT_SYSTEM_FOREGROUND,
  EVENT_SYSTEM_FOREGROUND,
  null,
  proc,
  0,
  0,
  WINEVENT_OUTOFCONTEXT,
);
if (!hook) {
  line({ t: "error", tick: ticks(), reason: "hook-refused" });
  koffi.unregister(proc);
  process.exit(2);
}

const msg = Buffer.alloc(64);
const drain = () => {
  for (let i = 0; i < 256 && peek(msg, null, 0, 0, 1); i++) {
    translate(msg);
    dispatch(msg);
  }
};
const parentAlive = () => {
  try {
    process.kill(parent, 0);
    return true;
  } catch {
    return false;
  }
};

drain();
line({ t: "ready", tick: ticks(), seq: 0, ...front() });
let beat = ticks();
let beats = 0;
for (;;) {
  wait(0, null, false, 25, QS_ALLINPUT);
  drain();
  const now = ticks();
  if ((now - beat) >>> 0 >= 100) {
    beat = now;
    beats += 1;
    line({ t: "beat", tick: now, seq: beats, ...front() });
    if (!parentAlive()) break;
  }
  if (stopFile && existsSync(stopFile)) break;
}
// One more drain, so an event Windows queued just before the stop is kept.
wait(0, null, false, 50, QS_ALLINPUT);
drain();
unhook(hook);
koffi.unregister(proc);
line({ t: "end", tick: ticks(), seq: beats + 1, events: seq, ...front() });
process.exit(0);
