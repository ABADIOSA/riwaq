import test from "node:test";
import assert from "node:assert/strict";
import { hudOrderPlan } from "../core/window-life.mjs";
import { applyHudOrder } from "../electron/hud-order.mjs";

// Codex's second 0.58 review, P2: over MPV's own window, the HUD stood over
// another program in front, and Windows hit-tested the HUD at that
// program's button (native/focus-separate.json: initialHit "riwaq-hud",
// both topmost, the program in front). These tests run main's placement
// (core/window-life.mjs hudOrderPlan + electron/hud-order.mjs) against a
// MODEL of Win32's window order: a topmost band above a normal band,
// HWND_TOPMOST / HWND_NOTOPMOST / HWND_TOP, insert-after (moveAbove),
// activation, owned windows kept above their owner, and hit-testing by
// order. The model is not Windows; scripts/test-hud-order-native.mjs is the
// native acceptance. A model check of the reviewed placement reproduces
// Codex's observation first, so the model can tell the two apart.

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
  hit(point) {
    return this.order.find((w) => w.visible && inside(w.rect, point))?.name;
  }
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
    hide: () => (hud.visible = false),
    moveTop: () => d.top(hud),
    moveAbove: (id) => d.above(hud, id === "mpv" ? mpv : main),
    isFocused: () => d.fg === hud,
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
    button: { x: 300, y: 250 }, // the program's button, over the picture
    control: { x: 1000, y: 1000 }, // a HUD control the program never covers
    /** main's placeHud with this revision's rule. */
    place() {
      const plan =
        s.wanted &&
        hudOrderPlan({
          separate,
          visible: api.isVisible(),
          topmost: api.isAlwaysOnTop(),
          hudFocused: api.isFocused(),
          mainFocused: d.fg === main,
          mpvFocused: separate && d.fg === mpv,
        });
      if (!plan?.show) {
        if (api.isVisible()) api.hide();
        if (api.isAlwaysOnTop()) api.setAlwaysOnTop(false);
        return plan;
      }
      applyHudOrder(api, plan, { owner: "main", mpv: "mpv" });
      if (plan.focus) api.focus();
      return plan;
    },
  };
  // A viewing starts from Riwaq: its window (or MPV's) in front, placed.
  d.activate(separate ? mpv : main);
  s.place();
  return s;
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

test("the model reproduces Codex's finding with the reviewed placement", () => {
  const s = desktop({ separate: true });
  s.place = () => reviewedPlace(s);
  s.d.activate(s.app);
  assert.equal(s.d.hit(s.button), "app", "the program is in front at first");
  s.place(); // the 400 ms follow-up
  assert.equal(s.d.fg, s.app, "keyboard focus stays with the program");
  assert.equal(s.d.hit(s.button), "hud", "yet the HUD takes its click");
  assert.equal(s.hud.topmost && s.app.topmost, true);
});

for (const [mode, separate] of MODES) {
  test(`${mode}: scenarios 1, 2, 4 and 5 — playing or paused, another program in front over the HUD, many placements`, () => {
    for (const paused of [false, true]) {
      const s = desktop({ separate });
      assert.equal(s.d.hit(s.control), "hud");
      s.d.activate(s.app);
      for (let i = 0; i < 25; i++) {
        s.place(); // player updates and the 400 ms follow-up
        assert.equal(s.d.hit(s.button), "app", `${paused} cycle ${i}`);
        assert.equal(s.d.fg, s.app, "no focus taken");
      }
      // Where the program does not cover the picture, the controls stay.
      assert.equal(s.d.hit(s.control), "hud");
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

  test(`${mode}: scenarios 6 and 7 — hidden and shown again, or recreated, while another program is in front`, () => {
    for (const recreate of [false, true]) {
      const s = desktop({ separate });
      s.d.activate(s.app);
      s.wanted = false;
      s.place();
      if (recreate) {
        // A new HUD window: created hidden, at the top of the normal band.
        s.d.remove(s.hud);
        Object.assign(s.hud, { visible: false, topmost: false, asked: false });
        s.d.top(s.hud);
      }
      s.wanted = true;
      for (let i = 0; i < 10; i++) s.place();
      assert.equal(s.d.hit(s.button), "app", `recreate ${recreate}`);
      assert.equal(s.d.fg, s.app);
      if (separate) {
        assert.equal(s.hud.visible, false, "withdrawn: MPV's controller");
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
    // Clicking straight on the HUD that stayed over MPV (separate): it is
    // activated by that click, then raised.
    if (separate) {
      const s = desktop({ separate });
      s.d.activate(s.app);
      s.place();
      assert.equal(s.d.hit(s.control), "hud");
      s.d.activate(s.hud);
      s.place();
      assert.equal(s.d.hit(s.button), "hud");
    }
  });

  test(`${mode}: scenario 11 — rapid switching between Riwaq and another program`, () => {
    const s = desktop({ separate });
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    for (let i = 0; i < 400; i++) {
      const ours = [separate ? s.mpv : s.main, s.main];
      if (s.hud.visible) ours.push(s.hud);
      const r = next() % 10;
      if (r < 4) s.d.activate(s.app);
      else if (r < 7) s.d.activate(ours[next() % ours.length]);
      else if (r < 8)
        s.wanted = false; // hidden (a dialog, the mini player)
      else s.wanted = true;
      s.place();
      if (s.d.fg === s.app) assert.equal(s.d.hit(s.button), "app", `step ${i}`);
      else if (s.wanted) {
        assert.equal(s.d.hit(s.control), "hud", `step ${i}`);
        assert.equal(s.d.fg, s.hud, `step ${i}`);
      }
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
    }
    // The next viewing is embedded: MPV's own window is gone.
    s.d.remove(s.mpv);
    s.wanted = true;
    const place = () => {
      const plan = hudOrderPlan({
        separate: false,
        visible: s.api.isVisible(),
        topmost: s.api.isAlwaysOnTop(),
        hudFocused: s.api.isFocused(),
        mainFocused: s.d.fg === s.main,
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

test("hudOrderPlan: one rule for every placement", () => {
  // Inside Riwaq's window: never topmost, never raised; stacked above the
  // main window before showing or after leaving the topmost band.
  assert.deepEqual(hudOrderPlan({ visible: true }), {
    show: true,
    topmost: false,
    stack: null,
    focus: false,
  });
  assert.equal(hudOrderPlan({ visible: false }).stack, "owner");
  assert.equal(hudOrderPlan({ visible: true, topmost: true }).stack, "owner");
  assert.equal(hudOrderPlan({ mainFocused: true }).focus, true);
  assert.equal(hudOrderPlan({ mpvFocused: true }).focus, false);
  assert.equal(
    hudOrderPlan({ mainFocused: true, hudFocused: true }).focus,
    false,
  );
  // Over MPV's window with Riwaq or its MPV in front: topmost and raised.
  for (const front of ["mainFocused", "mpvFocused", "hudFocused"])
    assert.deepEqual(hudOrderPlan({ separate: true, [front]: true }), {
      show: true,
      topmost: true,
      stack: "top",
      focus: front !== "hudFocused",
    });
  // Another program in front: kept above MPV only if already there.
  assert.deepEqual(
    hudOrderPlan({ separate: true, visible: true, topmost: true }),
    { show: true, topmost: true, stack: "mpv", focus: false },
  );
  for (const [visible, topmost] of [
    [false, false],
    [false, true],
    [true, false],
  ])
    assert.deepEqual(hudOrderPlan({ separate: true, visible, topmost }), {
      show: false,
      topmost: false,
      stack: null,
      focus: false,
    });
});

test("applyHudOrder: steps in order, and a missing window is no error", () => {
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
  hud.shown = false;
  applyHudOrder(hud, { stack: "owner" }, { owner: "window:1:0" });
  assert.deepEqual(calls, [
    "moveAbove(window:1:0)",
    "setAlwaysOnTop(false)",
    "showInactive",
  ]);
  calls.length = 0;
  hud.top = true;
  assert.deepEqual(
    applyHudOrder(hud, { stack: "mpv", topmost: true }, { mpv: "bogus" }),
    [],
  );
  assert.deepEqual(calls, []);
});
