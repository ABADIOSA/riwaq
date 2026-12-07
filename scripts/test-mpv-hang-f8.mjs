// Whether the recovery key (F8) reaches Riwaq while its own MPV is really
// hung (Codex's second 0.58 review: "F8 during a real MPV hang is not yet
// proven"). Windows, real Electron, bundled MPV, a local synthetic source.
//
// The hang: the test suspends the MPV process this viewing started
// (NtSuspendProcess on a process it verified is Riwaq's MPV child), so its
// window stops pumping messages and refuses the harness's WM_NULL. Riwaq's
// probe asks IsHungAppWindow (three samples two seconds apart), which does
// not count a thread suspended while idle in its message wait: Codex's run
// saw no report, and round 4 measures why with
// scripts/test-hang-signals-native.mjs. Bounded
// by a separate 40 s watchdog holding the validated process handle. It also
// releases MPV on a cleanup request or test disconnection.
//
// Per layout it records: the hang notice (the probe's three fresh samples),
// whether Riwaq's main process and the HUD's renderer still answer, whether
// a real F8 (SendInput, with its scan code) pressed on the focused HUD
// restarts the player (a new MPV process and Riwaq's notice) during the
// hang, or only after the resume, or never. A shared input queue that holds
// the key back is a result, not a test error. The separate layout (MPV's own
// window, not a child of Riwaq's) is the control.
//
// Build first. Needs Playwright.
//   node scripts/test-mpv-hang-f8.mjs
//   F8_ONLY=embedded node scripts/test-mpv-hang-f8.mjs
import { fork } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  addonServer,
  clickAt,
  delay,
  foreground,
  hudPage,
  isHungWindow,
  keyPress,
  launchRiwaq,
  loadPlaywright,
  mediaFixture,
  mpvNativeWindow,
  mpvPids,
  mpvTopWindow,
  ownedWindowAnswers,
  pidOf,
  rootAt,
  screenPoint,
  startViewing,
  until,
  windowHandles,
  windowRect,
} from "./native-fixture.mjs";

const output = resolve(".cache/mpv-hang-f8");
mkdirSync(output, { recursive: true });
function suspension({ electronPid, mpv, mpvWindow, main, separate }) {
  const guard = fork(
    fileURLToPath(new URL("./fixtures/mpv-suspension.mjs", import.meta.url)),
    [electronPid, mpv, mpvWindow, main, !separate].map(String),
    {
      detached: true,
      windowsHide: true,
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    },
  );
  const state = { start: null, release: null, error: null };
  guard.on("message", (message) => {
    if (message.state === "suspended") state.start = message;
    if (message.state === "released") state.release = message;
    if (message.state === "error") state.error = message.message;
  });
  guard.on("error", (error) => {
    state.error = error.message;
  });
  guard.on("exit", (code) => {
    if (!state.release && !state.error)
      state.error = `suspension guard exited without cleanup evidence (${code})`;
  });
  return {
    state,
    requestRelease() {
      if (guard.connected) guard.send("resume", () => {});
    },
  };
}

/** Resolves with the value, or "timeout": main may be blocked by the hang. */
const within = (promise, ms) =>
  Promise.race([
    Promise.resolve(promise).catch((e) => `error: ${e?.message || e}`),
    delay(ms).then(() => "timeout"),
  ]);

const only = process.env.F8_ONLY;
const playwright = loadPlaywright();
const fixture = await addonServer(mediaFixture(join(output, "media")));
const results = [];
const save = () =>
  writeFileSync(
    join(output, "result.json"),
    JSON.stringify({ when: new Date().toISOString(), results }, null, 2),
  );

async function returnToWindow(hwnd, points) {
  if (foreground() === hwnd) return { sent: false, alreadyInFront: true };
  const r = windowRect(hwnd);
  for (const [x, y] of points) {
    const at = {
      x: Math.round(r.x + r.width * x),
      y: Math.round(r.y + r.height * y),
    };
    if (rootAt(at) !== hwnd) continue;
    const click = await clickAt(at, hwnd);
    if (click.sent) return click;
  }
  return { sent: false, foreground: foreground() };
}

async function layout(separate) {
  const label = separate ? "separate" : "embedded";
  const out = { layout: label };
  results.push(out);
  const { app, main, call } = await launchRiwaq(
    playwright,
    join(output, `profile-${label}-${Date.now()}`),
  );
  let guard;
  try {
    await call("settings", {
      hdrMode: "window",
      autoFullscreen: false,
      playerOverlay: true,
      seekThumbnails: "off",
    });
    await call("install", { url: fixture.base + "/manifest.json" });
    const hud = await hudPage(app, main);
    await startViewing(call, { separate, hud: false });
    const w = await windowHandles(app);
    const electronPid = pidOf(w.main);
    if (electronPid !== (await app.evaluate(() => process.pid)))
      throw new Error(
        "the HWND and Electron main process disagree on ownership",
      );
    const mpv = await until(
      () => mpvPids(electronPid)[0],
      "the owned MPV process",
    );
    out.mpvPid = mpv;
    if (separate && ![w.hud, w.main].includes(foreground())) {
      const top = await until(() => mpvTopWindow(mpv), "the owned MPV window");
      out.returnClick = await returnToWindow(String(top), [
        [0.2, 0.45],
        [0.8, 0.45],
        [0.5, 0.65],
      ]);
    } else if (!separate && foreground() !== w.hud) {
      out.returnClick = await returnToWindow(w.main, [
        [0.35, 0.015],
        [0.55, 0.015],
        [0.7, 0.035],
        [0.25, 0.12],
      ]);
    }
    await until(async () => {
      const { controls } = await call("diagnostics");
      return (
        controls.ready && controls.visible && controls.covered === separate
      );
    }, "the HUD covers the viewing after ordinary native activation");
    await main.evaluate(() => {
      window.__notices = [];
      window.riwaq.on("notice", (n) =>
        window.__notices.push({ at: Date.now(), text: String(n) }),
      );
    });
    const notices = () =>
      within(
        main.evaluate(() => window.__notices),
        2000,
      );
    const playerState = () =>
      hud
        .evaluate(() => window.riwaq.call("hudSnapshot"))
        .then((s) => s.player);
    if (!(await playerState()).pause)
      await call("playerCommand", { action: "pause" });
    await call("playerCommand", { action: "seek", value: 14 });
    const before = await until(async () => {
      const state = await playerState();
      return state.pause && Math.abs(state.position - 14) < 0.6 && state;
    }, "MPV paused at the test position");
    out.before = { pause: before.pause, position: before.position };
    // The keyboard goes to the HUD: a real click on its title, with Windows
    // hit-testing the HUD first.
    const title = await screenPoint(
      app,
      hud,
      hud.locator(".hud-title").first(),
    );
    const click = await clickAt(title, w.hud);
    out.firstFocusHit = click.hit;
    out.hudFocused = await until(
      () => foreground() === w.hud,
      "the HUD has the keyboard",
      5000,
    ).catch(() => false);
    out.focusClick = click.sent;
    if (!click.sent || !out.hudFocused || pidOf(w.hud) !== electronPid)
      throw new Error("the disposable HUD does not own native keyboard input");
    const mpvWindow = mpvNativeWindow(mpv, separate ? null : w.main);
    if (mpvWindow === "0")
      throw new Error("the disposable MPV has no native window");
    out.answeredBeforeSuspend = ownedWindowAnswers(mpvWindow, mpv);
    if (out.answeredBeforeSuspend !== true)
      throw new Error("the disposable MPV did not answer before suspension");
    await app.evaluate(({ BrowserWindow }) => {
      globalThis.riwaqF8Input = [];
      const window = BrowserWindow.getAllWindows().find((w) =>
        w.webContents.getURL().endsWith("#hud"),
      );
      window.webContents.prependListener(
        "before-input-event",
        (_event, input) => {
          if (input.type === "keyDown" && input.key === "F8")
            globalThis.riwaqF8Input.push(Date.now());
        },
      );
    });

    // --- the hang ---------------------------------------------------------
    guard = suspension({ electronPid, mpv, mpvWindow, main: w.main, separate });
    await until(
      () => {
        if (guard.state.error) throw new Error(guard.state.error);
        return guard.state.start;
      },
      "independent MPV suspension guard did not start",
      26000,
    );
    const began = guard.state.start.at;
    out.suspendedAt = 0;
    out.windowsSamples = [];
    // The probe: three fresh samples of IsHungAppWindow (embedded only).
    const hungText = "نافذة المشغل لا تستجيب";
    const reported = await until(
      async () => {
        const answers = ownedWindowAnswers(mpvWindow, mpv);
        if (answers === null || guard.state.release)
          throw new Error("the suspended window was replaced or released");
        out.windowsSamples.push({
          ms: Date.now() - began,
          answers,
          hung: isHungWindow(mpvWindow),
        });
        const list = await notices();
        await delay(850);
        return (
          Array.isArray(list) && list.find((n) => n.text.includes(hungText))
        );
      },
      "",
      separate ? 14000 : 20000,
    ).catch(() => null);
    out.hangReported = reported ? reported.at - began : null;
    // Who still answers while MPV is suspended.
    out.mainAnswers = !!(await within(call("diagnostics"), 3000))?.controls;
    out.hudAnswers =
      (await within(
        hud.evaluate(() => 1),
        3000,
      )) === 1;
    // F8 on the focused HUD, during the hang.
    out.foregroundAtF8 = foreground() === w.hud ? "riwaq-hud" : "other";
    out.originalProcessBeforeF8 = mpvPids(electronPid).includes(mpv);
    if (guard.state.release || !out.originalProcessBeforeF8)
      throw new Error("the owned MPV was no longer suspended when F8 was due");
    const pressed = Date.now();
    out.pressedAt = pressed - began;
    out.f8Sent = await keyPress(0x77, w.hud);
    if (!out.f8Sent) throw new Error("the disposable HUD lost the keyboard");
    // What F8 does, by layout (electron/player.mjs repairControls): with
    // the hang confirmed inside Riwaq's window it restarts MPV as it was
    // (notice "أعدنا تشغيل المشغل…"); unconfirmed, it reloads only the HUD
    // ("أعدنا تحميل أدوات التحكم…"); over MPV's own window it restarts in
    // the compatibility mode ("نعيد المشاهدة داخل رِواق…"). Any of them, or
    // a new MPV process, means the key reached Riwaq.
    const effects = [
      "أعدنا تشغيل المشغل",
      "أعدنا تحميل أدوات التحكم",
      "نعيد المشاهدة داخل رِواق",
    ];
    const recoveryNotice = async () => {
      const list = await notices();
      return Array.isArray(list)
        ? list.find(
            (n) => n.at >= pressed && effects.some((e) => n.text.includes(e)),
          )
        : null;
    };
    const observed = await until(
      async () => guard.state.release || (await recoveryNotice()),
      "",
      12000,
    ).catch(() => null);
    guard.requestRelease();
    const release = await until(
      () => guard.state.release,
      "no cleanup acknowledgement from the independent MPV guard",
      45000,
    );
    out.cleanup = release.cleanup;
    out.resumedAt = release.at - began;
    const effect = observed?.text
      ? observed
      : await until(recoveryNotice, "", 10000).catch(() => null);
    const evidence = effect
      ? { delivered: true, ms: effect.at - pressed, effect: effect.text }
      : { delivered: false };
    // Delivery is dated by the main-page event, independent of the
    // observation loop or a HUD reload that temporarily delays its reads.
    out.f8DuringHang =
      effect?.at < release.at ? evidence : { delivered: false };
    out.f8AfterResume =
      effect?.at >= release.at ? evidence : { delivered: false };
    const inputTimes = await within(
      app.evaluate(() => globalThis.riwaqF8Input),
      3000,
    );
    out.nativeF8 = Array.isArray(inputTimes)
      ? inputTimes
          .filter((at) => at >= pressed)
          .map((at) => ({
            ms: at - pressed,
            duringSuspension: at < release.at,
          }))
      : null;
    const list = await notices();
    out.notices = Array.isArray(list)
      ? list.map((n) => ({ ms: n.at - began, text: n.text }))
      : list;
    // The viewing after it: still active, paused state kept.
    let s = null;
    await until(
      async () => {
        const current = app
          .windows()
          .find((page) => !page.isClosed() && page.url().endsWith("#hud"));
        if (!current) return false;
        const candidate = await within(
          current.evaluate(() => window.riwaq.call("hudSnapshot")),
          1200,
        );
        if (candidate?.player) s = candidate.player;
        return (
          s?.active && s.pause && Math.abs(s.position - before.position) < 0.6
        );
      },
      "the replacement HUD reports the same paused viewing",
      15000,
    ).catch(() => {});
    out.after = s
      ? {
          active: s.active,
          pause: s.pause,
          position: s.position,
        }
      : s;
    out.pausedPositionPreserved =
      out.after?.active === true &&
      out.after.pause === true &&
      Math.abs(out.after.position - out.before.position) < 0.6;
    if (out.f8DuringHang.delivered)
      out.verdict = "F8 took effect during suspension";
    else if (out.f8AfterResume.delivered)
      out.verdict = "F8 took effect after resumption";
    else if (out.nativeF8?.length)
      out.verdict =
        "F8 arrived at Electron without an observed recovery effect";
    else
      out.verdict =
        "F8 was sent without observed Electron receipt or recovery effect";
    console.log(`${label}: ${out.verdict}`);
  } catch (error) {
    out.error = String(error?.stack || error);
    console.log(`FAIL ${label}: ${error.message}`);
  } finally {
    guard?.requestRelease();
    if (guard) {
      const release = await until(
        () => guard.state.release,
        "suspension cleanup did not acknowledge",
        45000,
      ).catch(() => null);
      out.cleanup ??= release?.cleanup || "unconfirmed";
    }
    save();
    await app.close().catch(() => {});
  }
}

try {
  for (const separate of [false, true]) {
    if (only && only !== (separate ? "separate" : "embedded")) continue;
    await layout(separate);
  }
} finally {
  fixture.server.close();
  save();
}
console.log(join(output, "result.json"));
process.exitCode =
  results.length &&
  results.every(
    (r) => !r.error && r.f8DuringHang.delivered && r.pausedPositionPreserved,
  )
    ? 0
    : 1;
