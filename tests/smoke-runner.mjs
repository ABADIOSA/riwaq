/**
 * The native smoke: RIWAQ_SMOKE=1 with a NEW RIWAQ_DATA_DIR, on a Windows
 * desktop (CLAUDE.md). Rewritten for 0.58 (Codex's review, P2): the old
 * runner waited for a showcase a fresh profile does not draw and for a
 * title dialog the app no longer has, so none of its later stages ran.
 *
 * 1. Interface stages (tests/smoke-ui.mjs, shared with the Chromium dry
 *    run scripts/test-smoke-ui.mjs): first-run guide, default interface,
 *    the addon page, Discover, the showcase both ways, the title page and
 *    Back, the sources window starting the player.
 * 2. Native stages: that viewing in MPV inside the video surface, pause,
 *    seek, an Arabic subtitle, the native picture stepping aside for a
 *    dialog, the position sealed with DPAPI, resume, the queue and a real
 *    end of file, profiles and a PIN, the stream engine's reasons, an M3U
 *    channel with its guide, a signed update through the real updater, and
 *    a decoded video with the mini player and full screen.
 * 3. Live Cinemeta (RIWAQ_SMOKE_LIVE=1 only): reported on its own, never
 *    part of the pass, because it depends on the internet.
 *
 * Every catalog, picture, stream and subtitle of stages 1 and 2 comes from
 * tests/smoke-fixture.mjs on 127.0.0.1.
 */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { safeStorage } from "electron";
import { generateKeyPairSync, createHash, sign } from "node:crypto";
import { DesktopUpdates } from "../electron/updater.mjs";
import { installerName } from "../core/update-package.mjs";
import { startSmokeFixture, SMOKE_ADDON } from "./smoke-fixture.mjs";
import { interfaceStages, smokeHelpers } from "./smoke-ui.mjs";

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runSmoke({ window, client, player, app, root }) {
  const output = join(root, ".cache", "smoke");
  mkdirSync(output, { recursive: true });
  const results = [];
  const errors = [];
  let live = { status: "not run", detail: "RIWAQ_SMOKE_LIVE is not set" };
  const web = window.webContents;
  web.setBackgroundThrottling(false);
  window.showInactive();
  web.on("console-message", (event) => {
    if (event.level === "error") errors.push(event.message);
  });
  const shot = async (name) => {
    await delay(400);
    writeFileSync(
      join(output, name + ".png"),
      (await web.capturePage()).toPNG(),
    );
  };
  const driver = {
    js: (code) => web.executeJavaScript(code, true),
    // A real key, through Chromium's input path (a <dialog>'s Escape).
    key: async (keyCode) => {
      web.focus();
      web.sendInputEvent({ type: "keyDown", keyCode });
      web.sendInputEvent({ type: "keyUp", keyCode });
    },
    shot,
  };
  const record = (test, data) => {
    results.push({ test, status: "passed", ...(data ? { data } : {}) });
    console.log(`✓ ${test}`);
  };
  const h = smokeHelpers(driver);
  const { js, call, wait, exists } = h;
  const until = (predicate, label, timeout) =>
    wait(() => Promise.resolve(predicate()), label, timeout);
  const profileFile = () =>
    readFileSync(join(app.getPath("userData"), "profile.bin"));
  const sealed = () => JSON.parse(safeStorage.decryptString(profileFile()));
  const fixture = await startSmokeFixture();
  const { base } = fixture;
  try {
    // --- 1. Interface stages --------------------------------------------
    const started = await interfaceStages(driver, {
      manifest: fixture.manifest,
      record,
    });
    const progressKey = `movie:${started.id}`;

    // --- 2. Native stages -----------------------------------------------
    // The source chosen in the sources window plays in MPV, embedded.
    await until(
      () =>
        player.state.active &&
        player.state.meta?.id === started.id &&
        player.state.duration > 20 &&
        player.state.position > 0,
      "native MPV playback of the chosen source",
    );
    await call("playerCommand", { action: "pause" });
    await until(() => player.state.pause === true, "MPV pause");
    await call("playerCommand", { action: "seek", value: 12 });
    await until(() => player.state.position >= 11, "MPV seek");
    const streams = await call("streams", { type: "movie", id: started.id });
    assert.equal(streams.streams.length, 1);
    const streamKey = streams.streams[0].key;
    const subtitles = await call("subtitles", {
      type: "movie",
      id: started.id,
      streamKey,
    });
    await call("subtitle", { key: subtitles[0].key });
    await until(
      () => player.state.tracks.some((t) => t.type === "sub"),
      "Arabic subtitle load",
    );
    await until(
      () => player.host.inspect().visible,
      "native child surface visible",
    );
    assert.equal(player.host.inspect().embedded, true);
    // The player's own settings dialog, opened as the HUD asks for it: the
    // native picture steps aside under HTML and comes back after.
    web.send("riwaq:playerRequest", { type: "settings" });
    await wait(() => exists(".player-modal[open]"), "player settings dialog");
    await until(
      () => !player.host.inspect().visible,
      "native video hidden behind the dialog",
    );
    await shot("player-dialog");
    await h.click(".player-modal .modal-close");
    await until(
      () => player.host.inspect().visible,
      "native video back after the dialog",
    );
    await call("stop");
    assert.ok(client.state.progress[progressKey].position >= 11);
    assert.ok(!profileFile().toString().includes(SMOKE_ADDON.name));
    assert.ok(!profileFile().toString().includes(started.name));
    assert.ok(sealed().progress[progressKey].position >= 11);
    record(
      "Chosen source in MPV inside the surface: pause, seek, Arabic subtitle, picture steps aside for a dialog, position sealed with DPAPI",
    );

    await call("play", {
      key: streamKey,
      meta: { id: started.id, type: "movie", name: started.name },
      videoId: started.id,
    });
    await until(
      () => player.state.duration > 20 && player.state.position >= 11,
      "resume saved position",
    );
    await player.stop();
    record("Native player resumes the sealed position");

    await call("queueEdit", {
      action: "add",
      meta: { id: started.id, type: "movie", name: started.name },
      videoId: started.id,
    });
    await call("play", {
      key: streamKey,
      meta: { id: started.id, type: "movie", name: started.name },
      videoId: started.id,
    });
    await until(
      () =>
        player.state.position > 0 &&
        !client.state.queue.some((q) => q.videoId === started.id),
      "queue consumed only after loading",
    );
    for (const entry of [...client.state.queue])
      client.queueEdit({ action: "remove", key: entry.key });
    client.queueEdit({
      action: "add",
      meta: {
        id: "riwaq:next",
        type: "movie",
        name: "العنوان التالي في الطابور",
      },
      videoId: "riwaq:next",
    });
    client.settings({ autoplay: true });
    web.send("riwaq:state", client.publicState());
    await delay(200);
    player.command({ action: "seek", value: 29 });
    await until(
      () => player.videoId === "riwaq:next" && player.state.position > 0,
      "a real end of file advances to the queued title",
      20000,
    );
    assert.equal(client.state.queue.length, 0);
    client.settings({ autoplay: false });
    web.send("riwaq:state", client.publicState());
    await player.stop();
    record(
      "Queue consumed after loading; a real MPV end of file advances to the queued title; autoplay stays opt-in",
    );

    const viewer = await call("profileCreate", { name: "اختبار التقدم" });
    const viewerId = viewer.profiles.list.find(
      (p) => p.name === "اختبار التقدم",
    ).id;
    await call("play", {
      key: streamKey,
      meta: { id: started.id, type: "movie", name: started.name },
      videoId: started.id,
    });
    await until(() => player.state.position > 0, "playing before a switch");
    // The queue test completed this title, so the new viewing starts near zero.
    // Set a new resume position before the profile switch flushes this viewing.
    await call("playerCommand", { action: "pause" });
    await until(() => player.state.pause === true, "paused before a switch");
    await call("playerCommand", { action: "seek", value: 14 });
    await until(
      () => player.state.position >= 13 && player.state.position <= 15,
      "new resume position before a switch",
    );
    await call("profileSwitch", { id: viewerId });
    assert.equal(player.state.active, false, "a switch stops the viewing");
    assert.deepEqual(client.state.progress, {});
    assert.equal(client.state.queue.length, 0);
    await call("profileSwitch", { id: "default" });
    const savedPosition = client.state.progress[progressKey].position;
    assert.ok(savedPosition >= 13 && savedPosition <= 15);
    assert.equal(sealed().progress[progressKey].position, savedPosition);
    record(
      "Switching viewers stops playback before anything is saved into the next profile",
    );

    assert.ok(streams.streams[0].tier);
    assert.ok(streams.streams[0].reasons.length > 0);
    assert.ok(Array.isArray(streams.groups));
    record("Stream engine returns tiers and inspectable ranking reasons");

    await call("liveAdd", {
      kind: "m3u",
      name: "اختبار",
      url: `${base}/live.m3u`,
    });
    const channels = await call("liveChannels", {});
    web.send("riwaq:state", client.publicState());
    assert.equal(channels.total, 1);
    assert.equal(channels.channels[0].name, "قناة رِواق");
    assert.equal(channels.channels[0].now?.title, "برنامج الاختبار");
    // A channel never carries its playback address across the bridge.
    assert.ok(!JSON.stringify(channels).includes("/audio.wav"));
    const guide = await call("liveGuide", {
      start: Date.now() - 1800000,
      hours: 4,
    });
    assert.ok(guide.rows[0].blocks.length >= 1);
    await h.destination("بث مباشر");
    await wait(() => exists(".channel-card"), "live channel grid");
    await shot("livetv");
    await call("playChannel", { key: channels.channels[0].key });
    await until(
      () => player.state.active && player.state.live === true,
      "live channel playback",
    );
    await call("stop");
    await h.click(".riwaq-wordmark");
    record(
      "M3U source with an XMLTV guide: channel grid, guide blocks, live playback by opaque key",
    );

    const guestState = await call("profileCreate", { name: "ضيف" });
    const guestId = guestState.profiles.list.find((p) => p.name === "ضيف").id;
    await call("profileSwitch", { id: guestId });
    assert.equal(client.state.favorites.length, 0);
    assert.equal(Object.keys(client.state.progress).length, 0);
    await call("profilePin", { id: guestId, pin: "2468" });
    await call("profileUpdate", { id: guestId, lockedRooms: ["live"] });
    await call("profileLock");
    const blocked = await js(
      `window.riwaq.call('liveChannels',{}).then(()=>'allowed',(e)=>e.message)`,
    );
    assert.match(blocked, /محمي/);
    assert.ok(!JSON.stringify(sealed()).includes("2468"));
    await call("profileUnlock", { pin: "2468" });
    assert.equal((await call("liveChannels", {})).total, 1);
    await call("profileSwitch", { id: "default" });
    assert.equal(client.state.progress[progressKey].position, savedPosition);
    record(
      "Profiles isolate library and progress, hash the PIN and gate a locked room",
    );

    // A signed update through the real updater and its page. It cannot run:
    // the launch hook throws and the fixture key is never a shipped key.
    web.send("riwaq:state", client.publicState());
    await h.openSettingsPage("التحديثات", "التحديثات");
    await wait(() => exists(".updates-studio"), "update page");
    const originalUpdates = client.updates;
    const originalRequest = client.request;
    const originalPreferences = client.state.updates;
    const fixtureKeys = generateKeyPairSync("ed25519");
    const updateBytes = Buffer.alloc(128 * 1024, 42);
    const version = "99.0.1";
    const payload = Buffer.from(
      JSON.stringify({
        schema: 1,
        repo: "ABADIOSA/riwaq",
        version,
        platform: "win32-x64",
        channel: "beta",
        publishedAt: new Date().toISOString(),
        filename: installerName(version),
        size: updateBytes.length,
        sha512: createHash("sha512").update(updateBytes).digest("hex"),
        notes: "معاينة اختبارية لمسار التحديث الموقّع.",
      }),
    );
    const envelope = JSON.stringify({
      payload: payload.toString("base64"),
      signature: sign(null, payload, fixtureKeys.privateKey).toString("base64"),
    });
    try {
      client.state.updates = { autoDownload: false, installOnExit: false };
      client.request = async () => [
        {
          tag_name: `v${version}`,
          name: "اختبار التحديث",
          html_url: `https://github.com/ABADIOSA/riwaq/releases/tag/v${version}`,
          prerelease: true,
          assets: [{ name: "riwaq-update.json" }],
        },
      ];
      client.updates = new DesktopUpdates(client, {
        current: app.getVersion(),
        directory: join(app.getPath("userData"), "smoke-update-fixture"),
        publicKey: fixtureKeys.publicKey,
        installed: true,
        fetcher: async (url) =>
          new Response(url.endsWith(".json") ? envelope : updateBytes),
        launch: async () => {
          throw new Error("Test cannot execute an installer");
        },
        onChange: () => web.send("riwaq:state", client.publicState()),
      });
      web.send("riwaq:state", client.publicState());
      await h.press(".updates-studio", "تحقق الآن");
      await until(
        () => client.updates.runtime.status === "available",
        "signed update available",
      );
      // Main can advertise the package before React has finished the check.
      await wait(
        () =>
          js(`(() => {
            const button = [...document.querySelectorAll(".updates-studio button")]
              .find((item) => item.textContent.trim().startsWith("تنزيل التحديث"));
            if (!button || button.disabled) return false;
            button.click();
            return true;
          })()`),
        "signed update download button enabled",
      );
      await until(
        () => ["ready", "error"].includes(client.updates.runtime.status),
        "signed download finished",
      );
      assert.equal(
        client.updates.runtime.status,
        "ready",
        client.updates.runtime.error || client.updates.runtime.detail,
      );
      assert.equal(client.updates.runtime.verified, true);
      await wait(
        () =>
          js(
            `document.querySelector('.updates-studio').textContent.includes('تحديثك جاهز')`,
          ),
        "update ready appears in the UI",
      );
      await shot("updates-ready");
      const size = window.getSize();
      window.setSize(980, 680);
      await delay(300);
      assert.equal(
        await js(`document.documentElement.scrollWidth > window.innerWidth`),
        false,
      );
      window.setSize(...size);
      // The fixture store starts with installOnExit off; the switch turns it on.
      await h.click('.updates-studio [aria-label="التثبيت عند إغلاق رِواق"]');
      await until(
        () => client.updates.store.installOnExit === true,
        "install-on-exit preference",
      );
      record(
        "Signed update through the real updater: check, verified download, ready state at 980×680, install-on-exit switch",
      );
    } finally {
      client.request = originalRequest;
      client.updates = originalUpdates;
      client.state.updates = originalPreferences;
      client.persist();
      web.send("riwaq:state", client.publicState());
    }

    const videoPath = join(output, "test-video.y4m");
    const frame = Buffer.concat([
      Buffer.from("FRAME\n"),
      Buffer.alloc(320 * 180, 95),
      Buffer.alloc(160 * 90, 115),
      Buffer.alloc(160 * 90, 145),
    ]);
    writeFileSync(
      videoPath,
      Buffer.concat([
        Buffer.from("YUV4MPEG2 W320 H180 F5:1 Ip A1:1 C420jpeg\n"),
        ...Array(150).fill(frame),
      ]),
    );
    await player.start({
      executable: join(root, "vendor", "mpv", "mpv.exe"),
      settings: client.state.settings,
      url: videoPath,
      local: true,
      meta: {
        id: "test-video",
        type: "local",
        name: "Riwaq video decoder test",
      },
      videoId: "test-video",
    });
    await until(
      () =>
        player.state.tracks.some((t) => t.type === "video") &&
        player.state.position > 0,
      "actual video decoding",
    );
    await until(() => player.host.inspect().visible, "embedded video surface");
    const fullRect = player.host.inspect().rectangle;
    assert.equal(player.host.inspect().nativeVisible, true);
    assert.equal(player.host.inspect().siblingsClipped, true);
    assert.ok(fullRect.width > 800 && fullRect.height > 300);
    await call("playerCommand", { action: "pip" });
    await until(
      () => player.host.inspect().rectangle.width < fullRect.width / 2,
      "mini player native resize",
    );
    await shot("mini-player");
    await call("playerCommand", { action: "pip" });
    await call("playerCommand", { action: "fullscreen" });
    await until(() => window.isFullScreen(), "embedded full screen");
    await call("playerCommand", { action: "fullscreen" });
    await until(() => !window.isFullScreen(), "leave full screen");
    player.subtitle(`${base}/ar.srt`);
    await until(
      () => player.state.tracks.some((t) => t.type === "sub" && t.selected),
      "video subtitle selection",
    );
    player.send([
      "screenshot-to-file",
      join(output, "mpv-subtitles.png"),
      "subtitles",
    ]);
    await delay(400);
    if (process.env.RIWAQ_REVIEW) {
      player.command({ action: "pause" });
      console.log("REVIEW_READY: embedded video and Arabic subtitles");
      console.log(JSON.stringify(player.host.inspect()));
      await delay(45000);
    }
    await player.stop();
    record(
      "Native video decoding, mini player, full screen and a selected Arabic subtitle",
    );
    assert.ok(
      !errors.some((e) => /Uncaught|Minified React error/.test(e)),
      errors.join("\n"),
    );
    record("No uncaught renderer errors");

    // --- 3. Live Cinemeta, on its own ------------------------------------
    if (process.env.RIWAQ_SMOKE_LIVE) {
      try {
        const top = await client.request(
          "https://v3-cinemeta.strem.io/catalog/movie/top.json",
        );
        assert.ok(top?.metas?.length > 0);
        await h.click(".riwaq-wordmark");
        await wait(
          () =>
            js(
              `[...document.querySelectorAll('.poster-card img')].some((i) => !i.src.startsWith(${JSON.stringify(base)}) && i.complete && i.naturalWidth > 0)`,
            ),
          "Cinemeta posters on Home",
          60000,
        );
        live = { status: "passed", detail: `${top.metas.length} titles` };
      } catch (error) {
        live = { status: "failed", detail: error.message };
      }
    }
    const report = { passed: true, results, live, rendererErrors: errors };
    writeFileSync(
      join(output, "results.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify({ ...report, output }, null, 2));
  } catch (error) {
    writeFileSync(
      join(output, "results.json"),
      JSON.stringify(
        {
          passed: false,
          results,
          live,
          error: error.stack,
          fixtureRequests: [...new Set(fixture.requests)].slice(0, 80),
        },
        null,
        2,
      ),
    );
    console.error(error);
    await shot("failure").catch(() => {});
    process.exitCode = 1;
  } finally {
    await fixture.close();
    await player.stop();
    app.exit(process.exitCode || 0);
  }
}
