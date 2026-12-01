// Issue #162 on Windows: Riwaq's window after a minimise, with real
// Electron, the real HUD window, bundled MPV and Windows input. Each case
// minimises and restores through WM_SYSCOMMAND (the title bar's and the
// taskbar's path), then hit-tests and clicks with SendInput: a CDP click
// would pass through an invisible window that a real click cannot.
// Build first. Needs Playwright (RIWAQ_PLAYWRIGHT or globally installed).
// Sleep and the lock screen are not automated: see
// docs/ISSUE-162-MINIMIZE-FREEZE.md for the manual steps.
//
//   node scripts/test-minimize-restore.mjs            every case
//   LIFE_ONLY=ended node scripts/test-minimize-restore.mjs
//   LIFE_HOLD_MS=60000 …                              longer minimised spells
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { execFileSync, execSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import koffi from "koffi";
import {
  nativeHudClick,
  nativeMainClick,
  nativeWindowOver,
  restoreCursor,
} from "./native-hud-input.mjs";

if (process.platform !== "win32")
  throw new Error("Run the minimise/restore test on Windows");
const require = createRequire(import.meta.url);
let playwright;
for (const candidate of [
  process.env.RIWAQ_PLAYWRIGHT,
  "playwright",
  join(execSync("npm root -g").toString().trim(), "playwright"),
].filter(Boolean)) {
  try {
    playwright = require(candidate);
    break;
  } catch {}
}
assert.ok(playwright, "Playwright must be installed");
const only = process.env.LIFE_ONLY ? new RegExp(process.env.LIFE_ONLY) : null;
const HOLD = Number(process.env.LIFE_HOLD_MS) || 8000;
const output = resolve(".cache/minimize-restore-test");
mkdirSync(output, { recursive: true });

const user32 = koffi.load("user32.dll");
const post = user32.func(
  "bool __stdcall PostMessageW(void *h, uint32 msg, uintptr_t w, intptr_t l)",
);
const SYSCOMMAND = 0x0112;
const SC_MINIMIZE = 0xf020;
const SC_RESTORE = 0xf120;

// A one-minute SDR fixture with an audio track, encoded by bundled MPV.
const frame = Buffer.concat([
  Buffer.from("FRAME\n"),
  Buffer.alloc(320 * 180, 95),
  Buffer.alloc(160 * 90, 115),
  Buffer.alloc(160 * 90, 145),
]);
writeFileSync(
  join(output, "video.y4m"),
  Buffer.concat([
    Buffer.from("YUV4MPEG2 W320 H180 F5:1 Ip A1:1 C420jpeg\n"),
    ...Array(300).fill(frame),
  ]),
);
const samples = Buffer.alloc(60 * 8000 * 2);
const wav = Buffer.alloc(44);
wav.write("RIFF");
wav.writeUInt32LE(36 + samples.length, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24);
wav.writeUInt32LE(16000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(samples.length, 40);
writeFileSync(join(output, "audio.wav"), Buffer.concat([wav, samples]));
execFileSync(
  resolve("vendor/mpv/mpv.exe"),
  [
    "--no-config",
    "--terminal=yes",
    "--ovc=ffv1",
    "--oac=pcm_s16le",
    "--of=matroska",
    "--o=" + join(output, "fixture.mkv"),
    "--audio-file=" + join(output, "audio.wav"),
    join(output, "video.y4m"),
  ],
  { timeout: 20000, windowsHide: true, stdio: "pipe" },
);
const video = readFileSync(join(output, "fixture.mkv"));
let base;
const server = createServer((req, res) => {
  if (req.url.endsWith(".mkv")) {
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0;
    const end =
      range && range[2]
        ? Math.min(Number(range[2]), video.length - 1)
        : video.length - 1;
    res.writeHead(range ? 206 : 200, {
      "Content-Type": "video/x-matroska",
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      ...(range
        ? { "Content-Range": `bytes ${start}-${end}/${video.length}` }
        : {}),
    });
    const body = video.subarray(start, end + 1);
    if (req.url !== "/slow.mkv" || req.method === "HEAD") return res.end(body);
    res.write(body.subarray(0, 4096));
    const release = setTimeout(() => res.end(body.subarray(4096)), HOLD + 4500);
    res.once("close", () => clearTimeout(release));
    return;
  }
  const data =
    req.url === "/manifest.json"
      ? {
          id: "riwaq.life-fixture",
          name: "Life fixture",
          version: "1.0.0",
          resources: ["stream"],
          types: ["movie"],
          catalogs: [],
          idPrefixes: ["lifefix:"],
        }
      : {
          streams: [
            {
              name: "Fixture 1080p",
              url:
                base +
                (req.url.includes("lifefix:download") ||
                req.url.includes("lifefix%3Adownload")
                  ? "/slow.mkv"
                  : "/sdr.mkv"),
            },
          ],
        };
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
base = "http://127.0.0.1:" + server.address().port;
const env = {
  ...process.env,
  RIWAQ_DATA_DIR: join(output, "profile-" + Date.now()),
};
delete env.RIWAQ_SMOKE;
delete env.ELECTRON_RUN_AS_NODE;
const app = await playwright._electron.launch({
  executablePath: resolve("node_modules/electron/dist/electron.exe"),
  args: ["."],
  cwd: process.cwd(),
  env,
  timeout: 20000,
});
const errors = [];
const results = [];
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const main = await app.firstWindow();
  main.setDefaultTimeout(10000);
  main.on("pageerror", (e) => errors.push(e.message));
  await main.waitForSelector(".app", { timeout: 20000 });
  const call = (method, args) =>
    main.evaluate(([m, a]) => window.riwaq.call(m, a), [method, args]);
  const welcome = main.locator("dialog.first-run[open]");
  await welcome.waitFor({ timeout: 25000 });
  await welcome
    .getByRole("button", { name: "الدخول مباشرة، أكمل لاحقاً", exact: true })
    .click();
  await welcome.waitFor({ state: "hidden" });
  await call("settings", {
    hdrMode: "tonemap",
    autoFullscreen: false,
    playerOverlay: true,
    seekThumbnails: "off",
  });
  await call("install", { url: base + "/manifest.json" });
  const mainHandle = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()
      .find((w) => !w.webContents.getURL().endsWith("#hud"))
      .getNativeWindowHandle()
      .readBigUInt64LE()
      .toString(),
  );
  const win = (fn, arg) =>
    app.evaluate(
      ({ BrowserWindow }, [source, a]) => {
        const w = BrowserWindow.getAllWindows().find(
          (w) => !w.webContents.getURL().endsWith("#hud"),
        );
        return new Function("w", "a", `return (${source})(w, a)`)(w, a);
      },
      [fn.toString(), arg],
    );
  const waitFor = async (predicate, message, tries = 100) => {
    for (let i = 0; i < tries; i++) {
      if (await predicate()) return;
      await delay(100);
    }
    throw new Error(message);
  };
  const hudPage = async () => {
    for (let i = 0; i < 100; i++) {
      const page = app.windows().find((p) => p.url().endsWith("#hud"));
      if (page) return page;
      await delay(100);
    }
    throw new Error("the HUD page exists");
  };
  const metrics = () =>
    app.evaluate(({ app }) =>
      app.getAppMetrics().map((m) => ({
        type: m.type,
        kb: m.memory?.workingSetSize || 0,
      })),
    );
  const mainLag = () =>
    app.evaluate(
      () =>
        new Promise((done) => {
          const t = performance.now();
          setTimeout(() => done(performance.now() - t), 0);
        }),
    );
  const minimize = async () => {
    post(BigInt(mainHandle), SYSCOMMAND, SC_MINIMIZE, 0);
    await waitFor(() => win((w) => w.isMinimized()), "the window minimises");
  };
  const restore = async () => {
    const began = Date.now();
    post(BigInt(mainHandle), SYSCOMMAND, SC_RESTORE, 0);
    await waitFor(
      async () => !(await win((w) => w.isMinimized())),
      "the window restores",
    );
    const frame = await main.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r(true))),
    );
    assert.equal(frame, true);
    return Date.now() - began;
  };
  const nav = (i) => main.locator("nav.riwaq-destinations button").nth(i);
  // After every restore: Windows sends a click to the main window and the
  // page answers it (navigation changes), with the restore passes done.
  const answers = async (label) => {
    await delay(1800);
    const over = await nativeWindowOver(app, nav(1));
    assert.equal(over.over, "main", `${label}: nothing covers the window`);
    const before = await main.evaluate(
      () =>
        document.querySelector("nav.riwaq-destinations [aria-current]")
          ?.textContent || "",
    );
    const target = before.includes("اكتشف") ? nav(0) : nav(1);
    await nativeMainClick(app, target);
    await waitFor(
      () =>
        main.evaluate(
          (b) =>
            (document.querySelector("nav.riwaq-destinations [aria-current]")
              ?.textContent || "") !== b,
          before,
        ),
      `${label}: the page answers a real click after the restore`,
    );
  };
  const startViewing = async (id) => {
    const streams = await call("streams", { type: "movie", id });
    const result = await call("play", {
      key: streams.streams[0].key,
      meta: { id, type: "movie", name: "Life fixture" },
      videoId: id,
    });
    assert.ok(!result?.cancelled);
  };
  const play = async () => {
    await startViewing("lifefix:a");
    const hud = await hudPage();
    await waitFor(async () => {
      const d = await call("diagnostics");
      return d.controls.ready && d.controls.visible;
    }, "the HUD covers the viewing");
    await waitFor(
      async () => (await call("hudSnapshot")).player.duration > 0,
      "MPV reports a loaded file",
    );
    return hud;
  };
  const stop = async () => {
    await call("stop");
    await waitFor(
      async () => !(await call("hudSnapshot")).player.active,
      "the viewing stops",
    );
  };
  const cases = {
    async browsing() {
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await answers("browsing");
      return { restoreMs: ms };
    },
    async modal() {
      await main.keyboard.press("Shift+Slash");
      await main.locator(".modal").first().waitFor();
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await delay(1800);
      await nativeMainClick(app, main.locator(".modal .modal-close").first());
      await main.locator(".modal").first().waitFor({ state: "hidden" });
      return { restoreMs: ms };
    },
    async paused() {
      const hud = await play();
      if (!(await call("hudSnapshot")).player.pause)
        await call("playerCommand", { action: "pause" });
      await waitFor(
        async () => (await call("hudSnapshot")).player.pause,
        "MPV was paused before minimising",
      );
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await waitFor(
        async () => (await call("diagnostics")).controls.visible,
        "paused: the HUD comes back over the viewing",
      );
      assert.equal(
        (await call("hudSnapshot")).player.pause,
        true,
        "MPV remains paused after restoring",
      );
      await hud.evaluate(() => {
        window.restoreInput = [];
        for (const type of ["pointerdown", "pointerup", "click"])
          document.addEventListener(
            type,
            (event) =>
              window.restoreInput.push({
                type,
                title: event.target.closest("button")?.title || "",
              }),
            true,
          );
      });
      await nativeHudClick(
        app,
        hud,
        hud.getByTitle("تشغيل أو إيقاف مؤقت (Space)"),
        0.5,
        { arrange: false },
      );
      const input = await hud.evaluate(() => window.restoreInput);
      assert.ok(
        input.some(
          (event) => event.type === "click" && event.title.includes("Space"),
        ),
        `paused: Win32 input did not reach Play (${JSON.stringify(input)})`,
      );
      await waitFor(
        async () => !(await call("hudSnapshot")).player.pause,
        "paused: a real click on the HUD plays",
      );
      await stop();
      await answers("paused");
      return { restoreMs: ms, input };
    },
    async playing() {
      await call("settings", { pauseOnMinimize: false });
      await play();
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await waitFor(
        async () => (await call("diagnostics")).controls.visible,
        "playing: the HUD comes back",
      );
      await stop();
      await call("settings", { pauseOnMinimize: true });
      await answers("playing");
      return { restoreMs: ms };
    },
    // The analysed cause: the viewing ends while Riwaq is minimised.
    async ended() {
      await play();
      await minimize();
      await stop();
      await delay(HOLD);
      const ms = await restore();
      await delay(1800);
      const controls = (await call("diagnostics")).controls;
      assert.equal(controls.visible, false, "ended: no HUD after the restore");
      await answers("ended");
      return { restoreMs: ms };
    },
    async switched() {
      await play();
      await minimize();
      await startViewing("lifefix:b");
      await delay(HOLD);
      const ms = await restore();
      await waitFor(async () => {
        const player = (await call("hudSnapshot")).player;
        return (
          player.active &&
          player.videoId === "lifefix:b" &&
          player.duration > 0 &&
          (await call("diagnostics")).controls.visible
        );
      }, "the replacement viewing alone owns the visible HUD");
      await stop();
      await answers("switched");
      return { restoreMs: ms };
    },
    async fullscreen() {
      await win((w) => w.setFullScreen(true));
      await delay(800);
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await answers("fullscreen");
      await win((w) => w.setFullScreen(false));
      await delay(800);
      return { restoreMs: ms };
    },
    async maximized() {
      await win((w) => w.maximize());
      await delay(500);
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      assert.equal(await win((w) => w.isMaximized()), true);
      await answers("maximized");
      await win((w) => w.unmaximize());
      return { restoreMs: ms };
    },
    async profile() {
      const created = await call("profileCreate", { name: "Life" });
      const id =
        created?.id ||
        (await call("init")).profiles.list.find((p) => p.name === "Life").id;
      await call("profileSwitch", { id });
      await delay(500);
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      await answers("profile");
      return { restoreMs: ms };
    },
    async download() {
      const id = "lifefix:download";
      const streams = await call("streams", { type: "movie", id });
      const profileId = (await call("init")).profiles.active;
      await call("offlineStart", {
        key: streams.streams[0].key,
        meta: { id, type: "movie", name: "Life fixture" },
        videoId: id,
        profileId,
      });
      const item = async () =>
        (await call("offlineList", { profileId })).items.find(
          (entry) => entry.videoId === id,
        );
      await waitFor(
        async () => (await item())?.status === "downloading",
        "the download is active before minimising",
      );
      await minimize();
      await delay(HOLD);
      const ms = await restore();
      assert.equal(
        (await item())?.status,
        "downloading",
        "the transfer is still active after restoring",
      );
      await answers("download");
      await waitFor(
        async () => (await item())?.status === "ready",
        "the transfer finishes after restoring",
      );
      return { restoreMs: ms, download: "ready" };
    },
    async repeated() {
      const before = await metrics();
      const times = [];
      for (let i = 0; i < 20; i++) {
        await minimize();
        await delay(400);
        times.push(await restore());
      }
      await answers("repeated");
      const after = await metrics();
      const sum = (m) => m.reduce((a, b) => a + b.kb, 0);
      times.sort((a, b) => a - b);
      return {
        restoreMs: {
          median: times[10],
          p95: times[Math.ceil(times.length * 0.95) - 1],
          max: times[19],
        },
        mainLagMs: await mainLag(),
        workingSetKb: { before: sum(before), after: sum(after) },
      };
    },
  };
  for (const [name, run] of Object.entries(cases)) {
    if (only && !only.test(name)) continue;
    const started = Date.now();
    try {
      const data = await run();
      results.push({ name, status: "passed", ms: Date.now() - started, data });
    } catch (error) {
      await main.screenshot({ path: join(output, `${name}-failed.png`) });
      results.push({ name, status: "failed", error: error.message });
      // Leave nothing behind for the next case.
      await win((w) => w.isMinimized() && w.restore()).catch(() => {});
      await call("stop").catch(() => {});
    }
  }
  const life = await call("diagnoseRun", {}).catch(() => null);
  results.push({
    name: "diagnostic",
    status: "info",
    data: life?.report?.checks?.find((c) => c.id === "window-life") || null,
  });
} finally {
  restoreCursor();
  await app.close();
  server.close();
}
writeFileSync(
  join(output, "results.json"),
  JSON.stringify({ results, errors }, null, 2),
);
console.log(JSON.stringify({ results, errors }, null, 2));
if (errors.length || results.some((r) => r.status === "failed"))
  process.exitCode = 1;
