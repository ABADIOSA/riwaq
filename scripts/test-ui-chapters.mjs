// Issue #163 in a real Chromium: the built HUD page (dist, #hud) over a stub
// bridge, as scripts/test-ui-feedback.mjs drives it. No Electron, MPV or
// Windows: the HUD's native window, MPV's real chapter-list and Windows input
// are scripts/test-player-hud.mjs's (Windows only).
//
//   npm run build && node scripts/test-ui-chapters.mjs
//
// UI_ONLY=<pattern> runs some checks; RIWAQ_DIST=<dir> tests another build
// (0.57.0's fails here: it has the strip and no list). Screenshots land in
// .cache/ui-chapters.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import assert from "node:assert/strict";
import { loadPlaywright } from "./fixtures/ui-browse-addon.mjs";
import { drawnContrast } from "./fixtures/contrast.mjs";
import { DEFAULT_SETTINGS } from "../core/protocol.mjs";
import { publicHotkeys } from "../core/hotkeys.mjs";

const { chromium } = loadPlaywright();
const dist = resolve(process.env.RIWAQ_DIST || "dist");
if (!existsSync(join(dist, "index.html")))
  throw new Error("Build first: npm run build");
const output = resolve(".cache/ui-chapters");
mkdirSync(output, { recursive: true });
const only = process.env.UI_ONLY ? new RegExp(process.env.UI_ONLY) : null;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/") path = "/index.html";
  const file = join(dist, path);
  if (!file.startsWith(dist + sep) || !existsSync(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "" });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.RIWAQ_CHROMIUM || undefined,
});

const LONG =
  "A very long chapter name that keeps going far beyond what the bar can hold";
const CHAPTERS = [
  { time: 20, title: "Opening" },
  { time: 900, title: "Journey" },
  { time: 2400, title: "" },
  { time: 3600, title: LONG },
  { time: 5600, title: "Credits" },
];
const baseState = (lang, extra = {}) => ({
  settings: { ...DEFAULT_SETTINGS, uiLanguage: lang, ...extra },
  progress: {},
  hotkeys: publicHotkeys({}),
});
const basePlayer = (extra = {}) => ({
  active: true,
  name: "Fixture",
  videoId: "tt0000001",
  mediaType: "movie",
  meta: { id: "tt0000001", type: "movie", name: "Fixture" },
  position: 1500,
  duration: 6400,
  volume: 60,
  volumeMax: 150,
  speed: 1,
  pause: true,
  tracks: [],
  chapters: CHAPTERS,
  ...extra,
});

/** The HUD page over a stub bridge that records every call. */
async function openHud({
  lang = "en",
  settings = {},
  player = {},
  viewport = { width: 1280, height: 720 },
  emulate = {},
} = {}) {
  const context = await browser.newContext({ viewport, ...emulate });
  await context.route(/^https?:\/\//, (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort("internetdisconnected"),
  );
  const hud = await context.newPage();
  const errors = [];
  hud.on("pageerror", (e) => errors.push(e.message));
  const state = baseState(lang, settings);
  const now = basePlayer(player);
  await hud.addInitScript(
    ({ state, player, lang }) => {
      try {
        localStorage.setItem("riwaq.language", lang);
      } catch {}
      window.__calls = [];
      const listeners = {};
      window.__emit = (event, value) =>
        listeners[event]?.forEach((fn) => fn(value));
      // A preview frame drawn here: a real image for the thumbnail box.
      const frame = () => {
        const c = document.createElement("canvas");
        c.width = 160;
        c.height = 90;
        const g = c.getContext("2d");
        g.fillStyle = "#335";
        g.fillRect(0, 0, 160, 90);
        g.fillStyle = "#eb5";
        g.fillRect(20, 20, 60, 40);
        return c.toDataURL("image/png");
      };
      window.riwaq = {
        call: async (method, args) => {
          window.__calls.push([method, args]);
          if (method === "hudSnapshot") return { state, player };
          if (method === "trickplay")
            return window.__noPreview ? null : frame();
          if (method === "subtitles") return [];
          if (method === "playerSources") return { streams: [] };
          if (method === "systemContrast") return false;
          return true;
        },
        on: (event, fn) => {
          (listeners[event] ||= []).push(fn);
          return () => {};
        },
      };
    },
    { state, player: now, lang },
  );
  await hud.goto(`${origin}/#hud`);
  await hud.waitForSelector(".hud-bottom");
  // Wake the controls.
  await hud.mouse.move(640, 300);
  await hud.mouse.move(650, 310);
  await hud.waitForTimeout(150);
  const calls = (method, action) =>
    hud.evaluate(
      ([m, a]) =>
        window.__calls
          .filter(([cm, ca]) => cm === m && (!a || ca?.action === a))
          .map(([, ca]) => ca),
      [method, action],
    );
  const clear = () => hud.evaluate(() => (window.__calls = []));
  return { hud, context, errors, calls, clear, player: now };
}

const results = [];
const check = async (name, fn) => {
  if (only && !only.test(name)) return;
  let open;
  try {
    await fn((o) => (open = o));
    results.push({ name, pass: true });
    console.log(`✔ ${name}`);
  } catch (e) {
    const error = e.message.split("\n").slice(0, 4).join(" ");
    results.push({ name, pass: false, error });
    console.log(`✗ ${name}: ${error}`);
    await open?.hud
      .screenshot({ path: join(output, `failed-${results.length}.png`) })
      .catch(() => {});
  } finally {
    await open?.context.close().catch(() => {});
  }
};
const track = (hud) => hud.locator(".hud-track");
/** The pointer over the timeline at `t` seconds of `duration`. */
async function hoverAt(hud, t, duration = 6400) {
  const box = await track(hud).boundingBox();
  await hud.mouse.move(
    box.x + (t / duration) * box.width,
    box.y + box.height / 2,
  );
  await hud.waitForTimeout(80);
}

for (const lang of ["en", "ar"]) {
  const chapter = (n) => (lang === "en" ? `Chapter ${n}` : `الفصل ${n}`);

  await check(
    `${lang}: one row of chapters: ticks stay, the strip is gone`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      assert.equal(await o.hud.locator(".chapter-strip").count(), 0);
      assert.equal(await o.hud.locator(".hud-chapter-tick").count(), 5);
      const now = o.hud.locator(".chapter-now");
      assert.equal(await now.getAttribute("aria-expanded"), "false");
      assert.equal(await now.getAttribute("aria-haspopup"), "menu");
      assert.equal((await now.textContent()).trim(), "Journey");
      await o.hud.screenshot({ path: join(output, `bar-${lang}.png`) });
      assert.deepEqual(o.errors, []);
    },
  );

  await check(
    `${lang}: the chapter under the pointer sits right of the preview's time`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      for (const [t, name] of [
        [100, "Opening"],
        [1000, "Journey"],
        [3000, chapter(3)],
        [6000, "Credits"],
      ]) {
        await hoverAt(o.hud, t);
        const label = o.hud.locator(".hud-seek-time");
        await label.waitFor();
        const chapterName = label.locator(".seek-label-chapter");
        assert.equal((await chapterName.textContent()).trim(), name, `at ${t}`);
        const timeBox = await label.locator(".seek-label-time").boundingBox();
        const nameBox = await chapterName.boundingBox();
        assert.ok(nameBox.x >= timeBox.x + timeBox.width, "name to the right");
        assert.ok(Math.abs(nameBox.y - timeBox.y) < 6, "on the same line");
      }
      // The preview's time decides: the label reads the same seconds the
      // preview was asked for.
      await hoverAt(o.hud, 1000);
      await o.hud.waitForTimeout(400);
      const asked = (await o.calls("trickplay")).at(-1).at;
      const shown = (
        await o.hud.locator(".seek-label-time").textContent()
      ).trim();
      const clock = (s) =>
        `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      assert.equal(shown, clock(asked));
      // Under the thumbnail.
      await o.hud.locator(".hud-seek-thumb img").waitFor();
      const thumb = await o.hud.locator(".hud-seek-thumb").boundingBox();
      const label = await o.hud.locator(".hud-seek-time").boundingBox();
      assert.ok(label.y >= thumb.y + thumb.height - 1, "below the preview");
      await o.hud.screenshot({ path: join(output, `hover-${lang}.png`) });
    },
  );

  await check(
    `${lang}: a long chapter name is cut and its tooltip holds it`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      await hoverAt(o.hud, 4000);
      const name = o.hud.locator(".seek-label-chapter");
      assert.equal(await name.getAttribute("title"), LONG);
      const fit = await name.evaluate((el) => ({
        cut: el.scrollWidth > el.clientWidth,
        width: el.getBoundingClientRect().width,
      }));
      assert.ok(fit.cut && fit.width <= 202, JSON.stringify(fit));
      const label = await o.hud.locator(".hud-seek-time").boundingBox();
      assert.ok(label.width <= 282, `label ${label.width}`);
      // Near the end of the track it stays inside the window.
      await hoverAt(o.hud, 6390);
      const end = await o.hud.locator(".hud-seek-time").boundingBox();
      assert.ok(end.x + end.width <= 1280 && end.x >= 0, JSON.stringify(end));
    },
  );

  await check(
    `${lang}: without previews the time and chapter still show`,
    async (keep) => {
      const o = keep(
        await openHud({ lang, settings: { seekThumbnails: "off" } }),
      );
      await hoverAt(o.hud, 1000);
      assert.equal(await o.hud.locator(".hud-seek-thumb").count(), 0);
      assert.equal(
        (await o.hud.locator(".seek-label-chapter").textContent()).trim(),
        "Journey",
      );
      await o.hud.evaluate(() => (window.__noPreview = true));
      await o.hud.mouse.move(640, 300);
      const p = keep(await openHud({ lang }));
      await p.hud.evaluate(() => (window.__noPreview = true));
      await hoverAt(p.hud, 6000);
      await p.hud.waitForTimeout(400);
      assert.equal(
        (await p.hud.locator(".seek-label-chapter").textContent()).trim(),
        "Credits",
      );
      await p.context.close();
    },
  );

  await check(
    `${lang}: the list opens on the playing chapter and keeps the controls up`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      await o.hud.locator(".chapter-now").click();
      const menu = o.hud.locator(".chapter-menu");
      await menu.waitFor();
      assert.equal(
        await o.hud.locator(".chapter-now").getAttribute("aria-expanded"),
        "true",
      );
      const items = menu.locator('[role="menuitemradio"]');
      assert.equal(await items.count(), 5);
      const rows = await items.evaluateAll((list) =>
        list.map((b) => [
          b.querySelector(".chapter-menu-time").textContent.trim(),
          b.querySelector(".chapter-menu-name").textContent.trim(),
          b.getAttribute("aria-checked"),
        ]),
      );
      assert.deepEqual(rows, [
        ["0:20", "Opening", "false"],
        ["15:00", "Journey", "true"],
        ["40:00", chapter(3), "false"],
        ["1:00:00", LONG, "false"],
        ["1:33:20", "Credits", "false"],
      ]);
      // The playing one is marked, and has the keyboard.
      const focused = await o.hud.evaluate(() => ({
        checked: document.activeElement?.getAttribute("aria-checked"),
        current: document.activeElement?.classList.contains("is-current"),
      }));
      assert.deepEqual(focused, { checked: "true", current: true });
      // Time first, then the name, in reading order.
      const first = items.nth(1);
      const t = await first.locator(".chapter-menu-time").boundingBox();
      const n = await first.locator(".chapter-menu-name").boundingBox();
      if (lang === "en") assert.ok(t.x < n.x, "time left of the name");
      else assert.ok(t.x > n.x, "time right of the name (RTL)");
      // It opens above the button, at its start, inside the window.
      const button = await o.hud.locator(".chapter-now").boundingBox();
      const box = await menu.boundingBox();
      assert.ok(box.y + box.height <= button.y, "above the bar");
      const line = await o.hud.locator(".hud-track").boundingBox();
      assert.ok(box.y + box.height <= line.y, "the timeline stays in sight");
      if (lang === "en")
        assert.ok(Math.abs(box.x - button.x) <= 2, "starts with it");
      else
        assert.ok(
          Math.abs(box.x + box.width - (button.x + button.width)) <= 2,
          "starts with it (RTL)",
        );
      assert.ok(box.x >= 0 && box.x + box.width <= 1280);
      // Controls stay up past the idle time while the list is open.
      await o.hud.waitForTimeout(3000);
      assert.equal(await o.hud.locator(".hud-stage.awake").count(), 1);
      await o.hud.mouse.move(980, 120);
      await o.hud.screenshot({ path: join(output, `menu-${lang}.png`) });
      assert.deepEqual(o.errors, []);
    },
  );

  await check(
    `${lang}: keys move in the list and never reach the player`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      // A key may arrive after React shows the menu but before its next
      // animation frame. Hold that frame until we check the initial focus.
      await o.hud.evaluate(() => {
        const request = window.requestAnimationFrame.bind(window);
        let held;
        window.requestAnimationFrame = (callback) => {
          if (!held && document.querySelector(".chapter-menu")) {
            held = callback;
            return -1;
          }
          return request(callback);
        };
        window.releaseChapterFrame = () => {
          window.requestAnimationFrame = request;
          if (held) request(held);
          delete window.releaseChapterFrame;
        };
      });
      try {
        await o.hud.locator(".chapter-now").click();
        await o.hud.locator(".chapter-menu").waitFor();
        assert.equal(
          await o.hud
            .locator('.chapter-menu [aria-checked="true"]')
            .evaluate((row) => row === document.activeElement),
          true,
          "the current chapter owns the keyboard when the menu first opens",
        );
      } finally {
        await o.hud.evaluate(() => window.releaseChapterFrame());
      }
      await o.clear();
      const active = () =>
        o.hud.evaluate(
          () =>
            document.activeElement?.querySelector(".chapter-menu-time")
              ?.textContent,
        );
      await o.hud.keyboard.press("ArrowDown");
      assert.equal(await active(), "40:00");
      await o.hud.keyboard.press("End");
      assert.equal(await active(), "1:33:20");
      await o.hud.keyboard.press("ArrowDown");
      assert.equal(await active(), "0:20", "wraps to the first");
      await o.hud.keyboard.press("Home");
      assert.equal(await active(), "0:20");
      await o.hud.keyboard.press("PageDown");
      assert.equal(await active(), "1:33:20");
      await o.hud.keyboard.press("PageUp");
      assert.equal(await active(), "0:20");
      await o.hud.keyboard.press("ArrowUp");
      assert.equal(await active(), "1:33:20");
      // None of those keys sought, paused or reached MPV's key map.
      assert.deepEqual(await o.calls("playerKey"), []);
      assert.deepEqual(await o.calls("playerCommand"), []);
      // Enter picks: a seek to its start, the list closes, the button has
      // the keyboard again.
      await o.hud.keyboard.press("Home");
      await o.hud.keyboard.press("ArrowDown");
      await o.hud.keyboard.press("ArrowDown");
      await o.hud.keyboard.press("Enter");
      assert.deepEqual(
        (await o.calls("playerCommand", "seek")).map((a) => a.value),
        [2400],
      );
      assert.equal(await o.hud.locator(".chapter-menu").count(), 0);
      assert.equal(
        await o.hud.evaluate(() => document.activeElement?.className),
        "chapter-now",
      );
      // Space on the focused button opens it again (keyboard focus).
      await o.hud.keyboard.press(" ");
      await o.hud.locator(".chapter-menu").waitFor();
      await o.clear();
      // Space on an item picks it too.
      await o.hud.keyboard.press("End");
      await o.hud.keyboard.press(" ");
      assert.deepEqual(
        (await o.calls("playerCommand", "seek")).map((a) => a.value),
        [5600],
      );
      assert.deepEqual(await o.calls("playerKey"), []);
    },
  );

  await check(
    `${lang}: Escape closes, gives the focus back and stops nothing`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      await o.hud.locator(".chapter-now").focus();
      await o.hud.keyboard.press("Enter");
      await o.hud.locator(".chapter-menu").waitFor();
      await o.clear();
      await o.hud.keyboard.press("Escape");
      assert.equal(await o.hud.locator(".chapter-menu").count(), 0);
      assert.equal(
        await o.hud.evaluate(() => document.activeElement?.className),
        "chapter-now",
      );
      assert.deepEqual(
        await o.calls("playerKey"),
        [],
        "Escape stayed in the list",
      );
      assert.deepEqual(await o.calls("stop"), []);
    },
  );

  await check(
    `${lang}: a pointer pick seeks and leaves no button focused; a press elsewhere closes without pausing`,
    async (keep) => {
      const o = keep(await openHud({ lang }));
      await o.hud.locator(".chapter-now").click();
      await o.hud.locator(".chapter-menu").waitFor();
      await o.clear();
      await o.hud
        .locator('.chapter-menu [role="menuitemradio"]')
        .nth(4)
        .click();
      assert.deepEqual(
        (await o.calls("playerCommand", "seek")).map((a) => a.value),
        [5600],
      );
      assert.equal(await o.hud.locator(".chapter-menu").count(), 0);
      assert.notEqual(
        await o.hud.evaluate(() => document.activeElement?.tagName),
        "BUTTON",
        "Space pauses afterwards instead of pressing a button again",
      );
      await o.hud.locator(".chapter-now").click();
      await o.hud.locator(".chapter-menu").waitFor();
      await o.clear();
      // A click on the picture closes the list and does not pause.
      await o.hud.mouse.click(640, 200);
      await o.hud.waitForTimeout(400);
      assert.equal(await o.hud.locator(".chapter-menu").count(), 0);
      assert.deepEqual(await o.calls("playerCommand", "pause"), []);
      // The wheel over the list scrolls it, never the volume.
      await o.hud.locator(".chapter-now").click();
      await o.hud.locator(".chapter-menu").waitFor();
      await o.clear();
      await o.hud.locator(".chapter-menu-list").hover();
      await o.hud.mouse.wheel(0, 200);
      await o.hud.waitForTimeout(150);
      assert.deepEqual(await o.calls("playerCommand", "volume"), []);
    },
  );

  await check(
    `${lang}: a long list scrolls inside its box, opened on the playing chapter`,
    async (keep) => {
      const many = Array.from({ length: 120 }, (_, i) => ({
        time: i * 50,
        title: i % 7 ? `Part ${i + 1}` : "",
      }));
      const o = keep(
        await openHud({ lang, player: { chapters: many, position: 4400 } }),
      );
      await o.hud.locator(".chapter-now").click();
      const menu = o.hud.locator(".chapter-menu");
      await menu.waitFor();
      await o.hud.waitForTimeout(100);
      const box = await menu.boundingBox();
      assert.ok(box.height <= 420 + 1, `height ${box.height}`);
      assert.ok(box.y >= 0, "inside the window");
      const list = o.hud.locator(".chapter-menu-list");
      const fit = await list.evaluate((el) => ({
        scrolls: el.scrollHeight > el.clientHeight,
        top: el.scrollTop,
      }));
      assert.ok(fit.scrolls && fit.top > 0, JSON.stringify(fit));
      // The playing chapter (4400 s → the 89th) is in view.
      const current = o.hud.locator(".chapter-menu .is-current");
      assert.equal(
        (await current.locator(".chapter-menu-time").textContent()).trim(),
        "1:13:20",
      );
      const c = await current.boundingBox();
      const l = await list.boundingBox();
      assert.ok(c.y >= l.y && c.y + c.height <= l.y + l.height + 1, "in view");
      // Untitled ones are numbered in the interface's language.
      assert.equal(
        (
          await o.hud.locator(".chapter-menu-name").first().textContent()
        ).trim(),
        chapter(1),
      );
      await o.hud.screenshot({ path: join(output, `long-${lang}.png`) });
    },
  );
}

await check(
  "malformed chapter lists are cleaned, never invented",
  async (keep) => {
    const o = keep(
      await openHud({
        player: {
          position: 100,
          chapters: [
            { time: 300, title: "Later" },
            { time: "x", title: "Bad time" },
            { time: -5, title: "Negative" },
            { time: 0, title: "" },
            { time: 0.4, title: "Start" },
            { time: 99999, title: "Past the end" },
            null,
            { time: 300.5, title: "Duplicate" },
            { title: "No time" },
          ],
        },
      }),
    );
    // A tick marks a chapter that starts after the beginning.
    assert.equal(await o.hud.locator(".hud-chapter-tick").count(), 1);
    await o.hud.locator(".chapter-now").click();
    const rows = await o.hud
      .locator(".chapter-menu [role=menuitemradio]")
      .evaluateAll((list) =>
        list.map((b) => [
          b.querySelector(".chapter-menu-time").textContent.trim(),
          b.querySelector(".chapter-menu-name").textContent.trim(),
        ]),
      );
    assert.deepEqual(rows, [
      ["0:00", "Start"],
      ["5:00", "Later"],
    ]);
  },
);

await check(
  "a new file closes the list and shows its own chapters; none shows no button",
  async (keep) => {
    const o = keep(await openHud());
    await o.hud.locator(".chapter-now").click();
    await o.hud.locator(".chapter-menu").waitFor();
    await o.hud.evaluate(
      (p) =>
        window.__emit("player", {
          ...p,
          videoId: "tt0000002",
          position: 10,
          chapters: [
            { time: 0, title: "New start" },
            { time: 60, title: "New end" },
          ],
        }),
      o.player,
    );
    await o.hud.waitForTimeout(150);
    assert.equal(await o.hud.locator(".chapter-menu").count(), 0);
    assert.equal(
      (await o.hud.locator(".chapter-now").textContent()).trim(),
      "New start",
    );
    await o.hud.evaluate(
      (p) =>
        window.__emit("player", { ...p, videoId: "tt0000003", chapters: [] }),
      o.player,
    );
    await o.hud.waitForTimeout(150);
    assert.equal(await o.hud.locator(".chapter-now").count(), 0);
    assert.equal(await o.hud.locator(".hud-chapter-tick").count(), 0);
    // Without chapters the pointer's label is the time alone.
    await hoverAt(o.hud, 1000);
    assert.equal(await o.hud.locator(".seek-label-chapter").count(), 0);
    assert.ok(await o.hud.locator(".seek-label-time").count());
  },
);

await check("reduced motion, forced colours and contrast", async (keep) => {
  const o = keep(await openHud({ settings: { reduceMotion: true } }));
  await o.hud.locator(".chapter-now").click();
  const menu = o.hud.locator(".chapter-menu");
  await menu.waitFor();
  assert.equal(
    await menu.evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  // Text over the list's own background, measured from pixels.
  for (const which of [
    ".is-current .chapter-menu-name",
    ":not(.is-current) > .chapter-menu-name",
  ]) {
    const { ratio } = await drawnContrast(
      o.hud,
      o.hud.locator(`.chapter-menu ${which}`).first(),
    );
    assert.ok(ratio >= 4.5, `${which}: ${ratio}`);
  }
  const { ratio: time } = await drawnContrast(
    o.hud,
    o.hud
      .locator(".chapter-menu :not(.is-current) > .chapter-menu-time")
      .first(),
  );
  assert.ok(time >= 4.5, `time ${time}`);
  const f = keep(
    await openHud({
      emulate: { forcedColors: "active", reducedMotion: "reduce" },
    }),
  );
  await f.hud.locator(".chapter-now").click();
  const forced = f.hud.locator(".chapter-menu");
  await forced.waitFor();
  const look = await forced.evaluate((el) => ({
    bg: getComputedStyle(el).backgroundColor,
    animation: getComputedStyle(el).animationName,
  }));
  assert.notEqual(look.bg, "rgb(15, 19, 24)", "system colours in forced mode");
  assert.equal(look.animation, "none");
  await f.hud.screenshot({ path: join(output, "forced-colors.png") });
  await f.context.close();
});

// #158 (0.58): every chip of the bar has the same states, lit edges and
// system colours in forced-colours mode.
await check(
  "#158 bar chips: one set of states, lit edges, forced colours",
  async (keep) => {
    const o = keep(await openHud());
    const cdp = await o.context.newCDPSession(o.hud);
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
    const look = async (selector, states) => {
      const { nodeId } = await cdp.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector,
      });
      assert.ok(nodeId, selector);
      await cdp.send("CSS.forcePseudoState", {
        nodeId,
        forcedPseudoClasses: states,
      });
      const cs = await o.hud
        .locator(selector)
        .first()
        .evaluate((el) => {
          const c = getComputedStyle(el);
          return {
            shadow: c.boxShadow,
            edge: c.borderColor,
            top: c.borderTopColor,
            foot: c.borderBottomColor,
            fill: c.backgroundColor,
            outline: `${c.outlineStyle} ${c.outlineColor}`,
            transform: c.transform,
          };
        });
      await cdp.send("CSS.forcePseudoState", {
        nodeId,
        forcedPseudoClasses: [],
      });
      return cs;
    };
    const chips = [
      ".hud-actions .hud-main",
      ".hud-actions .playback-choice > button",
      ".hud-actions button.time-counter",
      ".hud-actions .chapter-now",
    ];
    const pressed = new Set();
    for (const chip of chips) {
      const rest = await look(chip, []);
      const hover = await look(chip, ["hover"]);
      const press = await look(chip, ["hover", "active"]);
      const focus = await look(chip, ["focus", "focus-visible"]);
      const key = (l) => JSON.stringify(l);
      assert.equal(
        new Set([rest, hover, press, focus].map(key)).size,
        4,
        `${chip}: ${JSON.stringify({ rest, hover, press, focus }, null, 1)}`,
      );
      assert.notEqual(
        rest.top,
        rest.foot,
        `${chip}: a lit top and a shaded foot`,
      );
      assert.notEqual(press.transform, "none", `${chip}: pressed sinks`);
      pressed.add(press.shadow);
    }
    assert.equal(
      pressed.size,
      1,
      `one pressed look: ${[...pressed].join(" / ")}`,
    );
    // An open list is chosen glass: lit by the accent.
    const closed = await look(".hud-actions .chapter-now", []);
    await o.hud.locator(".chapter-now").click();
    await o.hud.locator(".chapter-menu").waitFor();
    const open = await look(".hud-actions .chapter-now", []);
    assert.notEqual(open.shadow, closed.shadow);
    assert.notEqual(open.edge, closed.edge);
    // The player's menus share one surface with a rim.
    const surface = await o.hud.locator(".chapter-menu").evaluate((el) => {
      const c = getComputedStyle(el);
      return { image: c.backgroundImage, top: c.borderTopColor };
    });
    assert.match(surface.image, /linear-gradient/);
    assert.equal(
      surface.top,
      "rgba(0, 0, 0, 0)",
      "the rim is the border's background",
    );
    await o.hud.keyboard.press("Escape");
    await cdp.detach();
    const f = keep(await openHud({ emulate: { forcedColors: "active" } }));
    const system = await f.hud.$$eval(
      ".hud-actions .hud-group > button, .hud-actions .playback-choice > button, .hud-actions .time-counter, .hud-actions .chapter-now",
      (list) => list.map((el) => getComputedStyle(el).boxShadow),
    );
    assert.ok(system.length >= 6);
    assert.deepEqual(
      [...new Set(system)],
      ["none"],
      "no glass light in forced colours",
    );
    await f.context.close();
  },
);

await check("narrow window: the list stays inside it", async (keep) => {
  const o = keep(
    await openHud({ lang: "ar", viewport: { width: 640, height: 400 } }),
  );
  await o.hud.locator(".chapter-now").click();
  await o.hud.waitForTimeout(300);
  const box = await o.hud.locator(".chapter-menu").boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 640, JSON.stringify(box));
  assert.ok(box.y >= 0, JSON.stringify(box));
  await o.hud.screenshot({ path: join(output, "narrow-ar.png") });
});

await browser.close();
server.close();
writeFileSync(join(output, "results.json"), JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.pass);
console.log(
  `\n${results.length - failed.length}/${results.length} passed${failed.length ? "" : ""}`,
);
if (failed.length) process.exitCode = 1;
