import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  HUD_METHODS,
  HUD_REQUESTS,
  HudHealth,
  hudRect,
  hudVisible,
} from "../core/hud.mjs";
import { FAILOVER_LIMIT, nextSource, playableKeys } from "../core/failover.mjs";
import { DEFAULT_SETTINGS, safeSettings } from "../core/protocol.mjs";
import { Player } from "../electron/player.mjs";
import { inputConf } from "../core/hotkeys.mjs";

const preload = readFileSync(
  new URL("../electron/preload.cjs", import.meta.url),
  "utf8",
);

test("a loaded HUD must report this viewing and keep reporting before replacing fallback controls", () => {
  let now = 0;
  const health = new HudHealth({ now: () => now });
  const viewing = { active: true, videoId: "tt1" };
  assert.equal(health.usable(viewing), false);
  assert.equal(health.report(viewing, { active: true, videoId: "old" }), false);
  assert.equal(health.report(viewing, viewing), true);
  assert.equal(health.usable(viewing), true);
  assert.equal(health.usable({ active: true, videoId: "tt2" }), false);
  now = 3501;
  assert.equal(
    health.usable(viewing),
    false,
    "a frozen page releases fallback controls",
  );
  health.report(viewing, viewing);
  assert.equal(
    health.usable(viewing),
    true,
    "a recovered page can cover again",
  );
  health.reset();
  assert.equal(
    health.usable(viewing),
    false,
    "reload is not a working controller",
  );
  assert.equal(
    health.report(viewing, { active: false, videoId: "tt1" }),
    false,
  );
});

test("a new viewing keeps the HUD layout while its first report is on the way", () => {
  let now = 0;
  const health = new HudHealth({ now: () => now });
  const viewing = { active: true, videoId: "tt1" };
  // Between viewings the next one may start in the HUD layout.
  assert.equal(health.alive({ active: false }), true);
  health.reset(); // a viewing begins
  assert.equal(health.alive(viewing), true, "no flip to the fallback layout");
  assert.equal(health.usable(viewing), false, "but nothing covers MPV yet");
  now = 1000;
  health.report(viewing, viewing);
  assert.equal(health.usable(viewing), true);
  // A reply for another viewing never extends the grace.
  now = 2000;
  health.report(viewing, { active: true, videoId: "old" });
  now = 3600;
  assert.equal(health.alive(viewing), false, "silent past the grace");
  assert.equal(health.usable(viewing), false);
  // A frozen page loses the layout too, and gets it back when it reports.
  health.report(viewing, viewing);
  assert.equal(health.alive(viewing), true);
  now = 3600 + 3501;
  assert.equal(health.alive(viewing), false);
  const main = readFileSync(
    new URL("../electron/main.mjs", import.meta.url),
    "utf8",
  );
  // The theater layout follows the grace; a HUD that is missing or still
  // loading has no layout to keep (round 4: one decision, placeHud).
  // Round 5: decidePlacement returns it and runPlacement sets it.
  assert.match(
    main,
    /overlay:\n\s+exists &&\n\s+hudReady &&\n\s+windowOk &&\n\s+overlayEnabled\(\) &&\n\s+hudHealth\.alive\(state\),/,
  );
  assert.match(main, /overlay: \(on\) => player\?\.setOverlay\(on\),/);
});

test("F8 inside Riwaq's window reloads the HUD and leaves MPV alone", async () => {
  const events = [];
  const player = new Player({
    onState: () => {},
    onEvent: (e) => events.push(e),
  });
  player.state = { active: true, separate: false, position: 42 };
  let restarted = 0;
  player.restartSafe = async () => restarted++;
  await player.command({ action: "repairControls" });
  assert.deepEqual(events, [{ type: "reloadControls" }]);
  assert.equal(
    restarted,
    0,
    "no compatibility restart for an embedded picture",
  );
  const main = readFileSync(
    new URL("../electron/main.mjs", import.meta.url),
    "utf8",
  );
  const branch = main.slice(main.indexOf('event.type === "reloadControls"'));
  assert.match(
    branch.slice(0, 200),
    /closeHud\("reload-controls"\);\s*ensureHud\(\);/,
  );
});

test("Escape stops MPV's separate window even when Riwaq stayed full screen", () => {
  let stopped = 0,
    escaped = 0;
  const player = new Player({ onState: () => {}, onEscape: () => escaped++ });
  player.stop = () => stopped++;
  player.state = { active: true, separate: true, fullscreen: true };
  player.message("riwaq-stop");
  assert.equal(stopped, 1);
  assert.equal(escaped, 0, "the window behind MPV does not receive Escape");
  player.state.separate = false;
  player.message("riwaq-stop");
  assert.equal(escaped, 1, "embedded playback keeps its full-screen exit");
});

test("F8 recovers controls inside Riwaq from the same position without saving HDR preferences", async () => {
  const settings = { ...DEFAULT_SETTINGS, hdrMode: "window", rtxUpscale: true };
  const events = [];
  const player = new Player({
    onState: () => {},
    onEvent: (e) => events.push(e),
  });
  player.state = { active: true, separate: true, position: 42 };
  player.lastStart = {
    settings,
    url: "http://127.0.0.1/video",
    separate: true,
  };
  let start;
  player.start = async (args) => {
    start = args;
    events.push({ type: "start" });
    return args;
  };
  await player.command({ action: "repairControls" });
  assert.equal(start.start, 42);
  assert.equal(start.separate, false);
  assert.equal(start.settings.hdrMode, "tonemap");
  assert.equal(settings.hdrMode, "window");
  assert.equal(settings.rtxUpscale, true);
  // Main hears the recovery before the restart begins, and makes the
  // controls window again for the viewing inside Riwaq (0.58 round 5): the
  // HUD that lay over MPV's on-top window never carries over to the main
  // window, so the restarted viewing's first click lands on a fresh HUD as
  // at any new viewing.
  assert.deepEqual(events, [{ type: "recoverControls" }, { type: "start" }]);
  assert.match(inputConf(), /F8 script-message riwaq-controls/);
  const main = readFileSync(
    new URL("../electron/main.mjs", import.meta.url),
    "utf8",
  );
  const branch = main.slice(main.indexOf('event.type === "recoverControls"'));
  const body = branch.slice(0, branch.indexOf("return;"));
  assert.match(body, /closeHud\("recover"\);\s*ensureHud\(\);/);
  assert.match(body, /transitions\.add\("recover"/);
  // Never a saved setting: the notice says this viewing only.
  assert.doesNotMatch(body, /client\.settings|persist\(|hdrMode/);
});

test("the HUD sits exactly over the video surface in screen DIPs", () => {
  const content = { x: 100, y: 50, width: 1440, height: 900 };
  assert.deepEqual(
    hudRect({ content, surface: { x: 0, y: 0, width: 1440, height: 900 } }),
    { x: 100, y: 50, width: 1440, height: 900 },
  );
  // CSS pixels are scaled by the page zoom.
  assert.deepEqual(
    hudRect({
      content,
      surface: { x: 24, y: 78, width: 1000, height: 500 },
      zoom: 1.25,
    }),
    { x: 130, y: 148, width: 1250, height: 625 },
  );
  // Never past the window's edge.
  const clipped = hudRect({
    content,
    surface: { x: 0, y: 0, width: 5000, height: 5000 },
  });
  assert.equal(clipped.width, 1440);
  assert.equal(clipped.height, 900);
  assert.equal(hudRect({ content, surface: null }), null);
  assert.equal(
    hudRect({ content, surface: { x: 0, y: 0, width: 10, height: 10 } }),
    null,
    "a sliver of surface gets no HUD",
  );
});

test("the HUD shows only for a visible, full-size viewing", () => {
  const base = {
    enabled: true,
    player: { active: true, pip: false },
    surfaceVisible: true,
    minimized: false,
  };
  assert.equal(hudVisible(base), true);
  assert.equal(hudVisible({ ...base, enabled: false }), false);
  assert.equal(hudVisible({ ...base, player: { active: false } }), false);
  assert.equal(
    hudVisible({ ...base, player: { active: true, pip: true } }),
    false,
    "the mini player keeps its own controls",
  );
  assert.equal(
    hudVisible({ ...base, surfaceVisible: false }),
    false,
    "a dialog in the main window hides the HUD with the video",
  );
  assert.equal(hudVisible({ ...base, minimized: true }), false);
});

test("the HUD page gets a narrower bridge than the main window", () => {
  for (const method of HUD_METHODS)
    assert.ok(
      preload.includes(`"${method}"`),
      `${method} must exist in the preload allowlist`,
    );
  for (const sensitive of [
    "backupExport",
    "backupRestore",
    "providerSave",
    "login",
    "install",
    "liveSourceAdd",
    "openUpdate",
    "copyThemeCode",
    "profileSwitch",
    "hudPanel",
  ])
    assert.ok(!HUD_METHODS.has(sensitive), `${sensitive} stays main-only`);
  assert.deepEqual([...HUD_REQUESTS].sort(), [
    "episode",
    "next",
    "previous",
    "settings",
  ]);
  assert.match(preload, /"hudCommand"/);
});

test("failover plays the next ranked playable source, and gives up", () => {
  const result = {
    streams: [
      { key: "a", supported: true },
      { key: "yt", supported: true, external: true },
      { key: "b", supported: false },
      { key: "c", supported: true },
      { key: "d", supported: true },
      { key: "e", supported: true },
      { key: "f", supported: true },
    ],
  };
  const ranked = playableKeys(result);
  assert.deepEqual(ranked, ["a", "c", "d", "e", "f"]);
  assert.equal(nextSource(ranked, new Set(["a"])), "c");
  assert.equal(nextSource(ranked, new Set(["a", "c"])), "d");
  assert.equal(
    nextSource(ranked, new Set(["a", "c", "d", "e"])),
    null,
    `no more than ${FAILOVER_LIMIT} failures per title`,
  );
  assert.equal(nextSource([], new Set(["a"])), null);
  assert.equal(nextSource(undefined, new Set(["a"])), null);
});

test("the overlay, failover and HUD settings default on and validate", () => {
  assert.equal(DEFAULT_SETTINGS.playerOverlay, true);
  assert.equal(DEFAULT_SETTINGS.autoFailover, true);
  const off = safeSettings(
    { playerOverlay: false, autoFailover: false },
    DEFAULT_SETTINGS,
  );
  assert.equal(off.playerOverlay, false);
  assert.equal(off.autoFailover, false);
  assert.equal(
    safeSettings({ playerOverlay: "no" }, DEFAULT_SETTINGS).playerOverlay,
    true,
  );
});

test("with the HUD drawing controls, MPV's own controller stays hidden", () => {
  const sent = [];
  const states = [];
  const player = new Player({ onState: (s) => states.push({ ...s }) });
  player.send = (c) => sent.push(c);
  player.state = { active: true, pip: false, fullscreen: true };
  player.setOverlay(true);
  assert.equal(player.state.overlay, true);
  assert.deepEqual(sent.at(-1), [
    "script-message",
    "osc-visibility",
    "never",
    "no-osd",
  ]);
  assert.equal(states.length, 1);
  player.setOverlay(true);
  assert.equal(states.length, 1, "no change, no event");
  player.setOverlay(false);
  assert.equal(sent.at(-1)[2], "auto", "full screen without HUD uses MPV's");
  // The overlay state carries over to the next viewing.
  player.state = { active: false };
  player.setOverlay(true);
  assert.equal(player.overlay, true);
});

test("main never sends to a page that is already gone (issue #82)", () => {
  // Closing the window during a viewing destroyed its contents first; the
  // HUD it owns then closed and reported the viewing to them, and the
  // uncaught "Object has been destroyed" left Riwaq half closed.
  const main = readFileSync(
    new URL("../electron/main.mjs", import.meta.url),
    "utf8",
  );
  const sendTo = main.slice(main.indexOf("function sendTo("));
  assert.match(
    sendTo.slice(0, 300),
    /win\.isDestroyed\(\) \|\| win\.webContents\.isDestroyed\(\)/,
  );
  assert.match(sendTo.slice(0, 400), /try \{[\s\S]*?catch/);
  // Every send goes through it.
  assert.equal(main.match(/webContents\.send\(/g).length, 1);
  const emit = main.slice(main.indexOf("const emit = "));
  assert.match(emit.slice(0, 200), /sendTo\(window, name, data\)/);
  // The HUD gets the same events, with the slim state it reads.
  assert.match(
    emit.slice(0, 260),
    /sendTo\(hud, name, name === "state" \? hudState\(data\) : data\)/,
  );
});

test("a built-in torrent's start reaches both pages only during its viewing", () => {
  const states = [];
  const player = new Player({ onState: (s) => states.push({ ...s }) });
  player.setTorrentStatus({ metadata: false, peers: 0, down: 0, bytes: 0 });
  assert.equal(states.length, 0, "no viewing, nothing reported");
  player.state = { active: true, loading: true, torrent: null };
  player.setTorrentStatus({ metadata: true, peers: 4, down: 10, bytes: 1 });
  assert.equal(states.at(-1).torrent.peers, 4);
  player.setTorrentStatus(null);
  assert.equal(states.at(-1).torrent, null);
});
