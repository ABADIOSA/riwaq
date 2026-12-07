import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIO_PROFILES,
  EQ_BANDS,
  audioArgs,
  audioFilters,
  cleanAudioDevice,
  hdrMode,
  hdrSignal,
  separateWindow,
  bufferArgs,
  bufferMiB,
  sourceTags,
  hwdecValue,
  liveTuning,
  parseAudioDevices,
  profileChain,
  qualityChips,
  rtxFilters,
  videoArgs,
  VOLUME_MAIN_SHARE,
  volumeAt,
  volumeRatio,
} from "../core/player-tuning.mjs";
import { DEFAULT_SETTINGS, safeSettings } from "../core/protocol.mjs";
import { Player, playerArgs, safeVideo } from "../electron/player.mjs";
import { collectBackup, restoreState } from "../core/backup.mjs";
import { mpvLogProblems } from "../core/diagnose.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SEPARATE_HIDDEN, hudVisible, separateRect } from "../core/hud.mjs";

test("every sound profile has one gain per band, and the filter is built from them", () => {
  for (const [id, profile] of Object.entries(AUDIO_PROFILES)) {
    assert.equal(profile.gains.length, EQ_BANDS.length, id);
    const chain = profileChain(id);
    for (const [index, gain] of profile.gains.entries())
      assert.equal(
        chain.includes(`f=${EQ_BANDS[index]}:t=o:w=1.2:g=${gain}`),
        gain !== 0,
        `${id} band ${EQ_BANDS[index]}`,
      );
  }
  assert.equal(profileChain("flat"), "");
  assert.equal(profileChain("nonsense"), "", "an unknown profile is flat");
  assert.match(profileChain("night"), /acompressor=/);
  assert.doesNotMatch(profileChain("bass"), /acompressor/);
});

test("audio filters are labelled, so a change replaces rather than stacks", () => {
  assert.equal(audioFilters({}), "");
  assert.equal(
    audioFilters({ audioNormalize: true }),
    "@riwaqnorm:lavfi=[dynaudnorm=f=150:g=15:p=0.9]",
  );
  const both = audioFilters({ audioProfile: "voice", audioNormalize: true });
  assert.match(both, /^@riwaqeq:lavfi=\[equalizer=f=60.*\],@riwaqnorm:/);
});

test("the sound's start-up options: ceiling, filters, downmix and output", () => {
  assert.deepEqual(audioArgs({}), ["--volume-max=150", "--volume=100"]);
  assert.deepEqual(audioArgs({ volumeMax: 999 }), [
    "--volume-max=150",
    "--volume=100",
  ]);
  const args = audioArgs({
    volumeMax: 300,
    audioDownmix: true,
    audioDevice: "wasapi/{0.0.0.00000000}.{abc-123}",
  });
  assert.deepEqual(args, [
    "--volume-max=300",
    "--volume=100",
    "--audio-channels=stereo",
    "--audio-swresample-o=clev=1.0",
    "--audio-device=wasapi/{0.0.0.00000000}.{abc-123}",
  ]);
  assert.equal(audioArgs({ audioDevice: "auto" }).length, 2);
});

test("an audio device name is printable and carries no quotes", () => {
  assert.equal(cleanAudioDevice("auto"), "");
  assert.equal(cleanAudioDevice("wasapi/x"), "wasapi/x");
  assert.equal(cleanAudioDevice("bad'name"), "");
  assert.equal(cleanAudioDevice('bad"name'), "");
  assert.equal(cleanAudioDevice("line\nbreak"), "");
  assert.equal(cleanAudioDevice("x".repeat(241)), "");
  assert.equal(cleanAudioDevice(42), "");
});

test("MPV's device listing is read as ids and names", () => {
  const listing = [
    "List of detected audio devices:",
    "  'auto' (Autoselect device)",
    "  'wasapi/{0.0.0.00000000}.{6a0e}' (Speakers (Realtek(R) Audio))",
    "  'openal/OpenAL Soft on Speakers' (OpenAL Soft on Speakers)",
    "  'wasapi/{0.0.0.00000000}.{6a0e}' (duplicate)",
    "garbage line",
  ].join("\r\n");
  assert.deepEqual(parseAudioDevices(listing), [
    {
      id: "wasapi/{0.0.0.00000000}.{6a0e}",
      name: "Speakers (Realtek(R) Audio)",
    },
    {
      id: "openal/OpenAL Soft on Speakers",
      name: "OpenAL Soft on Speakers",
    },
  ]);
  assert.deepEqual(parseAudioDevices(""), []);
});

test("the picture's start-up options follow each choice", () => {
  assert.deepEqual(videoArgs({}), [
    "--hwdec=auto-safe",
    "--vo=gpu-next",
    "--target-colorspace-hint=no",
  ]);
  assert.ok(
    videoArgs({ hdrMode: "window" }, { separate: true }).includes(
      "--target-colorspace-hint=yes",
    ),
  );
  assert.ok(
    videoArgs({ hdr: true }).includes("--target-colorspace-hint=no"),
    "the older switch alone never signals HDR",
  );
  assert.equal(videoArgs({ videoQuality: "smooth" })[0], "--profile=fast");
  assert.equal(
    videoArgs({ videoQuality: "high" })[0],
    "--profile=high-quality",
  );
  assert.ok(videoArgs({ renderer: "gpu" }).includes("--vo=gpu"));
  // Both compatibility modes leave the path HDR needs.
  const simple = videoArgs(
    { hdrMode: "window", simpleColor: true },
    { separate: true },
  );
  assert.ok(simple.includes("--target-colorspace-hint=no"));
  assert.ok(simple.includes("--d3d11-output-format=rgba8"));
  // The retired lineless mode's BitBlt swapchain hid an embedded picture
  // beneath Riwaq's page: no profile, old or new, reaches MPV with it.
  for (const separate of [false, true])
    assert.ok(
      !videoArgs(
        { hdrMode: "window", linelessVideo: true, rtxHdr: true },
        { separate },
      ).some((a) => a.startsWith("--d3d11-flip")),
    );
  assert.ok(
    videoArgs({ displayPanel: "oled" }).includes("--target-contrast=inf"),
  );
  assert.ok(
    videoArgs({ displayPanel: "lcd" }).includes("--target-contrast=1000"),
  );
});

test("decoding: off wins, RTX and 'force' use D3D11, auto uses MPV's safe list", () => {
  assert.equal(hwdecValue({}), "auto-safe");
  assert.equal(hwdecValue({ hwdec: "on" }), "d3d11va");
  assert.equal(hwdecValue({ rtxUpscale: true }), "d3d11va");
  assert.equal(hwdecValue({ hwdec: "off", rtxUpscale: true }), "no");
  assert.equal(hwdecValue({ hardwareDecoding: false, hwdec: "on" }), "no");
});

test("playerArgs carries the tuning once, before the picture profile", () => {
  const args = playerArgs({
    pipe: "p",
    settings: { ...DEFAULT_SETTINGS, shader: "sharp", audioNormalize: true },
    url: "https://example.com/v.mkv",
    title: "t",
  });
  assert.equal(args.filter((a) => a.startsWith("--hwdec=")).length, 1);
  assert.equal(args.filter((a) => a.startsWith("--vo=")).length, 1);
  assert.ok(args.includes("--volume-max=150"));
  assert.ok(args.some((a) => a.startsWith("--af=@riwaqnorm")));
  assert.ok(
    args.indexOf("--hwdec=auto-safe") <
      args.indexOf("--scale=ewa_lanczossharp"),
  );
  assert.equal(args.at(-1), "https://example.com/v.mkv");
});

test("a settings change reaches a running viewing", () => {
  const pairs = Object.fromEntries(
    liveTuning({ audioProfile: "bass", volumeMax: 200, audioDownmix: true }),
  );
  assert.match(pairs.af, /^@riwaqeq:/);
  assert.equal(pairs["volume-max"], 200);
  assert.equal(pairs["audio-channels"], "stereo");
  assert.equal(pairs["audio-device"], "auto");
  assert.equal(pairs["target-contrast"], "auto");
  const sent = [];
  const states = [];
  const player = new Player({ onState: (s) => states.push(s) });
  player.send = (c) => sent.push(c);
  player.applyTuning({ volumeMax: 300 });
  assert.equal(sent.length, 0, "nothing without a viewing");
  player.state = { active: true, live: true };
  player.applyTuning({ volumeMax: 300 });
  assert.ok(sent.some((c) => c[1] === "volume-max" && c[2] === 300));
  assert.equal(player.state.volumeMax, 300);
  const count = sent.length;
  player.applyTuning({ volumeMax: 300 });
  assert.equal(sent.length, count, "an unchanged setting is not sent again");
  player.applyTuning({ volumeMax: 300, audioNormalize: true });
  assert.equal(sent.length, count + 1);
  assert.equal(sent.at(-1)[1], "af");
});

test("the volume command respects the viewer's ceiling", () => {
  const sent = [];
  let settings = { volumeMax: 100 };
  const player = new Player({ onState: () => {}, settingsNow: () => settings });
  player.send = (c) => sent.push(c);
  player.state = { active: true };
  player.command({ action: "volume", value: 140 });
  assert.deepEqual(sent.at(-1), ["set_property", "volume", 100]);
  settings = { volumeMax: 400 };
  player.command({ action: "volume", value: 350 });
  assert.deepEqual(sent.at(-1), ["set_property", "volume", 350]);
});

test("RTX Video: only on D3D11 frames, upscale by the display factor, HDR for SDR only", () => {
  const video = { decoder: "d3d11va", height: 1080, displayHeight: 2160 };
  assert.deepEqual(
    rtxFilters({ rtxUpscale: true }, { ...video, decoder: "nvdec" }),
    [],
  );
  assert.deepEqual(rtxFilters({ rtxUpscale: true }, video), [
    "@riwaqrtx:d3d11vpp=scale=2:scaling-mode=nvidia",
  ]);
  assert.deepEqual(
    rtxFilters({ rtxUpscale: true }, { ...video, height: 2160 }),
    [],
    "nothing to upscale at the display's size",
  );
  assert.deepEqual(
    rtxFilters({ rtxHdr: true }, video),
    [],
    "needs the HDR signal",
  );
  const own = { ...video, separate: true };
  const hdr = rtxFilters({ rtxHdr: true, hdrMode: "window" }, own);
  assert.equal(hdr.length, 3);
  assert.ok(hdr.every((f) => f.includes("nvidia-true-hdr")));
  assert.deepEqual(
    rtxFilters({ rtxHdr: true, hdrMode: "window" }, { ...own, transfer: "pq" }),
    [],
    "an HDR picture is not converted again",
  );
  const both = rtxFilters(
    { rtxHdr: true, hdrMode: "window", rtxUpscale: true },
    own,
  );
  assert.equal(both.at(-1), "@riwaqrtx:d3d11vpp=scale=2:scaling-mode=nvidia");
});

test("the player tries RTX filters in order and reports what took", async () => {
  let settings = { rtxUpscale: true, rtxHdr: true, hdrMode: "window" };
  const tried = [];
  const states = [];
  const player = new Player({
    onState: (s) => states.push(s.rtx),
    settingsNow: () => settings,
    displayHeight: () => 2160,
  });
  player.state = {
    active: true,
    decoder: "d3d11va",
    height: 1080,
    separate: true,
  };
  player.request = async (command) => {
    tried.push(command.join(" "));
    // This card refuses true HDR but upscales.
    return !command[2]?.includes("nvidia-true-hdr");
  };
  await player.refreshRtx();
  assert.equal(tried.length, 4, "three HDR forms refused, then the upscale");
  assert.ok(
    tried.every((t) => t.startsWith("vf add")),
    "nothing to remove yet",
  );
  assert.equal(player.state.rtx, "upscale");
  await player.refreshRtx();
  assert.equal(tried.length, 4, "the same chain is not applied twice");
  // Turning RTX off removes only the filter Riwaq added.
  settings = {};
  await player.refreshRtx();
  assert.deepEqual(tried.slice(4), ["vf remove @riwaqrtx"]);
  assert.equal(player.state.rtx, null);
});

test("quality chips read what MPV reports, a wide film counts as 4K", () => {
  assert.deepEqual(
    qualityChips({
      width: 3840,
      height: 1600,
      transfer: "pq",
      tracks: [
        { type: "video", selected: true, codec: "hevc" },
        { type: "audio", selected: true, codec: "eac3", channels: 6 },
        { type: "audio", selected: false, codec: "aac", channels: 2 },
      ],
    }),
    ["4K", "HDR10", "HEVC", "E-AC3 5.1"],
  );
  assert.deepEqual(qualityChips({ width: 1280, height: 720 }), ["720p"]);
  assert.deepEqual(qualityChips({}), []);
});

test("settings keep the new choices and refuse the rest", () => {
  const next = safeSettings({
    videoQuality: "high",
    hwdec: "on",
    renderer: "gpu",
    displayPanel: "oled",
    audioProfile: "night",
    volumeMax: 600,
    bandwidthCap: 100,
    skipRecap: "auto",
    skipHideAfter: 10,
    volumeOsdPosition: "top-left",
    hudQualityStyle: "bar",
    simpleColor: true,
    keepFullscreen: true,
    audioDevice: "wasapi/x",
  });
  assert.equal(next.videoQuality, "high");
  assert.equal(next.volumeMax, 600);
  assert.equal(next.bandwidthCap, 100);
  assert.equal(next.skipRecap, "auto");
  assert.equal(next.audioDevice, "wasapi/x");
  const refused = safeSettings({
    videoQuality: "ultra",
    volumeMax: 1000,
    bandwidthCap: 7,
    audioDevice: "x'y",
    renderer: "d3d9",
  });
  assert.equal(refused.videoQuality, "balanced");
  assert.equal(refused.volumeMax, 150);
  assert.equal(refused.bandwidthCap, 0);
  assert.equal(refused.audioDevice, "auto");
  assert.equal(refused.renderer, "gpu-next");
});

test("a backup never carries this PC's audio output", () => {
  const state = {
    profiles: {
      list: [{ id: "p1", name: "A" }],
      active: "p1",
      data: {
        p1: { settings: { ...DEFAULT_SETTINGS, audioDevice: "wasapi/x" } },
      },
    },
    settings: { ...DEFAULT_SETTINGS, audioDevice: "wasapi/here" },
  };
  const { payload } = collectBackup(state);
  assert.equal(payload.profiles.data.p1.settings.audioDevice, undefined);
  const restored = restoreState(state, payload);
  assert.equal(restored.profiles.data.p1.settings.audioDevice, "wasapi/here");
});

test("sound without a picture is reported once, from loading and throughout", () => {
  const failed = [];
  const player = new Player({ onState: () => {} });
  player.onVideoFailed = (info) => failed.push(info);
  player.videoId = "tt1:1:1";
  const video = [{ type: "video", selected: true }];
  player.state = {
    active: true,
    tracks: video,
    voConfigured: true,
    outWidth: 3840,
  };
  player.watchVideo();
  player.fileLoaded = true;
  player.checkPicture(0);
  player.checkPicture(20000);
  assert.equal(failed.length, 0, "a picture on screen");
  // The picture goes away mid-viewing (the output reports no size).
  player.state.outWidth = undefined;
  player.checkPicture(30000);
  player.checkPicture(35900);
  assert.equal(failed.length, 0);
  player.checkPicture(36100);
  assert.deepEqual(failed, [{ videoId: "tt1:1:1" }]);
  player.checkPicture(60000);
  assert.equal(failed.length, 1, "once per start");
  // A video track MPV deselected still counts; cover art and sound do not.
  player.watchVideo();
  player.state = { active: true, tracks: [{ type: "video", selected: false }] };
  player.checkPicture(0);
  player.checkPicture(7000);
  assert.equal(failed.length, 2);
  for (const tracks of [
    [{ type: "audio", selected: true }],
    [
      { type: "video", image: true },
      { type: "audio", selected: true },
    ],
  ]) {
    player.watchVideo();
    player.state = { active: true, tracks };
    player.checkPicture(0);
    player.checkPicture(9000);
  }
  assert.equal(failed.length, 2);
  assert.equal(player.hasPicture({ tracks: [] }), null);
});

test("the compatibility restart keeps the viewing and its position", async () => {
  const player = new Player({ onState: () => {} });
  const starts = [];
  player.start = async (args) => starts.push(args);
  assert.equal(player.restartSafe(), null, "nothing to restart yet");
  player.lastStart = {
    url: "https://x/v.mkv",
    settings: {
      renderer: "gpu-next",
      hwdec: "on",
      rtxUpscale: true,
      audioProfile: "night",
    },
    videoId: "tt1:1:1",
  };
  player.state = { active: true, position: 754.2 };
  await player.restartSafe();
  assert.equal(starts[0].start, 754.2);
  assert.equal(starts[0].safe, true);
  assert.equal(starts[0].url, "https://x/v.mkv");
  assert.equal(starts[0].settings.renderer, "gpu");
  assert.equal(starts[0].settings.hwdec, "off");
  assert.equal(starts[0].settings.rtxUpscale, false);
  assert.equal(starts[0].settings.audioProfile, "night", "sound choices stay");
  const args = playerArgs({
    pipe: "p",
    settings: { ...DEFAULT_SETTINGS, ...starts[0].settings },
    url: "u",
    title: "t",
    logFile: "C:\\riwaq\\logs\\mpv-last.log",
  });
  assert.ok(args.includes("--hwdec=no"));
  assert.ok(args.includes("--vo=gpu"));
  assert.ok(args.includes("--log-file=C:\\riwaq\\logs\\mpv-last.log"));
});

test("only MPV's problem lines reach the diagnostic, sanitized", () => {
  const log = [
    "[cplayer] Command line: mpv --http-header-fields=Authorization: Bearer abc",
    "[vo/gpu-next/d3d11] Failed to create swapchain: Error 0x887A0004",
    "[vo/gpu-next] Could not initialize the video output",
    "[ffmpeg] https://debrid.example.com/dl/SECRETTOKEN123/file.mkv: error 403",
    "[cplayer] Playing: C:\\Users\\Abadi\\Videos\\x.mkv",
    "[vo/gpu-next/d3d11] Failed to create swapchain: Error 0x887A0004",
  ].join("\n");
  const lines = mpvLogProblems(log, { home: "C:\\Users\\Abadi" });
  assert.equal(lines.length, 3, "duplicates and ordinary lines are dropped");
  assert.ok(lines.every((l) => !/Bearer|SECRETTOKEN|Authorization/.test(l)));
  assert.ok(lines.some((l) => /debrid\.example\.com/.test(l)));
  assert.match(lines[0], /swapchain/);
});

test("HDR modes: SDR conversion by default, true HDR in its own window for HDR sources", () => {
  const settings = { ...DEFAULT_SETTINGS, hdr: true };
  assert.equal(
    settings.hdrMode,
    "tonemap",
    "the old switch alone no longer forces true HDR",
  );
  assert.equal(hdrSignal(settings), false);
  assert.equal(hdrMode({ hdr: true }), "tonemap", "an older switch converts");
  assert.equal(hdrMode({ hdrMode: "embedded" }), "tonemap", "no embedded mode");
  const windowMode = { ...DEFAULT_SETTINGS, hdrMode: "window" };
  assert.equal(
    hdrSignal(windowMode),
    false,
    "not for a source shown inside Riwaq",
  );
  assert.equal(hdrSignal(windowMode, { separate: true }), true);
  assert.equal(
    hdrSignal({ hdrMode: "window", simpleColor: true }, { separate: true }),
    false,
  );
  // The separate window: HDR sources, and SDR ones when RTX Video HDR is on.
  assert.equal(separateWindow(windowMode, { hdrSource: true }), true);
  assert.equal(separateWindow(windowMode, { hdrSource: false }), false);
  assert.equal(separateWindow({ ...windowMode, rtxHdr: true }), true);
  assert.equal(separateWindow(DEFAULT_SETTINGS, { hdrSource: true }), false);
  const own = playerArgs({
    pipe: "p",
    settings: windowMode,
    url: "u",
    title: "t",
    host: "1234",
    separate: true,
  });
  assert.ok(!own.some((a) => a.startsWith("--wid=")), "MPV's own window");
  for (const flag of [
    "--fullscreen=yes",
    "--ontop=yes",
    "--target-colorspace-hint=yes",
  ])
    assert.ok(own.includes(flag), flag);
  assert.ok(own.some((a) => a.startsWith("--script-opts=osc-visibility=auto")));
  assert.equal(
    own
      .filter((a) => a.startsWith("--script-opts="))
      .at(-1)
      .includes("visibility=auto"),
    true,
    "MPV's controller shows in its own window",
  );
  const inside = playerArgs({
    pipe: "p",
    settings: windowMode,
    url: "u",
    title: "t",
    host: "1234",
  });
  assert.ok(inside.includes("--wid=1234"));
  assert.ok(inside.includes("--target-colorspace-hint=no"));
});

test("in MPV's own window the HUD lies over it and keys act on that window", () => {
  // No surface inside Riwaq: the HUD shows over MPV's window instead.
  assert.equal(
    hudVisible({
      enabled: true,
      player: { active: true, separate: true },
      surfaceVisible: false,
    }),
    true,
  );
  for (const [why, input] of [
    [
      "overlay off",
      { enabled: false, player: { active: true, separate: true } },
    ],
    ["mini player", { player: { active: true, separate: true, pip: true } }],
    [
      "minimised",
      { player: { active: true, separate: true }, minimized: true },
    ],
    ["no viewing", { player: { active: false, separate: true } }],
  ])
    assert.equal(hudVisible(input), false, why);
  assert.equal(
    hudVisible({
      enabled: true,
      player: { active: true },
      surfaceVisible: true,
    }),
    true,
  );
  assert.equal(
    hudVisible({ player: { active: true }, surfaceVisible: false }),
    false,
    "embedded viewing still needs its surface",
  );
  const sent = [];
  let riwaqFullscreen = 0;
  const player = new Player({
    onState: () => {},
    onFullscreen: () => riwaqFullscreen++,
  });
  player.send = (c) => sent.push(c);
  player.state = { active: true, separate: true, fullscreen: false };
  player.message("riwaq-fullscreen");
  assert.deepEqual(sent.at(-1), ["cycle", "fullscreen"]);
  // The HUD's double click is the same: MPV's window, not Riwaq's.
  player.command({ action: "fullscreen" });
  assert.deepEqual(sent.at(-1), ["cycle", "fullscreen"]);
  assert.equal(riwaqFullscreen, 0);
  let stopped = 0;
  player.stop = async () => stopped++;
  player.message("riwaq-stop");
  assert.equal(stopped, 1, "Esc returns to Riwaq");
});

test("MPV's own controller stands in only until the HUD covers its window", () => {
  const sent = [];
  const player = new Player({ onState: () => {} });
  player.send = (c) => sent.push(c);
  player.state = { active: true, separate: true, fullscreen: false };
  player.applyController();
  assert.equal(sent.at(-1)[2], "auto", "no HUD yet: MPV's controller");
  player.setCovered(true);
  assert.equal(sent.at(-1)[2], "never", "the HUD covers the window");
  const count = sent.length;
  player.setCovered(true);
  assert.equal(sent.length, count, "no change, nothing sent");
  player.setCovered(false);
  assert.equal(sent.at(-1)[2], "auto", "the HUD went away: MPV's again");
  // Inside Riwaq's window nothing changes: covering is only for MPV's own.
  player.state = { active: true, separate: false, fullscreen: true };
  player.overlay = player.state.overlay = true;
  player.setCovered(true);
  player.applyController();
  assert.equal(sent.at(-1)[2], "never");
  player.state.overlay = false;
  player.applyController();
  assert.equal(sent.at(-1)[2], "auto", "full screen without the HUD");
});

test("the HUD's rectangle over MPV's window comes from its client area", () => {
  const half = (r) => ({
    x: r.x / 2,
    y: r.y / 2,
    width: r.width / 2,
    height: r.height / 2,
  });
  assert.deepEqual(
    separateRect(
      { x: 0, y: 0, width: 3840, height: 2160, visible: true },
      half,
    ),
    { x: 0, y: 0, width: 1920, height: 1080 },
  );
  // A monitor to the left of the main one has negative coordinates.
  assert.deepEqual(
    separateRect(
      { x: -2560, y: 0, width: 2560, height: 1440, visible: true },
      (r) => r,
    ),
    { x: -2560, y: 0, width: 2560, height: 1440 },
  );
  for (const [why, client] of [
    ["not found", null],
    [
      "minimised",
      { x: 0, y: 0, width: 800, height: 600, visible: true, minimized: true },
    ],
    ["hidden", { x: 0, y: 0, width: 800, height: 600, visible: false }],
    ["too small", { x: 0, y: 0, width: 20, height: 600, visible: true }],
  ])
    assert.equal(
      separateRect(client, (r) => r),
      null,
      why,
    );
  assert.deepEqual([...SEPARATE_HIDDEN].sort(), [
    "fullscreen",
    "pip",
    "settings",
  ]);
});

test("main lays the HUD over MPV's own window, on top, and follows it", () => {
  const read = (p) =>
    readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
  const main = read("../electron/main.mjs");
  assert.match(main, /processWindow\(player\?\.child\?\.pid\)/);
  assert.match(main, /screen\.screenToDipRect\(null, r\)/);
  // Topmost and raised over MPV's window only while Riwaq or its MPV is in
  // front, by every placement, and withdrawn while another program is
  // (core/window-life.mjs hudPolicy, 0.58 round 4); who is in front comes
  // from Win32 (frontRole); electron/hud-order.mjs carries the plan out.
  const order = read("../electron/hud-order.mjs");
  assert.match(order, /hud\.setAlwaysOnTop\(true, "screen-saver"\)/);
  assert.match(order, /if \(plan\.stack === "top"\) \{\n\s+hud\.moveTop\(\);/);
  assert.doesNotMatch(order, /stack === "mpv"/);
  assert.match(main, /hudPolicy\(\{\n\s+enabled: overlayEnabled\(\),/);
  assert.match(main, /front = exists \? hudFront\(native\) : "none"/);
  // On Windows only Win32 says who is in front; a failed read is
  // "unknown", never Electron's flags (frontFor, round 7 review).
  assert.match(
    main,
    /if \(process\.platform === "win32"\)\n\s+return frontFor\(\{\n\s+native: true,\n\s+read: foregroundWindow,/,
  );
  assert.match(main, /hudHealth\.usable\(state\)/);
  assert.match(
    main,
    /player\?\.setCovered\(!!\(plan\.covered && hud\.isVisible\(\)\)\)/,
  );
  // MPV's own window and the front are followed every 400 ms and at a
  // blur; inside Riwaq's window every surface change already places the HUD.
  assert.match(
    main,
    /function followFront\(\) \{\n\s+followDialog\(\);\n\s+if \(!player\?\.state\.active \|\| !player\.state\.separate\) return;[\s\S]{0,200}?player\.keepShown\(\);\s*placeHud\("follow"\);\n\}/,
  );
  assert.match(main, /setInterval\(followFront, 400\)/);
  assert.doesNotMatch(main, /MPV hides the pointer in its own HDR window\./);
  const host = read("../electron/video-host.mjs");
  assert.match(host, /FindWindowExW/);
  assert.match(host, /findWindow\(null, null, "mpv", null\)/);
  assert.match(host, /GetWindowThreadProcessId/);
  // Read only: another program's window is never moved, restyled or
  // activated, and the foreground is only read.
  const body = (name) => {
    const at = host.indexOf(`export function ${name}(`);
    return host.slice(at, host.indexOf("\n}\n", at));
  };
  for (const name of ["handleOf", "foregroundWindow", "processWindow"])
    assert.doesNotMatch(body(name), /move\(|setStyle\(|show(Async)?\(/);
  // Round 6's writes to MPV's window: Riwaq's own MPV, started minimised,
  // restored without activation (SW_SHOWNOACTIVATE) or, hidden, shown
  // without it (SW_SHOWNA), never moved or restyled, posted so MPV's
  // thread is never waited on; and brought forward only by
  // activateMpvWindow (tests/hud-lifecycle.test.mjs).
  const present = body("presentMpvWindow");
  assert.match(present, /const h = ownedMpvWindow\(pid\);/);
  assert.match(
    present,
    /if \(!isIconic\(h\)\) return "unchanged";\n\s+return showAsync\(h, 4\)/,
  );
  assert.match(
    present,
    /if \(isVisible\(h\) \|\| isIconic\(h\)\) return "unchanged";\n\s+return showAsync\(h, 8\)/,
  );
  assert.doesNotMatch(present, /move\(|setStyle\(|show\(|setForeground\(/);
  assert.doesNotMatch(
    body("mpvWindowState"),
    /move\(|setStyle\(|show(Async)?\(/,
  );
  // And one of Riwaq's own windows (a dialog in front) lifted into the
  // topmost band or lowered from it, never activated, never another
  // process's window (core/transition.mjs dialogPlan).
  const lift = body("dialogTopmost");
  assert.match(lift, /processOf\(handle\) !== process\.pid/);
  assert.match(lift, /0x0010/); // SWP_NOACTIVATE
  assert.doesNotMatch(lift, /move\(|setStyle\(|show(Async)?\(/);
  assert.doesNotMatch(host, /SetWinEventHook|AttachThreadInput/);
  const hudPage = read("../src/components/Hud.jsx");
  assert.match(hudPage, /player\.separate && SEPARATE_HIDDEN\.has\(id\)/);
  const player = read("../electron/player.mjs");
  assert.match(player, /this\.covered = false;/);
});

test("the compatibility restart leaves MPV's own window and true HDR", async () => {
  const player = new Player({ onState: () => {} });
  const starts = [];
  player.start = async (args) => starts.push(args);
  player.lastStart = {
    url: "u",
    settings: { hdrMode: "window" },
    separate: true,
  };
  player.state = { active: true, position: 10 };
  await player.restartSafe();
  assert.equal(starts[0].separate, false);
  assert.equal(starts[0].settings.hdrMode, "tonemap");
});

test("network sources keep a large buffer and reconnect; local files and live do not", () => {
  const gb = 1024 ** 3;
  assert.equal(bufferMiB({ bufferSize: "auto" }, 32 * gb), 1024);
  assert.equal(bufferMiB({ bufferSize: "auto" }, 16 * gb), 512);
  assert.equal(bufferMiB({ bufferSize: "auto" }, 8 * gb), 256);
  assert.equal(
    bufferMiB({ bufferSize: 2048 }, 8 * gb),
    2048,
    "the viewer's choice wins",
  );
  const args = bufferArgs({ mib: 1024 });
  assert.ok(args.includes("--demuxer-max-bytes=1024MiB"));
  assert.ok(args.includes("--demuxer-max-back-bytes=256MiB"));
  assert.ok(args.includes("--cache-pause-initial=yes"));
  assert.ok(args.some((a) => a.includes("reconnect_on_network_error=1")));
  assert.deepEqual(bufferArgs({ mib: 1024, local: true }), []);
  const settings = { ...DEFAULT_SETTINGS };
  const remote = playerArgs({
    pipe: "p",
    settings,
    url: "https://x/v.mkv",
    title: "t",
    bufferMiB: 1024,
  });
  assert.ok(remote.includes("--demuxer-max-bytes=1024MiB"));
  const file = playerArgs({
    pipe: "p",
    settings,
    url: "C:\\v.mkv",
    title: "t",
    local: true,
  });
  assert.ok(!file.some((a) => a.startsWith("--demuxer-max-bytes")));
  const live = playerArgs({
    pipe: "p",
    settings,
    url: "https://x/live.m3u8",
    title: "t",
    live: true,
  });
  assert.ok(
    !live.some((a) => a.startsWith("--demuxer-max-bytes")),
    "live keeps its own buffer",
  );
  assert.equal(live.filter((a) => a.startsWith("--stream-lavf-o")).length, 1);
});

test("Dolby and DTS can pass through to a receiver", () => {
  assert.ok(
    audioArgs({ audioPassthrough: true }).includes(
      "--audio-spdif=ac3,eac3,dts,dts-hd,truehd",
    ),
  );
  assert.ok(!audioArgs({}).some((a) => a.startsWith("--audio-spdif")));
});

test("the source's label adds Dolby Vision, REMUX, IMAX and Atmos to the chips", () => {
  const tags = sourceTags({
    hdr: "DV+HDR10",
    source: "REMUX",
    editions: ["IMAX"],
    audio: "TrueHD Atmos",
  });
  assert.deepEqual(tags, ["Dolby Vision", "REMUX", "IMAX", "Atmos"]);
  assert.deepEqual(
    sourceTags({ hdr: "HDR10", source: "WEB-DL", editions: [] }),
    [],
  );
  assert.deepEqual(
    qualityChips({
      width: 3840,
      height: 2160,
      transfer: "pq",
      sourceTags: tags,
    }),
    ["4K", "Dolby Vision", "Atmos", "REMUX", "IMAX"],
  );
});

test("the watchdog reports a stuck viewing once, later while it waits on the network", () => {
  const stalls = [];
  const player = new Player({ onState: () => {} });
  player.onStall = (info) => stalls.push(info);
  player.state = { active: true, position: 100, pause: false };
  player.fileLoaded = true;
  player.lastPos = null;
  player.lastMove = 0;
  player.checkStall(0);
  player.checkStall(14000);
  assert.equal(stalls.length, 0);
  player.checkStall(16000);
  assert.equal(stalls.length, 1);
  assert.equal(stalls[0].buffering, false);
  player.checkStall(40000);
  assert.equal(stalls.length, 1, "once until it moves again");
  player.state.position = 101;
  player.checkStall(41000);
  player.state.cachePaused = true;
  player.checkStall(60000);
  assert.equal(stalls.length, 1, "waiting on the network has longer");
  player.checkStall(72000);
  assert.equal(stalls[1].buffering, true);
  player.state = { active: true, position: 200, pause: true };
  player.checkStall(200000);
  player.checkStall(400000);
  assert.equal(stalls.length, 2, "a pause is not a stall");
});

test("the compatibility mode goes in two steps and keeps gpu-next for Dolby Vision", async () => {
  assert.equal(safeVideo(1).renderer, "gpu");
  assert.equal(
    safeVideo(1).hwdec,
    undefined,
    "step one keeps hardware decoding",
  );
  assert.equal(safeVideo(2).hwdec, "off");
  assert.equal(safeVideo(1, { dolbyVision: true }).renderer, "gpu-next");
  const player = new Player({ onState: () => {} });
  const starts = [];
  player.start = async (args) => starts.push(args);
  player.lastStart = {
    url: "u",
    settings: {},
    tags: ["Dolby Vision"],
    separate: true,
  };
  player.state = { active: true, position: 42 };
  await player.restartSafe(1);
  assert.equal(starts[0].settings.renderer, "gpu-next");
  assert.equal(starts[0].separate, false);
  await player.restartSame();
  assert.equal(starts[1].start, 42);
  assert.equal(
    starts[1].separate,
    true,
    "a reconnect keeps the viewing as it was",
  );
  assert.equal(starts[1].safe, true);
});

test("a viewing without RTX never touches MPV's video filters", async () => {
  const tried = [];
  const player = new Player({
    onState: () => {},
    settingsNow: () => ({ ...DEFAULT_SETTINGS }),
    displayHeight: () => 2160,
  });
  player.state = {
    active: true,
    decoder: "d3d11va",
    height: 1080,
    transfer: "pq",
  };
  player.request = async (command) => {
    tried.push(command.join(" "));
    return true;
  };
  await player.refreshRtx();
  await player.refreshRtx();
  assert.deepEqual(
    tried,
    [],
    "the 0.37 report: a stray vf command can lose the picture",
  );
});

test("frames that stop reaching the output count as a lost picture", () => {
  const failed = [];
  const player = new Player({ onState: () => {} });
  player.onVideoFailed = (info) => failed.push(info);
  player.send = () => {};
  player.videoId = "tt2:1:4";
  player.state = {
    active: true,
    tracks: [{ type: "video", selected: true }],
    voConfigured: true,
    outWidth: 3840,
  };
  player.watchVideo();
  player.fileLoaded = true;
  // MPV reports the frame rate, then reports it absent (no data field).
  player.event({
    event: "property-change",
    name: "estimated-vf-fps",
    data: 23.976,
  });
  player.checkPicture(1000);
  player.checkPicture(9000);
  assert.equal(failed.length, 0);
  player.event({ event: "property-change", name: "estimated-vf-fps" });
  assert.equal(
    player.state.vfFps,
    null,
    "absence is recorded, not the stale value",
  );
  player.state.pause = true;
  player.checkPicture(10000);
  player.checkPicture(30000);
  assert.equal(failed.length, 0, "no frames are expected while paused");
  player.state.pause = false;
  player.checkPicture(31000);
  player.checkPicture(37500);
  assert.equal(failed.length, 1);
  // Other properties keep their last value when MPV sends none.
  player.event({ event: "property-change", name: "volume", data: 80 });
  player.event({ event: "property-change", name: "volume" });
  assert.equal(player.state.volume, 80);
});

test("the volume slider reads full at 100%, with any boost after it (issue #82)", () => {
  // The default maximum is 150: 100% now fills the slider's main part.
  assert.equal(volumeRatio(100, 150), VOLUME_MAIN_SHARE);
  assert.equal(volumeRatio(0, 150), 0);
  assert.equal(volumeRatio(150, 150), 1);
  assert.equal(volumeRatio(125, 150), VOLUME_MAIN_SHARE + 0.125);
  assert.equal(volumeRatio(999, 150), 1);
  assert.equal(volumeRatio(-5, 150), 0);
  // Without a boost the whole slider is 0–100.
  assert.equal(volumeRatio(100, 100), 1);
  assert.equal(volumeRatio(50, 100), 0.5);
  // A point on the slider gives the volume back, and 100% catches near misses.
  for (const max of [100, 130, 150, 200, 600])
    for (const v of [0, 37, 100, max])
      assert.equal(volumeAt(volumeRatio(v, max), max), v, `${v} of ${max}`);
  assert.equal(volumeAt(VOLUME_MAIN_SHARE + 0.003, 600), 100);
  assert.equal(volumeAt(VOLUME_MAIN_SHARE - 0.01, 150), 100);
  assert.equal(volumeAt(-1, 150), 0);
  assert.equal(volumeAt(2, 150), 150);
  // Both players use the shared slider (inside PlayerBar's VolumeControl
  // since issue #140), never a range bound to MPV's value.
  const read = (file) =>
    readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8");
  assert.match(read("src/components/PlayerBar.jsx"), /<VolumeSlider/);
  for (const file of [
    "src/components/Hud.jsx",
    "src/components/PlayerView.jsx",
  ]) {
    const page = read(file);
    assert.match(page, /<VolumeControl/, file);
    assert.doesNotMatch(page, /type="range"[\s\S]{0,80}volume/, file);
  }
});
