import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  SMOKE_ADDON,
  SMOKE_TITLES,
  startSmokeFixture,
} from "./smoke-fixture.mjs";

// Codex's 0.58 review, P2: RIWAQ_SMOKE stopped at its first stage on a fresh
// profile and at a title dialog the app no longer has. The native run needs
// Windows; these checks keep its fixture and wiring honest on any OS, and
// scripts/test-smoke-ui.mjs runs its interface stages in Chromium.

const read = (p) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");

test("the smoke's addon serves everything it needs from 127.0.0.1", async () => {
  const fixture = await startSmokeFixture();
  try {
    assert.match(fixture.base, /^http:\/\/127\.0\.0\.1:\d+$/);
    const json = async (path) => (await fetch(fixture.base + path)).json();
    const manifest = await json("/manifest.json");
    assert.equal(manifest.id, SMOKE_ADDON.id);
    assert.deepEqual(manifest.resources, [
      "catalog",
      "meta",
      "stream",
      "subtitles",
    ]);
    const catalog = await json(`/catalog/movie/${SMOKE_ADDON.catalog}.json`);
    assert.equal(catalog.metas.length, SMOKE_TITLES.length);
    for (const meta of catalog.metas) {
      // Every picture is local, and each title has a backdrop for the showcase.
      assert.ok(meta.poster.startsWith(fixture.base));
      assert.ok(meta.background.startsWith(fixture.base));
      const poster = await fetch(meta.poster);
      assert.equal(poster.headers.get("content-type"), "image/svg+xml");
    }
    const id = catalog.metas[1].id;
    assert.equal(
      (await json(`/meta/movie/${encodeURIComponent(id)}.json`)).meta.name,
      SMOKE_TITLES[1][1],
    );
    const { streams } = await json(
      `/stream/movie/${encodeURIComponent(id)}.json`,
    );
    assert.ok(streams[0].url.startsWith(fixture.base));
    const range = await fetch(streams[0].url, {
      headers: { Range: "bytes=0-43" },
    });
    assert.equal(range.status, 206, "seekable, as MPV needs");
    assert.equal(
      Buffer.from(await range.arrayBuffer()).toString("latin1", 0, 4),
      "RIFF",
    );
    const { subtitles } = await json(
      `/subtitles/movie/${encodeURIComponent(id)}.json`,
    );
    assert.match(await (await fetch(subtitles[0].url)).text(), /العربية/);
    assert.match(
      await (await fetch(`${fixture.base}/live.m3u`)).text(),
      /url-tvg=".*\/epg\.xml"/,
    );
  } finally {
    await fixture.close();
  }
});

test("the native runner starts from the interface stages and no stale page", () => {
  const runner = read("tests/smoke-runner.mjs");
  const ui = read("tests/smoke-ui.mjs");
  assert.match(runner, /await interfaceStages\(driver,/);
  assert.match(runner, /startSmokeFixture\(\)/);
  // The pages 0.5x replaced, and the live catalog as a gate.
  for (const gone of [
    ".details-modal",
    ".nav-item",
    ".studio-nav",
    ".theme-gallery",
    ".account-button",
    "layout-topbar",
  ]) {
    assert.ok(!runner.includes(gone), `runner: ${gone}`);
    assert.ok(!ui.includes(gone), `stages: ${gone}`);
  }
  // A fresh profile is handled, and the showcase is never required to start.
  assert.match(ui, /dialog\.first-run\[open\]/);
  assert.ok(
    ui.indexOf('"first-run guide on a fresh profile"') < ui.indexOf('".hero"'),
  );
  // Live Cinemeta is its own opt-in stage, outside the pass.
  assert.match(runner, /if \(process\.env\.RIWAQ_SMOKE_LIVE\)/);
  assert.match(runner, /const report = \{ passed: true, results, live/);
  // The signed update fixture is newer than any real release.
  assert.match(runner, /const version = "99\.0\.1";/);
});
