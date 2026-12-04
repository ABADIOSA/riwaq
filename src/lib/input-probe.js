/**
 * What the HUD page itself received (0.58 round 5): one layer of the input
 * record main keeps for the diagnostic (core/transition.mjs
 * cleanInputReport). Counts of pointer presses, releases, clicks and keys,
 * how long ago the last press was, whether the document is visible and
 * focused, and whether the last frame callback ran. No positions, targets
 * or keys are kept. The listeners are passive, in the capture phase, and
 * change nothing the controls do.
 */
const counts = { down: 0, up: 0, click: 0, key: 0 };
let lastDown = 0;
let frameAsked = 0;
let frameSeen = 0;
// Round 6: the report's own number on this page, so a reader can tell a
// newer report that still shows no press (the press never reached the
// page) from no newer report yet (the heartbeat is late).
let sequence = 0;
let installed = false;

export function installInputProbe(target = window) {
  if (installed || !target?.addEventListener) return;
  installed = true;
  const options = { capture: true, passive: true };
  target.addEventListener(
    "pointerdown",
    () => {
      counts.down += 1;
      lastDown = Date.now();
    },
    options,
  );
  target.addEventListener("pointerup", () => (counts.up += 1), options);
  target.addEventListener("click", () => (counts.click += 1), options);
  target.addEventListener("keydown", () => (counts.key += 1), options);
}

/**
 * The report sent with each heartbeat. Asks for one frame callback per
 * report (never a loop): `frame` says whether the one asked at the previous
 * report ran.
 */
export function inputReport(doc = document, raf = requestAnimationFrame) {
  const frame = frameAsked === 0 || frameSeen >= frameAsked;
  const ask = ++frameAsked;
  try {
    raf(() => {
      frameSeen = Math.max(frameSeen, ask);
    });
  } catch {
    /* No frames here (a test page). */
  }
  sequence += 1;
  return {
    ...counts,
    seq: sequence,
    lastDownMs: lastDown ? Date.now() - lastDown : null,
    visible: doc?.visibilityState === "visible",
    focused: !!doc?.hasFocus?.(),
    frame,
  };
}
