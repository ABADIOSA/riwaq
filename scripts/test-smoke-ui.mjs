// The native smoke's interface stages (tests/smoke-ui.mjs) in Chromium,
// against the web edition, with the same local addon (tests/smoke-fixture.mjs).
// It proves every interface stage of RIWAQ_SMOKE is reachable in the
// current interface without Windows; MPV, the video surface and DPAPI stay
// for the native run (tests/smoke-runner.mjs).
//
//   npm run build:web && node scripts/test-smoke-ui.mjs
//
// Nothing here reaches the internet: every request that is not to
// 127.0.0.1 is refused, as an offline machine would.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, resolve } from "node:path";
import { execSync } from "node:child_process";
import { startSmokeFixture } from "../tests/smoke-fixture.mjs";
import { interfaceStages, smokeHelpers } from "../tests/smoke-ui.mjs";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const name of [
    process.env.RIWAQ_PLAYWRIGHT,
    "playwright",
    (() => {
      try {
        return join(execSync("npm root -g").toString().trim(), "playwright");
      } catch {
        return "";
      }
    })(),
  ].filter(Boolean)) {
    try {
      return require(name);
    } catch {}
  }
  throw new Error(
    "Playwright not found: npm i -g playwright, or set RIWAQ_PLAYWRIGHT",
  );
}
const { chromium } = loadPlaywright();

const site = resolve(process.env.RIWAQ_WEB_DIST || "dist-web");
if (!existsSync(join(site, "index.html")))
  throw new Error("Build the site first: npm run build:web");
const output = resolve(".cache/smoke-ui");
mkdirSync(output, { recursive: true });

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const siteServer = createServer((req, res) => {
  let path = join(
    site,
    decodeURIComponent(new URL(req.url, "http://x").pathname),
  );
  if (!path.startsWith(site)) path = site;
  if (existsSync(path) && statSync(path).isDirectory())
    path = join(path, "index.html");
  if (!existsSync(path)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    TYPES[extname(path)] || "application/octet-stream",
  );
  res.end(readFileSync(path));
});
await new Promise((r) => siteServer.listen(0, "127.0.0.1", r));
const siteUrl = `http://127.0.0.1:${siteServer.address().port}/`;
const fixture = await startSmokeFixture();

const results = [];
const errors = [];
const refused = new Set();
const browser = await chromium.launch({
  executablePath: process.env.RIWAQ_CHROMIUM || undefined,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
let failed = null;
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "ar",
  });
  await context.route(/^https?:\/\//, (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    refused.add(url.host);
    return route.abort("internetdisconnected");
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /Uncaught|Minified React error/.test(m.text()))
      errors.push(m.text());
  });
  await page.goto(siteUrl);
  await page.waitForFunction(() => !!window.riwaq);
  const driver = {
    js: (code) => page.evaluate(code),
    key: (name) => page.keyboard.press(name),
    shot: (name) => page.screenshot({ path: join(output, `${name}.png`) }),
  };
  const started = await interfaceStages(driver, {
    manifest: fixture.manifest,
    record: (test, data) => {
      results.push({ test, status: "passed", ...(data ? { data } : {}) });
      console.log(`✓ ${test}`);
    },
  });
  // The web player reports the same state shape as MPV's (web/player.js);
  // hudSnapshot returns it on both editions.
  const snapshot = () =>
    page.evaluate(async () => (await window.riwaq.call("hudSnapshot")).player);
  await page
    .waitForFunction(
      async (id) => {
        const p = (await window.riwaq.call("hudSnapshot")).player;
        return p?.active && p.meta?.id === id;
      },
      started.id,
      { timeout: 30000 },
    )
    .catch(() => {});
  const player = await snapshot();
  results.push({
    test: "The started viewing is the chosen title (web player)",
    status:
      player?.active && player.meta?.id === started.id ? "passed" : "failed",
    data: { active: !!player?.active, id: player?.meta?.id || null },
  });
  // The native smoke's signed-update stage reaches its page the same way.
  await page.evaluate(() => window.riwaq.call("stop"));
  const h = smokeHelpers(driver);
  await h.openSettingsPage("التحديثات", "التحديثات");
  await h.wait(
    () =>
      h.js(
        `[...document.querySelectorAll(".updates-studio button")].some((b) => b.textContent.includes("تحقق الآن"))`,
      ),
    "the updates page and its check button",
  );
  results.push({
    test: "The updates page the native smoke drives is reachable from Settings' search",
    status: "passed",
  });
  if (errors.length) throw new Error(`Page errors: ${errors.join(" | ")}`);
} catch (error) {
  failed = error;
  results.push({ test: "stage", status: "failed", error: error.message });
  console.error(error);
} finally {
  await browser.close();
  siteServer.close();
  await fixture.close();
}
const report = {
  passed: !failed && results.every((r) => r.status === "passed"),
  results,
  refusedHosts: [...refused].sort(),
  fixtureRequests: fixture.requests.length,
};
writeFileSync(join(output, "results.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
