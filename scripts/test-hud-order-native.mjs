// Codex's second 0.58 review, P2, on Windows: whether Riwaq's HUD takes
// clicks meant for another program in front, in both layouts, and whether it
// takes the first click again once the viewer is back in Riwaq.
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
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  addonServer,
  clickAt,
  delay,
  foreground,
  foreignApp,
  hudPage,
  isIconic,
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
  windowHandles,
  windowRect,
  zOrder,
} from "./native-fixture.mjs";

const output = resolve(".cache/hud-order-native");
mkdirSync(output, { recursive: true });
const only = process.env.HUD_ORDER_ONLY;
const playwright = loadPlaywright();
const fixture = await addonServer(mediaFixture(join(output, "media")));
const results = [];
const save = () =>
  writeFileSync(
    join(output, "result.json"),
    JSON.stringify({ when: new Date().toISOString(), results }, null, 2),
  );

/** Everything Windows says about the windows that matter, at one moment. */
function observe(w, other, point) {
  const hit = point ? rootAt(point) : null;
  const name = (h) =>
    ({
      [w.main]: "riwaq-main",
      [w.hud]: "riwaq-hud",
      [w.mpv]: "mpv",
      [other.hwnd]: "independent",
    })[h] || (h === "0" ? "none" : "other");
  return {
    handles: { main: w.main, hud: w.hud, mpv: w.mpv, independent: other.hwnd },
    foreground: name(foreground()),
    hit: hit && name(hit),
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
    console.log(`${data.pass === false ? "FAIL" : "ok  "} ${label}: ${name}`);
  };
  const { app, main, call } = await launchRiwaq(
    playwright,
    join(output, `profile-${label}-${Date.now()}`),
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
    const play = () => hud.getByTitle("تشغيل أو إيقاف مؤقت (Space)");

    /** The program in front by a real click on its own strip. */
    const setOtherTopmost = async (enabled) => {
      other.setTopmost(enabled);
      await until(
        () => topmost(other.hwnd) === enabled,
        "the independent program changed its topmost setting",
      );
    };
    const toOther = async () => {
      let click = await clickAt(other.strip, other.hwnd);
      if (!click.sent) {
        // Expose the fixture's activation strip when the overlapping viewer
        // is in front. Return it to the tested band before measuring a hit.
        if (topmost(other.hwnd)) await setOtherTopmost(false);
        await setOtherTopmost(true);
        click = await clickAt(other.strip, other.hwnd);
        if (!separate) await setOtherTopmost(false);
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
      return click;
    };
    /** Whether a real click on its button reaches it, repeatedly. */
    const checkOther = async (name, { cycles = 3 } = {}) => {
      const before = other.clicks;
      const samples = [];
      // Several of the HUD's 400 ms follow-ups pass while it is in front.
      for (let i = 0; i < cycles * 4; i++) {
        samples.push(observe(w, other, other.press).hit);
        await delay(100);
      }
      const seen = observe(w, other, other.press);
      const click = await clickAt(other.press, other.hwnd);
      await until(() => other.clicks > before, "", 2000).catch(() => {});
      const player = await snapshot().catch(() => null);
      step(name, {
        pass:
          samples.every((h) => h === "independent") &&
          click.sent &&
          other.clicks === before + 1 &&
          seen.foreground === "independent",
        samples,
        ...seen,
        delivered: other.clicks - before,
        player: player && { pause: player.pause, active: player.active },
      });
    };
    /**
     * Back in Riwaq: the very first real press, on the HUD's play button
     * while another program is still in front, activates the HUD AND acts
     * (an activation that ate it is the 0.46.0 report).
     */
    const checkReturn = async (name) => {
      const at = await screenPoint(app, hud, play());
      const before = observe(w, other, at);
      const pausedBefore = (await snapshot()).pause;
      const first = await clickAt(at, w.hud);
      await until(
        async () => (await snapshot()).pause !== pausedBefore,
        "",
        3000,
      ).catch(() => {});
      const after = await snapshot();
      step(name, {
        pass:
          before.hit === "riwaq-hud" &&
          first.sent &&
          after.pause !== pausedBefore,
        returnHit: before.hit,
        foregroundBefore: before.foreground,
        ...observe(w, other, at),
        firstPressToggledPause: after.pause !== pausedBefore,
      });
      // Leave it paused for the next step.
      if (!after.pause) await call("playerCommand", { action: "pause" });
    };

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
    // 3: Riwaq minimised and restored without activation.
    await toOther();
    postSysCommand(w.main, SC_MINIMIZE);
    await until(() => isIconic(w.main), "minimised", 5000);
    await delay(1500);
    restoreInactive(w.main);
    await until(() => !isIconic(w.main), "restored", 5000);
    await delay(1800); // the four settle passes
    await checkOther("3. restored while another program stays in front");
    await checkReturn("8/9. back after the restore");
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
    if (separate) {
      // Withdrawn while the program was in front (never newly shown over
      // it): Riwaq's MPV window brings it back, by a real click on MPV's
      // picture where the program does not cover it.
      const mpv = windowRect(w.mpv);
      const spot = { x: mpv.x + 40, y: mpv.y + Math.round(mpv.height / 2) };
      const r = await clickAt(spot, w.mpv);
      await until(
        async () => (await call("diagnostics")).controls.visible,
        "the HUD returns over MPV once it is in front",
        5000,
      ).catch(() => {});
      step("6/7. back through MPV's own window: the HUD returns", {
        pass: r.sent && (await call("diagnostics")).controls.visible,
        clickHit: r.hit,
      });
      if (!(await snapshot()).pause)
        await call("playerCommand", { action: "pause" });
    }
    await checkReturn("8/9. first native click after a recreation");
    // 11: rapid switching.
    for (let i = 0; i < 6; i++) {
      await toOther();
      const hit = observe(w, other, other.press).hit;
      step(`11. rapid switch ${i + 1}: program in front`, {
        pass: hit === "independent",
        hit,
      });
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
    // 12: the viewing replaced (by the other layout), then closed, while
    // the program is in front. MPV's own new on-top window may cover the
    // program by itself (MPV's --ontop, not the HUD): recorded, and only the
    // HUD taking the click fails.
    await toOther();
    await startViewing(call, { separate: !separate, hud: false });
    await delay(1500);
    w = await handles();
    {
      const seen = observe(w, other, other.press);
      step("12. viewing replaced while another program is in front", {
        pass: seen.hit !== "riwaq-hud" && seen.foreground === "independent",
        ...seen,
      });
    }
    await call("playerCommand", { action: "stop" });
    await delay(1500);
    w = await handles();
    await checkOther("12. viewing closed while another program is in front");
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
