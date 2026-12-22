// Issue #170 in a real Chromium against the built web edition: a backup
// written by Riwaq 0.58.0 (the Stremboxd address it built from a Letterboxd
// user name, and the saved user name) is restored through the real file
// chooser; the built address and the name are gone, the Home notice and the
// Letterboxd card ask for an address from stremboxd.com, a pasted address
// installs like any addon, and the old address is refused. Arabic and
// English. Every Stremboxd host is answered inside the browser (a local
// manifest for the pasted address, nothing for anything else): nothing
// reaches Stremboxd or the internet.
//
//   npm run build:web && node scripts/test-ui-stremboxd.mjs
//
// UI_ONLY=<pattern> runs some checks. Screenshots land in .cache/ui-stremboxd.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import { loadPlaywright, startUiFixture } from "./fixtures/ui-browse-addon.mjs";
import { decryptBackup, encryptBackup } from "../core/backup.mjs";
import { keyFor } from "../core/protocol.mjs";

const { chromium } = loadPlaywright();
const site = resolve(process.env.RIWAQ_WEB_DIST || "dist-web");
if (!existsSync(join(site, "index.html")))
  throw new Error("Build the site first: npm run build:web");
const output = resolve(".cache/ui-stremboxd");
mkdirSync(output, { recursive: true });
const fixture = await startUiFixture(site);
const { siteUrl, base } = fixture;

const PASS = "correct horse battery staple 2026";
const USER = "public_user_170";
// What Riwaq 0.2–0.58.0 built, written out only as the fixture to retire.
const LEGACY = `https://api.stremboxd.com/${Buffer.from(
  JSON.stringify({
    u: USER,
    c: { watchlist: true, popular: false, top250: false, likedFilms: true },
    l: [],
    r: false,
  }),
).toString("base64url")}/manifest.json`;
// An address as stremboxd.com might issue it: opaque to Riwaq.
const TOKEN = "site-issued-token-7f3a9c";
const SITE_HTTPS = `https://api.stremboxd.com/${TOKEN}/manifest.json`;
const SITE_PASTE = SITE_HTTPS.replace("https://", "stremio://");
// A configured addon the viewer installed by hand: it must stay.
const MANUAL = `${base}/cfg-secret-170/manifest.json`;
const STREMBOXD_MANIFEST = {
  id: "community.stremboxd",
  name: "Stremboxd",
  version: "1.0.0",
  resources: ["catalog"],
  types: ["movie"],
  catalogs: [{ id: "letterboxd-watchlist", type: "movie", name: "Watchlist" }],
};

const browser = await chromium.launch({
  executablePath: process.env.RIWAQ_CHROMIUM || undefined,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
// Every request to a Stremboxd host is recorded and answered here.
const stremboxdRequests = [];
await context.route(/^https?:\/\//, (route) => {
  const url = new URL(route.request().url());
  if (url.hostname === "127.0.0.1") return route.continue();
  if (/(^|\.)stremboxd\.com$/.test(url.hostname)) {
    stremboxdRequests.push(url.href);
    if (url.href === SITE_HTTPS)
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify(STREMBOXD_MANIFEST),
      });
    if (/\/catalog\//.test(url.pathname))
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ metas: [] }),
      });
  }
  return route.abort("internetdisconnected");
});
const page = await context.newPage();
const problems = [];
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error" && !/Failed to load resource/.test(m.text()))
    problems.push(`console: ${m.text()}`);
});
const call = (method, args) =>
  page.evaluate(([m, a]) => window.riwaq.call(m, a), [method, args]);
const results = [];
const only = process.env.UI_ONLY ? new RegExp(process.env.UI_ONLY) : null;
const check = async (name, fn) => {
  if (only && !only.test(name)) return;
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`✔ ${name}`);
  } catch (e) {
    const error = e.message.split("\n").slice(0, 4).join(" ");
    results.push({ name, pass: false, error });
    console.log(`✗ ${name}: ${error}`);
    await page
      .screenshot({ path: join(output, `failed-${results.length}.png`) })
      .catch(() => {});
    await page.keyboard.press("Escape").catch(() => {});
  }
};
const ARABIC = /[\u0600-\u06FF]/;
const shot = (name, locator) =>
  (locator || page).screenshot({ path: join(output, `${name}.png`) });
const banner = () =>
  page.locator(".connect-banner", { hasText: "Stremboxd" }).first();
const card = () => page.locator(".integration-letterboxd");
const letterboxd = async () =>
  (await call("init")).integrations.find((i) => i.id === "letterboxd");
/** The addons that were there before Stremboxd stay, as they were. */
const keptAddons = (state) => {
  const ids = state.addons.map((a) => a.id);
  assert.ok(ids.includes("riwaq.ui-fixture"), `fixture addon: ${ids}`);
  const manual = state.addons.find((a) => a.id === "org.example.manual");
  assert.ok(manual, `manual configured addon: ${ids}`);
  assert.equal(manual.enabled, false, "kept disabled");
};
const toastText = async () => {
  await page.locator(".toast").first().waitFor();
  return (await page.locator(".toast").first().innerText()).trim();
};
const reloadIn = async (lang) => {
  await call("settings", { uiLanguage: lang });
  await page.reload();
  await page.waitForFunction((l) => document.documentElement.lang === l, lang);
  await page.locator(".app").waitFor();
  if (await page.locator(".whats-new").count())
    await page.locator(".whats-new .primary").click();
};
const openCard = async () => {
  await banner().locator("button.text-button").click();
  await card().waitFor();
  await card().scrollIntoViewIfNeeded();
};

/** A backup exported by this site, then given 0.58.0's Letterboxd fields. */
async function legacyBackup() {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    call("backupExport", { passphrase: PASS, includeSecrets: true }),
  ]);
  const file = await download.path();
  const { readFileSync } = await import("node:fs");
  const { header, payload } = decryptBackup(readFileSync(file, "utf8"), PASS);
  payload.addons = [
    ...payload.addons,
    {
      transportUrl: LEGACY,
      manifest: { ...STREMBOXD_MANIFEST },
      enabled: true,
    },
    {
      transportUrl: MANUAL,
      manifest: {
        id: "org.example.manual",
        name: "Manual configured",
        version: "1.0.0",
        resources: ["stream"],
        types: ["movie"],
        catalogs: [],
      },
      enabled: false,
    },
  ];
  payload.integrations = {
    ...payload.integrations,
    letterboxd: {
      username: USER,
      addonKey: keyFor(LEGACY),
      lastSync: 1766000000000,
    },
  };
  const path = join(output, "riwaq-0.58.0-letterboxd.riwaq");
  writeFileSync(
    path,
    encryptBackup(payload, PASS, {
      app: "0.58.0",
      includesSecrets: header.includesSecrets,
    }),
  );
  return path;
}
try {
  await page.goto(siteUrl);
  await page.waitForFunction(() => window.riwaq?.platform === "web");
  await call("onboardingComplete");
  await call("install", { url: `${base}/manifest.json` });
  await call("settings", {
    uiLanguage: "ar",
    seenVersion: (await call("init")).update?.current,
  });
  await reloadIn("ar");

  const backupPath = await legacyBackup();
  const restoreLegacy = async () => {
    // The browser opens a file chooser only after a real click: the pick
    // starts from one, through the same bridge call Settings makes.
    await page.evaluate(() => {
      const start = document.createElement("button");
      start.id = "pick-170";
      start.textContent = "pick";
      start.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:99999";
      start.onclick = () => {
        window.picked170 = window.riwaq.call("backupPick");
        start.remove();
      };
      document.body.append(start);
    });
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.locator("#pick-170").click(),
    ]);
    await chooser.setFiles(backupPath);
    const picked = await page.evaluate(() => window.picked170);
    assert.equal(picked.app, "0.58.0");
    await call("backupRestore", { token: picked.token, passphrase: PASS });
    await page.reload();
    await page.locator(".app").waitFor();
    if (await page.locator(".whats-new").count())
      await page.locator(".whats-new .primary").click();
  };

  await check(
    "ar: a 0.58.0 backup is restored without its built address or user name",
    async () => {
      await restoreLegacy();
      const state = await call("init");
      // The page sees addons by key, ID and host only.
      assert.equal(
        state.addons.some(
          (a) => a.id === "community.stremboxd" || /stremboxd/.test(a.host),
        ),
        false,
        "no built address",
      );
      keptAddons(state);
      assert.doesNotMatch(JSON.stringify(state), new RegExp(USER));
      const lb = await letterboxd();
      assert.equal(lb.connected, false);
      assert.equal(lb.relink, true);
      assert.equal(lb.username, "");
      assert.deepEqual(stremboxdRequests, [], "nothing asked of Stremboxd");
    },
  );

  await check(
    "ar: Home asks to reinstall, and the card explains why",
    async () => {
      await banner().waitFor();
      assert.match(await banner().innerText(), /أعد تثبيت إضافة Stremboxd/);
      await shot("ar-home-notice", banner());
      await openCard();
      const text = await card().innerText();
      assert.match(text, /أوقف مطوّر Stremboxd/);
      assert.match(text, /رابط إضافة Stremboxd/);
      assert.doesNotMatch(text, /اسم مستخدم Letterboxd\s*$/m);
      assert.equal(
        await card().locator("input").count(),
        1,
        "one field: the address",
      );
      assert.equal(
        await card().locator('input[placeholder*="manifest.json"]').count(),
        1,
      );
      await shot("ar-card-relink", card());
      // A narrow window: the card and its field fit, nothing scrolls sideways.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(250);
      await card().scrollIntoViewIfNeeded();
      const fit = await page.evaluate(() => {
        const field = document
          .querySelector(".integration-letterboxd input")
          .getBoundingClientRect();
        return {
          page: document.documentElement.scrollWidth <= innerWidth + 1,
          field:
            field.left >= 0 && field.right <= innerWidth && field.width > 200,
        };
      });
      await shot("ar-390-card-relink", card());
      await page.setViewportSize({ width: 1440, height: 900 });
      assert.deepEqual(fit, { page: true, field: true });
    },
  );

  await reloadIn("en");

  await check("en: the notice and the card are fully English", async () => {
    await banner().waitFor();
    const notice = await banner().innerText();
    assert.doesNotMatch(notice, ARABIC, notice);
    await shot("en-home-notice", banner());
    await openCard();
    const text = await card().innerText();
    assert.doesNotMatch(text, ARABIC, text);
    assert.match(text, /stremboxd\.com/);
    await shot("en-card-relink", card());
  });

  await check(
    "en: an address from another site is refused before any request",
    async () => {
      const before = stremboxdRequests.length;
      const input = card().locator("input");
      await input.fill("https://evil.example/stremboxd/manifest.json");
      await card()
        .getByRole("button", { name: /Install/ })
        .click();
      const message = await toastText();
      assert.doesNotMatch(message, /evil\.example/);
      assert.equal(stremboxdRequests.length, before);
      assert.equal((await letterboxd()).connected, false);
    },
  );

  await check(
    "en: the address Riwaq used to build is refused, with no request",
    async () => {
      await page
        .locator(".toast")
        .first()
        .waitFor({ state: "detached", timeout: 8000 })
        .catch(() => {});
      const input = card().locator("input");
      await input.fill(LEGACY);
      await card()
        .getByRole("button", { name: /Install/ })
        .click();
      const message = await toastText();
      assert.doesNotMatch(message, ARABIC, message);
      assert.doesNotMatch(message, new RegExp(USER));
      assert.match(message, /stremboxd\.com/);
      assert.deepEqual(stremboxdRequests, []);
    },
  );

  await check(
    "en: a pasted stremboxd.com address installs like any addon",
    async () => {
      await page
        .locator(".toast")
        .first()
        .waitFor({ state: "detached", timeout: 8000 })
        .catch(() => {});
      const input = card().locator("input");
      await input.fill(SITE_PASTE);
      await card()
        .getByRole("button", { name: /Install/ })
        .click();
      await page.waitForFunction(
        () =>
          !document.querySelector(".integration-letterboxd input") &&
          /Stremboxd/.test(
            document.querySelector(".integration-letterboxd")?.innerText || "",
          ),
      );
      assert.equal(stremboxdRequests[0], SITE_HTTPS, "only the pasted address");
      assert.equal(
        stremboxdRequests.filter((u) => u.endsWith("/manifest.json")).length,
        1,
      );
      const lb = await letterboxd();
      assert.equal(lb.connected, true);
      assert.equal(lb.relink, false);
      const state = await call("init");
      assert.equal(
        state.addons.filter(
          (a) =>
            a.id === "community.stremboxd" && a.host === "api.stremboxd.com",
        ).length,
        1,
      );
      keptAddons(state);
      // The address carries the viewer's token: it never reaches the page.
      assert.doesNotMatch(JSON.stringify(state), new RegExp(TOKEN));
      await shot("en-card-linked", card());
    },
  );

  await check("en: Remove takes the Stremboxd addon only", async () => {
    await card()
      .getByRole("button", { name: /Remove/ })
      .click();
    await card().locator("input").waitFor();
    const state = await call("init");
    assert.equal(
      state.addons.some((a) => a.id === "community.stremboxd"),
      false,
    );
    keptAddons(state);
    const lb = await letterboxd();
    assert.equal(lb.connected, false);
    assert.equal(lb.relink, false);
    await shot("en-card-removed", card());
  });

  await check(
    "en: once an address was linked, Home shows no notice",
    async () => {
      await page.locator(".riwaq-destinations > button").first().click();
      await page.locator(".poster-card").first().waitFor();
      assert.equal(await banner().count(), 0);
    },
  );

  await reloadIn("ar");

  await check("ar: hiding the notice is kept across a reload", async () => {
    await restoreLegacy();
    await banner().waitFor();
    await banner().locator(".connect-banner-close").click();
    await banner().waitFor({ state: "detached" });
    await page.reload();
    await page.locator(".app").waitFor();
    await page.waitForTimeout(400);
    assert.equal(await banner().count(), 0);
    assert.equal((await letterboxd()).relink, false);
    assert.deepEqual(
      stremboxdRequests.filter(
        (u) => !u.startsWith(SITE_HTTPS.replace("/manifest.json", "")),
      ),
      [],
      "no request but to the pasted address",
    );
  });

  await check("no page errors", async () => {
    assert.deepEqual(problems, []);
  });
} finally {
  writeFileSync(
    join(output, "results.json"),
    JSON.stringify({ results, stremboxdRequests, problems }, null, 2),
  );
  await browser.close();
  await fixture.close?.();
}
const failed = results.filter((r) => !r.pass);
console.log(`${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
process.exit(0);
