/**
 * Wires the main page's recovery (core/window-life.mjs PageRecovery) to a
 * BrowserWindow: a crash reloads the page, a long hang is asked about and,
 * when the viewer chooses, reloaded through an owned recovery that ends the
 * renderer, waits for its exit, reloads and waits for the load; nothing of
 * either runs once the window closes or the app begins to quit (issue #162;
 * Codex's 0.58 reviews, P1).
 *
 * Electron is passed in, not imported, so the wiring itself runs in tests
 * with fake windows, contents and dialogs (tests/page-recovery.test.mjs).
 */
import { PageRecovery } from "../core/window-life.mjs";

/**
 * @param {object} deps
 * @param {object} deps.window The main BrowserWindow.
 * @param {object} deps.dialog Electron's `dialog`.
 * @param {(text: string) => string} [deps.t] The interface's translation.
 * @param {() => boolean} [deps.foreground] Whether one of Riwaq's windows
 *   has the focus (main: `BrowserWindow.getFocusedWindow()`).
 * @param {(kind: string, data?: object) => void} [deps.log] The life log.
 * @param {(scope: string, message: string) => void} [deps.logError]
 * @param {() => void} deps.relaunch Restarts Riwaq (main: relaunch + quit).
 * @param {object} [deps.timers] Injected timers (tests).
 */
export function wirePageRecovery({
  window,
  dialog,
  t = (text) => text,
  foreground = () => true,
  log = () => {},
  logError = () => {},
  relaunch,
  timers,
}) {
  const contents = window.webContents;
  const target = { window, contents };
  const title = t("رِواق — Riwaq");
  const recovery = new PageRecovery({
    timers,
    log,
    alive: (who) =>
      !who.window.isDestroyed() &&
      !who.contents.isDestroyed() &&
      who.window.webContents === who.contents,
    // Never in front of another program: a question waits until Riwaq is
    // shown, not minimised, and has the focus (its window or the HUD).
    canAsk: () =>
      !window.isDestroyed() &&
      window.isVisible() &&
      !window.isMinimized() &&
      !!foreground(),
    // An explicit recovery ends the hung renderer, waits for that exit to
    // be reported, and only then reloads (core/window-life.mjs
    // PageRecovery.recover): reloading in the same breath was lost on
    // Windows and left the page crashed (Codex's second 0.58 review, P1).
    terminate: (who) => who.contents.forcefullyCrashRenderer(),
    crashed: (who) => who.contents.isCrashed(),
    reload: (who) => who.contents.reload(),
    // Without a parent window, so the question never disables or hides
    // behind the window it is about. The signal closes it when the page
    // answers again, crashes, is replaced, or Riwaq begins to quit.
    askReload: ({ signal }) =>
      dialog
        .showMessageBox({
          type: "warning",
          title,
          message: t("واجهة رِواق لا تستجيب"),
          detail: t(
            "قد تعود وحدها بعد لحظات. إعادة تحميل الواجهة لا توقف المشاهدة ولا التنزيلات، وكل بياناتك محفوظة.",
          ),
          buttons: [t("انتظر"), t("أعد تحميل الواجهة")],
          defaultId: 0,
          cancelId: 0,
          noLink: true,
          signal,
        })
        .then(({ response }) => response === 1),
    askRestart: ({ signal, why }) =>
      dialog
        .showMessageBox({
          type: "error",
          title,
          message:
            why === "failed"
              ? t("تعذّرت إعادة تحميل واجهة رِواق")
              : t("توقفت واجهة رِواق أكثر من مرة"),
          detail: t(
            "أعد تشغيل رِواق. إن تكرر ذلك، شغّل «تشخيص كامل» من الإعدادات وأرسل لنا التقرير.",
          ),
          buttons: [t("أعد تشغيل رِواق"), t("إغلاق")],
          defaultId: 0,
          cancelId: 1,
          noLink: true,
          signal,
        })
        .then(({ response }) => response === 0),
    relaunch,
  });
  recovery.attach(target);
  contents.on("render-process-gone", (_event, details) => {
    const reason = String(details?.reason || "");
    const action = recovery.gone(target, details);
    if (action === "reload" || action === "give-up")
      logError("window", `توقفت صفحة رِواق (${reason})`);
  });
  contents.on("unresponsive", () => {
    log("unresponsive");
    logError("window", "صفحة رِواق لا تستجيب");
    recovery.unresponsive(target);
  });
  contents.on("responsive", () => {
    const ms = recovery.responsive(target);
    if (ms !== null) log("responsive", { ms });
  });
  contents.on("did-finish-load", () => recovery.loaded(target));
  // A main-frame load that failed (not one a newer navigation aborted, -3).
  contents.on("did-fail-load", (_event, code, _text, _url, mainFrame) => {
    if (mainFrame !== false && code !== -3) recovery.loadFailed(target);
  });
  const front = () => recovery.foreground();
  window.on("focus", front);
  window.on("restore", front);
  window.on("show", front);
  // Closing the main window quits Riwaq (window-all-closed): nothing may
  // reload the page or ask about it from here on.
  window.on("close", () => recovery.shutdown());
  window.on("closed", () => recovery.detach(target));
  return recovery;
}
