// Whether the recovery key (F8) reaches Riwaq while its own MPV is really
// hung (Codex's second 0.58 review: "F8 during a real MPV hang is not yet
// proven"). Windows, real Electron, bundled MPV, a local synthetic source.
//
// The hang: the test suspends the MPV process this viewing started
// (NtSuspendProcess on a process it verified is Riwaq's MPV child), so its
// window stops pumping messages; IsHungAppWindow reports it after about five
// seconds and Riwaq's probe needs three samples two seconds apart. Bounded
// and always undone: every suspension is resumed in `finally`, by a 40 s
// watchdog, on exit and on Ctrl+C. Nothing else is suspended or killed by
// the test.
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
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import koffi from "koffi";
import {
  addonServer,
  clickAt,
  delay,
  foreground,
  hudPage,
  keyPress,
  launchRiwaq,
  loadPlaywright,
  mediaFixture,
  mpvPids,
  screenPoint,
  startViewing,
  until,
  windowHandles,
} from "./native-fixture.mjs";

const output = resolve(".cache/mpv-hang-f8");
mkdirSync(output, { recursive: true });
const kernel32 = koffi.load("kernel32.dll");
const ntdll = koffi.load("ntdll.dll");
const openProcess = kernel32.func(
  "void * __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)",
);
const closeHandle = kernel32.func("bool __stdcall CloseHandle(void *h)");
const ntSuspend = ntdll.func("int32 __stdcall NtSuspendProcess(void *h)");
const ntResume = ntdll.func("int32 __stdcall NtResumeProcess(void *h)");
const PROCESS_SUSPEND_RESUME = 0x0800;

// Every suspension this test made, undone exactly once.
const held = new Map();
function suspendPid(pid) {
  const h = openProcess(PROCESS_SUSPEND_RESUME, false, pid);
  if (!h) throw new Error(`cannot open MPV ${pid}`);
  const status = ntSuspend(h);
  if (status !== 0) {
    closeHandle(h);
    throw new Error(`NtSuspendProcess ${status}`);
  }
  held.set(pid, h);
}
function resumeAll() {
  for (const [pid, h] of held) {
    try {
      ntResume(h);
      closeHandle(h);
    } catch {}
    held.delete(pid);
  }
}
process.on("exit", resumeAll);
process.on("SIGINT", () => {
  resumeAll();
  process.exit(130);
});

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

async function layout(separate) {
  const label = separate ? "separate" : "embedded";
  const out = { layout: label };
  results.push(out);
  const { app, main, call } = await launchRiwaq(
    playwright,
    join(output, `profile-${label}-${Date.now()}`),
  );
  let watchdog;
  try {
    await call("settings", {
      hdrMode: "window",
      autoFullscreen: false,
      playerOverlay: true,
      seekThumbnails: "off",
    });
    await call("install", { url: fixture.base + "/manifest.json" });
    const hud = await hudPage(app, main);
    await startViewing(call, { separate });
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
    const electronPid = app.process().pid;
    const [mpv] = mpvPids(electronPid);
    out.mpvPid = mpv;
    if (!mpv) throw new Error("no MPV child of Riwaq's main process");
    // The keyboard goes to the HUD: a real click on its title, with Windows
    // hit-testing the HUD first.
    const w = await windowHandles(app);
    const title = await screenPoint(
      app,
      hud,
      hud.locator(".hud-title").first(),
    );
    const click = await clickAt(title, w.hud);
    out.hudFocused = await until(
      () => foreground() === w.hud,
      "the HUD has the keyboard",
      5000,
    ).catch(() => false);
    out.focusClick = click.sent;

    // --- the hang ---------------------------------------------------------
    const began = Date.now();
    suspendPid(mpv);
    // 20 s for the report, 15 s for F8: the watchdog ends it at 40 s.
    watchdog = setTimeout(resumeAll, 40000);
    out.suspendedAt = 0;
    // The probe: three fresh samples of IsHungAppWindow (embedded only).
    const hungText = "نافذة المشغل لا تستجيب";
    const reported = await until(
      async () => {
        const list = await notices();
        return (
          Array.isArray(list) && list.find((n) => n.text.includes(hungText))
        );
      },
      "",
      separate ? 14000 : 20000,
    ).catch(() => null);
    out.hangReported = reported ? reported.at - began : null;
    // Who still answers while MPV is suspended.
    out.mainAnswers = (await within(call("diagnostics"), 3000)) !== "timeout";
    out.hudAnswers =
      (await within(
        hud.evaluate(() => 1),
        3000,
      )) === 1;
    // F8 on the focused HUD, during the hang.
    out.foregroundAtF8 = foreground() === w.hud ? "riwaq-hud" : foreground();
    const pressed = Date.now();
    await keyPress(0x77); // VK_F8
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
    const restarted = async () => {
      const now = mpvPids(electronPid);
      if (now.length && !now.includes(mpv)) return `new MPV ${now[0]}`;
      const list = await notices();
      const hit = Array.isArray(list)
        ? list.find(
            (n) => n.at >= pressed && effects.some((e) => n.text.includes(e)),
          )
        : null;
      return hit ? hit.text : null;
    };
    const during = await until(restarted, "", 15000).catch(() => null);
    out.f8DuringHang = during
      ? { delivered: true, ms: Date.now() - pressed, effect: during }
      : { delivered: false };
    resumeAll();
    clearTimeout(watchdog);
    out.resumedAt = Date.now() - began;
    if (!during) {
      // Held back by a shared input queue, or lost?
      const after = await until(restarted, "", 10000).catch(() => null);
      out.f8AfterResume = after
        ? { delivered: true, ms: Date.now() - pressed, effect: after }
        : { delivered: false };
    }
    const list = await notices();
    out.notices = Array.isArray(list)
      ? list.map((n) => ({ ms: n.at - began, text: n.text }))
      : list;
    // The viewing after it: still active, paused state kept.
    const s = await within(
      hud.evaluate(() => window.riwaq.call("hudSnapshot")),
      5000,
    ).catch(() => null);
    out.after = s?.player
      ? { active: s.player.active, pause: s.player.pause }
      : s;
    out.verdict = !separate
      ? out.f8DuringHang.delivered
        ? "F8 reached Riwaq during the hang"
        : out.f8AfterResume?.delivered
          ? "F8 was held back until MPV resumed (shared input queue)"
          : "F8 did not reach Riwaq"
      : out.f8DuringHang.delivered
        ? "control: F8 reached Riwaq"
        : "control: F8 did not reach Riwaq";
    console.log(`${label}: ${out.verdict}`);
  } catch (error) {
    out.error = String(error?.stack || error);
    console.log(`FAIL ${label}: ${error.message}`);
  } finally {
    clearTimeout(watchdog);
    resumeAll();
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
  resumeAll();
  fixture.server.close();
  save();
}
console.log(join(output, "result.json"));
process.exitCode = results.some((r) => r.error) ? 1 : 0;
