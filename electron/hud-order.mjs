/**
 * Carries out one placement plan (core/window-life.mjs hudOrderPlan) on the
 * HUD's BrowserWindow: its topmost band, whether it is shown, and where it
 * stands in the order (Codex's 0.58 reviews, P2). Only plans that show the
 * HUD come here; a withdrawn HUD goes through placeHud's hiding path.
 *
 * `owner` and `mpv` are Electron media source IDs ("window:<handle>:0") of
 * Riwaq's main window and MPV's own window. BrowserWindow.moveAbove puts the
 * HUD directly above that window: SetWindowPos after the window just above
 * it, without activating anything, and nothing when the HUD is already
 * there. Neither window is moved.
 *
 * Electron is not imported, so tests drive this with a model of the window
 * order (tests/hud-order.test.mjs). Returns the steps taken.
 */
export function applyHudOrder(hud, plan, { owner, mpv } = {}) {
  const steps = [];
  const above = (id, name) => {
    if (!id) return;
    try {
      hud.moveAbove(id);
      steps.push(`above-${name}`);
    } catch {
      /* That window is gone, or not a window on this platform. */
    }
  };
  if (plan.stack === "owner") {
    // Directly above the main window first, then out of the topmost band:
    // leaving it alone (HWND_NOTOPMOST) would put the HUD over every
    // normal window, the program in front included.
    above(owner, "owner");
    if (hud.isAlwaysOnTop()) {
      hud.setAlwaysOnTop(false);
      steps.push("normal");
    }
    if (!hud.isVisible()) {
      hud.showInactive();
      steps.push("show");
    }
    return steps;
  }
  if (plan.topmost && !hud.isAlwaysOnTop()) {
    hud.setAlwaysOnTop(true, "screen-saver");
    steps.push("topmost");
  }
  if (!hud.isVisible()) {
    hud.showInactive();
    steps.push("show");
  }
  if (plan.stack === "top") {
    hud.moveTop();
    steps.push("top");
  } else if (plan.stack === "mpv") above(mpv, "mpv");
  return steps;
}
