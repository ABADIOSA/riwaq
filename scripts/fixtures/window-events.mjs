// Windows' own events for one process's top-level windows (round 4 of the
// 0.58 remediation: the long minimised runs ended with SC_RESTORE, SC_CLOSE
// and WM_CLOSE whose sender was never established, and 15-second samples
// could not say when or after what).
//
// An out-of-context WinEvent hook (an accessibility event hook, not an input
// hook: no keystroke, pointer position or text is ever read), restricted to
// the given process ID: minimise start and end, show, hide and destroy of
// its top-level windows, and one of its windows taking the foreground. Each
// event carries Windows' own time and the time of the last input Windows
// saw in this session (GetLastInputInfo, a tick count only). The interval
// gives context but cannot identify the action or its sender. Events are delivered
// while this process pumps its queue, so `watchWindowEvents` pumps every
// 50 ms until stopped.
import koffi from "koffi";

const user32 = koffi.load("user32.dll");
const kernel32 = koffi.load("kernel32.dll");
const WinEventProc = koffi.proto(
  "void __stdcall RiwaqWinEventProc(void *hook, uint32 event, void *hwnd, long object, long child, uint32 thread, uint32 time)",
);
const setHook = user32.func(
  "void * __stdcall SetWinEventHook(uint32 min, uint32 max, void *module, RiwaqWinEventProc *proc, uint32 pid, uint32 tid, uint32 flags)",
);
const unhook = user32.func("bool __stdcall UnhookWinEvent(void *hook)");
const peek = user32.func(
  "bool __stdcall PeekMessageW(void *msg, void *hwnd, uint32 min, uint32 max, uint32 remove)",
);
const translate = user32.func("bool __stdcall TranslateMessage(void *msg)");
const dispatch = user32.func("intptr_t __stdcall DispatchMessageW(void *msg)");
const ancestor = user32.func(
  "void * __stdcall GetAncestor(void *h, uint32 flags)",
);
const lastInputApi = user32.func("bool __stdcall GetLastInputInfo(void *info)");
const ticks = kernel32.func("uint32 __stdcall GetTickCount()");

const NAMES = {
  0x0003: "foreground",
  0x0016: "minimize-start",
  0x0017: "minimize-end",
  0x8001: "destroy",
  0x8002: "show",
  0x8003: "hide",
};
/** Timestamp in the same clock as WinEvent's windowsTick. */
export const windowTick = () => ticks();
/** Milliseconds since the last input Windows saw from anyone, or null. */
export function idleMs() {
  const info = Buffer.alloc(8);
  info.writeUInt32LE(8, 0);
  if (!lastInputApi(info)) return null;
  return (ticks() - info.readUInt32LE(4)) >>> 0;
}

/**
 * Calls `onEvent({ kind, hwnd, windowsTick, idleMs })` for the process's
 * top-level windows until the returned `stop()`. Throws if Windows refuses
 * the hook, so the caller can record that events were not available.
 */
export function watchWindowEvents(pid, onEvent) {
  return watchEvents(pid, onEvent, [
    [0x0003, 0x0003],
    [0x0016, 0x0017],
    [0x8001, 0x8003],
  ]);
}

/** All foreground changes during a bounded native test, with no input hook. */
export function watchForegroundEvents(onEvent) {
  return watchEvents(0, onEvent, [[0x0003, 0x0003]]);
}

function watchEvents(pid, onEvent, ranges) {
  const knownTopLevel = new Set();
  const proc = koffi.register(
    (hook, event, hwnd, object, child, thread, time) => {
      // Windows only (OBJID_WINDOW, CHILDID_SELF), top-level ones only.
      if (!hwnd || object !== 0 || child !== 0) return;
      if (event === 0x8001) {
        // Out-of-context delivery can follow destruction, when GetAncestor
        // can no longer resolve a previously observed top-level window.
        if (!knownTopLevel.delete(hwnd) && ancestor(hwnd, 2) !== hwnd) return;
      } else if (pid || event !== 0x0003) {
        // Global foreground events also count when out-of-context delivery
        // follows the foreground window's destruction.
        if (ancestor(hwnd, 2) !== hwnd) return;
        knownTopLevel.add(hwnd);
      }
      try {
        onEvent({
          kind: NAMES[event] || `0x${event.toString(16)}`,
          hwnd: String(hwnd),
          windowsTick: time,
          idleMs: idleMs(),
        });
      } catch {}
    },
    koffi.pointer(WinEventProc),
  );
  const hooks = ranges.map(([min, max]) =>
    setHook(min, max, null, proc, pid, 0, 0),
  );
  if (hooks.some((h) => !h)) {
    for (const h of hooks) if (h) unhook(h);
    koffi.unregister(proc);
    throw new Error("SetWinEventHook refused");
  }
  const msg = Buffer.alloc(64);
  const pump = setInterval(() => {
    for (let i = 0; i < 64 && peek(msg, null, 0, 0, 1); i++) {
      translate(msg);
      dispatch(msg);
    }
  }, 50);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(pump);
    for (const h of hooks) unhook(h);
    koffi.unregister(proc);
  };
}
