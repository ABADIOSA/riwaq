import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const previous = resolve(process.argv[2]);
const { DesktopUpdates } = await import(pathToFileURL(join(previous, "electron/updater.mjs")));
const publicKey = await readFile(join(previous, "assets/update-public-key.pem"), "utf8");
const scratch = await mkdtemp(join(tmpdir(), "riwaq-published-updater-"));
const fetcher = (url, init) => {
  const timing = AbortSignal.timeout(150000);
  return fetch(url, { ...init, signal: init?.signal ? AbortSignal.any([timing, init.signal]) : timing });
};
const client = {
  state: { updates: { channel: "beta", autoDownload: false } },
  request: async (url) => {
    const response = await fetcher(url);
    assert.ok(response.ok);
    return response.json();
  },
  profiles: { gate() {} },
  persist() {},
};
const updater = new DesktopUpdates(client, {
  publicKey, current: "0.58.0", directory: scratch, installed: true, fetcher,
});
const available = await updater.checkRelease(Date.now());
assert.equal(available.status, "available");
assert.equal(available.packageVersion, "0.58.1");
assert.equal(available.verified, true);
console.log("PASS: production Beta feed offers a trusted 0.58.1 update to the 0.58.0 updater");
await updater.download();
assert.equal(updater.publicState().status, "ready");
const hash = createHash("sha256");
for await (const chunk of createReadStream(join(scratch, "Riwaq-Setup-0.58.1-win-x64.exe"))) hash.update(chunk);
const digest = hash.digest("hex");
assert.equal(digest, "8b4612b7e71dd42eb81254f84958e42d61b2d40ca5f3661c046f9313c5af375b");
console.log(JSON.stringify({ from: "0.58.0", available: "0.58.1", channel: "beta", verified: true, staged: "ready", sha256: digest }));
