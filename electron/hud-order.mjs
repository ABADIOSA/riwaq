/**
 * Carries out one placement plan (core/window-life.mjs hudPolicy) on the
 * HUD's BrowserWindow: its topmost band, whether it is shown, and where it
 * stands in the order (Codex's 0.58 reviews, P2). Only plans that show the
 * HUD come here; a withdrawn HUD goes through placeHud's one withdrawal path.
 *
 * `owner` is the Electron media source ID ("window:<handle>:0") of Riwaq's
 * main window. BrowserWindow.moveAbove puts the HUD directly above it:
 * SetWindowPos after the window just above it, without activating anything.
 * MPV's window is never a target: over it the HUD is either raised while
 * Riwaq is in front (`stack: "top"`), left where it stands (`stack: null`),
 * or withdrawn (round 4: no "above MPV" placement while another program is
 * in front). No other window is moved.
 *
 * Electron is not imported, so tests drive this with a model of the window
 * order (tests/hud-order.test.mjs). Returns the steps taken.
 */
export function applyHudOrder(hud, plan, { owner } = {}) {
  const steps = [];
  if (plan.stack === "owner") {
    // Directly above the main window first, then out of the topmost band:
    // leaving it alone (HWND_NOTOPMOST) would put the HUD over every
    // normal window, the program in front included.
    if (owner) {
      try {
        hud.moveAbove(owner);
        steps.push("above-owner");
      } catch {
        /* That window is gone, or not a window on this platform. */
      }
    }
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
  }
  return steps;
}
