import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Codex's 0.58 review, P2: two inherited advisories in the production graph.
// - GHSA-ghv9-86vm-4v8m, cross-spawn < 7.1.0 on Windows batch files: fixed by
//   resolving 7.1.2 inside the ranges its users already declare (no override).
// - GHSA-2p57-rm9w-gvfp, ip <= 2.0.1 `isPublic`: no patched release exists.
//   Riwaq never calls it: bittorrent-tracker's tracker *server* request
//   parser is the only importer, uses `toString` only, and Riwaq runs the
//   tracker client. These checks fail when that picture changes, so the
//   assessment in docs/Riwaq-v0.58.0-Claude-Remediation-Round2-AR.md is
//   made again rather than silently outdated.

const root = fileURLToPath(new URL("..", import.meta.url));
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
const version = (v) => v.split(".").map(Number);
const atLeast = (v, min) => {
  const [a, b, c] = version(v);
  const [x, y, z] = version(min);
  return a !== x ? a > x : b !== y ? b > y : c >= z;
};

test("every cross-spawn in the lockfile is a release with the batch-file fix", () => {
  const found = Object.entries(lock.packages)
    .filter(([path]) => /(^|\/)node_modules\/cross-spawn$/.test(path))
    .map(([, entry]) => entry.version);
  assert.ok(found.length > 0);
  for (const v of found)
    assert.ok(
      v.startsWith("7.") && atLeast(v, "7.1.0"),
      `cross-spawn ${v} predates GHSA-ghv9-86vm-4v8m's fix`,
    );
  assert.equal(
    JSON.parse(readFileSync(join(root, "package.json"), "utf8")).overrides,
    undefined,
    "resolved within the declared ranges, not forced",
  );
});

test("the production tracker WebSocket dependency includes the auto-pong fix", () => {
  const found = Object.entries(lock.packages)
    .filter(
      ([path, entry]) => /(^|\/)node_modules\/ws$/.test(path) && !entry.dev,
    )
    .map(([, entry]) => entry.version);
  assert.ok(found.length > 0);
  for (const v of found)
    assert.ok(
      v.startsWith("8.") && atLeast(v, "8.23.0"),
      `ws ${v} predates the production fix for GHSA-37g9-w4hg-h9qr`,
    );
});

/** Riwaq's own code, everything the app and the web edition ship. */
function* ownFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* ownFiles(path);
    else if (/\.(m?js|jsx)$/.test(name)) yield path;
  }
}

test("Riwaq never runs a tracker server or imports ip itself", () => {
  for (const dir of ["core", "electron", "src", "web"])
    for (const file of ownFiles(join(root, dir))) {
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(
        text,
        /from ["']ip["']|require\(["']ip["']\)|bittorrent-tracker\/server|\bServer as Tracker\b/,
        file,
      );
    }
});

test("ip's isPublic is unreachable: its one importer uses toString only", () => {
  const tracker = join(root, "node_modules", "bittorrent-tracker");
  const importers = [];
  for (const file of ownFiles(tracker)) {
    const text = readFileSync(file, "utf8");
    if (/from ['"]ip['"]|require\(['"]ip['"]\)/.test(text))
      importers.push([file.slice(tracker.length + 1), text]);
  }
  assert.deepEqual(
    importers.map(([file]) => file.replace(/\\/g, "/")),
    ["lib/server/parse-udp.js"],
  );
  const uses = [...importers[0][1].matchAll(/ipLib\.(\w+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(uses)], ["toString"]);
  // The engine imports only the tracker client through torrent-discovery.
  const discovery = readFileSync(
    join(root, "node_modules", "torrent-discovery", "index.js"),
    "utf8",
  );
  assert.match(
    discovery,
    /import \{ Client as Tracker \} from 'bittorrent-tracker'/,
  );
});

test("the built-in engine's gateway lookup passes fixed arguments only", () => {
  const gateway = readFileSync(
    join(root, "node_modules", "default-gateway", "index.js"),
    "utf8",
  );
  const win = gateway.slice(gateway.indexOf('plat === "win32"'));
  // wmic with literal arguments and an adapter index parsed as digits.
  assert.match(win, /execa\("wmic", gwArgs/);
  assert.match(win, /\(\[0-9\]\+\)/);
});
