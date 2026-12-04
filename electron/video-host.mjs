import koffi from "koffi";
import { childFix, surfaceRect } from "../core/surface.mjs";

// A true WS_CHILD surface. MPV renders here, inside the Electron client area.
// Handles and Win32 calls never cross the renderer bridge.
const user32 = koffi.load("user32.dll");
const createWindow = user32.func("__stdcall", "CreateWindowExW", "void *", [
  "uint32",
  "str16",
  "str16",
  "uint32",
  "int",
  "int",
  "int",
  "int",
  "void *",
  "void *",
  "void *",
  "void *",
]);
const move = user32.func(
  "bool __stdcall SetWindowPos(void *h, void *after, int x, int y, int w, int hgt, uint32 flags)",
);
const show = user32.func("bool __stdcall ShowWindow(void *h, int command)");
// MPV's window belongs to another process: never wait on its thread.
const showAsync = user32.func(
  "bool __stdcall ShowWindowAsync(void *h, int command)",
);
const destroy = user32.func("bool __stdcall DestroyWindow(void *h)");
const parentOf = user32.func("void * __stdcall GetParent(void *h)");
const isVisible = user32.func("bool __stdcall IsWindowVisible(void *h)");
const getStyle = user32.func(
  "int32 __stdcall GetWindowLongW(void *h, int index)",
);
const setStyle = user32.func(
  "int32 __stdcall SetWindowLongW(void *h, int index, int32 value)",
);
const getWindow = user32.func(
  "void * __stdcall GetWindow(void *h, uint32 command)",
);
// Win32 BOOL is an int. Called on the Electron UI thread, which owns the main
// window and the HUD, so the counter applies over the picture; see core/cursor.mjs.
const showCursorApi = user32.func("int __stdcall ShowCursor(int show)");
export const showSystemCursor = (visible) => showCursorApi(visible ? 1 : 0);
const rect = koffi.struct("RiwaqRect", {
  left: "long",
  top: "long",
  right: "long",
  bottom: "long",
});
const clientRect = user32.func(
  "bool __stdcall GetClientRect(void *h, _Out_ RiwaqRect *r)",
);
koffi.struct("RiwaqPoint", { x: "long", y: "long" });
const toScreen = user32.func(
  "bool __stdcall ClientToScreen(void *h, _Inout_ RiwaqPoint *p)",
);
const findWindow = user32.func(
  "void * __stdcall FindWindowExW(void *parent, void *after, str16 cls, str16 title)",
);
const threadOf = user32.func(
  "uint32 __stdcall GetWindowThreadProcessId(void *h, _Out_ uint32 *pid)",
);
const isWindow = user32.func("bool __stdcall IsWindow(void *h)");
const isIconic = user32.func("bool __stdcall IsIconic(void *h)");
// Whether Windows considers a window's thread hung (no message pumped for
// five seconds). It reads a time stamp and sends no message, so it cannot
// block on the hung thread itself (issue #162).
const isHung = user32.func("bool __stdcall IsHungAppWindow(void *h)");
const foreground = user32.func("void * __stdcall GetForegroundWindow()");
// Only for Riwaq's own MPV, only while Riwaq holds the foreground
// (activateMpvWindow). Windows itself refuses it from a process that does
// not hold the foreground.
const setForeground = user32.func(
  "bool __stdcall SetForegroundWindow(void *h)",
);
// The same SetWindowPos with an integer "insert after" (HWND_TOPMOST is -1,
// HWND_NOTOPMOST -2), for lifting one of Riwaq's own dialogs (dialogTopmost).
const order = user32.func(
  "bool __stdcall SetWindowPos(void *h, intptr_t after, int x, int y, int w, int hgt, uint32 flags)",
);
// A window's class name: read from the window's own record, no message is
// sent. "#32770" is the system dialog class (message boxes, task dialogs,
// file choosers), the identity core/transition.mjs dialogPlan needs.
const className = user32.func(
  "int __stdcall GetClassNameW(void *h, void *name, int max)",
);
const classOf = (h) => {
  const name = Buffer.alloc(128);
  const n = className(h, name, 64);
  return n > 0 ? name.toString("utf16le", 0, n * 2) : "";
};
const processOf = (h) => {
  const out = [0];
  threadOf(h, out);
  return out[0];
};
const ownedBy = (h, pid) => processOf(h) === pid;

/** A BrowserWindow's native handle (getNativeWindowHandle) as a pointer. */
export function handleOf(buffer) {
  if (!buffer?.length) return null;
  return buffer.length === 8
    ? buffer.readBigUInt64LE()
    : BigInt(buffer.readUInt32LE());
}

/**
 * The foreground window and the process that owns it, for main's HUD policy
 * (core/window-life.mjs frontRole). Only read: nothing is activated, moved
 * or hooked, and no message is sent to that window's thread.
 */
export function foregroundWindow() {
  const none = { handle: null, pid: 0, owner: null, topmost: false };
  const handle = foreground();
  if (!handle) return { ...none, dialog: false };
  const value = BigInt(handle);
  if (!value) return { ...none, dialog: false };
  const owner = getWindow(handle, 4); // GW_OWNER
  return {
    handle: value,
    pid: processOf(handle),
    owner: owner ? BigInt(owner) || null : null,
    // WS_EX_TOPMOST
    topmost: !!(getStyle(handle, -20) & 0x00000008),
    // A system dialog (core/transition.mjs dialogPlan), by class only.
    dialog: classOf(handle) === "#32770",
  };
}

/**
 * One of Riwaq's own windows that main lifted (core/transition.mjs
 * dialogPlan): whether it still exists as a window of this process, and
 * whether Windows has it in the topmost band now. Only read.
 */
export function dialogState(handle) {
  if (!handle || !isWindow(handle) || processOf(handle) !== process.pid)
    return { exists: false, topmost: false };
  return { exists: true, topmost: !!(getStyle(handle, -20) & 0x00000008) };
}

/**
 * Lifts one of Riwaq's own windows (a dialog holding the foreground) into
 * the topmost band, or returns it to the normal band, without activating
 * it or moving its owner (core/transition.mjs dialogPlan). The answer says
 * only that Windows accepted the request: main reads the band back
 * (dialogState) before it forgets a lowered window. Back in the
 * normal band it lies directly below `below` (the window in front) when
 * that window is not topmost itself, so it never covers the program in
 * front. Posted (SWP_ASYNCWINDOWPOS): a dialog's thread is never waited on.
 * Only ever called for a window of Riwaq's own process.
 */
export function dialogTopmost(handle, on, below = null) {
  if (!handle || !isWindow(handle) || processOf(handle) !== process.pid)
    return false;
  // SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_ASYNCWINDOWPOS
  const flags = 0x0001 | 0x0002 | 0x0010 | 0x0200 | 0x4000;
  if (on) return !!order(handle, -1, 0, 0, 0, 0, flags);
  const done = !!order(handle, -2, 0, 0, 0, 0, flags);
  if (below && below !== handle && isWindow(below))
    order(handle, below, 0, 0, 0, 0, flags);
  return done;
}

/** Whether a window handle still names a window. */
export const windowExists = (handle) => !!handle && !!isWindow(handle);

let mpvWindow = null;
/**
 * MPV's own top-level window for true HDR (core/player-tuning.mjs
 * separateWindow), matched by its process: MPV registers the window class
 * "mpv". Returns its client area in physical screen pixels, or null. Only
 * read here; Riwaq never moves or styles another program's window. The
 * writes to MPV's window are `presentMpvWindow` (Riwaq's own MPV, started
 * minimised, restored or shown without activation, as `syncChild` shows
 * the embedded one) and `activateMpvWindow` (that window brought forward
 * only while Riwaq itself holds the foreground).
 */
export function processWindow(pid) {
  if (!pid) return null;
  if (!(mpvWindow && isWindow(mpvWindow) && ownedBy(mpvWindow, pid))) {
    mpvWindow = null;
    for (
      let h = findWindow(null, null, "mpv", null), i = 0;
      h && i < 32;
      h = findWindow(null, h, "mpv", null), i++
    )
      if (ownedBy(h, pid)) {
        mpvWindow = h;
        break;
      }
  }
  if (!mpvWindow) return null;
  const size = {};
  clientRect(mpvWindow, size);
  const origin = { x: 0, y: 0 };
  toScreen(mpvWindow, origin);
  return {
    x: origin.x,
    y: origin.y,
    width: size.right || 0,
    height: size.bottom || 0,
    visible: !!isVisible(mpvWindow),
    minimized: !!isIconic(mpvWindow),
    focused: foreground() === mpvWindow,
    // For core/window-life.mjs frontRole: this viewing's MPV window, by value.
    handle: BigInt(mpvWindow),
  };
}

/**
 * MPV's own window of this process right now, re-found and re-checked
 * (it exists and belongs to `pid`), or null. A handle a retired MPV left
 * behind, or one Windows gave to another window since, is never used.
 */
function ownedMpvWindow(pid) {
  if (!pid || !processWindow(pid)) return null;
  const h = mpvWindow;
  return h && isWindow(h) && ownedBy(h, pid) ? h : null;
}

/**
 * MPV's window as core/transition.mjs presentAction reads it:
 * `{ visible, minimized }`, or null when this process has none yet.
 */
export function mpvWindowState(pid) {
  const h = ownedMpvWindow(pid);
  if (!h) return null;
  return { visible: !!isVisible(h), minimized: !!isIconic(h) };
}

/**
 * Presents a separate viewing's MPV window without activating it (0.58
 * round 6, core/transition.mjs presentAction): "restore" a minimised one
 * with SW_SHOWNOACTIVATE (to its full screen place, which MPV set before
 * minimising it), or "show" a hidden one with SW_SHOWNA. The window's state
 * is read again right before the call, so a window that changed meanwhile
 * (the viewer restored it, MPV showed it) is left alone. Posted
 * (ShowWindowAsync): MPV's thread is never waited on. Returns "queued",
 * "unchanged" (no longer in the state the action is for) or "missing".
 */
export function presentMpvWindow(pid, action) {
  const h = ownedMpvWindow(pid);
  if (!h) return "missing";
  if (action === "restore") {
    if (!isIconic(h)) return "unchanged";
    return showAsync(h, 4) ? "queued" : "unchanged"; // SW_SHOWNOACTIVATE
  }
  if (action === "show") {
    if (isVisible(h) || isIconic(h)) return "unchanged";
    return showAsync(h, 8) ? "queued" : "unchanged"; // SW_SHOWNA
  }
  return "unchanged";
}

/**
 * Brings Riwaq's own MPV window (this process, shown, not minimised) to the
 * foreground. Called only when core/transition.mjs mpvMayActivate allows it
 * from a foreground read made right before; Windows refuses it in any case
 * unless Riwaq's process holds the foreground. The result is read back
 * from Windows: "activated", "refused" or "missing".
 */
export function activateMpvWindow(pid) {
  const h = ownedMpvWindow(pid);
  if (!h || !isVisible(h) || isIconic(h)) return "missing";
  setForeground(h);
  return foreground() === h ? "activated" : "refused";
}

export class VideoHost {
  constructor(window) {
    this.window = window;
    this.parent = handleOf(window.getNativeWindowHandle());
    setStyle(this.parent, -16, getStyle(this.parent, -16) | 0x02000000);
    // WS_CHILD | WS_CLIPCHILDREN | WS_CLIPSIBLINGS, hidden until React reports layout.
    this.handle = createWindow(
      0,
      "STATIC",
      "",
      0x46000000,
      0,
      0,
      1,
      1,
      this.parent,
      null,
      null,
      null,
    );
    if (!this.handle) throw new Error("تعذّر تجهيز سطح الفيديو المدمج");
    this.visible = false;
  }
  bounds(input = {}) {
    if (!this.handle) return false;
    if (input.visible === false) {
      this.hide();
      return true;
    }
    const { x, y, width, height, viewportWidth } = input;
    this.last = { x, y, width, height, viewportWidth };
    const client = {};
    clientRect(this.parent, client);
    const place = surfaceRect(this.last, client);
    if (!place) return false;
    if (place.width < 1 || place.height < 1) {
      this.hide();
      return false;
    }
    const { left, top, width: w, height: h } = place;
    if (!move(this.handle, 0n, left, top, w, h, 0x0010 | 0x0040)) return false;
    // Chromium's D3D child otherwise paints over the native surface after resize.
    setStyle(this.parent, -16, getStyle(this.parent, -16) | 0x02000000);
    for (
      let child = getWindow(this.parent, 5), i = 0;
      child && i < 10;
      child = getWindow(child, 2), i++
    ) {
      if (child !== this.handle)
        setStyle(child, -16, getStyle(child, -16) | 0x04000000);
    }
    this.visible = true;
    this.rectangle = { x: left, y: top, width: w, height: h };
    this.syncChild();
    return true;
  }
  /**
   * Gives the hidden surface its size before MPV starts: MPV creates its
   * window at the surface's size of that moment, and one made at 1×1 could
   * stay that small (core/surface.mjs). The last layout is used, or the whole
   * client area before the first viewing.
   */
  prepare() {
    if (!this.handle || this.visible) return false;
    const client = {};
    clientRect(this.parent, client);
    const place = surfaceRect(this.last, client) || {
      left: 0,
      top: 0,
      width: client.right,
      height: client.bottom,
    };
    if (!(place.width > 1) || !(place.height > 1)) return false;
    // SWP_NOACTIVATE | SWP_NOZORDER, and no SWP_SHOWWINDOW: it stays hidden.
    return move(
      this.handle,
      0n,
      place.left,
      place.top,
      place.width,
      place.height,
      0x0010 | 0x0004,
    );
  }
  /**
   * Keeps MPV's window at the surface's size and shown, instead of relying on
   * MPV catching the surface's resize. Returns what was corrected, or null.
   */
  syncChild() {
    if (!this.handle || !this.visible) return null;
    const host = {};
    clientRect(this.handle, host);
    for (
      let child = getWindow(this.handle, 5), i = 0;
      child && i < 4;
      child = getWindow(child, 2), i++
    ) {
      const size = {};
      clientRect(child, size);
      const fix = childFix(
        { visible: true, width: host.right, height: host.bottom },
        { visible: isVisible(child), width: size.right, height: size.bottom },
      );
      if (!fix) continue;
      // SWP_ASYNCWINDOWPOS | SWP_NOOWNERZORDER | SWP_NOACTIVATE | SWP_NOZORDER
      if (fix.resize) move(child, 0n, 0, 0, fix.width, fix.height, 0x4214);
      // SW_SHOWNA
      if (fix.show) showAsync(child, 8);
      return { ...fix, from: { width: size.right, height: size.bottom } };
    }
    return null;
  }
  /**
   * Whether MPV's window inside the surface is hung (core/window-life.mjs
   * MpvHangProbe, a diagnostic). Only a window of the given MPV process
   * counts: a window a retired MPV left behind, or any other, is not
   * judged, and without a process nothing is.
   */
  childHung(pid) {
    if (!this.handle || !pid) return false;
    for (
      let child = getWindow(this.handle, 5), i = 0;
      child && i < 4;
      child = getWindow(child, 2), i++
    )
      if (ownedBy(child, pid) && isHung(child)) return true;
    return false;
  }
  hide() {
    if (this.handle) show(this.handle, 0);
    this.visible = false;
  }
  /**
   * Places the surface again from the last reported layout with a fresh
   * client rectangle. During a full screen transition the client area keeps
   * changing after React reported, and a scale taken mid-change leaves the
   * picture smaller than its frame.
   */
  refresh() {
    clearTimeout(this.settleTimer);
    clearTimeout(this.lateTimer);
    const again = () => {
      if (this.visible && this.last) this.bounds(this.last);
    };
    this.settleTimer = setTimeout(again, 60);
    this.lateTimer = setTimeout(again, 400);
  }
  inspect() {
    const outputWindows = [];
    for (
      let child = this.handle ? getWindow(this.handle, 5) : null, i = 0;
      this.handle && child && i < 10;
      child = getWindow(child, 2), i++
    ) {
      const size = {};
      clientRect(child, size);
      outputWindows.push({
        visible: isVisible(child),
        width: size.right,
        height: size.bottom,
      });
    }
    let siblingsClipped = true;
    for (
      let child = getWindow(this.parent, 5), i = 0;
      child && i < 10;
      child = getWindow(child, 2), i++
    ) {
      if (child !== this.handle && !(getStyle(child, -16) & 0x04000000))
        siblingsClipped = false;
    }
    const size = {};
    if (this.handle) clientRect(this.handle, size);
    return {
      embedded: !!this.handle && parentOf(this.handle) === this.parent,
      size: { width: size.right || 0, height: size.bottom || 0 },
      visible: this.visible,
      rectangle: this.rectangle,
      nativeVisible: !!this.handle && isVisible(this.handle),
      parentVisible: isVisible(this.parent),
      siblingsClipped,
      outputWindows,
    };
  }
  dispose() {
    clearTimeout(this.settleTimer);
    clearTimeout(this.lateTimer);
    if (this.handle) destroy(this.handle);
    this.handle = null;
  }
}
