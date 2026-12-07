// Codex's second 0.58 review, P2, and the final independent review (round
// 4), on Windows: whether Riwaq's HUD takes clicks meant for another program
// in front, in both layouts; whether it takes the first click again once the
// viewer is back in Riwaq; whether it comes back after its page reloads or
// its window is recreated, and never over another program; and where a
// question of Riwaq's stands during a viewing and after it.
//
// Round 4 (core/window-life.mjs hudPolicy): over MPV's own window the HUD
// is withdrawn while another program is in front, so a press at the HUD's
// place reaches MPV; the viewer comes back by a real click on MPV's picture
// (MPV's own left click toggles pause, as it does whenever its controller
// stands in), and the HUD returns over MPV with the focus. Each step records
// the diagnostic's `front` (Win32) beside `electronFocused` (Electron's own
// record), the decision's reason and the HUD window's generation.
//
// Round 5 (core/transition.mjs mpvMayActivate, electron/player.mjs
// showQuietly): scenario 12 is a matrix of replacements behind another
// program with the foreground sampled every 20 ms, so a momentary theft by
// MPV's own window fails the row, and each row ends with the viewer's first
// HUD click after coming back. Steps carry the transition log's `start` and
// `mpv-shown` entries (whether MPV was allowed to activate, and whether
// Riwaq showed its window: shown, visible, missing). D2 over MPV's window
// now fails unless a dialog of Riwaq's in front is lifted above it and takes
// the click (core/transition.mjs dialogPlan); D4 opens a question first and
// starts a separate viewing under it.
//
// Round 6 (core/transition.mjs presentAction, electron/player.mjs
// presentAtStart): MPV's window starts minimised and Riwaq presents it.
// `mpv-shown` now says how: shown (restored without activation), activated
// (brought forward from Riwaq in front), refused (Windows said no),
// unconfirmed, missing, pending or gone. Rows 12a-12f fail on any
// `activated`; 12g needs one. With HUD_ORDER_PRESENT_DELAY_MS (for example
// 1500) the app holds MPV's minimised window that long before presenting it
// (RIWAQ_PRESENT_DELAY_MS, native runs only) and 12f switches to the
// program inside that interval, after the new MPV's window exists and
// before Riwaq's presentation: the gap round 5 left to MPV. Run once
// without and once with it. D5 (round 6) opens two of Riwaq's questions
// in turn, sends the second to the program, comes back to Riwaq by a real
// click, and ends the viewing under a third: each must read lowered
// (WS_EX_TOPMOST off) while still open. RIWAQ_PACKAGED_EXE runs a
// packaged Riwaq.exe (an unpacked build, never an installed copy).
//
// Round 7 review: every foreground trace (12a-12g, D4, scenario 3) comes
// from an independent observer process (scripts/fixtures/foreground-trace
// .mjs: its own message pump for a read-only EVENT_SYSTEM_FOREGROUND hook,
// a heartbeat, `ready` before the interval and `end` after it). A trace it
// did not cover carries no verdict (observer.complete; 12f is judged from
// the Play request's tick). Scenario 3 runs as 3a (before any click on
// Riwaq), 3 (after HUD clicks, paused), 3b (playing), 3c (three cycles),
// 3d (a quick restore), 3e (after the late passes) and 3f (a recreated HUD
// with no click), each classified (classifyRestore) from the trace and the
// transition log's `window` and `focus` entries. A step whose click point
// was covered by an unrelated window, or whose observer did not cover it,
// prints BLOCKED (`blocked`, the window's class and process, never a
// title) and still fails the run. D2-D4 find the Wait button among the
// dialog's descendants (a task dialog's buttons sit below its DirectUIHWND,
// where GetDlgItem never looked; scripts/fixtures/dialog-button.mjs) and
// press it only while the same dialog holds the foreground and Windows hits
// that very button (`buttonChildHit`); nothing invokes it otherwise.
//
// Real Electron, the real HUD window, bundled MPV, a local synthetic source
// and an independent WinForms program in its own process, overlapping the
// picture (topmost over MPV's own on-top window in the separate layout, as
// Codex's fixture was; an ordinary window inside Riwaq's). Nothing here
// raises, focuses or restyles Riwaq's windows: activation happens by real
// clicks, and every click is sent only after Windows hit-tests the window
// it is meant for. Each step records the handles, GetForegroundWindow,
// WindowFromPoint, the topmost flags, the relative order and the player's
// state (.cache/hud-order-native/result.json).
//
// Build first (npm run build). Needs Playwright.
//   node scripts/test-hud-order-native.mjs
//   HUD_ORDER_ONLY=separate node scripts/test-hud-order-native.mjs
//   HUD_ORDER_PRESENT_DELAY_MS=1500 node scripts/test-hud-order-native.mjs
//   RIWAQ_PACKAGED_EXE=release\win-unpacked\Riwaq.exe node scripts/test-hud-order-native.mjs
// A before run (cefea4d): run this script with the working directory in a
// built checkout of that revision; it launches Riwaq from the working
// directory, and pass --baseline for its missing round-4 diagnostics.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { windowTick } from "./fixtures/window-events.mjs";
import {
  classifyRestore,
  observerVerdict,
  startForegroundObserver,
  foregroundTimeline,
} from "./fixtures/foreground-trace.mjs";
import {
  addonServer,
  clickAt,
  delay,
  dialogDescendants,
  dialogWindow,
  foreground,
  foreignApp,
  hudPage,
  isIconic,
  isVisible,
  isWindow,
  launchRiwaq,
  loadPlaywright,
  mediaFixture,
  mpvPids,
  mpvTopWindow,
  pidOf,
  postSysCommand,
  restoreInactive,
  rootAt,
  SC_MINIMIZE,
  screenPoint,
  startViewing,
  topmost,
  until,
  windowAt,
  windowClass,
  windowHandles,
  windowRect,
  zOrder,
} from "./native-fixture.mjs";
import {
  parseUiaAnswer,
  pickDialogButton,
  pressAllowed,
} from "./fixtures/dialog-button.mjs";

const output = resolve(".cache/hud-order-native");
mkdirSync(output, { recursive: true });
const only = process.env.HUD_ORDER_ONLY;
const baseline = process.argv.includes("--baseline");
const presentDelay = Math.min(
  Math.max(Number(process.env.HUD_ORDER_PRESENT_DELAY_MS) || 0, 0),
  5000,
);
const playwright = loadPlaywright();
const fixture = await addonServer(mediaFixture(join(output, "media")));
const results = [];
const save = () =>
  writeFileSync(
    join(output, "result.json"),
    JSON.stringify({ when: new Date().toISOString(), results }, null, 2),
  );

const run = promisify(execFile);

// Round 7: Electron 44.9.3 opens a message box with TaskDialogIndirect, whose
// buttons are Button controls below its DirectUIHWND (dialog → DirectUIHWND
// → CtrlNotifySink → Button), so the dialog's descendants are walked (read
// only) and scripts/fixtures/dialog-button.mjs picks the one button. Only if
// that finds none does UI Automation read the exact button's bounds (and its
// handle when it has one). Nothing here invokes the button: the row's answer
// must come from a physical press.
const WAIT_ID = 100; // noLink custom button 0 (message_box_win.cc kIDStart)
const waitButtonBounds = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,WindowsBase
$root = [System.Windows.Automation.AutomationElement]::FromHandle([IntPtr]([long]$env:RIWAQ_PROBE_HWND))
if ($root.Current.ProcessId -ne [int]$env:RIWAQ_PROBE_PID) { '{"error":"other-process"}'; exit 0 }
$button = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
$seen = 0
for ($i = 0; $i -lt 8; $i++) {
  $all = @($root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $button))
  $seen = $all.Count
  $items = @($all | Where-Object {
    $_.Current.ProcessId -eq [int]$env:RIWAQ_PROBE_PID -and $_.Current.IsEnabled -and !$_.Current.IsOffscreen -and
    ($_.Current.Name -replace '&(&?)', '$1') -ceq 'Wait' -and
    ($_.Current.AutomationId -eq '' -or $_.Current.AutomationId -eq [string]$env:RIWAQ_PROBE_ID)
  })
  if ($items.Count -eq 1) {
    $r = $items[0].Current.BoundingRectangle
    if (!$r.IsEmpty -and $r.Width -gt 0 -and $r.Height -gt 0) {
      [pscustomobject]@{x=[int]$r.Left;y=[int]$r.Top;width=[int]$r.Width;height=[int]$r.Height;hwnd=[string]$items[0].Current.NativeWindowHandle} | ConvertTo-Json -Compress
      exit 0
    }
  }
  if ($items.Count -gt 1) { '{"error":"ambiguous"}'; exit 0 }
  Start-Sleep -Milliseconds 120
}
[pscustomobject]@{error='not-found';buttons=$seen} | ConvertTo-Json -Compress
exit 0`;

const ownedDialog = (h, title, pid) =>
  h !== "0" && isWindow(h) && pidOf(h) === pid && dialogWindow(title) === h;
const centre = (r) => ({
  x: r.x + Math.round(r.width / 2),
  y: r.y + Math.round(r.height / 2),
});

async function findWaitButton(dialog, title, pid) {
  if (!ownedDialog(dialog, title, pid)) return { error: "dialog changed" };
  const rect = windowRect(dialog);
  const want = { dialog, pid, label: "Wait", id: WAIT_ID, rect };
  // The tree can still be filling in right after the dialog appears.
  let native = null;
  for (let i = 0; i < 8; i++) {
    native = pickDialogButton(dialogDescendants(dialog), want);
    if (native.hwnd || native.error === "ambiguous") break;
    await delay(120);
  }
  if (native.hwnd)
    return {
      source: "native descendant HWND",
      hwnd: native.hwnd,
      by: native.by,
      point: native.point,
      rect: native.rect,
      tree: {
        descendants: native.descendants,
        buttons: native.buttons,
      },
    };
  const tree = {
    descendants: native.descendants,
    buttons: native.buttons,
    error: native.error,
  };
  if (native.error === "ambiguous") return { error: "ambiguous", tree };
  try {
    const { stdout } = await run(
      "powershell.exe",
      [
        "-NoProfile",
        "-NoLogo",
        "-NonInteractive",
        "-STA",
        "-Command",
        waitButtonBounds,
      ],
      {
        windowsHide: true,
        timeout: 6500,
        env: {
          ...process.env,
          RIWAQ_PROBE_HWND: dialog,
          RIWAQ_PROBE_PID: String(pid),
          RIWAQ_PROBE_ID: String(WAIT_ID),
        },
      },
    );
    const answer = parseUiaAnswer(stdout);
    if (answer.error) return { error: `uia-${answer.error}`, tree };
    if (!ownedDialog(dialog, title, pid))
      return { error: "dialog changed", tree };
    // A handle UI Automation names must be a button of this very dialog.
    if (answer.hwnd) {
      const named = pickDialogButton(dialogDescendants(dialog), want);
      if (named.hwnd && named.hwnd !== answer.hwnd)
        return { error: "uia-handle-disagrees", tree };
    }
    return {
      source: "UI Automation exact Wait button",
      hwnd: answer.hwnd,
      by: "uia",
      point: answer.point,
      rect: answer.rect,
      tree,
    };
  } catch (error) {
    return { error: error.code ?? error.name, tree };
  }
}

/**
 * Presses the Wait button with a real mouse press, only when every fact read
 * right before the press holds (scripts/fixtures/dialog-button.mjs
 * pressAllowed): the same dialog of the same process, in front, the point
 * inside it, Windows' hit there the dialog and, with a handle, the button.
 */
async function pressWait(found, title, pid, button) {
  const facts = () => ({
    dialog: found,
    owned: ownedDialog(found, title, pid),
    front: foreground(),
    dialogRect: windowRect(found),
    point: button.point,
    rootHit: rootAt(button.point),
    childHit: windowAt(button.point),
    button: button.hwnd,
  });
  const before = pressAllowed(facts());
  if (!before.ok) return { sent: false, refused: before.reason };
  let refused = null;
  const click = await clickAt(button.point, found, {
    beforeHit: () => {
      const now = pressAllowed(facts());
      if (!now.ok) refused = now.reason;
      assert.ok(now.ok, `the native Wait press is allowed (${now.reason})`);
    },
  }).catch((error) => ({ sent: false, error: error.message }));
  return refused ? { ...click, sent: false, refused } : click;
}

/** Everything Windows says about the windows that matter, at one moment. */
function observe(w, other, point) {
  const hit = point ? rootAt(point) : null;
  const front = foreground();
  const name = (h) =>
    ({
      [w.main]: "riwaq-main",
      [w.hud]: "riwaq-hud",
      [w.mpv]: "mpv",
      [other.hwnd]: "independent",
    })[h] || (h === "0" ? "none" : "other");
  return {
    handles: { main: w.main, hud: w.hud, mpv: w.mpv, independent: other.hwnd },
    foreground: name(front),
    foregroundHwnd: front,
    foregroundPid: pidOf(front),
    hitHwnd: hit,
    hit: hit && name(hit),
    hudVisible: w.hud ? isVisible(w.hud) : false,
    topmost: {
      hud: w.hud ? topmost(w.hud) : null,
      mpv: w.mpv ? topmost(w.mpv) : null,
      independent: topmost(other.hwnd),
    },
    order: zOrder({
      hud: w.hud,
      mpv: w.mpv,
      main: w.main,
      independent: other.hwnd,
    }),
  };
}

async function mode(separate) {
  const label = separate ? "separate" : "embedded";
  const steps = [];
  const step = (name, data) => {
    steps.push({ name, ...data });
    // A step whose precondition the environment broke (an unrelated window
    // over the click point, an observer that did not cover the interval)
    // is BLOCKED: never a pass, and named apart from a product failure.
    const mark =
      data.pass === false ? (data.blocked ? "BLOCKED" : "FAIL") : "ok  ";
    console.log(`${mark} ${label}: ${name}`);
  };
  const { app, main, call } = await launchRiwaq(
    playwright,
    join(output, `profile-${label}-${Date.now()}`),
    presentDelay ? { RIWAQ_PRESENT_DELAY_MS: String(presentDelay) } : {},
  );
  let other;
  try {
    await call("settings", {
      hdrMode: "window",
      autoFullscreen: false,
      playerOverlay: true,
      seekThumbnails: "off",
    });
    await call("install", { url: fixture.base + "/manifest.json" });
    let hud = await hudPage(app, main);
    hud.setDefaultTimeout(10000);
    const snapshot = () =>
      hud
        .evaluate(() => window.riwaq.call("hudSnapshot"))
        .then((s) => s.player);
    /** main's own view of the HUD (diagnostics), round-4 fields included. */
    const controls = async () => {
      const c = (await call("diagnostics")).controls || {};
      return {
        active: !!c.active,
        separate: !!c.separate,
        visible: !!c.visible,
        topmost: c.topmost ?? null,
        ready: !!c.ready,
        covered: !!c.covered,
        electronFocused: !!c.focused,
        front: c.front ?? null,
        reason: c.decision?.reason ?? null,
        generation: c.generation ?? null,
        viewing: c.viewing ?? null,
        recoveryMayAsk: c.recoveryMayAsk ?? null,
      };
    };
    await startViewing(call, { separate });
    // Playwright may launch Electron through a Windows wrapper. The
    // BrowserWindow owner, not that wrapper, starts the playback process.
    const firstWindows = await windowHandles(app);
    const electronPid = pidOf(firstWindows.main);
    assert.equal(electronPid, await app.evaluate(() => process.pid));
    const handles = async () => {
      const h = await windowHandles(app);
      const pid = mpvPids(electronPid)[0];
      const top = pid ? mpvTopWindow(pid) : null;
      return { ...h, mpv: top ? String(top) : null, mpvPid: pid || null };
    };
    let w = await handles();
    if (separate)
      w = await until(async () => {
        const current = await handles();
        return current.mpv && current;
      }, "the separate viewing's owned MPV HWND is present");
    // The independent program over the picture's middle, clear of the
    // HUD's bottom bar (where "return" clicks land).
    const area = separate ? windowRect(w.mpv) : windowRect(w.hud);
    other = await foreignApp({
      x: area.x + Math.round(area.width * 0.3),
      y: area.y + Math.round(area.height * 0.15),
      width: Math.round(area.width * 0.35),
      height: Math.round(area.height * 0.4),
      topmost: separate,
    });
    assert.equal(pidOf(other.hwnd), other.child.pid);
    const play = () => hud.getByTitle("تشغيل أو إيقاف مؤقت (Space)");
    // Real clicks this fixture delivered to Riwaq's HUD, and to MPV's own
    // window, since the viewing started (scenario 3's precondition).
    let riwaqClicks = 0;
    let mpvClicks = 0;
    // Who holds the foreground, named for the traces. The observer records
    // each window's process as its event arrives, so an MPV that is gone by
    // the time the trace is read is still named.
    const electronMpv = () => new Set(mpvPids(electronPid).map(String));
    const who = (hwnd, pid = null) => {
      if (hwnd === other.hwnd) return "independent";
      if (!hwnd || hwnd === "0") return "none";
      const owner = pid ?? pidOf(hwnd);
      if (owner === electronPid) return "riwaq";
      return electronMpv().has(String(owner)) ? "mpv" : "other";
    };
    // Riwaq's own windows by handle (scenario 3's classification).
    const roleOf = (hwnd) => {
      if (hwnd === String(w.main)) return "main";
      if (hwnd === String(w.hud)) return "hud";
      if (w.mpv && hwnd === String(w.mpv)) return "mpv";
      return who(hwnd);
    };
    /** A window under a point or in front, by class and process, never title. */
    const describeWindow = (hwnd) =>
      hwnd && hwnd !== "0"
        ? {
            hwnd,
            pid: pidOf(hwnd),
            cls: windowClass(hwnd),
            topmost: topmost(hwnd),
            riwaq: pidOf(hwnd) === electronPid,
          }
        : null;
    /**
     * The foreground through an interval (round 7 review): the independent
     * observer (scripts/fixtures/foreground-trace.mjs, its own process with
     * its own message pump: a read-only EVENT_SYSTEM_FOREGROUND hook and a
     * heartbeat) is started and confirmed ready first, beside 20 ms samples
     * from here. `stop({ from, to })` ends both and judges whether the
     * observer covered [from, to] (GetTickCount; `from` defaults to the
     * moment it was ready and sampling began, `to` to the stop). A trace
     * the observer did not cover carries no verdict (`observer.complete`).
     */
    const sampleFront = async () => {
      const samples = [];
      const observer = await startForegroundObserver();
      const began = Date.now();
      const startTick = windowTick();
      let running = true;
      const done = (async () => {
        while (running) {
          const hwnd = foreground();
          if (!samples.length || samples.at(-1).hwnd !== hwnd)
            samples.push({
              ms: Date.now() - began,
              windowsTick: windowTick(),
              hwnd,
              who: who(hwnd),
            });
          await delay(20);
        }
      })();
      return async ({ from = startTick, to = null } = {}) => {
        const end = to ?? windowTick();
        // Two heartbeats past the interval, so a late event is drained.
        await delay(250);
        running = false;
        await done;
        const raw = observer.ok ? await observer.stop() : observer.trace;
        const verdict = observer.ok
          ? observerVerdict(raw, { fromTick: from, toTick: end })
          : { complete: false, reason: observer.reason };
        return {
          samples,
          events: (raw?.events || []).slice(0, 500).map((e) => ({
            hwnd: e.hwnd,
            pid: e.pid,
            cls: e.cls,
            windowsTick: e.tick,
            receivedTick: e.recv,
            who: who(e.hwnd, e.pid),
          })),
          observer: {
            started: observer.ok,
            readyTick: raw?.ready?.tick ?? null,
            endTick: raw?.end?.tick ?? null,
            beats: raw?.beats?.length ?? 0,
            events: raw?.events?.length ?? 0,
            from,
            to: end,
            ...verdict,
          },
          // Not saved (a function): the merged timeline for a classifier.
          timeline: (role) =>
            foregroundTimeline(
              {
                events: raw?.events || [],
                beats: raw?.beats || [],
                samples: samples.map((x) => ({
                  tick: x.windowsTick,
                  hwnd: x.hwnd,
                })),
              },
              role,
            ),
        };
      };
    };
    // Both values use GetTickCount. Compare across its 32-bit rollover.
    const atOrAfter = (tick, since) => (tick - since) >>> 0 < 0x80000000;
    const traceComplete = (trace) => trace.observer.complete === true;
    const notIndependent = (samples) =>
      samples.filter((sample) => sample.who !== "independent");

    const ownsOther = () =>
      isWindow(other.hwnd) && pidOf(other.hwnd) === other.child.pid;
    const setOtherTopmost = async (enabled) => {
      assert.ok(ownsOther(), "the independent fixture still owns its window");
      for (let attempt = 0; ; attempt++) {
        try {
          other.setTopmost(enabled);
          break;
        } catch (error) {
          // WinForms reads the control file on a timer and can hold it briefly.
          if (error.code !== "EBUSY" || attempt >= 5) throw error;
          await delay(20);
        }
      }
      await until(
        () => ownsOther() && topmost(other.hwnd) === enabled,
        "the independent program changed its topmost setting",
      );
    };
    const exposeOther = async (point) => {
      if (topmost(other.hwnd)) await setOtherTopmost(false);
      await setOtherTopmost(true);
      await until(
        () => rootAt(point) === other.hwnd,
        "the independent click point is exposed",
        800,
      ).catch(() => false);
    };
    /** The program in front by a real click on its own strip. */
    const toOther = async ({ from = null } = {}) => {
      const initialOverlap = observe(w, other, other.strip);
      const originallyTopmost = initialOverlap.topmost.independent;
      const press = (expose = false) =>
        clickAt(other.strip, other.hwnd, {
          beforeHit: async () => {
            if (expose) await exposeOther(other.strip);
            assert.ok(
              ownsOther(),
              "the activation click still targets the fixture",
            );
            if (from)
              assert.equal(
                foreground(),
                from,
                "the activation click must start from the expected native foreground HWND",
              );
          },
        });
      let exposureCycles = 0;
      try {
        let click = await press();
        while (!click.sent && exposureCycles < 5) {
          exposureCycles++;
          click = await press(true);
        }
        if (!click.sent)
          throw new Error(
            `the independent activation click hit ${observe(w, other, other.strip).hit}`,
          );
        await until(
          () => foreground() === other.hwnd,
          "the independent program is in front",
          5000,
        );
        return { ...click, initialOverlap, exposureCycles };
      } finally {
        if (topmost(other.hwnd) !== originallyTopmost)
          await setOtherTopmost(originallyTopmost);
      }
    };
    /** Whether a real click on its button reaches it, repeatedly. */
    const checkOther = async (
      name,
      { cycles = 3, evidence = null, require = true, blocked = null } = {},
    ) => {
      const before = other.clicks;
      const samples = [];
      // Several of the HUD's 400 ms follow-ups pass while it is in front.
      for (let i = 0; i < cycles * 4; i++) {
        samples.push(observe(w, other, other.press));
        await delay(100);
      }
      const seen = observe(w, other, other.press);
      const state = await controls().catch(() => null);
      const click = await clickAt(other.press, other.hwnd);
      await until(() => other.clicks > before, "", 2000).catch(() => {});
      const player = await snapshot().catch(() => null);
      // Over MPV's window the HUD steps aside (round 4); a press where the
      // HUD stood reaches MPV, never the HUD.
      const hudSpot = separate
        ? await screenPoint(app, hud, play()).catch(() => null)
        : null;
      const atHud = hudSpot ? observe(w, other, hudSpot).hit : null;
      step(name, {
        pass:
          samples.every(
            (s) =>
              s.hit === "independent" &&
              s.foregroundHwnd === other.hwnd &&
              s.foregroundPid === other.child.pid &&
              (!state?.active ||
                !state.separate ||
                (!s.hudVisible && !s.topmost.hud)),
          ) &&
          click.sent &&
          other.clicks === before + 1 &&
          seen.foreground === "independent" &&
          (baseline || state?.front === "other") &&
          (!state?.active ||
            !state.separate ||
            (!state.visible && (state.reason === "other-front" || baseline))) &&
          require,
        ...(blocked && { blocked }),
        ...(evidence && { restore: evidence }),
        samples,
        ...seen,
        delivered: other.clicks - before,
        controls: state,
        // Evidence for the mechanism: Electron's record of the HUD's focus
        // while Win32 says another program is in front.
        electronFocusedWhileOtherInFront: state?.electronFocused ?? null,
        hitWhereHudStood: atHud,
        player: player && { pause: player.pause, active: player.active },
      });
    };
    /**
     * Back in Riwaq: the very first real press, on the HUD's play button
     * while another program is still in front, activates the HUD AND acts
     * (an activation that ate it is the 0.46.0 report).
     */
    /**
     * Over MPV's window with the HUD withdrawn: the viewer comes back by a
     * real click on MPV's picture where nothing else covers it, and the HUD
     * returns over MPV within a few follow-ups (no helper raises it).
     */
    const backThroughMpv = async () => {
      const r = windowRect(w.mpv);
      const spot = { x: r.x + 40, y: r.y + Math.round(r.height / 2) };
      const pausedAtMpv = (await snapshot()).pause;
      const started = Date.now();
      const click = await clickAt(spot, w.mpv);
      if (click.sent) mpvClicks += 1;
      const back = await until(
        async () => {
          const c = await controls();
          return c.visible && c.covered && c;
        },
        "",
        5000,
      ).catch(() => null);
      return {
        sent: click.sent,
        hit: click.hit === String(w.mpv) ? "mpv" : click.hit,
        hudBackMs: back ? Date.now() - started : null,
        frontAfter: back?.front ?? null,
        mpvClickToggledPause: (await snapshot()).pause !== pausedAtMpv,
      };
    };
    const checkReturn = async (name) => {
      const via =
        separate && !(await controls()).visible ? await backThroughMpv() : null;
      const at = await screenPoint(app, hud, play());
      const before = observe(w, other, at);
      // Round 7 review: Codex's return clicks were withheld because a
      // window of another program on that desktop lay over the HUD's play
      // button. It is named (class and process, never a title) and the
      // step is BLOCKED rather than a product failure.
      const coveredBy =
        before.hit === "other" ? describeWindow(before.hitHwnd) : null;
      const pausedBefore = (await snapshot()).pause;
      const first = await clickAt(at, w.hud);
      if (first.sent) riwaqClicks += 1;
      await until(
        async () => (await snapshot()).pause !== pausedBefore,
        "",
        3000,
      ).catch(() => {});
      const after = await snapshot();
      step(name, {
        pass:
          (!via || (via.sent && via.hudBackMs !== null)) &&
          before.hit === "riwaq-hud" &&
          first.sent &&
          after.pause !== pausedBefore,
        backThroughMpv: via,
        ...(coveredBy &&
          !first.sent && { blocked: "click-point-covered", coveredBy }),
        returnHit: before.hit,
        foregroundBefore: before.foreground,
        ...observe(w, other, at),
        controls: await controls().catch(() => null),
        firstPressToggledPause: after.pause !== pausedBefore,
      });
      // Leave it paused for the next step.
      if (!after.pause) await call("playerCommand", { action: "pause" });
    };

    /**
     * A message box of Riwaq's own, without a parent (as PageRecovery's
     * questions are), opened from main and closed by its signal: where
     * Windows puts it, who is in front, what a press at its centre hits.
     */
    const askQuestion = async ({ lift = false, during = null } = {}) => {
      const title = `Riwaq round 4 question ${Date.now()}`;
      await app.evaluate(({ dialog }, text) => {
        globalThis.__round4Question = new AbortController();
        globalThis.__round4Response = null;
        void dialog
          .showMessageBox({
            title: text,
            message: "Round 4 verification question",
            type: "warning",
            buttons: ["Wait", "Reload"],
            cancelId: 1,
            noLink: true,
            signal: globalThis.__round4Question.signal,
          })
          .then(({ response }) => {
            globalThis.__round4Response = response;
          })
          .catch(() => {});
      }, title);
      let found = "0";
      try {
        found = await until(
          () => {
            const h = dialogWindow(title);
            return ownedDialog(h, title, electronPid) && h;
          },
          "",
          3000,
        ).catch(() => "0");
        if (!ownedDialog(found, title, electronPid)) return { found: false };
        // Something that happens while the question is open (D4).
        const meanwhile = during ? await during(found) : null;
        if (!ownedDialog(found, title, electronPid))
          return { found: false, meanwhile };
        if (during) w = await handles();
        const r = windowRect(found);
        const middle = centre(r);
        // Round 5: over MPV's on-top window a dialog of Riwaq's in front is
        // lifted above it by main's follow (every 400 ms,
        // core/transition.mjs dialogPlan). Nothing here moves it.
        const asked = Date.now();
        if (lift)
          await until(() => rootAt(middle) === found, "", 1500).catch(() => {});
        const liftMs = rootAt(middle) === found ? Date.now() - asked : null;
        const seen = observe(w, other, middle);
        const state = await controls();
        const dialogTopmost = topmost(found);
        const order = zOrder({
          hud: w.hud,
          mpv: w.mpv,
          main: w.main,
          independent: other.hwnd,
          dialog: found,
        });
        const button = await findWaitButton(found, title, electronPid);
        const buttonHit = button.point ? rootAt(button.point) : null;
        const buttonChildHit = button.point ? windowAt(button.point) : null;
        const click = button.point
          ? await pressWait(found, title, electronPid, button)
          : null;
        const delivered =
          click &&
          click.sent &&
          (await until(
            async () =>
              (await app.evaluate(() => globalThis.__round4Response)) === 0,
            "the native Wait button was delivered",
            2000,
          ).catch(() => false));
        const dismissed =
          delivered &&
          (await until(
            () => !ownedDialog(found, title, electronPid),
            "the native Wait button dismissed the dialog",
            2000,
          ).catch(() => false));
        return {
          found: true,
          dialogHwnd: found,
          dialogPid: electronPid,
          hit: seen.hitHwnd === found ? "dialog" : seen.hit,
          foreground:
            seen.foregroundHwnd === found ? "dialog" : seen.foreground,
          foregroundHwnd: seen.foregroundHwnd,
          hitHwnd: seen.hitHwnd,
          button,
          buttonHit,
          buttonChildHit,
          buttonClick: click || null,
          delivered: !!delivered,
          dismissed: !!dismissed,
          liftMs,
          meanwhile,
          controls: state,
          topmost: dialogTopmost,
          order,
        };
      } finally {
        await app.evaluate(() => globalThis.__round4Question?.abort());
        await delay(800);
      }
    };

    /**
     * Scenario 3 (round 7 review): Riwaq's main window minimised (posted
     * SC_MINIMIZE) and restored without activation (ShowWindow
     * SW_SHOWNOACTIVATE from this process) while the independent program
     * stays in front. Codex saw the HUD holding the foreground afterwards
     * in four runs of six. The independent observer runs from before the
     * minimise to after the settle; the transition log since the minimise
     * says what Riwaq's main window did (`window`: minimize, restore,
     * focus, blur, each with Win32's front) and what each focus transfer
     * read (`focus` with `front` and `origin`). `classifyRestore` names
     * which of Riwaq's windows came to the front first, if any, and the
     * step passes only if none did ("stayed-inactive") and the program
     * kept its click. `precondition` records how many real clicks Riwaq
     * had received since the viewing started: in Codex's failing runs it
     * had none.
     */
    const restoreBehind = async (
      name,
      {
        playing = false,
        cycles = 1,
        minimisedMs = 1500,
        settleMs = 1800,
        between = 300,
      } = {},
    ) => {
      // The default setting pauses playback when the main window is
      // minimized. Scenario 3b deliberately keeps playback active.
      if (playing) await call("settings", { pauseOnMinimize: false });
      const now = await snapshot();
      if (now.pause === playing)
        await call("playerCommand", { action: "pause" });
      const before = await until(
        async () => {
          const state = await snapshot();
          return state.active && state.pause === !playing && state;
        },
        "the viewing has the requested playback state before minimize",
        3000,
      );
      const away = await toOther();
      const since = new Date().toISOString();
      const countsBefore =
        (await call("diagnostics")).controls?.transitions?.counts || {};
      const precondition = {
        riwaqClicks,
        mpvClicks,
        foreground: who(foreground()),
        hudGeneration: (await controls()).generation,
        exposureCycles: away.exposureCycles,
      };
      const stop = await sampleFront();
      const fromTick = windowTick();
      let restoreTick = null;
      let trace;
      try {
        for (let i = 0; i < cycles; i++) {
          postSysCommand(w.main, SC_MINIMIZE);
          await until(() => isIconic(w.main), "minimised", 5000);
          await delay(minimisedMs);
          restoreTick ??= windowTick();
          restoreInactive(w.main);
          await until(() => !isIconic(w.main), "restored", 5000);
          if (i < cycles - 1) await delay(between);
        }
        await delay(settleMs);
      } finally {
        trace = await stop({ from: fromTick });
        if (playing) await call("settings", { pauseOnMinimize: true });
      }
      const after = await snapshot();
      const playbackKept =
        after.active &&
        after.videoId === before.videoId &&
        after.pause === !playing &&
        (!playing || after.position > before.position);
      const diag = (await call("diagnostics")).controls || {};
      const counts = diag.transitions?.counts || {};
      const transitions = (diag.transitions?.recent || []).filter(
        (t) => t.at >= since,
      );
      const timeline = trace
        .timeline(roleOf)
        .filter((x) => atOrAfter(x.at, fromTick));
      const classified = classifyRestore({ timeline, transitions });
      const complete = baseline || traceComplete(trace);
      await checkOther(name, {
        require:
          complete && playbackKept && classified.origin === "stayed-inactive",
        blocked: complete ? null : `observer-${trace.observer.reason}`,
        evidence: {
          variant: { playing, cycles, minimisedMs, settleMs },
          playback: {
            kept: playbackKept,
            pausedBefore: before.pause,
            pausedAfter: after.pause,
            positionBefore: before.position,
            positionAfter: after.position,
          },
          precondition,
          restoreTick,
          observer: trace.observer,
          classified,
          timeline,
          transitions,
          countsDelta: Object.fromEntries(
            ["window", "placement", "focus", "handoff", "superseded"].map(
              (k) => [k, (counts[k] || 0) - (countsBefore[k] || 0)],
            ),
          ),
          events: trace.events,
          samples: trace.samples,
        },
      });
    };

    // 3a (round 7 review): restored before Riwaq has had any real click
    // since the viewing started, the precondition of Codex's failing runs.
    await restoreBehind("3a. restored before any click on Riwaq");
    await checkReturn("8/9. back after the first restore");
    // 1/4/5: playing, the program over the HUD, several placement cycles.
    if ((await snapshot()).pause)
      await call("playerCommand", { action: "pause" });
    await toOther();
    await checkOther("1. playing, another program in front", { cycles: 5 });
    await checkReturn("8/9. back to Riwaq, first native click");
    // 2: paused.
    await toOther();
    await checkOther("2. paused, another program in front", { cycles: 5 });
    await checkReturn("8/9. back again");
    // 3: Riwaq minimised and restored without activation, paused, after
    // real clicks on the HUD; then the variants the round 7 review asked
    // for: playing, three cycles in a row, a restore right after the
    // minimise, and a check after the late restore passes.
    await restoreBehind("3. restored while another program stays in front");
    await checkReturn("8/9. back after the restore");
    await restoreBehind("3b. restored while playing", { playing: true });
    await checkReturn("8/9. back after the restore while playing");
    await restoreBehind("3c. minimised and restored three times", {
      cycles: 3,
    });
    await checkReturn("8/9. back after three restores");
    await restoreBehind("3d. restored right after the minimise", {
      minimisedMs: 100,
    });
    await checkReturn("8/9. back after a quick restore");
    await restoreBehind("3e. still behind after the late restore passes", {
      settleMs: 5000,
    });
    await checkReturn("8/9. back after the late passes");
    // 6: hidden and shown again while the program is in front.
    await toOther();
    await call("settings", { playerOverlay: false });
    await delay(800);
    // 7: recreated (the setting creates a new HUD window).
    await call("settings", { playerOverlay: true });
    await delay(2500);
    w = await handles();
    hud = await hudPage(app, main);
    hud.setDefaultTimeout(10000);
    await checkOther("6/7. HUD hidden, recreated and shown again");
    // 3f (round 7 review): a recreated HUD that has had no click yet.
    await restoreBehind("3f. restored after the HUD was recreated");
    await checkReturn("8/9. first native click after a recreation");
    // R1 (round 4, finding B): the HUD's page reloads while Riwaq is in
    // front and the HUD has the keyboard. It comes back by itself (no
    // helper shows or raises it), takes the first click, and the viewing
    // keeps its state.
    {
      const title = await screenPoint(
        app,
        hud,
        hud.locator(".hud-title").first(),
      );
      await clickAt(title, w.hud);
      await until(
        () => foreground() === String(w.hud),
        "the HUD has the keyboard",
        5000,
      ).catch(() => {});
      const before = await controls();
      const foregroundBefore = foreground();
      const paused = (await snapshot()).pause;
      const transitions = [];
      const started = Date.now();
      const sample = () => {
        const handle = foreground();
        if (transitions.at(-1)?.hwnd !== handle)
          transitions.push({
            ms: Date.now() - started,
            hwnd: handle,
            pid: pidOf(handle),
          });
      };
      sample();
      const observer = setInterval(sample, 10);
      const back = await hud
        .reload()
        .then(() =>
          until(
            async () => {
              const c = await controls();
              return c.ready && c.visible && c.covered === separate && c;
            },
            "",
            15000,
          ).catch(() => null),
        )
        .finally(() => {
          sample();
          clearInterval(observer);
        });
      const fg = foreground();
      step("R1. reloaded while Riwaq is in front: the HUD returns by itself", {
        pass:
          !!back &&
          foregroundBefore === String(w.hud) &&
          [String(w.hud), String(w.main)].includes(fg) &&
          (await snapshot()).pause === paused,
        controlsBefore: before,
        foregroundBefore,
        transitions,
        controlsAfter: back,
        ...observe(w, other, null),
        pauseKept: (await snapshot()).pause === paused,
      });
      await checkReturn("R1. first native click after the reload");
    }
    // R2: reloaded while another program is in front: never shown over it
    // (separate: withdrawn until Riwaq is in front again).
    await toOther();
    await hud.reload();
    const readyAfterR2 = await until(
      async () => (await controls()).ready,
      "the reloaded HUD reported",
      15000,
    ).catch(() => false);
    step("R2. the reloaded renderer is ready", { pass: readyAfterR2 });
    await checkOther("R2. reloaded while another program is in front");
    await checkReturn("R2. back after the reload");
    // D1 (round 4): may a question about the main page be asked now? With
    // Riwaq in front, yes inside its window; never while MPV's own on-top
    // window covers the screen (core/window-life.mjs mayAskNow).
    {
      const c = await controls();
      step("D1. a recovery question waits while MPV's window covers", {
        pass: baseline ? undefined : c.recoveryMayAsk === !separate,
        controls: c,
      });
      // Where a question of Riwaq's stands now: in front, taking the click,
      // and the HUD takes the first click again once it closes. Over MPV's
      // window (round 5) the dialog in front is lifted above MPV's --ontop
      // window and the HUD within a follow; before round 5 it lay beneath
      // them (recorded only). The recovery question itself still waits for
      // the viewing (D1).
      const seen = await askQuestion({ lift: separate });
      step(
        separate
          ? "D2. a dialog during a true-HDR viewing is lifted, in front and takes the click"
          : "D2. a question during the viewing is in front and takes the click",
        baseline && separate
          ? seen
          : {
              pass:
                seen.hit === "dialog" &&
                seen.foreground === "dialog" &&
                (!separate || seen.topmost) &&
                seen.delivered &&
                seen.dismissed,
              ...seen,
            },
      );
      await checkReturn("D2. after the question closed");
    }
    // 11: rapid switching.
    for (let i = 0; i < 6; i++) {
      await toOther();
      const hit = observe(w, other, other.press).hit;
      step(`11. rapid switch ${i + 1}: program in front`, {
        pass: hit === "independent",
        hit,
      });
      if (separate) {
        // Withdrawn: back through MPV's picture, then the HUD returns.
        const via = await backThroughMpv();
        step(`11. rapid switch ${i + 1}: back through MPV, the HUD returns`, {
          pass: via.sent && via.hudBackMs !== null,
          ...via,
        });
        continue;
      }
      const at = await screenPoint(app, hud, hud.locator(".hud-title").first());
      const r = await clickAt(at, w.hud);
      await delay(150);
      step(`11. rapid switch ${i + 1}: back to the HUD`, {
        pass: r.sent,
        hit: r.hit === w.hud ? "riwaq-hud" : r.hit,
      });
    }
    // 10: full screen (embedded: Riwaq's own window; separate: MPV's is).
    // Full screen is entered while the program is in front (a full-screen
    // window behind it must not come over it, nor its HUD).
    await toOther();
    await call("playerCommand", { action: "fullscreen" });
    await delay(1500);
    await checkOther("10. full screen, another program in front");
    await call("playerCommand", { action: "fullscreen" });
    await delay(1000);
    if (separate) {
      await toOther();
      await setOtherTopmost(false);
      await delay(1250);
      const before = other.clicks;
      const seen = observe(w, other, other.press);
      const click = await clickAt(other.press, other.hwnd);
      await until(() => other.clicks > before, "", 2000).catch(() => {});
      step("ordinary independent window over on-top MPV", {
        pass:
          seen.foreground === "independent" &&
          (seen.hit === "mpv" ||
            (seen.hit === "independent" &&
              click.sent &&
              other.clicks === before + 1)),
        ...seen,
        delivered: other.clicks - before,
        mpvOntopInterception: seen.hit === "mpv",
      });
      await setOtherTopmost(true);
    }
    // 12 (round 5): viewings replaced while the program is in front, as a
    // matrix: each layout change (embedded and separate, both ways and to
    // the same layout), a paused viewing, two quick replacements, the
    // viewer leaving for the program while a start is under way, and a
    // start asked from Riwaq's own window. Collect foreground changes with
    // WinEvent and 20 ms polling through startup and subsequent playback.
    // Record whether MPV's on-top window covers the independent window.
    // After each row the viewer comes
    // back (through MPV's picture when the HUD stepped aside) and the first
    // real click on the HUD's play button must toggle pause.
    const preparePlay = async (separate, id = "r3fix:a") => {
      const { streams } = await call("streams", {
        type: "movie",
        id,
      });
      const source = streams.find((s) =>
        s.name.includes(separate ? "HDR10" : "1080p"),
      );
      assert.ok(source, `the fixture returned the requested stream for ${id}`);
      return {
        key: source.key,
        meta: { id, type: "movie", name: "Round 3 fixture" },
        videoId: id,
      };
    };
    const playOnly = async (separate) =>
      call("play", await preparePlay(separate));
    const startSteps = async (previousView = null) =>
      ((await call("diagnostics")).controls.transitions?.recent || []).filter(
        (t) =>
          (t.kind === "start" || t.kind === "mpv-shown") &&
          (previousView === null || t.view > previousView),
      );
    const waitForViewing = async (request, separate, previous, reply) => {
      if (!reply || reply.cancelled || reply.error) return null;
      return until(
        async () => {
          const state = await controls();
          const p = (await call("hudSnapshot")).player;
          return (
            state.active &&
            state.separate === separate &&
            (baseline || state.viewing > previous.viewing) &&
            p.active &&
            p.separate === separate &&
            p.videoId === request.videoId &&
            p.duration > 0 &&
            !p.loading && { controls: state, videoId: p.videoId }
          );
        },
        "",
        30000,
      ).catch(() => null);
    };
    // Leave the product's ordinary-vs-topmost result in the row. If MPV
    // covers the fixture, raise only the independent window for its click.
    const clickIndependent = async (startup) => {
      const expose =
        startup.foreground === "independent" && startup.hit === "mpv";
      const originallyTopmost = startup.topmost.independent;
      let exposureCycles = 0;
      try {
        const before = other.clicks;
        let seen = observe(w, other, other.press);
        const press = (reveal = false) =>
          clickAt(other.press, other.hwnd, {
            beforeHit: async () => {
              if (reveal) await exposeOther(other.press);
              assert.ok(
                ownsOther() && foreground() === other.hwnd,
                "the fixture owns foreground before its guarded click",
              );
              seen = observe(w, other, other.press);
            },
          }).catch((error) => ({ sent: false, error: error.message }));
        let click = await press();
        while (
          !click.sent &&
          expose &&
          foreground() === other.hwnd &&
          exposureCycles < 3
        ) {
          exposureCycles++;
          click = await press(true);
        }
        await until(() => other.clicks > before, "", 2000).catch(() => {});
        const delivered = other.clicks - before;
        return {
          pass:
            seen.foreground === "independent" &&
            seen.hit === "independent" &&
            click.sent &&
            delivered === 1 &&
            foreground() === other.hwnd,
          exposedForClick: exposureCycles > 0,
          exposureCycles,
          originallyTopmost,
          sent: click.sent,
          error: click.error,
          delivered,
          ...seen,
        };
      } finally {
        if (topmost(other.hwnd) !== originallyTopmost)
          await setOtherTopmost(originallyTopmost);
      }
    };
    const returnAndClick = async (name) => {
      w = await handles();
      hud = await hudPage(app, main);
      const now = await controls();
      let via = null;
      if (now.separate && !now.visible) {
        const r = windowRect(w.mpv);
        const spot = { x: r.x + 40, y: r.y + Math.round(r.height / 2) };
        const click = await clickAt(spot, w.mpv);
        if (click.sent) mpvClicks += 1;
        const back = await until(
          async () => {
            const c = await controls();
            return c.visible && c.covered && c;
          },
          "",
          5000,
        ).catch(() => null);
        via = { sent: click.sent, back: !!back, front: back?.front ?? null };
      }
      const at = await screenPoint(app, hud, play());
      const before = observe(w, other, at);
      // Round 7 review: Codex's return clicks were withheld because a
      // window of another program on that desktop lay over the HUD's play
      // button. It is named (class and process, never a title) and the
      // step is BLOCKED rather than a product failure.
      const coveredBy =
        before.hit === "other" ? describeWindow(before.hitHwnd) : null;
      const pausedBefore = (await snapshot()).pause;
      const first = await clickAt(at, w.hud);
      if (first.sent) riwaqClicks += 1;
      await until(
        async () => (await snapshot()).pause !== pausedBefore,
        "",
        3000,
      ).catch(() => {});
      const after = await snapshot();
      step(name, {
        pass:
          (!via || (via.sent && via.back)) &&
          before.hit === "riwaq-hud" &&
          first.sent &&
          after.pause !== pausedBefore,
        backThroughMpv: via,
        ...(coveredBy &&
          !first.sent && { blocked: "click-point-covered", coveredBy }),
        returnHit: before.hit,
        foregroundBefore: before.foreground,
        firstClickToggled: after.pause !== pausedBefore,
        ...observe(w, other, at),
        controls: await controls().catch(() => null),
        input: (await call("diagnostics")).controls.input ?? null,
      });
    };
    const replaceBehind = async (
      name,
      { to, paused = false, rapid = false, id },
    ) => {
      const request = await preparePlay(to, id);
      // Distinct synthetic sources and layouts make a stale load observable.
      const firstRequest = rapid
        ? await preparePlay(true, "r3fix:rapid-quiet")
        : null;
      await toOther();
      if (paused && !(await snapshot()).pause) {
        await call("playerCommand", { action: "pause" });
        await until(async () => (await snapshot()).pause, "paused", 3000);
        // The pause was asked from here, not by a click: the program is
        // still in front.
        await toOther();
      }
      const previous = await controls();
      const from = previous.separate ? "separate" : "embedded";
      const stop = await sampleFront();
      let trace;
      let viewing;
      let cancelled = null;
      let firstPid = null;
      try {
        let first;
        if (rapid) {
          const previousPids = new Set(mpvPids(electronPid));
          let pending = true;
          first = call("play", firstRequest)
            .catch((error) => ({ error: error.message }))
            .finally(() => {
              pending = false;
            });
          // Replace as soon as that separate process exists, while the first
          // Play is still pending. A race we missed is visible in the result.
          const deadline = Date.now() + 2000;
          while (pending && Date.now() < deadline) {
            firstPid = mpvPids(electronPid).find(
              (pid) => !previousPids.has(pid),
            );
            if (firstPid) break;
            await delay(10);
          }
        }
        const reply = await call("play", request).catch((error) => ({
          error: error.message,
        }));
        if (first) cancelled = (await first).cancelled === true;
        viewing = await waitForViewing(request, to, previous, reply);
        await delay(2500);
      } finally {
        trace = await stop();
      }
      w = await handles();
      const seen = observe(w, other, other.press);
      const stolen = notIndependent([...trace.samples, ...trace.events]);
      const foreignClick = await clickIndependent(seen);
      const state = await controls();
      const starts = await startSteps(previous.viewing);
      const rapidReplaced = {
        firstPid,
        cancelled,
        quietStart: starts.some(
          (s) => s.kind === "start" && s.activate === false,
        ),
        quietShowAbandoned: starts.some((s) => s.result === "gone"),
        activated: starts.filter(
          (s) => s.kind === "mpv-shown" && s.result === "activated",
        ).length,
        firstPidRetired: !!firstPid && !mpvPids(electronPid).includes(firstPid),
      };
      step(name, {
        pass:
          traceComplete(trace) &&
          stolen.length === 0 &&
          seen.hit !== "riwaq-hud" &&
          seen.foreground === "independent" &&
          !!viewing &&
          (!to || (!state.visible && !state.covered)) &&
          foreignClick.pass &&
          rapidReplaced.activated === 0 &&
          (!rapid ||
            (rapidReplaced.cancelled &&
              rapidReplaced.firstPidRetired &&
              (baseline || rapidReplaced.quietStart))),
        from,
        to: to ? "separate" : "embedded",
        paused,
        rapid,
        ...trace,
        stolen,
        viewing,
        ...(rapid && { rapidReplaced }),
        foreignClick,
        mpvOntopCovers: seen.hit === "mpv",
        ...seen,
        starts,
        controls: state,
      });
      if (viewing)
        await returnAndClick(`${name}: the first HUD click after return`);
    };
    const rows = [
      ["12a. replaced by the other layout", { to: !separate }],
      ["12b. replaced by the same layout", { to: !separate }],
      ["12c. a paused viewing replaced", { to: separate, paused: true }],
      ["12d. replaced by the same layout", { to: separate }],
      ["12e. two quick replacements", { to: false, rapid: true }],
    ];
    for (const [name, row] of rows)
      await replaceBehind(name, { ...row, id: `r3fix:${name.slice(0, 3)}` });
    // 12f: the viewer leaves for the program while a start asked from
    // Riwaq is under way. From the switch on, nothing may take the front.
    {
      const request = await preparePlay(true, "r3fix:leave-during-start");
      await setOtherTopmost(true);
      await returnAndClick("12f. back in Riwaq before the start");
      const previous = await controls();
      const stop = await sampleFront();
      let trace;
      let asked;
      let askedAt;
      let askedFront;
      let settledAt;
      let viewing;
      let activation;
      // With a presentation delay: the new MPV and its window, minimised,
      // when the switch was made, and whether it still was right after.
      let held = null;
      try {
        // Start just before the actual native click. Cursor travel and the
        // click helper's pre-hit delay would otherwise consume the race.
        activation = await clickAt(other.strip, other.hwnd, {
          beforeHit: async () => {
            const known = new Set(mpvPids(electronPid));
            askedAt = windowTick();
            askedFront = who(foreground());
            asked = call("play", request)
              .catch((error) => ({ error: error.message }))
              .finally(() => {
                settledAt = windowTick();
              });
            if (!presentDelay) {
              await delay(20);
              return;
            }
            // Round 6: switch after the spawn, while MPV's own window
            // exists and is still minimised, before Riwaq presents it.
            held = await until(
              () => {
                const pid = mpvPids(electronPid).find((p) => !known.has(p));
                const h = pid && mpvTopWindow(pid);
                return h && h !== "0" && isIconic(h) && { pid, window: h };
              },
              "",
              15000,
            ).catch(() => null);
            if (held) held.atTick = windowTick();
          },
        });
        if (held) held.minimisedAfterClick = isIconic(held.window);
        viewing = await waitForViewing(request, true, previous, await asked);
        await delay(2500);
      } finally {
        // The observer must have been pumping before the Play request.
        trace = await stop({ from: askedAt });
      }
      w = await handles();
      const switchIndex = trace.events.findIndex(
        (event) =>
          event.who === "independent" && atOrAfter(event.windowsTick, askedAt),
      );
      const switchEvent = trace.events[switchIndex];
      const stolen = switchEvent
        ? notIndependent([
            ...trace.samples.filter(
              (sample) =>
                sample.windowsTick !== switchEvent.windowsTick &&
                atOrAfter(sample.windowsTick, switchEvent.windowsTick),
            ),
            ...trace.events.slice(switchIndex),
          ])
        : [];
      const seen = observe(w, other, other.press);
      const foreignClick = await clickIndependent(seen);
      const state = await controls();
      const starts = await startSteps(previous.viewing);
      const shown = starts.filter((s) => s.kind === "mpv-shown");
      step("12f. leaving for another program while a start is under way", {
        pass:
          traceComplete(trace) &&
          activation.sent &&
          (baseline ||
            (shown.length > 0 &&
              shown.every((s) => s.result !== "activated"))) &&
          (!presentDelay ||
            (!!held && held.minimisedAfterClick && !!switchEvent)) &&
          (askedFront === "riwaq" || askedFront === "mpv") &&
          !!switchEvent &&
          atOrAfter(settledAt, switchEvent.windowsTick) &&
          stolen.length === 0 &&
          seen.hit !== "riwaq-hud" &&
          seen.foreground === "independent" &&
          !!viewing &&
          !state.visible &&
          !state.covered &&
          foreignClick.pass,
        ...trace,
        stolen,
        askedAt,
        askedFront,
        settledAt,
        switchEvent,
        activation,
        presentDelay,
        held: held && {
          pid: held.pid,
          atTick: held.atTick,
          minimisedAfterClick: held.minimisedAfterClick,
        },
        viewing,
        foreignClick,
        starts,
        controls: state,
      });
      if (viewing)
        await returnAndClick("12f: the first HUD click after return");
    }
    // 12g: a start asked from Riwaq's own window: MPV's window may take the
    // front from Riwaq (core/transition.mjs mpvMayActivate), and the HUD
    // comes over it and takes the first click.
    {
      const request = await preparePlay(true, "r3fix:explicit-start");
      await returnAndClick("12g. in Riwaq before the start");
      const previous = await controls();
      const stop = await sampleFront();
      let trace;
      let viewing;
      try {
        const reply = await call("play", request);
        viewing = await waitForViewing(request, true, previous, reply);
        await delay(1500);
      } finally {
        trace = await stop();
      }
      w = await handles();
      const state = await controls();
      const starts = await startSteps(previous.viewing);
      step("12g. a start asked from Riwaq's own window", {
        pass:
          traceComplete(trace) &&
          !!viewing &&
          (baseline ||
            starts.some(
              (s) => s.kind === "mpv-shown" && s.result === "activated",
            )) &&
          [...trace.samples, ...trace.events].every(
            (s) => s.who === "riwaq" || s.who === "mpv",
          ) &&
          (state.front === "hud" || state.front === "mpv"),
        ...trace,
        viewing,
        starts,
        controls: state,
      });
      if (viewing) await returnAndClick("12g: the first HUD click");
    }
    // D4 (round 5): a question already open when a separate viewing
    // starts. The start is quiet (a dialog of Riwaq's is in front): MPV's
    // window never takes the foreground from the question, and once MPV's
    // on-top window is up the question is lifted above it and takes the
    // click.
    {
      const seen = await askQuestion({
        lift: true,
        during: async (found) => {
          const stop = await sampleFront();
          let trace;
          try {
            await playOnly(true);
            await until(
              async () => {
                const c = await controls();
                return c.active && c.separate && (await snapshot()).duration;
              },
              "the separate viewing runs",
              30000,
            );
            await delay(1500);
          } finally {
            trace = await stop();
          }
          return {
            ...trace,
            stolen: trace.samples.filter((x) => x.hwnd !== found),
            starts: await startSteps(),
          };
        },
      });
      step(
        "D4. a question open when a separate viewing starts keeps the front and the click",
        {
          pass:
            seen.found &&
            seen.meanwhile?.stolen.length === 0 &&
            seen.hit === "dialog" &&
            seen.foreground === "dialog" &&
            seen.topmost &&
            seen.delivered &&
            seen.dismissed,
          ...seen,
        },
      );
      await returnAndClick("D4. after the question closed");
    }
    // D5 (round 6): Riwaq's own questions over MPV's on-top window, each
    // tracked by its own handle (core/transition.mjs dialogPlan). A is
    // lifted; B opens with A still open: B is lifted and A goes back to the
    // normal band while it is still open. B then loses the front to the
    // program: lowered. The viewer comes back to Riwaq by a real click; C is
    // lifted and the viewing ends under it: lowered.
    // Each lowering is read from WS_EX_TOPMOST here and from the transition
    // log's `dialog-lower` (requested, then lowered or gone).
    if (separate && (await controls()).separate) {
      const open = async (tag) => {
        const title = `Riwaq round 6 question ${tag} ${Date.now()}`;
        await app.evaluate(
          ({ dialog }, [text, key]) => {
            globalThis.__round6Questions ??= {};
            const control = new AbortController();
            globalThis.__round6Questions[key] = control;
            void dialog
              .showMessageBox({
                title: text,
                message: `Round 6 question ${key}`,
                type: "question",
                buttons: ["OK"],
                noLink: true,
                signal: control.signal,
              })
              .catch(() => {});
          },
          [title, tag],
        );
        const hwnd = await until(
          () => {
            const h = dialogWindow(title);
            return h !== "0" && h;
          },
          "",
          3000,
        ).catch(() => "0");
        const r = hwnd === "0" ? null : windowRect(hwnd);
        const centre = r && {
          x: r.x + Math.round(r.width / 2),
          y: r.y + Math.round(r.height / 2),
        };
        const lifted =
          !!centre &&
          !!(await until(() => rootAt(centre) === hwnd, "", 2000).catch(
            () => false,
          ));
        return {
          tag,
          hwnd,
          centre,
          lifted,
          foreground: foreground() === hwnd,
          topmost: hwnd !== "0" && topmost(hwnd),
        };
      };
      const close = (tag) =>
        app.evaluate(
          (_, key) => globalThis.__round6Questions?.[key]?.abort(),
          tag,
        );
      const lowered = (hwnd, ms = 2500) =>
        until(
          () => isWindow(hwnd) && pidOf(hwnd) === electronPid && !topmost(hwnd),
          "",
          ms,
        )
          .then(() => true)
          .catch(() => false);
      const d5Started = Date.now();
      const lowerLog = async () =>
        ((await call("diagnostics")).controls.transitions?.recent || []).filter(
          (t) =>
            Date.parse(t.at) >= d5Started &&
            (t.kind === "dialog-lower" || t.kind === "dialog-lift"),
        );
      const countLowered = (log) =>
        log.filter((t) => t.kind === "dialog-lower" && t.result === "lowered")
          .length;
      try {
        const a = await open("A");
        const b = await open("B");
        const aDown = a.hwnd !== "0" && (await lowered(a.hwnd));
        const aOpen = a.hwnd !== "0" && isWindow(a.hwnd);
        // B, lifted, loses the front to the program (a real click).
        const bAwayStarted = Date.now();
        const away = await toOther({ from: b.hwnd }).catch((error) => ({
          sent: false,
          error: error.message,
        }));
        const bDown = b.hwnd !== "0" && (await lowered(b.hwnd));
        const programInFront = foreground() === String(other.hwnd);
        const bConfirmed =
          baseline ||
          !!(await until(
            async () =>
              isWindow(b.hwnd) &&
              pidOf(b.hwnd) === electronPid &&
              !topmost(b.hwnd) &&
              foreground() === String(other.hwnd) &&
              (await lowerLog()).some(
                (t) =>
                  t.kind === "dialog-lower" &&
                  t.result === "lowered" &&
                  t.front === "other" &&
                  Date.parse(t.at) >= bAwayStarted,
              ),
            "A and B confirmed lowered while B remains open",
            2500,
          ).catch(() => false));
        await close("A");
        await close("B");
        await delay(600);
        // Back in Riwaq by a real click (through MPV's picture, then the
        // first HUD click), as scenario 12 comes back: a question opened
        // while the program holds the front would not get the foreground
        // (Windows' foreground lock), so it is never lifted, by design.
        await returnAndClick("D5. back in Riwaq before C");
        // C lifted, then the viewing ends under it.
        const c = await open("C");
        await call("stop");
        await until(async () => !(await controls()).active, "", 5000).catch(
          () => {},
        );
        const cDown = c.hwnd !== "0" && (await lowered(c.hwnd));
        const log = await until(
          async () => {
            const entries = await lowerLog();
            return countLowered(entries) >= 3 && entries;
          },
          "three observed dialog lowerings during D5",
          2500,
        ).catch(lowerLog);
        await close("C");
        step("D5. A then B, B to the program, C at the viewing's end", {
          pass:
            a.lifted &&
            a.foreground &&
            a.topmost &&
            b.lifted &&
            b.foreground &&
            b.topmost &&
            aDown &&
            aOpen &&
            away.sent &&
            bDown &&
            bConfirmed &&
            programInFront &&
            c.lifted &&
            c.foreground &&
            c.topmost &&
            cDown &&
            (baseline || countLowered(log) >= 3),
          a,
          b,
          c,
          aDown,
          aOpen,
          away,
          bDown,
          bConfirmed,
          programInFront,
          cDown,
          log,
        });
      } finally {
        for (const tag of ["A", "B", "C"]) await close(tag).catch(() => {});
      }
    }
    await call("stop");
    await until(async () => !(await controls()).active, "playback stopped");
    w = await handles();
    await toOther();
    await checkOther("12. viewing closed while another program is in front");
    // D3 (round 4): after the viewing, with another program in front, no
    // question may be asked; back in Riwaq's window by a real click, it may,
    // and it opens in front of everything and takes the click.
    {
      const away = await controls();
      if (topmost(other.hwnd)) await setOtherTopmost(false);
      const r = windowRect(w.main);
      const spot = { x: r.x + 40, y: r.y + Math.round(r.height / 2) };
      const click = await clickAt(spot, w.main);
      await until(() => foreground() === String(w.main), "", 3000).catch(
        () => {},
      );
      const home = await controls();
      const seen = await askQuestion();
      step(
        "D3. after the viewing a question waits for Riwaq, then is in front",
        {
          pass:
            (baseline || away.recoveryMayAsk === false) &&
            click.sent &&
            (baseline || home.recoveryMayAsk === true) &&
            seen.hit === "dialog" &&
            seen.foreground === "dialog" &&
            seen.delivered &&
            seen.dismissed,
          away: away.recoveryMayAsk,
          home: home.recoveryMayAsk,
          backClick: click.sent,
          ...seen,
        },
      );
    }
    results.push({ mode: label, mpvPid: w.mpvPid, steps });
  } catch (error) {
    results.push({ mode: label, error: String(error?.stack || error), steps });
    console.log(`FAIL ${label}: ${error.message}`);
  } finally {
    save();
    other?.close();
    await app.close().catch(() => {});
  }
}

try {
  for (const separate of [false, true]) {
    if (only && only !== (separate ? "separate" : "embedded")) continue;
    await mode(separate);
  }
} finally {
  fixture.server.close();
  save();
}
const failed = results.some(
  (r) => r.error || r.steps.some((s) => s.pass === false),
);
console.log(join(output, "result.json"));
process.exitCode = failed ? 1 : 0;
assert.ok(results.length, "a mode ran");
