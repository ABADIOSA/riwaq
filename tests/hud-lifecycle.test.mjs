import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { frontRole, hudPolicy } from "../core/window-life.mjs";

// 0.58 round 4: the HUD's lifecycle is one decision (core/window-life.mjs
// hudPolicy) fed by Win32's foreground (frontRole), and stale work from a
// replaced HUD never touches the new one. main.mjs needs Electron, so its
// wiring is read as source (the repository's practice for main); the
// decision itself is exercised against a window-order model in
// tests/hud-order.test.mjs. Native acceptance is Windows-only:
// scripts/test-hud-order-native.mjs and scripts/test-player-hud.mjs.

const read = (p) =>
  readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const main = read("../electron/main.mjs");
const between = (from, to) => {
  const a = main.indexOf(from);
  assert.ok(a >= 0, from);
  const b = main.indexOf(to, a + from.length);
  assert.ok(b > a, to);
  return main.slice(a, b);
};

test("frontRole names Riwaq's windows by handle, its dialogs by process, and nothing else as Riwaq", () => {
  const ids = { main: 10n, hud: 20n, mpv: 30n, own: 100 };
  assert.equal(frontRole({ ...ids, handle: null }), "none");
  assert.equal(frontRole({ ...ids, handle: 0n }), "none");
  assert.equal(frontRole({ ...ids, handle: 20n, pid: 100 }), "hud");
  assert.equal(frontRole({ ...ids, handle: 10n, pid: 100 }), "main");
  // MPV's window is another process; only the viewing's own window counts.
  assert.equal(frontRole({ ...ids, handle: 30n, pid: 555 }), "mpv");
  assert.equal(
    frontRole({ ...ids, mpv: null, handle: 30n, pid: 555 }),
    "other",
  );
  assert.equal(frontRole({ ...ids, handle: 40n, pid: 100 }), "riwaq");
  assert.equal(frontRole({ ...ids, handle: 40n, pid: 556 }), "other");
  // A HUD that is gone never matches a reused handle value.
  assert.equal(frontRole({ ...ids, hud: null, handle: 20n, pid: 7 }), "other");
});

test("every event of a HUD window counts only while it is the current HUD", () => {
  const ensure = between("function ensureHud() {", "function closeHud(");
  assert.match(
    ensure,
    /const current = \(\) => hud === own && !own\.isDestroyed\(\);/,
  );
  for (const event of [
    'own.webContents.on("did-start-loading", () => {\n    if (!current()) return;',
    'own.webContents.on("did-finish-load", () => {\n    if (!current()) return;',
    'own.webContents.on("render-process-gone", () => {\n    if (current()) closeHud("renderer-gone");',
    'own.on("show", () => {\n    if (!current() || hudKeeper.appeared() !== "stale") return;',
    'own.on("blur", () => {\n    if (current()) setTimeout(followFront, 0);',
    'own.on("closed", () => {\n    if (hud !== own) return;',
  ])
    assert.ok(ensure.includes(event), event);
  assert.match(
    ensure,
    /\.catch\(\(\) => \{\n\s+if \(current\(\)\) closeHud\("load-failed"\);\n\s+\}\);/,
  );
  // No handler of the HUD's reaches the global window through `hud.` alone.
  assert.doesNotMatch(ensure, /\bhud\.(webContents\.)?on\(/);
  // Nothing creates a HUD while quitting.
  assert.match(ensure, /if \(hudClosing \|\| !overlayEnabled\(\)/);
});

test("closeHud stops the old HUD's events first and hands the front back only from the HUD", () => {
  const close = between("function closeHud(", "function hudFront(");
  // The global is cleared before the window is destroyed, so its own
  // "closed" (sync or late) finds another HUD, or none, and does nothing.
  assert.ok(close.indexOf("hud = null;") < close.indexOf("own.destroy();"));
  assert.match(
    close,
    /if \(front === "hud" && !hudClosing\) handFront\(\);\n\s+own\.destroy\(\);/,
  );
  assert.match(close, /player\?\.setCovered\(false\);/);
  const hand = between("function handFront() {", "function followFront() {");
  assert.match(
    hand,
    /!hudClosing &&\n\s+window &&\n\s+!window\.isDestroyed\(\) &&\n\s+window\.isVisible\(\) &&\n\s+!window\.isMinimized\(\)\n\s+\)\n\s+window\.focus\(\);/,
  );
  // handFront is called from exactly two places: closeHud and the one
  // withdrawal path.
  assert.equal(main.match(/handFront\(\);/g).length, 2);
});

test("placeHud has one withdrawal path; a loading HUD is withdrawn, not left on screen", () => {
  const place = between(
    'function placeHud(origin = "update") {',
    "function reconcileWindow(",
  );
  // The round-3 early return that left a loading HUD visible is gone.
  assert.doesNotMatch(place, /!hudReady \|\|/);
  assert.match(place, /loaded: hudReady,/);
  assert.match(place, /closing: hudClosing \|\| !windowOk,/);
  assert.equal(place.match(/hud\.hide\(\)/g).length, 1);
  assert.match(
    place,
    /function withdrawHud\(plan, handoff = plan\.handoff\) \{/,
  );
  // Round 5: every placement runs through core/transition.mjs runPlacement
  // (an overtaken placement stops; the foreground is read again before the
  // focus and the handoff).
  assert.match(place, /const result = runPlacement\(placements, \{/);
  assert.match(place, /decide: decidePlacement,/);
  assert.match(
    place,
    /withdraw: \(plan, handoff\) => withdrawHud\(plan, handoff\),/,
  );
  // Who is in front is never read from Electron's flags inside placeHud.
  assert.doesNotMatch(place, /isFocused\(\)/);
  // The decision is kept for the diagnostic: words and flags only.
  assert.match(
    place,
    /hudDecision = \{\n\s+show: plan\.show,\n\s+reason: plan\.reason,\n\s+front,\n\s+focus: plan\.focus,\n\s+handoff: plan\.handoff,\n\s+at: Date\.now\(\),\n\s+\};/,
  );
});

test("quitting or closing the window withdraws the HUD for good", () => {
  assert.match(
    main,
    /app\.on\("before-quit", \(event\) => \{[\s\S]{0,600}hudClosing = true;/,
  );
  assert.match(
    main,
    /window\.on\("close", \(\) => \{\n\s+playbackRequest\.cancel\(\);[\s\S]{0,300}hudClosing = true;/,
  );
  const reconcile = between("function reconcileWindow(", "const restoreProbe");
  assert.match(
    reconcile,
    /if \(hudClosing \|\| !window \|\| window\.isDestroyed\(\)/,
  );
  const plan = hudPolicy({ closing: true, needed: true, front: "hud" });
  assert.equal(plan.show, false);
  assert.equal(plan.handoff, false);
});

test("the separate HUD follows the front at a blur and every 400 ms, never through MPV's window", () => {
  assert.match(main, /setInterval\(followFront, 400\);/);
  assert.match(
    main,
    /window\.on\("blur", \(\) => \{\n\s+windowTransition\("blur"\);\n\s+windowDrag\(\{ phase: "end" \}\);[\s\S]{0,200}setTimeout\(followFront, 0\);/,
  );
  // No placement stacks the HUD relative to MPV's window any more.
  assert.doesNotMatch(main, /mpv: native\?\.sourceId/);
  const order = read("../electron/hud-order.mjs");
  assert.doesNotMatch(order, /above\(mpv|stack === "mpv"/);
});

test("the Win32 foreground read is read-only and bounded to Riwaq's and its MPV's windows", () => {
  const host = read("../electron/video-host.mjs");
  const fg = host.slice(
    host.indexOf("export function foregroundWindow"),
    host.indexOf("let mpvWindow"),
  );
  assert.match(fg, /const handle = foreground\(\);/);
  assert.match(fg, /pid: processOf\(handle\)/);
  assert.doesNotMatch(fg, /move\(|show\(|showAsync\(|setStyle\(|destroy\(/);
  // No hooks, no activation of other windows, no input attachment.
  assert.doesNotMatch(
    host,
    /SetWinEventHook|SetWindowsHookEx|AttachThreadInput|keybd_event|SendInput/,
  );
  // Round 6: the one activation is Riwaq's own MPV window, re-found for the
  // viewing's process, shown and not minimised (activateMpvWindow), called
  // only after mpvMayActivate read Riwaq in front; nothing else activates.
  assert.equal(host.match(/SetForegroundWindow/g)?.length, 1);
  assert.equal(host.match(/setForeground\(/g)?.length, 1);
  const activate = host.slice(
    host.indexOf("export function activateMpvWindow("),
    host.indexOf("export class VideoHost"),
  );
  assert.match(
    activate,
    /const h = ownedMpvWindow\(pid\);\n\s+if \(!h \|\| !isVisible\(h\) \|\| isIconic\(h\)\) return "missing";\n\s+setForeground\(h\);/,
  );
  assert.match(activate, /foreground\(\) === h \? "activated" : "refused"/);
  // MPV's window is recognised by the viewing's own process only.
  assert.match(host, /if \(ownedBy\(h, pid\)\) \{/);
});

test("the diagnostic reports who is in front and why the HUD stepped aside, in words only", () => {
  const state = between(
    "function controlsState() {",
    "async function diagnostics()",
  );
  for (const field of [
    "topmost: exists && hud.isAlwaysOnTop(),",
    'front: exists ? hudFront(native) : "none",',
    "decision: hudDecision,",
    "generation: hudGeneration,",
    "closing: hudClosing,",
    "recoveryMayAsk: recoveryMayAsk(),",
  ])
    assert.ok(state.includes(field), field);
  // No handle, path or address leaves main.
  assert.doesNotMatch(state, /hudHandle|getNativeWindowHandle|sourceId/);
  const diagnose = read("../electron/diagnose.mjs");
  assert.match(diagnose, /c\.decision\?\.reason === "other-front"/);
});

test("the MPV hang probe only reads what Windows knows: no message is sent to MPV's thread", () => {
  // Round 4: a WM_NULL send from main would be a synchronous call into MPV's
  // thread, whose window shares Riwaq's input queue; the probe stays on
  // IsHungAppWindow and stays a diagnostic (scripts/test-hang-signals-native
  // .mjs measures what each signal sees).
  const host = read("../electron/video-host.mjs");
  assert.doesNotMatch(host, /SendMessage|PostMessage|SendNotifyMessage/);
  const hung = host.slice(
    host.indexOf("  childHung(pid) {"),
    host.indexOf("  hide() {"),
  );
  assert.match(hung, /ownedBy\(child, pid\) && isHung\(child\)/);
  const player = read("../electron/player.mjs");
  const check = player.slice(
    player.indexOf("  checkHang() {"),
    player.indexOf("  interruptHang() {"),
  );
  assert.match(check, /if \(verdict\) this\.onHung\?\.\(verdict\);/);
  assert.doesNotMatch(check, /restart|stop\(|kill|terminate/i);
});
