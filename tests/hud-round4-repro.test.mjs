import test from "node:test";
import assert from "node:assert/strict";

// Round 4 of the 0.58 remediation, reproduction first. Codex's final
// independent review measured on Windows that over MPV's own window the HUD
// stood over another program in front and took its press
// (native/separate-ordinary-and-dialog.json: hit "hud", foreground the
// program), and that after its page reloaded the separate HUD never came
// back (player-hud-after-ready.log: ready, not visible, not focused). These
// tests replay the round-3 placement (917cb89 main.mjs placeHud with
// core/window-life.mjs hudOrderPlan, copied below) against a MODEL of
// Win32's window order: a topmost band above a normal band, HWND_TOPMOST /
// HWND_NOTOPMOST / HWND_TOP, insert-after (moveAbove), activation, owned
// windows kept above their owner, activation passing on when the active
// window is hidden, and hit-testing by order (hidden windows never hit).
// Each test asserts the defect, so it documents a mechanism that fits the
// native record; the model is not Windows, and which window Windows picked
// in Codex's runs was not recorded.

const SCREEN = { x: 0, y: 0, width: 1920, height: 1080 };
const inside = (r, p) =>
  p.x >= r.x && p.y >= r.y && p.x < r.x + r.width && p.y < r.y + r.height;

class Desktop {
  constructor() {
    this.order = []; // top first
    this.fg = null;
  }
  win(name, { topmost = false, visible = true, rect = SCREEN, owner } = {}) {
    const w = { name, topmost, visible, rect, owner };
    this.top(w);
    return w;
  }
  normalAt() {
    const i = this.order.findIndex((w) => !w.topmost);
    return i < 0 ? this.order.length : i;
  }
  remove(w) {
    const i = this.order.indexOf(w);
    if (i >= 0) this.order.splice(i, 1);
  }
  /** HWND_TOP: the top of the window's own band. */
  top(w) {
    this.remove(w);
    this.order.splice(w.topmost ? 0 : this.normalAt(), 0, w);
  }
  /** HWND_TOPMOST, or HWND_NOTOPMOST (no effect on a normal window). */
  topmost(w, on) {
    if (on) {
      w.topmost = true;
      this.top(w);
    } else if (w.topmost) {
      w.topmost = false;
      this.top(w);
    }
  }
  /**
   * SetWindowPos(w, the window just above `other`): directly above
   * `other`, nothing when already there. Between two topmost windows it is
   * topmost; between two normal ones it is not; at the boundary it keeps
   * its band. Electron's moveAbove also passes SWP_SHOWWINDOW.
   */
  above(w, other) {
    w.visible = true;
    const i = this.order.indexOf(other);
    const prev = i > 0 ? this.order[i - 1] : null;
    if (prev === w) return;
    if (!prev) {
      if (w.topmost || !other.topmost) {
        this.remove(w);
        this.order.unshift(w);
      } else this.top(w);
      return;
    }
    if (prev.topmost && other.topmost) w.topmost = true;
    else if (!prev.topmost && !other.topmost) w.topmost = false;
    this.remove(w);
    this.order.splice(this.order.indexOf(other), 0, w);
  }
  /** The window comes to the front of its band; owned windows follow. */
  activate(w) {
    this.fg = w;
    this.top(w);
    for (const o of this.order.slice())
      if (o.owner === w && !o.topmost && o.visible) this.above(o, w);
  }
  /**
   * ShowWindow(SW_HIDE). Hiding the active window passes the activation on;
   * which window Windows picks is not modelled exactly: here the first
   * visible window in the order (`passTo` can name another), which may be
   * another program's.
   */
  hide(w, passTo) {
    w.visible = false;
    if (this.fg !== w) return;
    this.fg =
      passTo !== undefined
        ? passTo
        : this.order.find((o) => o !== w && o.visible) || null;
  }
  hit(point) {
    return this.order.find((w) => w.visible && inside(w.rect, point))?.name;
  }
}

function desktop({ separate }) {
  const d = new Desktop();
  const main = d.win("main");
  const mpv = separate ? d.win("mpv", { topmost: true }) : null;
  const hud = d.win("hud", { visible: false, owner: main });
  const app = d.win("app", {
    topmost: separate,
    rect: { x: 100, y: 100, width: 500, height: 300 },
  });
  // Electron's isAlwaysOnTop is its own record of what it was asked.
  hud.asked = false;
  const api = {
    isAlwaysOnTop: () => hud.asked,
    setAlwaysOnTop: (on) => {
      hud.asked = on;
      d.topmost(hud, on);
    },
    isVisible: () => hud.visible,
    showInactive: () => (hud.visible = true),
    hide: () => d.hide(hud, s.passTo),
    moveTop: () => d.top(hud),
    moveAbove: (id) => d.above(hud, id === "mpv" ? mpv : main),
    // Electron's own record of activation, which can lag Win32's foreground
    // (`staleFocus`); the round-4 policy never reads it.
    isFocused: () => d.fg === hud || s.staleFocus === "hud",
    focus: () => d.activate(hud),
  };
  const s = {
    d,
    main,
    mpv,
    hud,
    app,
    api,
    separate,
    wanted: true,
    loaded: true,
    usable: true,
    staleFocus: null,
    passTo: undefined,
    button: { x: 300, y: 250 }, // the program's button, over the picture
    control: { x: 1000, y: 1000 }, // a HUD control the program never covers
    place: () => round3Place(s),
  };
  // A viewing starts from Riwaq: its window (or MPV's) in front, placed.
  d.activate(separate ? mpv : main);
  s.place();
  return s;
}

/**
 * The round-3 rule (917cb89 core/window-life.mjs hudOrderPlan, kept here
 * only to compare): who is in front came from Electron's focus flags, and a
 * HUD already over MPV stayed there, moved above MPV's window, while
 * another program was in front.
 */
function round3Place(s) {
  const { api, d, main, mpv, separate } = s;
  // 917cb89 returned early while the HUD's page loaded: no change at all.
  if (!s.loaded) return;
  if (!(s.wanted && s.usable)) {
    if (api.isVisible()) api.hide();
    if (api.isAlwaysOnTop()) api.setAlwaysOnTop(false);
    return;
  }
  const hudFocused = api.isFocused();
  const ours = d.fg === main || (separate && d.fg === mpv);
  const focus = !hudFocused && ours;
  const visible = api.isVisible();
  const topmost = api.isAlwaysOnTop();
  let plan;
  if (!separate)
    plan = { topmost: false, stack: visible && !topmost ? null : "owner" };
  else if (ours || hudFocused) plan = { topmost: true, stack: "top" };
  else if (visible && topmost) plan = { topmost: true, stack: "mpv" };
  else {
    if (visible) api.hide();
    if (topmost) api.setAlwaysOnTop(false);
    return;
  }
  if (plan.stack === "owner") {
    api.moveAbove("main");
    if (api.isAlwaysOnTop()) api.setAlwaysOnTop(false);
    if (!api.isVisible()) api.showInactive();
  } else {
    if (!api.isAlwaysOnTop()) api.setAlwaysOnTop(true);
    if (!api.isVisible()) api.showInactive();
    if (plan.stack === "top") api.moveTop();
    else api.moveAbove("mpv");
  }
  if (focus) api.focus();
}

test("finding A: the round-3 rule raises the HUD over a topmost program when Electron's focus record lags", () => {
  // One mechanism that fits Codex's native record (hit "hud", foreground
  // the program, HUD above it): round 3 read `hud.isFocused()`, Electron's
  // own record, and raised the HUD (`stack: "top"`) whenever it said true.
  // Whether that record lagged on Windows was not measured.
  const before = desktop({ separate: true });
  before.d.activate(before.hud); // the viewer used the controls…
  before.staleFocus = "hud"; // …and Electron still says so
  before.d.activate(before.app); // a topmost program comes to the front
  for (let i = 0; i < 5; i++) round3Place(before);
  assert.equal(before.d.fg, before.app);
  assert.equal(before.d.hit(before.button), "hud", "round 3: over the program");
});

test("finding B: after its page reloads the round-3 separate HUD loses the front and never comes back", () => {
  // Windows passes the activation of a hidden window on; here to another
  // program's window that does not cover the picture (which window it was
  // in Codex's run was not recorded).
  const s = desktop({ separate: true });
  s.passTo = s.d.win("console", {
    rect: { x: 1500, y: 0, width: 400, height: 200 },
  });
  s.d.activate(s.hud); // a click on the controls
  s.d.activate(s.mpv);
  s.place(); // the HUD takes the focus back, as after any click on MPV
  assert.equal(s.d.fg, s.hud);
  s.loaded = false; // did-start-loading: round 3 changed nothing
  s.usable = false;
  s.place();
  s.loaded = true; // did-finish-load, no heartbeat yet: withdrawn
  s.place();
  s.usable = true; // the page's first report for this viewing
  for (let i = 0; i < 3; i++) s.place();
  assert.equal(s.d.fg.name, "console", "the front went to another program");
  assert.equal(s.hud.visible, false, "and the HUD never came back");
  assert.equal(s.d.hit(s.control), "mpv", "MPV's controller takes the press");
});
