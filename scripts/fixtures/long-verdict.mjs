// The verdict of one long minimised spell (issue #162,
// scripts/test-long-minimized.mjs), apart from the Windows harness so Linux
// can test it. Round 7 (Codex's acceptance for a dedicated session): the
// first press after the legitimate restore must reach the intended window,
// do what it was for, and, in a traced viewing run, be seen by the page in
// a fresh report from the same HUD generation and viewing. Every failed
// condition is named, so a FAIL says which layer lost the press.

/** A spell this long runs only where the operator says the session is dedicated. */
export const DEDICATED_FROM_MS = 10 * 60000;

/**
 * Whether the harness may start: a spell of `holdMs` or longer needs the
 * operator's `--dedicated` statement (never the owner's active session).
 */
export function mayStart({ holdMs, dedicated }) {
  if (!Number.isFinite(holdMs) || holdMs <= 0)
    return { ok: false, reason: "minutes" };
  if (holdMs >= DEDICATED_FROM_MS && !dedicated)
    return { ok: false, reason: "needs-dedicated-session" };
  return { ok: true };
}

export function longVerdict({
  mode,
  trace,
  foreign,
  windowEventsAvailable,
  unexpectedRestore,
  unexpectedEvents,
  observations,
  firstInput,
  pausedAfterRestore,
  viewing,
}) {
  const reasons = [];
  const viewingRun = mode !== "browse";
  if (!windowEventsAvailable) reasons.push("window-events-unavailable");
  if (unexpectedRestore) reasons.push("unexpected-restore");
  if (unexpectedEvents) reasons.push("unexpected-event");
  if (
    foreign &&
    !(observations || []).every((o) => o.foreground === "independent")
  )
    reasons.push("independent-lost-foreground");
  if (!firstInput?.sent) reasons.push("first-press-not-sent");
  else if (firstInput.hit !== (viewingRun ? "hud" : "main"))
    reasons.push("first-press-missed-window");
  if (!firstInput?.acted) reasons.push("first-press-did-not-act");
  if (viewingRun) {
    if (!pausedAfterRestore) reasons.push("not-paused-after-restore");
    if (viewing?.active !== true) reasons.push("viewing-ended");
    if (trace) {
      const layers = firstInput?.layers;
      if (!layers?.sameHud) reasons.push("hud-changed");
      else if (!layers.sameDocument) reasons.push("hud-page-reloaded");
      else if (layers.page?.verdict !== "seen")
        reasons.push(`page-${layers.page?.verdict || "unreported"}`);
    }
  }
  return { pass: reasons.length === 0, reasons };
}
