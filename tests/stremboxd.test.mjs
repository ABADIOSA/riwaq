/**
 * Issue #170: Riwaq must never build a Stremboxd addon address. The viewer
 * gets one on stremboxd.com and pastes it; it installs like any addon. The
 * addresses Riwaq 0.2–0.58.0 built from a Letterboxd user name are retired
 * on load, restore and account sync, and refused wherever they come back.
 * Nothing here contacts Stremboxd: every request is a local stub.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "../core/client.mjs";
import { collectBackup, restoreState } from "../core/backup.mjs";
import { keyFor } from "../core/protocol.mjs";
import {
  BUILT_REFUSED,
  builtByRiwaq,
  keepLetterboxdCsv,
  retireBuiltLinks,
  stremboxdAddress,
} from "../core/stremboxd.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8");
const PASS = "correct horse battery staple 2026";

/**
 * The address Riwaq 0.2–0.58.0 built, written out here only as a fixture
 * for what must be retired. Runtime code holds no such builder (see the
 * first test).
 */
const legacyAddress = (username) =>
  `https://api.stremboxd.com/${Buffer.from(
    JSON.stringify({
      u: username,
      c: { watchlist: true, popular: false, top250: false, likedFilms: true },
      l: [],
      r: false,
    }),
  ).toString("base64url")}/manifest.json`;

// An address as stremboxd.com might issue it: opaque to Riwaq.
const TOKEN = "site-issued-token-7f3a9c";
const SITE_ADDRESS = `https://api.stremboxd.com/${TOKEN}/manifest.json`;

const manifest = (id = "community.stremboxd", name = "Stremboxd") => ({
  id,
  name,
  version: "1.0.0",
  resources: ["catalog"],
  types: ["movie"],
  catalogs: [{ id: "letterboxd-watchlist", type: "movie", name: "Watchlist" }],
});

function create(initial = {}, { request } = {}) {
  const calls = [];
  const writes = [];
  const c = new Client({
    load: () => structuredClone(initial),
    save: (state) => writes.push(structuredClone(state)),
    request: async (url, init) => {
      calls.push(String(url));
      if (request) return request(url, init);
      return manifest();
    },
  });
  return { c, calls, writes };
}

function legacyState() {
  return {
    addons: [
      {
        transportUrl: "https://v3-cinemeta.strem.io/manifest.json",
        manifest: manifest("com.linvo.cinemeta", "Cinemeta"),
        enabled: true,
      },
      {
        transportUrl: legacyAddress("public_user"),
        manifest: manifest(),
        enabled: true,
      },
      {
        // A configured addon the viewer installed by hand stays.
        transportUrl: "https://debrid.example/config-secret/manifest.json",
        manifest: manifest("org.example.debrid", "Debrid"),
        enabled: true,
      },
    ],
    integrations: {
      letterboxd: {
        username: "public_user",
        addonKey: keyFor(legacyAddress("public_user")),
        lastSync: 1766000000000,
      },
      trakt: { clientId: "trakt-app", clientSecret: "trakt-secret" },
    },
  };
}

function runtimeFiles() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(join(root, dir))) {
      const path = join(dir, name);
      if (statSync(join(root, path)).isDirectory()) walk(path);
      else if (/\.(mjs|js|cjs|jsx)$/.test(name)) out.push(path);
    }
  };
  for (const dir of ["core", "electron", "web", "src", "server", "admin"])
    walk(dir);
  return out;
}

test("no runtime file builds a Stremboxd address (issue #170)", () => {
  const offenders = [];
  for (const file of runtimeFiles()) {
    const text = read(file);
    if (file === join("core", "stremboxd.mjs")) continue;
    // The backend's host appears nowhere else: the only Stremboxd page
    // Riwaq names is the site itself, for the viewer to open.
    if (/api\.stremboxd\.com/i.test(text)) offenders.push(`${file}: host`);
    if (/stremboxd\.com\/\$\{|stremboxd\.com\/["'`]\s*\+/i.test(text))
      offenders.push(`${file}: address template`);
    if (/likedFilms|top250/.test(text)) offenders.push(`${file}: config`);
  }
  assert.deepEqual(offenders, []);
  // The recognizer decodes a stored address; it never encodes one.
  const own = read("core/stremboxd.mjs");
  assert.doesNotMatch(own, /toString\(\s*["']base64/);
  assert.doesNotMatch(own, /\bbtoa\(|JSON\.stringify|Buffer\.from/);
  assert.doesNotMatch(own, /stremboxd\.com\/\$\{/);
  // The old builder and its user name field are gone from the card.
  const card = read("src/components/SettingsStudio.jsx");
  assert.doesNotMatch(card, /اسم مستخدم Letterboxd\s*</);
  assert.doesNotMatch(card, /username\b.*letterboxd|letterboxd.*\busername/);
  assert.match(card, /"stremboxdLink"/);
});

test("a Letterboxd user name is refused and nothing reaches Stremboxd", async () => {
  const { c, calls } = create();
  assert.throws(
    () => c.integrations.save({ id: "letterboxd", username: "public_user" }),
    /لا يطلب اسم مستخدم Letterboxd/,
  );
  assert.equal(c.state.integrations?.letterboxd?.username, undefined);
  await assert.rejects(
    c.integrations.sync("letterboxd"),
    /تأتي من إضافة Stremboxd نفسها/,
  );
  // Not even an empty entry is left behind by the refused sync.
  assert.equal(c.state.integrations?.letterboxd, undefined);
  assert.deepEqual(calls, []);
  assert.equal(c.state.addons.length, 0);
});

test("a pasted stremboxd.com address installs through the normal addon install", async () => {
  for (const pasted of [
    SITE_ADDRESS,
    `stremio://api.stremboxd.com/${TOKEN}/manifest.json`,
    `  ${SITE_ADDRESS}#install  `,
  ]) {
    const { c, calls, writes } = create();
    const state = await c.integrations.linkStremboxd(pasted);
    assert.deepEqual(calls, [SITE_ADDRESS], "only the pasted address");
    assert.deepEqual(
      c.state.addons.map((a) => a.transportUrl),
      [SITE_ADDRESS],
    );
    const letterboxd = state.integrations.find((i) => i.id === "letterboxd");
    assert.equal(letterboxd.connected, true);
    assert.equal(letterboxd.username, "");
    assert.equal(letterboxd.relink, false);
    // The address (and its token) never reaches a page.
    assert.doesNotMatch(JSON.stringify(state), new RegExp(TOKEN));
    // It is a configured addon: a backup without secrets leaves it out.
    const plain = collectBackup(c.state, { includeSecrets: false });
    assert.doesNotMatch(JSON.stringify(plain.payload), new RegExp(TOKEN));
    assert.equal(plain.left.configuredAddons, 1);
    assert.ok(writes.length > 0, "the install was written");
  }
});

test("invalid or foreign addresses are refused before any request, without echoing them", async () => {
  const cases = [
    "",
    "   ",
    `http://api.stremboxd.com/${TOKEN}/manifest.json`,
    `https://user:${TOKEN}@api.stremboxd.com/x/manifest.json`,
    `https://api.stremboxd.com:8443/${TOKEN}/manifest.json`,
    `https://api.stremboxd.com.evil.example/${TOKEN}/manifest.json`,
    `https://evilstremboxd.com/${TOKEN}/manifest.json`,
    `https://addon.example/${TOKEN}/manifest.json`,
    "https://stremboxd.com/configure",
    `https://api.stremboxd.com/${TOKEN}\n/manifest.json`,
    `https://api.stremboxd.com/${TOKEN} /manifest.json`,
    `javascript:alert('${TOKEN}')`,
    `file:///C:/${TOKEN}/manifest.json`,
    `https://api.stremboxd.com/${"a".repeat(9000)}/manifest.json`,
    legacyAddress("public_user"),
    legacyAddress("public_user").replace("https://", "stremio://"),
    42,
    null,
  ];
  for (const input of cases) {
    const { c, calls } = create();
    await assert.rejects(c.integrations.linkStremboxd(input), (error) => {
      assert.ok(error instanceof Error);
      assert.doesNotMatch(error.message, new RegExp(TOKEN));
      // main's cleanError swaps any message with "http:", "https:" or a
      // backslash for a generic sentence, so the reason must avoid them.
      assert.doesNotMatch(error.message, /https?:|\\|stremio:\/\//);
      return true;
    });
    assert.deepEqual(calls, [], `no request for ${String(input).slice(0, 60)}`);
    assert.equal(c.state.addons.length, 0);
  }
  assert.throws(
    () => stremboxdAddress(legacyAddress("someone")),
    (e) => e.message === BUILT_REFUSED,
  );
});

test("a refused or failing manifest leaves nothing installed and no address in the message", async () => {
  const { c } = create(
    {},
    {
      request: async () => {
        throw Object.assign(new Error("HTTP 403"), { status: 403 });
      },
    },
  );
  await assert.rejects(c.integrations.linkStremboxd(SITE_ADDRESS), (error) => {
    assert.equal(error.message, "HTTP 403");
    return true;
  });
  assert.equal(c.state.addons.length, 0);
  const { c: configure } = create(
    {},
    {
      request: async () => ({
        ...manifest(),
        behaviorHints: { configurationRequired: true },
      }),
    },
  );
  await assert.rejects(
    configure.integrations.linkStremboxd(SITE_ADDRESS),
    /أكمل إعداد الإضافة/,
  );
  assert.equal(configure.state.addons.length, 0);
});

test("the Addons page and Stremio's import refuse a Riwaq-built address too", async () => {
  const { c, calls } = create();
  await assert.rejects(c.install(legacyAddress("public_user")), {
    message: BUILT_REFUSED,
  });
  assert.deepEqual(calls, []);
  // Stremio account import: every other addon still comes in.
  const stremio = create();
  stremio.c.api = async (method) => {
    if (method === "addonCollectionGet")
      return {
        addons: [
          {
            transportUrl: legacyAddress("public_user"),
            manifest: manifest(),
          },
          { transportUrl: SITE_ADDRESS, manifest: manifest() },
        ],
      };
    if (method === "datastoreMeta") return [];
    return [];
  };
  stremio.c.state.auth = { authKey: "stremio-key-123", email: "", name: "" };
  const result = await stremio.c.sync();
  assert.deepEqual(
    stremio.c.state.addons.map((a) => a.transportUrl),
    [SITE_ADDRESS],
  );
  assert.ok(result.skipped.includes("Stremboxd"));
});

test("loading an older state retires only the address Riwaq built, without a request", () => {
  const state = legacyState();
  state.profiles = {
    active: "default",
    list: [
      { id: "default", name: "A" },
      { id: "second", name: "B" },
    ],
    data: {
      default: {
        connectedLists: [
          {
            key: "letterboxd-csv",
            service: "letterboxd",
            name: "Letterboxd · قائمة مستوردة",
            metas: [{ id: "tt0111161", type: "movie", name: "One" }],
          },
        ],
      },
      second: {
        connectedLists: [
          {
            key: "letterboxd-csv",
            service: "letterboxd",
            name: "Letterboxd · قائمة مستوردة",
            metas: [{ id: "tt0068646", type: "movie", name: "Two" }],
          },
        ],
      },
    },
  };
  // A Stremboxd address pasted by hand from the site stays too.
  state.addons.push({
    transportUrl: SITE_ADDRESS,
    manifest: manifest("community.stremboxd.site"),
    enabled: false,
  });
  const { c, calls } = create(state);
  assert.deepEqual(calls, []);
  assert.deepEqual(
    c.state.addons.map((a) => a.transportUrl),
    [
      "https://v3-cinemeta.strem.io/manifest.json",
      "https://debrid.example/config-secret/manifest.json",
      SITE_ADDRESS,
    ],
  );
  assert.equal(c.state.addons[2].enabled, false, "kept exactly as it was");
  assert.equal(c.state.integrations.letterboxd, undefined);
  assert.equal(c.state.stremboxdRelink, true);
  assert.deepEqual(c.state.integrations.trakt, {
    clientId: "trakt-app",
    clientSecret: "trakt-secret",
  });
  // The site address is installed, so the card is linked and asks nothing.
  const lb = c.publicState().integrations.find((i) => i.id === "letterboxd");
  assert.equal(lb.connected, true);
  assert.equal(lb.relink, false);
  // Both profiles keep their imported CSV lists.
  assert.equal(c.state.connectedLists[0].metas[0].id, "tt0111161");
  c.profiles.switch({ id: "second" });
  assert.equal(c.state.connectedLists[0].metas[0].id, "tt0068646");
  assert.doesNotMatch(JSON.stringify(c.state), /public_user/);
});

test("the migration asks to reinstall, is idempotent and leaves a clean state alone", () => {
  const { c } = create(legacyState());
  const lb = c.publicState().integrations.find((i) => i.id === "letterboxd");
  assert.deepEqual(
    { connected: lb.connected, relink: lb.relink, configured: lb.configured },
    { connected: false, relink: true, configured: false },
  );
  // Running it again changes nothing.
  assert.equal(retireBuiltLinks(c.state), c.state);
  const clean = { addons: [], integrations: { trakt: { clientId: "x" } } };
  assert.equal(retireBuiltLinks(clean), clean);
  // A user name saved but never linked is dropped without a notice.
  const typed = retireBuiltLinks({
    addons: [],
    integrations: { letterboxd: { username: "someone" } },
  });
  assert.equal(typed.integrations.letterboxd, undefined);
  assert.equal(typed.stremboxdRelink, undefined);
  // A legacy link whose addon was already removed still asks once.
  const removed = retireBuiltLinks({
    addons: [],
    integrations: { letterboxd: { username: "someone", addonKey: "k" } },
  });
  assert.equal(removed.integrations.letterboxd, undefined);
  assert.equal(removed.stremboxdRelink, true);
});

test("only the exact shape Riwaq wrote is recognized as built by Riwaq", () => {
  assert.equal(builtByRiwaq(legacyAddress("public_user")), true);
  assert.equal(builtByRiwaq(legacyAddress("x".repeat(50))), true);
  const encode = (config) =>
    `https://api.stremboxd.com/${Buffer.from(JSON.stringify(config)).toString(
      "base64url",
    )}/manifest.json`;
  const base = {
    u: "someone",
    c: { watchlist: true, popular: false, top250: false, likedFilms: true },
    l: [],
    r: false,
  };
  for (const other of [
    {
      c: { popular: false, top250: false, watchlist: true, likedFilms: true },
      l: [],
      r: false,
      u: base.u,
    },
    { ...base, c: { ...base.c, popular: true } },
    { ...base, l: ["https://boxd.it/abc"] },
    { ...base, r: true },
    { ...base, extra: 1 },
    { ...base, c: { ...base.c, diary: true } },
  ])
    assert.equal(builtByRiwaq(encode(other)), false);
  for (const other of [
    SITE_ADDRESS,
    legacyAddress("someone").replace("api.stremboxd.com", "stremboxd.com"),
    "https://api.stremboxd.com/not-json/manifest.json",
    "not a url",
    undefined,
  ])
    assert.equal(builtByRiwaq(other), false);
});

test("spellings a server reads as the same built address are refused too", async () => {
  const built = legacyAddress("someone");
  const segment = built.split("/")[3];
  const standard = Buffer.from(segment, "base64url").toString("base64");
  const variants = [
    built.replace("api.stremboxd.com", "api.stremboxd.com."),
    built.replace("api.stremboxd.com", "API.STREMBOXD.COM"),
    built.replace("manifest.json", "MANIFEST.JSON"),
    built.replace("/manifest.json", ""),
    built.replace("manifest.json", "catalog/movie/watchlist.json"),
    built.replace(`/${segment}/`, `//${segment}//`),
    built.replace(segment, standard),
    built.replace(segment, standard.replace(/=/g, "%3D")),
    `${built}?x=1`,
    `${built}#fragment`,
    built.replace("https://", "http://"),
    built.replace("https://", "stremio://"),
    built.replace("api.stremboxd.com", "api.stremboxd.com:8443"),
    ` ${built} `,
  ];
  for (const variant of variants) {
    assert.equal(builtByRiwaq(variant), true, variant);
    const { c, calls } = create();
    await assert.rejects(c.install(variant));
    await assert.rejects(c.integrations.linkStremboxd(variant));
    assert.deepEqual(calls, [], `no request for ${variant}`);
    const state = retireBuiltLinks({
      addons: [{ transportUrl: variant, manifest: manifest() }],
    });
    assert.deepEqual(state.addons, [], `retired: ${variant}`);
  }
});

test("a backup from an older Riwaq has the built address retired on restore", () => {
  const old = create();
  old.c.state.addons = legacyState().addons;
  old.c.state.integrations = legacyState().integrations;
  // Exported by hand from the raw state, as an older version would have.
  const { payload } = collectBackup(old.c.state, { includeSecrets: true });
  assert.ok(payload.addons.some((a) => builtByRiwaq(a.transportUrl)));
  const restored = restoreState(create().c.state, payload);
  assert.equal(
    restored.addons.some((a) => builtByRiwaq(a.transportUrl)),
    false,
  );
  assert.equal(restored.addons.length, 2);
  assert.equal(restored.integrations.letterboxd, undefined);
  assert.equal(restored.stremboxdRelink, true);
  // Through the real restore too.
  const { c } = create();
  c.state.addons = legacyState().addons;
  c.state.integrations = legacyState().integrations;
  const { text } = c.exportBackup({ passphrase: PASS, includeSecrets: true });
  const fresh = create();
  fresh.c.restoreBackup({ text, passphrase: PASS });
  assert.equal(
    fresh.c.state.addons.some((a) => builtByRiwaq(a.transportUrl)),
    false,
  );
  assert.equal(
    fresh.c.publicState().integrations.find((i) => i.id === "letterboxd")
      .relink,
    true,
  );
});

test("an account payload from a device still on 0.58.0 cannot bring the built address back", () => {
  const { c } = create();
  c.profiles.capture();
  const { payload } = collectBackup(c.state, { includeSecrets: true });
  payload.addons = [
    ...payload.addons,
    { transportUrl: legacyAddress("public_user"), manifest: manifest() },
    { transportUrl: SITE_ADDRESS, manifest: manifest() },
  ];
  payload.integrations = {
    ...payload.integrations,
    letterboxd: {
      username: "public_user",
      addonKey: keyFor(legacyAddress("public_user")),
    },
  };
  c.account.apply(payload);
  assert.deepEqual(
    c.state.addons.map((a) => a.transportUrl),
    [SITE_ADDRESS],
  );
  assert.equal(c.state.integrations.letterboxd, undefined);
  assert.doesNotMatch(JSON.stringify(c.state), /public_user/);
});

test("the notice closes on request or once an address from the site is installed", async () => {
  const dismissed = create(legacyState());
  dismissed.c.integrations.save({ id: "letterboxd", relink: false });
  assert.equal(dismissed.c.state.stremboxdRelink, false);
  assert.ok(dismissed.writes.length > 0, "the choice is written");
  assert.throws(
    () => dismissed.c.integrations.save({ id: "letterboxd" }),
    /لا يوجد ما يُحفظ/,
  );
  const linked = create(legacyState());
  await linked.c.integrations.linkStremboxd(SITE_ADDRESS);
  assert.equal(linked.c.state.stremboxdRelink, false);
  // Removing the new addon later does not bring the notice back.
  linked.c.integrations.disconnect("letterboxd");
  const lb = linked.c
    .publicState()
    .integrations.find((i) => i.id === "letterboxd");
  assert.deepEqual(
    { connected: lb.connected, relink: lb.relink },
    { connected: false, relink: false },
  );
});

test("removing Stremboxd removes its addons only, keeps CSV lists, and is undone when refused", async () => {
  const { c } = create();
  c.state.addons = [
    {
      transportUrl: "https://v3-cinemeta.strem.io/manifest.json",
      manifest: manifest("com.linvo.cinemeta", "Cinemeta"),
      enabled: true,
    },
  ];
  await c.integrations.linkStremboxd(SITE_ADDRESS);
  c.state.connectedLists = [
    {
      key: "letterboxd-csv",
      service: "letterboxd",
      name: "Letterboxd · قائمة مستوردة",
      metas: [{ id: "tt0111161", type: "movie", name: "One" }],
    },
  ];
  // A refused write puts the addon back where it was.
  const saveData = c.saveData;
  c.saveData = () => {
    throw new Error("disk full");
  };
  assert.throws(() => c.integrations.disconnect("letterboxd"), /disk full/);
  assert.deepEqual(
    c.state.addons.map((a) => a.transportUrl),
    ["https://v3-cinemeta.strem.io/manifest.json", SITE_ADDRESS],
  );
  c.saveData = saveData;
  c.integrations.disconnect("letterboxd");
  assert.deepEqual(
    c.state.addons.map((a) => a.transportUrl),
    ["https://v3-cinemeta.strem.io/manifest.json"],
  );
  assert.equal(c.state.connectedLists.length, 1, "the CSV list stays");
});

test("Stremboxd requests omit credentials and referrers and never follow redirects", async () => {
  const options = [];
  const { c } = create(
    {
      addons: [
        { transportUrl: SITE_ADDRESS, manifest: manifest() },
        {
          transportUrl: "https://example.test/manifest.json",
          manifest: manifest(),
        },
      ],
    },
    {
      request: async (_url, init) => {
        options.push(init);
        return manifest();
      },
    },
  );
  await c.integrations.linkStremboxd(SITE_ADDRESS);
  await c.request(
    SITE_ADDRESS.replace("/manifest.json", "/catalog/movie/list.json"),
  );
  await c.request("https://example.test/manifest.json");
  assert.deepEqual(options, [
    { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" },
    { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" },
    undefined,
  ]);
  assert.equal(c.configureUrl(keyFor(SITE_ADDRESS)), "https://stremboxd.com");
  assert.deepEqual(c.exportAddonUrls(), ["https://example.test/manifest.json"]);
  await assert.rejects(c.request(legacyAddress("test")), {
    message: BUILT_REFUSED,
  });
  assert.equal(options.length, 3);
});

test("a dismissed migration notice stays dismissed after later old-account pulls", () => {
  const { c } = create(legacyState());
  const old = create();
  old.c.state.addons = legacyState().addons;
  old.c.state.integrations = legacyState().integrations;
  const payload = collectBackup(old.c.state, { includeSecrets: true }).payload;
  c.integrations.save({ id: "letterboxd", relink: false });
  c.account.apply(payload);
  assert.equal(c.state.stremboxdRelink, false);
  assert.equal(c.state.integrations.letterboxd, undefined);
  assert.ok(c.state.addons.every((a) => !builtByRiwaq(a.transportUrl)));
  assert.equal(c.account.collect(true).integrations.letterboxd, undefined);
});

test("an old sync cannot erase a local CSV import, replace a newer import or revive a deleted profile", () => {
  const csv = { key: "letterboxd-csv", metas: [{ id: "tt0111161" }] };
  const edited = { ...csv, metas: [{ id: "tt0068646" }] };
  const local = {
    profiles: {
      data: {
        a: { connectedLists: [csv] },
        b: { connectedLists: [csv] },
        deleted: { connectedLists: [csv] },
      },
    },
  };
  const merged = {
    profiles: {
      list: [{ id: "a" }, { id: "b" }],
      data: { a: { connectedLists: [] }, b: { connectedLists: [edited] } },
    },
  };
  assert.deepEqual(keepLetterboxdCsv("0.58.0-beta.2", local, merged), {
    profiles: {
      ...merged.profiles,
      data: { a: { connectedLists: [csv] }, b: { connectedLists: [edited] } },
    },
  });
  assert.equal(keepLetterboxdCsv("0.58.1", local, merged), merged);
});

test("the Letterboxd card cannot remove several manually installed Stremboxd addons", async () => {
  const { c } = create();
  const second = SITE_ADDRESS.replace(TOKEN, "second-site-address");
  await c.install(SITE_ADDRESS);
  await c.install(second, { enabled: false });
  assert.throws(() => c.integrations.disconnect("letterboxd"), /صفحة الإضافات/);
  assert.deepEqual(
    c.state.addons.map((a) => [a.transportUrl, a.enabled]),
    [
      [SITE_ADDRESS, true],
      [second, false],
    ],
  );
});

test("profiles share the Stremboxd addon, keep their own CSV lists, and a locked Addons room refuses changes", async () => {
  const { c, calls } = create();
  c.profiles.create({ name: "B" });
  const b = c.profiles.store.list.find((p) => p.id !== "default").id;
  c.state.connectedLists = [
    {
      key: "letterboxd-csv",
      service: "letterboxd",
      name: "Letterboxd · قائمة مستوردة",
      metas: [],
    },
  ];
  await c.integrations.linkStremboxd(SITE_ADDRESS);
  c.profiles.switch({ id: b });
  const inB = c.publicState().integrations.find((i) => i.id === "letterboxd");
  assert.equal(inB.connected, true);
  assert.deepEqual(c.state.connectedLists, []);
  // A profile with a PIN whose Addons room is locked cannot add or remove.
  c.profiles.setPin({ id: b, pin: "1357" });
  c.profiles.update({ id: b, lockedRooms: ["addons"] });
  c.profiles.lock();
  const before = calls.length;
  await assert.rejects(
    c.integrations.linkStremboxd(SITE_ADDRESS.replace(TOKEN, "other")),
    /محمي/,
  );
  assert.throws(() => c.integrations.disconnect("letterboxd"), /محمي/);
  assert.equal(calls.length, before);
  c.profiles.unlock("1357");
  c.integrations.disconnect("letterboxd");
  c.profiles.switch({ id: "default" });
  assert.equal(c.state.addons.length, 0);
  assert.equal(c.state.connectedLists.length, 1, "A's CSV list stays");
});

test("Letterboxd CSV import still works after the migration", async () => {
  const { c } = create(legacyState());
  c.state.providers = { tmdb: { key: "fixture" } };
  c.dataHub.resolve = async (name, year) => ({
    id: `tt${year}`,
    type: "movie",
    name,
  });
  const result = await c.integrations.importLetterboxd(
    "Date,Name,Year\n2026-01-01,One,2001\n2026-01-02,Two,2002\n",
  );
  assert.equal(result.count, 2);
  const list = c.state.connectedLists.find((l) => l.key === "letterboxd-csv");
  assert.deepEqual(
    list.metas.map((m) => m.id),
    ["tt2001", "tt2002"],
  );
  assert.equal(list.service, "letterboxd");
});
