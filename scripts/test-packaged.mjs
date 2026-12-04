import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createServer } from "node:net";
import { createServer as createHttpServer } from "node:http";
import assert from "node:assert/strict";

const sourceMode = process.argv.includes("--source");
const offlineMode = process.argv.includes("--offline");
const checkWordmark = process.argv.includes("--wordmark");
const stallLayout = process.argv.includes("--stall-layout");
const executable = resolve(
  sourceMode
    ? "node_modules/electron/dist/electron.exe"
    : process.argv[2] || "release/win-unpacked/Riwaq.exe",
);
// The build under test must report the version this checkout declares; a
// literal here goes stale with every release.
const expectedVersion = JSON.parse(
  readFileSync(resolve("package.json"), "utf8"),
).version;
const output = resolve(
  sourceMode ? ".cache/native-source-test" : ".cache/packaged-test",
);
mkdirSync(output, { recursive: true });
const listener = createServer();
await new Promise((r) => listener.listen(0, "127.0.0.1", r));
const port = listener.address().port;
await new Promise((r) => listener.close(r));
const env = {
  ...process.env,
  RIWAQ_DATA_DIR: join(output, "profile-" + Date.now()),
};
delete env.RIWAQ_SMOKE;
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(
  executable,
  [...(sourceMode ? ["."] : []), `--remote-debugging-port=${port}`],
  {
    env,
    // This is a GUI visibility test: SW_HIDE hides the first native window
    // on Windows, making IsWindowVisible fail even when the video decodes.
    windowsHide: false,
    stdio: "ignore",
  },
);
let websocket,
  id = 0;
let fixtureServer;
try {
  const start = Date.now();
  let targets;
  const mainPage = (target) =>
    target.type === "page" &&
    target.url.includes("/dist/index.html") &&
    !target.url.endsWith("#hud");
  while (Date.now() - start < 60000) {
    try {
      targets = await fetch(`http://127.0.0.1:${port}/json`).then((r) =>
        r.json(),
      );
      if (targets.some(mainPage)) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  const target = targets?.find(mainPage);
  assert.ok(target, "Packaged renderer started");
  websocket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    websocket.addEventListener("open", r, { once: true });
    websocket.addEventListener("error", j, { once: true });
  });
  const pending = new Map();
  const rendererErrors = [];
  websocket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown")
      rendererErrors.push(
        message.params.exceptionDetails.exception?.description ||
          message.params.exceptionDetails.text,
      );
    if (message.id) {
      const p = pending.get(message.id);
      pending.delete(message.id);
      message.error
        ? p?.reject(new Error(message.error.message))
        : p?.resolve(message.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const requestId = ++id;
      pending.set(requestId, { resolve, reject });
      websocket.send(JSON.stringify({ id: requestId, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  let loaded = false;
  await send("Runtime.enable");
  for (let i = 0; i < 160; i++) {
    loaded = await evaluate(
      offlineMode
        ? `!!document.querySelector('.app .search-box input') && !!document.querySelector('.app .content') && !!document.querySelector('.riwaq-masthead, .sidebar')`
        : `!!document.querySelector('.hero, .session-home') && document.querySelectorAll('.poster-card').length > 0`,
    );
    if (loaded) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  assert.ok(
    loaded,
    offlineMode ? "Application shell loads" : "Application loads live catalogs",
  );
  const diagnostics = await evaluate(`window.riwaq.call('diagnostics')`);
  assert.equal(diagnostics.mpv, true);
  assert.equal(diagnostics.encryption, true);
  assert.equal(diagnostics.video.embedded, true);
  assert.equal(diagnostics.version, expectedVersion);
  const state = await evaluate(`window.riwaq.call('init')`);
  assert.equal(state.user, null);
  assert.equal(state.addons.length, 1);
  assert.equal(state.addons[0].name, "Cinemeta");
  assert.deepEqual(state.queue, []);
  assert.equal(
    state.onboarding.required,
    true,
    "fresh packaged install needs the guide",
  );
  // IPC hydration can finish before React opens the guide's dialog.
  // Keep the visible-guide assertion, but allow its renderer to catch up.
  let welcomeVisible = false;
  for (let n = 0; n < 100; n++) {
    welcomeVisible = await evaluate(
      `!!document.querySelector('dialog.first-run[open]')`,
    );
    if (welcomeVisible) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(welcomeVisible, true, "fresh guide becomes visible");
  const welcomeShot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(
    join(output, "packaged-welcome.png"),
    Buffer.from(welcomeShot.data, "base64"),
  );
  assert.equal(
    await evaluate(
      `(() => { const button = [...document.querySelectorAll('dialog.first-run[open] button')].find(b => b.textContent.includes('الدخول مباشرة، أكمل لاحقاً')); if (!button) return false; button.click(); return true; })()`,
    ),
    true,
  );
  for (let n = 0; n < 100; n++) {
    if (!(await evaluate(`window.riwaq.call('init')`)).onboarding.required)
      break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(
    (await evaluate(`window.riwaq.call('init')`)).onboarding.required,
    false,
  );
  assert.equal(
    (await evaluate(`window.riwaq.call('usageState')`)).enabled,
    false,
    "skip never consents to metrics",
  );
  if (checkWordmark) {
    await send("Network.enable");
    await send("Network.setBlockedURLs", { urls: ["http://*", "https://*"] });
    await send("DOM.enable");
    await send("CSS.enable");
    for (const [language, word] of [
      ["ar", "رِواق"],
      ["en", "Riwaq"],
    ]) {
      await evaluate(`(async () => {
        const api = window.riwaq;
        const state = await api.call('init');
        await api.call('settings', {uiLanguage:${JSON.stringify(language)}, wheelOpen:true, sidebarCollapsed:false, appearance:{...state.settings.appearance,navStyle:'rail'}});
        return true;
      })()`);
      await send("Page.reload");
      await new Promise((resolve) => setTimeout(resolve, 400));
      let loaded = false;
      let expanded = false;
      for (let n = 0; n < 80; n++) {
        loaded = await evaluate(`(() => {
          const head = document.querySelector('.riwaq-wordmark');
          const drawer = document.querySelector('.riwaq-nav-dialog');
          if (head?.dataset.brand === 'mark' && !drawer?.open) document.querySelector('.riwaq-drawer-trigger')?.click();
          return (drawer?.open ? drawer : head)?.querySelector('.riwaq-brand-name')?.textContent?.trim() === ${JSON.stringify(word)};
        })()`).catch(() => false);
        if (loaded) break;
        if (!expanded)
          expanded = await evaluate(`(() => {
            const button = document.querySelector('.riwaq-collapse');
            if (document.documentElement.lang !== ${JSON.stringify(language)} || document.querySelector('.riwaq-wordmark')?.dataset.brand !== 'mark' || !button?.getClientRects().length) return false;
            button.click();
            return true;
          })()`).catch(() => false);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      assert.ok(
        loaded,
        `packaged ${language} wordmark is visible ${await evaluate(`JSON.stringify({ width:innerWidth, language:document.documentElement.lang, brand:document.querySelector('.riwaq-wordmark')?.dataset.brand, drawer:!!document.querySelector('.riwaq-nav-dialog[open]') })`)}`,
      );
      assert.equal(
        await evaluate(
          `(async () => (await document.fonts.load('700 25px "Riwaq Wordmark"', ${JSON.stringify(word)})).some((face) => face.status === 'loaded'))()`,
        ),
        true,
      );
      const { root } = await send("DOM.getDocument");
      const { nodeId } = await send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: await evaluate(
          `document.querySelector('.riwaq-nav-dialog[open]') ? '.riwaq-nav-dialog .riwaq-brand-name' : '.riwaq-wordmark .riwaq-brand-name'`,
        ),
      });
      const { fonts } = await send("CSS.getPlatformFontsForNode", { nodeId });
      assert.ok(
        fonts.length &&
          fonts.every(
            (font) =>
              font.isCustomFont && /RiwaqWordmark/.test(font.postScriptName),
          ),
        JSON.stringify(fonts),
      );
      console.log(
        `Packaged ${language} wordmark uses the bundled font with HTTP(S) blocked`,
      );
    }
    await evaluate(
      `document.querySelector('.riwaq-nav-dialog[open]')?.close()`,
    );
    await send("Network.setBlockedURLs", { urls: [] });
  }
  const screenshot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(
    join(output, "packaged-home.png"),
    Buffer.from(screenshot.data, "base64"),
  );
  const frame = Buffer.concat([
    Buffer.from("FRAME\n"),
    Buffer.alloc(320 * 180, 95),
    Buffer.alloc(160 * 90, 115),
    Buffer.alloc(160 * 90, 145),
  ]);
  const videoPath = join(output, "restart-fixture.mkv");
  const rawPath = join(output, "restart-fixture.y4m");
  writeFileSync(
    rawPath,
    Buffer.concat([
      Buffer.from("YUV4MPEG2 W320 H180 F5:1 Ip A1:1 C420jpeg\n"),
      ...Array(100).fill(frame),
    ]),
  );
  execFileSync(
    resolve("vendor/mpv/mpv.exe"),
    ["--no-config", "--ovc=ffv1", "--of=matroska", `--o=${videoPath}`, rawPath],
    { timeout: 20000, windowsHide: true },
  );
  const video = readFileSync(videoPath);
  let base;
  fixtureServer = createHttpServer((req, res) => {
    if (req.url === "/video.mkv") {
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const start = range ? Number(range[1]) : 0;
      const end = range?.[2]
        ? Math.min(Number(range[2]), video.length - 1)
        : video.length - 1;
      if (start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${video.length}` });
        return res.end();
      }
      res.writeHead(range ? 206 : 200, {
        "Content-Type": "video/x-matroska",
        "Content-Length": end - start + 1,
        "Accept-Ranges": "bytes",
        ...(range
          ? { "Content-Range": `bytes ${start}-${end}/${video.length}` }
          : {}),
      });
      return res.end(video.subarray(start, end + 1));
    }
    const data =
      req.url === "/manifest.json"
        ? {
            id: "riwaq.packaged-test",
            name: "Packaged test fixture",
            version: "1.0.0",
            resources: ["stream"],
            types: ["movie"],
            catalogs: [],
          }
        : {
            streams: [
              { name: "Packaged native test", url: base + "/video.mkv" },
            ],
          };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  });
  await new Promise((r) => fixtureServer.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${fixtureServer.address().port}`;
  await evaluate(`window.riwaq.on('player',p=>window.__packagedPlayer=p);true`);
  await evaluate(
    `window.riwaq.call('install',{url:${JSON.stringify(base + "/manifest.json")}})`,
  );
  const streams = await evaluate(
    `window.riwaq.call('streams',{type:'movie',id:'riwaq:packaged'})`,
  );
  await evaluate(
    `window.riwaq.call('queueEdit',{action:'add',meta:{id:'riwaq:packaged',type:'movie',name:'Packaged native verification'},videoId:'riwaq:packaged'})`,
  );
  if (stallLayout)
    await evaluate(
      `window.__normalLayoutFrame = window.requestAnimationFrame; window.__stalledLayoutFrames = 0; window.requestAnimationFrame = () => { window.__stalledLayoutFrames++; return 0; }; true`,
    );
  await evaluate(
    `window.riwaq.call('play',{key:${JSON.stringify(streams.streams[0].key)},meta:{id:'riwaq:packaged',type:'movie',name:'Packaged native verification'},videoId:'riwaq:packaged'})`,
  );
  let decoded = false;
  for (let i = 0; i < 80; i++) {
    decoded = await evaluate(
      `window.__packagedPlayer?.tracks.some(t=>t.type==='video') && window.__packagedPlayer?.position>0`,
    );
    if (decoded) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.ok(decoded, "Packaged MPV decodes actual video");
  // Keep the short fixture alive while inspecting window/HUD transitions.
  await evaluate(`window.riwaq.call('playerCommand',{action:'pause'})`);
  await evaluate(`window.riwaq.call('playerCommand',{action:'seek',value:8})`);
  let saved;
  for (let i = 0; i < 60; i++) {
    saved = await evaluate(`window.__packagedPlayer`);
    if (saved.pause && Math.abs(saved.position - 8) <= 0.25) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.ok(saved.pause && Math.abs(saved.position - 8) <= 0.25);
  const afterPlay = await evaluate(`window.riwaq.call('init')`);
  assert.deepEqual(
    afterPlay.queue,
    [],
    "Loaded queue item is consumed in portable build",
  );
  // Decoding can start before React has committed the theater and reported
  // its rectangle. Wait for the actual native surface, as the source smoke does.
  let active;
  for (let i = 0; i < 80; i++) {
    active = await evaluate(`window.riwaq.call('diagnostics')`);
    if (active.video.nativeVisible && active.video.siblingsClipped) break;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  if (!active.video.nativeVisible || !active.video.siblingsClipped) {
    const failure = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(
      join(output, "native-failure.png"),
      Buffer.from(failure.data, "base64"),
    );
    console.error({
      rendererErrors,
      dom: await evaluate(
        `JSON.stringify({visibility:document.visibilityState,active:window.__packagedPlayer?.active,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText.slice(0,300)),player:document.querySelector('.theater')?.className,hidden:document.querySelector('.theater')?.hidden,bounds:document.querySelector('.video-surface')?.getBoundingClientRect().toJSON()})`,
      ),
    });
  }
  assert.ok(
    active.video.nativeVisible && active.video.siblingsClipped,
    JSON.stringify(active.video),
  );
  assert.ok(active.video.rectangle.width > 800);
  assert.ok(
    active.video.outputWindows?.some(
      (w) => w.visible && w.width > 800 && w.height > 0,
    ),
    "MPV's actual child output is visible, not just the grey host",
  );
  if (stallLayout) {
    assert.ok(
      await evaluate(`window.__stalledLayoutFrames > 0`),
      "layout rendering frames were actually suspended",
    );
    await evaluate(
      `window.requestAnimationFrame = window.__normalLayoutFrame; delete window.__normalLayoutFrame; true`,
    );
  }
  const recoveries = [];
  for (const stage of [1, 2]) {
    await evaluate(`window.riwaq.call('playerCommand',{action:'repairVideo'})`);
    let state;
    const recovered = () =>
      state?.compatibilityStage === stage &&
      state.voConfigured &&
      state.outWidth > 0 &&
      state.pause &&
      Math.abs(state.position - saved.position) <= 0.25 &&
      !state.loading;
    for (let i = 0; i < 80; i++) {
      state = await evaluate(`window.__packagedPlayer`);
      if (recovered()) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(
      recovered(),
      `Compatibility restart ${stage} must decode while paused at ${saved.position}s (observed ${state?.position}s, pause=${state?.pause}, loaded=${!state?.loading})`,
    );
    let surface;
    for (let i = 0; i < 60; i++) {
      surface = (await evaluate(`window.riwaq.call('diagnostics')`)).video;
      if (surface.outputWindows?.some((w) => w.visible && w.width > 800)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(
      surface.outputWindows?.some((w) => w.visible && w.width > 800),
      "Restart restores the MPV child surface",
    );
    recoveries.push({
      stage,
      paused: state.pause,
      position: state.position,
      surface,
    });
  }
  assert.deepEqual(
    rendererErrors,
    [],
    "No uncaught renderer errors during playback",
  );
  await evaluate(`window.riwaq.call('stop')`);
  assert.equal(await evaluate(`window.__packagedPlayer.active`), false);
  const result = {
    passed: true,
    mode: sourceMode ? "source" : "packaged",
    packagedFile: executable.split(/[\\/]/).pop(),
    checks: [
      sourceMode
        ? "Electron application starts from source"
        : "Portable application starts",
      `Version ${expectedVersion} and per-profile queue are present`,
      "Loaded queue entry is consumed by the player",
      offlineMode
        ? "Application shell renders (external catalogs not asserted)"
        : "Live catalogs render",
      "Bundled MPV is found",
      "Windows encryption is available",
      "Fresh profile contains no test data",
      "Native module creates child video surface",
      "Bundled MPV decodes a real video fixture inside the application",
      "Native surface is visible and Chromium siblings clip correctly",
      ...(stallLayout
        ? [
            "Video bounds reach the native surface even when rendering frames are suspended",
          ]
        : []),
    ],
    diagnostics,
    activeVideo: active.video,
    recoveries,
  };
  writeFileSync(join(output, "results.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await evaluate("setTimeout(() => window.close(), 100); true").catch(() => {});
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  websocket?.close();
  fixtureServer?.closeAllConnections();
  fixtureServer?.close();
  setTimeout(() => child.kill(), 1000).unref();
}
