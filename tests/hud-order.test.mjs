import test from "node:test";
import assert from "node:assert/strict";
import { RIWAQ_FRONT, hudPolicy, mayAskNow } from "../core/window-life.mjs";
import { applyHudOrder } from "../electron/hud-order.mjs";
import { dialogPlan, mpvMayActivate } from "../core/transition.mjs";

// Codex's 0.58 reviews, P2, and the final independent review (round 4):
// over MPV's own window the HUD stood over another program in front, and
// Windows hit-tested the HUD at that program's button
// (native/separate-ordinary-and-dialog.json: hit "hud", foreground the
// program, order hud 8 / program 12 / MPV 13); and after its page reloaded
// the separate HUD never came back (player-hud-after-ready.log: ready,
// not visible, not focused). These tests run main's placement
// (core/window-life.mjs hudPolicy + electron/hud-order.mjs + placeHud's
// withdrawal and handoff) against a MODEL of Win32's window order: a
// topmost band above a normal band, HWND_TOPMOST / HWND_NOTOPMOST /
// HWND_TOP, insert-after (moveAbove), activation, owned windows kept above
// their owner, activation passing on when the active window is hidden, and
// hit-testing by order (hidden windows never hit). The model is not
// Windows; scripts/test-hud-order-native.mjs and scripts/test-player-hud.mjs
// are the native acceptance. Each finding is reproduced against the earlier
// rule first, so the model can tell the two apart.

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

/** core/window-life.mjs frontRole, over the model: who Win32 says is in front. */
function roleOf(s, w) {
  if (!w) return "none";
  if (w === s.hud) return "hud";
  if (w === s.main) return "main";
  if (w === s.mpv) return "mpv";
  if (w.riwaq) return "riwaq";
  return "other";
}

/**
 * One desktop: Riwaq's main window, its owned HUD (hidden at first), MPV's
 * window when separate (full screen, on top), and an independent program
 * overlapping the picture; topmost when separate, as Codex's fixture had to
 * be to stand over MPV's on-top window.
 */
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
    /** main's placeHud with this revision's decision (hudPolicy). */
    place() {
      const plan = hudPolicy({
        needed: s.wanted,
        separate,
        loaded: s.loaded,
        usable: s.usable,
        visible: api.isVisible(),
        topmost: api.isAlwaysOnTop(),
        front: roleOf(s, d.fg),
        mainShown: main.visible,
      });
      if (!plan.show) {
        // placeHud's one withdrawal path: hand off, hide, leave the band.
        if (plan.handoff) d.activate(main);
        if (api.isVisible()) api.hide();
        if (api.isAlwaysOnTop()) api.setAlwaysOnTop(false);
        return plan;
      }
      applyHudOrder(api, plan, { owner: "main" });
      if (plan.focus) api.focus();
      return plan;
    },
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

/** The reviewed placement (e69c6fa main.mjs placeHud + hudFocusPlan). */
function reviewedPlace(s, { settle = false } = {}) {
  const { api, d, main, mpv, separate } = s;
  if (!s.wanted) {
    if (api.isVisible()) api.hide();
    if (api.isAlwaysOnTop()) api.setAlwaysOnTop(false);
    return;
  }
  if (api.isAlwaysOnTop() !== separate) api.setAlwaysOnTop(separate);
  if (!api.isVisible()) api.showInactive();
  const fromOurs = d.fg === main || (separate && d.fg === mpv);
  const hudFocused = api.isFocused();
  if (!hudFocused && fromOurs) api.focus();
  if (separate && (!settle || fromOurs || hudFocused)) api.moveTop();
}

const MODES = [
  ["embedded", false],
  ["separate", true],
];

/** main's closeHud + ensureHud: the old window goes, a hidden one is made. */
function recreate(s, { closing = false } = {}) {
  const { d, hud, main } = s;
  // closeHud: a HUD holding the foreground hands it to the main window.
  if (d.fg === hud && !closing && main.visible) d.activate(main);
  d.hide(hud, s.passTo);
  d.remove(hud);
  // ensureHud: a new window, created hidden at the top of the normal band.
  Object.assign(hud, { visible: false, topmost: false, asked: false });
  d.top(hud);
}

test("the model reproduces Codex's second-review finding with the reviewed placement", () => {
  const s = desktop({ separate: true });
  s.place = () => reviewedPlace(s);
  s.d.activate(s.app);
  assert.equal(s.d.hit(s.button), "app", "the program is in front at first");
  s.place(); // the 400 ms follow-up
  assert.equal(s.d.fg, s.app, "keyboard focus stays with the program");
  assert.equal(s.d.hit(s.button), "hud", "yet the HUD takes its click");
  assert.equal(s.hud.topmost && s.app.topmost, true);
});

test("round 4, finding A: the round-3 rule raises the HUD over a topmost program when Electron's focus record lags; the policy withdraws it", () => {
  // One mechanism that fits Codex's native record (hit "hud", foreground
  // the program, HUD above it): round 3 read `hud.isFocused()`, Electron's
  // own record, and raised the HUD (`stack: "top"`) whenever it said true.
  // Whether that record lagged on Windows was not measured; the policy no
  // longer depends on it either way.
  const before = desktop({ separate: true });
  before.d.activate(before.hud); // the viewer used the controls…
  before.staleFocus = "hud"; // …and Electron still says so
  before.d.activate(before.app); // a topmost program comes to the front
  for (let i = 0; i < 5; i++) round3Place(before);
  assert.equal(before.d.fg, before.app);
  assert.equal(before.d.hit(before.button), "hud", "round 3: over the program");

  for (const staleFocus of [null, "hud"]) {
    const s = desktop({ separate: true });
    s.d.activate(s.hud);
    s.staleFocus = staleFocus;
    s.d.activate(s.app);
    for (let i = 0; i < 25; i++) {
      const plan = s.place();
      assert.equal(plan.show, false, `withdrawn, cycle ${i}`);
      assert.equal(plan.reason, "other-front");
      assert.equal(plan.handoff, false, "never takes the front back");
    }
    assert.equal(s.d.fg, s.app, "the program keeps the keyboard");
    assert.equal(s.d.hit(s.button), "app", "and its click");
    assert.equal(s.hud.visible, false);
    assert.equal(s.hud.topmost, false, "not left in the topmost band");
    assert.equal(s.d.hit(s.control), "mpv", "MPV's own controller instead");
  }
});

test("round 4, finding B: after its page reloads the separate HUD comes back, focused, while Riwaq keeps the front", () => {
  for (const separate of [true, false]) {
    // Windows passes the activation of a hidden window on; here to another
    // program's window that does not cover the picture (which window it
    // was in Codex's run was not recorded).
    const make = () => {
      const s = desktop({ separate });
      s.passTo = s.d.win("console", {
        rect: { x: 1500, y: 0, width: 400, height: 200 },
      });
      s.d.activate(s.hud); // a click on the controls
      s.d.activate(separate ? s.mpv : s.main);
      s.place(); // the HUD takes the focus back, as after any click on MPV
      assert.equal(s.d.fg, s.hud);
      return s;
    };
    const reload = (s, place) => {
      s.loaded = false; // did-start-loading
      s.usable = false;
      place();
      s.loaded = true; // did-finish-load, no heartbeat yet
      place();
      s.usable = true; // the page's first report for this viewing
      for (let i = 0; i < 3; i++) place();
    };
    const before = make();
    reload(before, () => round3Place(before));
    if (separate) {
      assert.equal(before.d.fg.name, "console", "round 3: the front was lost");
      assert.equal(before.hud.visible, false, "round 3: never came back");
    }
    const s = make();
    reload(s, () => s.place());
    assert.equal(s.d.fg, s.hud, `${separate}: Riwaq kept the front`);
    assert.equal(s.hud.visible, true);
    assert.equal(s.d.hit(s.control), "hud", "the first click reaches it");
    if (separate) assert.equal(s.hud.topmost, true, "over MPV's window");
  }
});

for (const [mode, separate] of MODES) {
  test(`${mode}: scenarios 1, 2, 4 and 5 — playing or paused, another program in front over the HUD, many placements`, () => {
    for (const paused of [false, true])
      for (const staleFocus of [null, "hud"]) {
        const s = desktop({ separate });
        assert.equal(s.d.hit(s.control), "hud");
        s.staleFocus = staleFocus;
        s.d.activate(s.app);
        for (let i = 0; i < 25; i++) {
          s.place(); // player updates, the 400 ms follow-up, a blur
          assert.equal(s.d.hit(s.button), "app", `${paused} cycle ${i}`);
          assert.equal(s.d.fg, s.app, "no focus taken");
        }
        // Where the program does not cover the picture: the HUD inside
        // Riwaq's window; over MPV's window, MPV's own controller.
        assert.equal(s.d.hit(s.control), separate ? "mpv" : "hud");
      }
  });

  test(`${mode}: scenario 3 — restored while another program stays in front`, () => {
    const s = desktop({ separate });
    s.d.activate(s.app);
    // Minimised: Windows hides the owned HUD with its owner…
    s.hud.visible = false;
    s.wanted = false;
    s.place();
    // …and restored without activation, then the four settle passes.
    s.wanted = true;
    for (let i = 0; i < 4; i++) {
      s.place();
      assert.equal(s.d.hit(s.button), "app", `pass ${i}`);
      assert.equal(s.d.fg, s.app);
    }
  });

  test(`${mode}: scenarios 6 and 7 — hidden and shown again, reloaded, or recreated, while another program is in front`, () => {
    for (const how of ["hide", "reload", "recreate"]) {
      const s = desktop({ separate });
      s.d.activate(s.app);
      if (how === "hide") {
        s.wanted = false;
        s.place();
        s.wanted = true;
      } else {
        if (how === "recreate") recreate(s);
        s.loaded = false;
        s.usable = false;
        s.place();
        s.loaded = true;
        s.place();
        s.usable = true;
      }
      for (let i = 0; i < 10; i++) s.place();
      assert.equal(s.d.hit(s.button), "app", how);
      assert.equal(s.d.fg, s.app, `${how}: no focus taken`);
      if (separate) {
        assert.equal(s.hud.visible, false, `${how}: withdrawn`);
        assert.equal(s.hud.topmost, false, "never topmost over the program");
      } else assert.equal(s.d.hit(s.control), "hud");
    }
  });

  test(`${mode}: scenarios 8 and 9 — back to Riwaq, the HUD is on top, focused, and takes the first click`, () => {
    for (const back of separate ? ["mpv", "main"] : ["main"]) {
      const s = desktop({ separate });
      s.d.activate(s.app);
      s.wanted = false;
      s.place();
      s.wanted = true;
      s.place();
      s.d.activate(back === "mpv" ? s.mpv : s.main);
      s.place();
      assert.equal(s.d.fg, s.hud, `${back}: focus moved before the press`);
      assert.equal(s.d.hit(s.control), "hud", back);
      // Over the program's old place too: Riwaq is in front now.
      assert.equal(s.d.hit(s.button), "hud", back);
      if (separate) assert.equal(s.hud.topmost, true);
    }
    // Over MPV's window with another program in front, a click on the
    // picture reaches MPV itself (the HUD is withdrawn): MPV comes to the
    // front, and the next placement brings the HUD back with the focus.
    if (separate) {
      const s = desktop({ separate });
      s.d.activate(s.app);
      s.place();
      assert.equal(s.d.hit(s.control), "mpv");
      s.d.activate(s.mpv);
      s.place(); // the 400 ms follow-up
      assert.equal(s.d.fg, s.hud);
      assert.equal(s.d.hit(s.button), "hud");
    }
  });

  test(`${mode}: scenario 11 — rapid switching between Riwaq, another program and no foreground`, () => {
    const s = desktop({ separate });
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    for (let i = 0; i < 600; i++) {
      const ours = [separate ? s.mpv : s.main, s.main];
      if (s.hud.visible) ours.push(s.hud);
      const r = next() % 12;
      if (r < 4) s.d.activate(s.app);
      else if (r < 7) s.d.activate(ours[next() % ours.length]);
      else if (r < 8)
        s.wanted = false; // hidden (a dialog, the mini player)
      else if (r < 9)
        s.d.fg = null; // a switch in progress, the lock screen
      else if (r < 10) {
        s.loaded = false; // a reload…
        s.usable = false;
      } else {
        s.wanted = true;
        s.loaded = true;
        s.usable = true;
      }
      s.place();
      if (s.d.fg === s.app) {
        assert.equal(s.d.hit(s.button), "app", `step ${i}`);
        if (separate) assert.equal(s.hud.visible, false, `step ${i}`);
      } else if (s.d.fg && s.wanted && s.loaded && s.usable) {
        assert.equal(s.d.hit(s.control), "hud", `step ${i}`);
        assert.equal(s.d.fg, s.hud, `step ${i}`);
      }
      if (!(s.wanted && s.loaded && s.usable))
        assert.equal(s.hud.visible, false, `step ${i}: withdrawn`);
    }
  });

  test(`${mode}: recreated while the HUD held the front — the new one returns, focused`, () => {
    const s = desktop({ separate });
    s.passTo = s.app; // without the handoff Windows could pick the program
    s.d.activate(s.hud);
    recreate(s);
    assert.equal(
      s.d.fg,
      s.main,
      "closeHud handed the front to the main window",
    );
    s.loaded = false;
    s.usable = false;
    s.place();
    s.loaded = true;
    s.usable = true;
    s.place();
    assert.equal(s.d.fg, s.hud);
    assert.equal(s.d.hit(s.control), "hud");
  });

  test(`${mode}: quitting withdraws the HUD and nothing brings it back or takes the front`, () => {
    const s = desktop({ separate });
    s.d.activate(s.hud);
    const place = () =>
      hudPolicy({
        closing: true,
        needed: true,
        separate,
        visible: s.hud.visible,
        topmost: s.hud.asked,
        front: roleOf(s, s.d.fg),
      });
    for (let i = 0; i < 5; i++) {
      const plan = place();
      assert.equal(plan.show, false);
      assert.equal(plan.reason, "closing");
      assert.equal(plan.handoff, false, "no focus moves while quitting");
    }
  });
}

test("embedded: scenario 10 — full screen, another program in front", () => {
  const s = desktop({ separate: false });
  s.main.rect = SCREEN;
  s.hud.rect = SCREEN;
  s.d.activate(s.app);
  for (let i = 0; i < 10; i++) s.place();
  assert.equal(s.d.hit(s.button), "app");
  assert.equal(s.d.hit(s.control), "hud");
});

test("scenario 12 — a separate viewing replaced by an embedded one while another program is in front", () => {
  // The true-HDR episode ends and autoplay starts an SDR one inside
  // Riwaq's window while the viewer is in another program. Leaving the
  // topmost band (HWND_NOTOPMOST) lifts the HUD over every normal window.
  const naive = desktop({ separate: true });
  naive.d.activate(naive.app);
  naive.app.topmost = false;
  naive.d.top(naive.app);
  naive.wanted = false;
  naive.place();
  naive.d.remove(naive.mpv);
  // Without restacking: un-topmost and shown, as 0.57/0.58 did.
  naive.api.setAlwaysOnTop(false);
  naive.d.topmost(naive.hud, false);
  naive.d.top(naive.hud); // where HWND_NOTOPMOST put it
  naive.api.showInactive();
  assert.equal(naive.d.hit(naive.button), "hud", "the model shows the risk");

  for (const visibleAtEnd of [false, true]) {
    const s = desktop({ separate: true });
    s.d.activate(s.app);
    s.app.topmost = false; // an ordinary program
    s.d.top(s.app);
    if (!visibleAtEnd) {
      s.wanted = false;
      s.place();
    } else {
      // A HUD still shown and topmost at the moment the viewing changes.
      s.api.setAlwaysOnTop(true);
      s.api.showInactive();
    }
    // The next viewing is embedded: MPV's own window is gone.
    s.d.remove(s.mpv);
    s.wanted = true;
    const place = () => {
      const plan = hudPolicy({
        needed: true,
        separate: false,
        visible: s.api.isVisible(),
        topmost: s.api.isAlwaysOnTop(),
        front: roleOf(s, s.d.fg),
      });
      applyHudOrder(s.api, plan, { owner: "main" });
      if (plan.focus) s.api.focus();
    };
    for (let i = 0; i < 5; i++) place();
    assert.equal(s.d.hit(s.button), "app", `visible ${visibleAtEnd}`);
    assert.equal(s.d.fg, s.app);
    assert.equal(s.hud.topmost, false);
    assert.equal(s.d.order.indexOf(s.hud), s.d.order.indexOf(s.main) - 1);
  }
});

/**
 * electron/player.mjs's start of a separate viewing, over the model: the
 * foreground read as the start is asked for, the old MPV leaving, MPV's
 * own window, and Riwaq's presentation of it.
 *
 * - `round4`: MPV's first show activated its window, always.
 * - `round5`: the decision was made before the spawn (the second read)
 *   and MPV was spawned with windowsHide. MPV 0.41.0 shows a window that
 *   is not visible with ShowWindow(SW_SHOW) at every configuration
 *   (w32_common.c update_window_state), so the hidden window came back
 *   with SW_SHOW and took the foreground whatever had been decided:
 *   Codex's round 6 runs, and his run of MPV alone (shown and activated
 *   on the same tick, before MPV answered idle).
 * - `round6` (the default): MPV's window starts minimised
 *   (`--window-minimized`, SW_SHOWMINNOACTIVE: never activates, never in
 *   front); Riwaq restores it without activation (SW_SHOWNOACTIVATE) and
 *   brings it forward only if mpvMayActivate allows it from the front
 *   read at presentation.
 *
 * `meanwhile` runs between the request and the spawn, `afterSpawn` between
 * the spawn and the presentation (scenario 12f: the interval after the
 * last read that round 5 still left to MPV).
 */
function startSeparate(s, { mode = "round6", meanwhile, afterSpawn } = {}) {
  const { d } = s;
  const atRequest = roleOf(s, d.fg);
  if (s.mpv) {
    d.hide(s.mpv);
    d.remove(s.mpv);
  }
  meanwhile?.();
  const atSpawn = roleOf(s, d.fg);
  const mpv = d.win("mpv", { topmost: true, visible: false });
  s.mpv = mpv;
  s.separate = true;
  if (mode === "round4") {
    mpv.visible = true;
    d.activate(mpv);
    return false;
  }
  if (mode === "round5") {
    const quiet = !mpvMayActivate(atRequest, atSpawn);
    afterSpawn?.();
    // MPV's next configuration finds the window hidden: SW_SHOW.
    mpv.visible = true;
    d.activate(mpv);
    return quiet;
  }
  // Minimised: not on screen, never in front, whatever happens meanwhile.
  afterSpawn?.();
  const atPresent = roleOf(s, d.fg);
  const quiet = !mpvMayActivate(atRequest, atPresent);
  mpv.visible = true; // SW_SHOWNOACTIVATE: restored in its band, not active
  if (!quiet) d.activate(mpv); // SetForegroundWindow, from Riwaq in front
  return quiet;
}

/** placeHud for the viewing now playing (s.separate may have changed). */
function placeNow(s) {
  const plan = hudPolicy({
    needed: true,
    separate: s.separate,
    loaded: true,
    usable: true,
    visible: s.api.isVisible(),
    topmost: s.api.isAlwaysOnTop(),
    front: roleOf(s, s.d.fg),
    mainShown: s.main.visible,
  });
  if (!plan.show) {
    if (plan.handoff) s.d.activate(s.main);
    if (s.api.isVisible()) s.api.hide();
    if (s.api.isAlwaysOnTop()) s.api.setAlwaysOnTop(false);
    return plan;
  }
  applyHudOrder(s.api, plan, { owner: "main" });
  if (plan.focus) s.api.focus();
  return plan;
}

test("round 5, P1: a separate viewing started behind another program never takes its foreground, and the first HUD click after the viewer returns works", () => {
  // Before: the round-4 start let MPV's first show activate its window.
  const before = desktop({ separate: true });
  before.app.topmost = false;
  before.d.activate(before.app);
  before.wanted = false;
  before.place();
  startSeparate(before, { mode: "round4" });
  assert.equal(before.d.fg, before.mpv, "the model reproduces scenario 12");

  for (const from of ["separate", "embedded"])
    for (const rapid of [false, true]) {
      const s = desktop({ separate: from === "separate" });
      s.app.topmost = false; // an ordinary program
      s.d.activate(s.app);
      placeNow(s);
      // Embedded, the HUD stays shown in the normal band beneath the program;
      // separate, it is withdrawn (MPV's on-top window covers the program).
      // Either way the HUD never takes the program's click.
      assert.equal(
        s.d.hit(s.button),
        from === "separate" ? "mpv" : "app",
        `${from}: before the start`,
      );
      const quiet = startSeparate(s);
      if (rapid) assert.equal(startSeparate(s), true, "and the next one too");
      assert.equal(quiet, true, `${from}: quiet`);
      for (let i = 0; i < 5; i++) placeNow(s); // the 400 ms follow-ups
      assert.equal(s.d.fg, s.app, `${from}: the program keeps the foreground`);
      assert.equal(s.hud.visible, false, "the HUD stays withdrawn");
      // --ontop stays (the owner's choice): MPV's window covers the program
      // without its focus, and MPV's own controller stands in.
      assert.equal(s.d.hit(s.button), "mpv");
      // The viewer comes back through MPV's picture: a click activates it,
      // the follow brings the HUD over it with the focus, and the first
      // click on a control lands on the HUD.
      s.d.activate(s.mpv);
      const plan = placeNow(s);
      assert.equal(plan.show && plan.focus, true);
      assert.equal(s.d.fg, s.hud);
      assert.equal(s.d.hit(s.control), "hud", `${from}: the first click`);
    }

  // Leaving for the program after the start was asked from Riwaq, before
  // the spawn: the second read sees the program, so the start is quiet.
  const leaving = desktop({ separate: true });
  leaving.app.topmost = false;
  assert.equal(
    startSeparate(leaving, {
      meanwhile: () => leaving.d.activate(leaving.app),
    }),
    true,
  );
  assert.equal(leaving.d.fg, leaving.app);

  // Asked from Riwaq and still there at the spawn: MPV may take the front
  // from Riwaq's own window, and the HUD comes over it.
  const fromRiwaq = desktop({ separate: false });
  assert.equal(startSeparate(fromRiwaq), false);
  assert.equal(fromRiwaq.d.fg, fromRiwaq.mpv);
  placeNow(fromRiwaq);
  assert.equal(fromRiwaq.d.fg, fromRiwaq.hud);
  assert.equal(fromRiwaq.d.hit(fromRiwaq.control), "hud");
});

test("round 6, P1: MPV's own show can no longer take the foreground; only Riwaq's presentation decides, from the front it reads then", () => {
  // Round 5 reproduced: decided quiet before the spawn, and still MPV's
  // later SW_SHOW took the program's foreground (Codex's scenario 12).
  const r5 = desktop({ separate: true });
  r5.app.topmost = false;
  r5.d.activate(r5.app);
  assert.equal(startSeparate(r5, { mode: "round5" }), true);
  assert.equal(r5.d.fg, r5.mpv, "the model reproduces round 5's theft");
  // And 12f: asked from Riwaq, the viewer leaves after the spawn.
  const r5f = desktop({ separate: false });
  r5f.app.topmost = false;
  startSeparate(r5f, {
    mode: "round5",
    afterSpawn: () => r5f.d.activate(r5f.app),
  });
  assert.equal(r5f.d.fg, r5f.mpv, "round 5 lost 12f too");

  // Round 6: behind another program, from either layout, once or twice in
  // a row (a replacement's minimised window is equally inert).
  for (const from of ["separate", "embedded"])
    for (const rapid of [false, true]) {
      const s = desktop({ separate: from === "separate" });
      s.app.topmost = false;
      s.d.activate(s.app);
      placeNow(s);
      assert.equal(startSeparate(s), true, from);
      if (rapid) assert.equal(startSeparate(s), true, `${from}, replaced`);
      for (let i = 0; i < 5; i++) placeNow(s);
      assert.equal(s.d.fg, s.app, `${from}: the program keeps the foreground`);
      assert.equal(s.hud.visible, false, `${from}: the HUD stays withdrawn`);
    }
  // 12f: asked from Riwaq, the viewer leaves between the spawn and the
  // presentation: the read at presentation sees the program.
  for (const leaveTo of ["app", "dialog"]) {
    const s = desktop({ separate: false });
    s.app.topmost = false;
    const dialog =
      leaveTo === "dialog"
        ? Object.assign(s.d.win("dialog", { owner: s.main }), { riwaq: true })
        : null;
    if (dialog) s.d.activate(s.main);
    const quiet = startSeparate(s, {
      afterSpawn: () => s.d.activate(leaveTo === "app" ? s.app : dialog),
    });
    assert.equal(quiet, true, leaveTo);
    assert.equal(
      s.d.fg,
      leaveTo === "app" ? s.app : dialog,
      `${leaveTo} keeps the foreground`,
    );
  }
  // Asked from Riwaq and still there at presentation: MPV is brought
  // forward and the HUD comes over it with the first click.
  const fromRiwaq = desktop({ separate: false });
  assert.equal(startSeparate(fromRiwaq, { afterSpawn: () => {} }), false);
  assert.equal(fromRiwaq.d.fg, fromRiwaq.mpv);
  placeNow(fromRiwaq);
  assert.equal(fromRiwaq.d.fg, fromRiwaq.hud);
  assert.equal(fromRiwaq.d.hit(fromRiwaq.control), "hud");
});

/**
 * main's followDialog over the model (core/transition.mjs dialogPlan):
 * `lifted` maps a lifted window's name to the window, kept until the model
 * shows it lowered or gone. A lowering takes effect here at once; on
 * Windows it is posted, which is why the window is forgotten only at the
 * next follow, once it reads as lowered.
 */
function followDialogs(s, lifted, { closing = false } = {}) {
  const { d } = s;
  const covered = !!s.mpv?.visible && s.separate;
  const fg = d.fg;
  const plan = dialogPlan({
    covered,
    front: roleOf(s, fg),
    foreground: fg?.name ?? null,
    dialog: !!fg?.dialog,
    owner: fg?.owner?.name ?? null,
    topmost: !!fg?.topmost,
    main: "main",
    hud: "hud",
    lifted: [...lifted.values()].map((w) => ({
      handle: w.name,
      exists: d.order.includes(w),
      topmost: w.topmost,
    })),
    closing,
  });
  for (const { handle } of plan.forget) lifted.delete(handle);
  for (const handle of plan.lower) {
    const w = lifted.get(handle);
    d.topmost(w, false);
    // SetWindowPos(w, fg): directly below the window in front.
    if (fg && fg !== w && !fg.topmost && d.order.includes(fg)) {
      d.remove(w);
      d.order.splice(d.order.indexOf(fg) + 1, 0, w);
    }
  }
  if (plan.hold) {
    const w = d.order.find((o) => o.name === plan.hold);
    d.topmost(w, true);
    lifted.set(w.name, w);
  }
  return plan;
}

/** A system dialog of Riwaq's, owned by `owner`, at `rect`. */
function riwaqDialog(s, name, owner, rect) {
  const w = s.d.win(name, { owner, rect });
  w.riwaq = true;
  w.dialog = true;
  return w;
}

test("round 5, P2: a dialog of Riwaq's in front during a separate viewing is lifted above MPV's on-top window and the HUD, held there, and returned after", () => {
  const s = desktop({ separate: true });
  const { d } = s;
  // A question of Riwaq's (owned by the main window) opens and takes the
  // foreground; Windows puts it at the top of the normal band.
  const dialog = riwaqDialog(s, "dialog", s.main, {
    x: 800,
    y: 400,
    width: 400,
    height: 200,
  });
  d.fg = dialog;
  const inDialog = { x: 1000, y: 500 };
  s.place();
  // Codex's fifth review: in front, but beneath MPV's window and the HUD.
  assert.equal(roleOf(s, d.fg), "riwaq");
  assert.notEqual(d.hit(inDialog), "dialog");
  const lifted = new Map();
  followDialogs(s, lifted);
  assert.equal(d.hit(inDialog), "dialog");
  // The HUD's placement does not raise it over the dialog in front.
  s.place();
  assert.equal(d.hit(inDialog), "dialog");
  assert.equal(d.fg, dialog, "nothing was activated");
  // MPV configures its window again (a new file): SetWindowPos
  // HWND_TOPMOST puts it back on top of the band. The next follow lifts the
  // dialog again.
  d.top(s.mpv);
  assert.equal(d.hit(inDialog), "mpv");
  followDialogs(s, lifted);
  assert.equal(d.hit(inDialog), "dialog");
  // The viewing ends with the dialog still open: back to the normal band,
  // still in front of Riwaq's window, and forgotten once it reads lowered.
  s.mpv.visible = false;
  s.separate = false;
  s.wanted = false;
  s.place(); // the HUD is withdrawn with its viewing
  followDialogs(s, lifted);
  assert.equal(dialog.topmost, false);
  assert.equal(d.hit(inDialog), "dialog");
  assert.ok(lifted.has("dialog"), "kept until the lowering is read back");
  followDialogs(s, lifted);
  assert.equal(lifted.size, 0);
});

test("round 6, P2: A then B, a dialog leaving for another program, Riwaq quitting, and windows that are not verified dialogs", () => {
  const s = desktop({ separate: true });
  const { d } = s;
  s.app.topmost = false;
  d.top(s.app);
  const rect = { x: 800, y: 400, width: 400, height: 200 };
  const lifted = new Map();
  // A (a confirmation) is lifted; B (a file chooser it opened) takes the
  // front with A still open: B goes up, A goes back below it, and A is
  // tracked until it reads lowered.
  const a = riwaqDialog(s, "a", s.main, rect);
  d.fg = a;
  followDialogs(s, lifted);
  assert.equal(a.topmost, true);
  const b = riwaqDialog(s, "b", s.main, rect);
  d.fg = b;
  const plan = followDialogs(s, lifted);
  assert.deepEqual(plan.lower, ["a"]);
  assert.equal(a.topmost, false);
  assert.equal(b.topmost, true);
  assert.equal(d.hit({ x: 1000, y: 500 }), "b");
  assert.ok(lifted.has("a") && lifted.has("b"));
  followDialogs(s, lifted);
  assert.ok(!lifted.has("a") && lifted.has("b"));
  // B loses the front to another program: back below that program.
  d.activate(s.app);
  followDialogs(s, lifted);
  assert.equal(b.topmost, false);
  assert.ok(d.order.indexOf(s.app) < d.order.indexOf(b));
  followDialogs(s, lifted);
  assert.equal(lifted.size, 0);
  // Back to B, then Riwaq quits with it open: lowered on the way out.
  d.fg = b;
  followDialogs(s, lifted);
  assert.equal(b.topmost, true);
  followDialogs(s, lifted, { closing: true });
  assert.equal(b.topmost, false);
  // Closed while lifted: forgotten as gone, nothing to lower.
  d.fg = b;
  followDialogs(s, lifted);
  d.remove(b);
  d.fg = s.mpv;
  assert.deepEqual(
    followDialogs(s, lifted).forget.map((f) => f.reason),
    ["gone"],
  );
  // Never moved: the subtitle save dialog (the HUD owns it, already above
  // the HUD), a window of Riwaq's process that is not a system dialog, one
  // owned by another of Riwaq's windows.
  for (const [name, owner, isDialog] of [
    ["save", s.hud, true],
    ["window", s.main, false],
    ["child", { name: "other-window" }, true],
  ]) {
    const w = s.d.win(name, { owner, rect });
    w.riwaq = true;
    w.dialog = isDialog;
    d.fg = w;
    const p = followDialogs(s, lifted);
    assert.equal(p.hold, null, name);
    assert.equal(w.topmost, false, name);
  }
});

test("hudPolicy: one decision for every placement", () => {
  const show = (over) => hudPolicy({ needed: true, ...over });
  // Withdrawn, with a reason, in this order.
  assert.equal(show({ closing: true, enabled: false }).reason, "closing");
  assert.equal(show({ enabled: false }).reason, "disabled");
  assert.equal(show({ exists: false }).reason, "missing");
  assert.equal(hudPolicy({ needed: false }).reason, "not-needed");
  assert.equal(show({ loaded: false }).reason, "loading");
  assert.equal(show({ usable: false }).reason, "silent");
  for (const reason of ["loading", "silent", "not-needed"]) {
    const over =
      reason === "loading"
        ? { loaded: false }
        : reason === "silent"
          ? { usable: false }
          : { needed: false };
    // A HUD holding the front hands it to the main window when it goes…
    assert.equal(
      hudPolicy({ needed: true, ...over, front: "hud" }).handoff,
      true,
    );
    // …only then: never from the main window, MPV or another program…
    for (const front of ["main", "mpv", "riwaq", "other", "none"])
      assert.equal(hudPolicy({ needed: true, ...over, front }).handoff, false);
    // …never to a hidden or minimised main window, never while quitting.
    assert.equal(
      hudPolicy({ needed: true, ...over, front: "hud", mainShown: false })
        .handoff,
      false,
    );
  }
  assert.equal(show({ closing: true, front: "hud" }).handoff, false);

  // Inside Riwaq's window: never topmost, never raised; stacked above the
  // main window before showing or after leaving the topmost band; focus
  // only from the main window.
  for (const front of ["hud", "main", "mpv", "riwaq", "other", "none"]) {
    const plan = show({ visible: true, front });
    assert.equal(plan.show, true, front);
    assert.equal(plan.topmost, false);
    assert.equal(plan.stack, null);
    assert.equal(plan.covered, false);
    assert.equal(plan.focus, front === "main", front);
  }
  assert.equal(show({ visible: false }).stack, "owner");
  assert.equal(show({ visible: true, topmost: true }).stack, "owner");

  // Over MPV's window with Riwaq in front: topmost, raised, covering MPV's
  // controller; the focus comes from the main window or MPV's.
  for (const front of RIWAQ_FRONT)
    assert.deepEqual(show({ separate: true, front }), {
      show: true,
      topmost: true,
      stack: "top",
      focus: front !== "hud",
      covered: true,
      handoff: false,
      reason: null,
    });
  // Another program in front: withdrawn, whatever the HUD was.
  for (const visible of [false, true])
    for (const topmost of [false, true]) {
      const plan = show({ separate: true, visible, topmost, front: "other" });
      assert.equal(plan.show, false);
      assert.equal(plan.reason, "other-front");
      assert.equal(plan.handoff, false);
    }
  // No foreground, or one of Riwaq's dialogs: kept where it stands if it
  // is already over MPV, never shown, raised or focused for it.
  for (const front of ["none", "riwaq"]) {
    assert.deepEqual(
      show({ separate: true, visible: true, topmost: true, front }),
      {
        show: true,
        topmost: true,
        stack: null,
        focus: false,
        covered: true,
        handoff: false,
        reason: null,
      },
    );
    for (const [visible, topmost] of [
      [false, false],
      [false, true],
      [true, false],
    ])
      assert.equal(
        show({ separate: true, visible, topmost, front }).show,
        false,
        `${front} ${visible} ${topmost}`,
      );
  }
});

test("mayAskNow: a question about the main page waits for Riwaq in front and for MPV's window to stop covering the screen", () => {
  for (const front of ["hud", "main", "riwaq"])
    assert.equal(mayAskNow({ front }), true, front);
  for (const front of ["mpv", "other", "none"])
    assert.equal(mayAskNow({ front }), false, front);
  for (const front of ["hud", "main", "riwaq", "mpv"])
    assert.equal(mayAskNow({ front, covered: true }), false, front);
});

test("applyHudOrder: steps in order, MPV's window is never a target, and a missing window is no error", () => {
  const calls = [];
  const hud = {
    top: false,
    shown: false,
    isAlwaysOnTop: () => hud.top,
    setAlwaysOnTop: (on, level) => {
      hud.top = on;
      calls.push(`setAlwaysOnTop(${on}${level ? `,${level}` : ""})`);
    },
    isVisible: () => hud.shown,
    showInactive: () => {
      hud.shown = true;
      calls.push("showInactive");
    },
    moveTop: () => calls.push("moveTop"),
    moveAbove: (id) => {
      if (!id.startsWith("window:")) throw new Error("Invalid media source");
      calls.push(`moveAbove(${id})`);
    },
  };
  applyHudOrder(
    hud,
    { stack: "top", topmost: true },
    { owner: "window:1:0", mpv: "window:2:0" },
  );
  assert.deepEqual(calls, [
    "setAlwaysOnTop(true,screen-saver)",
    "showInactive",
    "moveTop",
  ]);
  calls.length = 0;
  // Kept where it stands (no foreground, or a dialog of Riwaq's).
  applyHudOrder(hud, { stack: null, topmost: true }, { owner: "window:1:0" });
  assert.deepEqual(calls, []);
  calls.length = 0;
  hud.shown = false;
  applyHudOrder(hud, { stack: "owner" }, { owner: "window:1:0" });
  assert.deepEqual(calls, [
    "moveAbove(window:1:0)",
    "setAlwaysOnTop(false)",
    "showInactive",
  ]);
  calls.length = 0;
  hud.shown = true;
  assert.deepEqual(
    applyHudOrder(hud, { stack: "owner" }, { owner: "bogus" }),
    [],
  );
  assert.deepEqual(calls, []);
});
