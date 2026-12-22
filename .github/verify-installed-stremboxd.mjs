import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { resolve, join, sep } from "node:path";

const [oldInstallerPath, candidatePath] = process.argv.slice(2).map((p) => resolve(p));
const unpacked = process.argv.includes("--unpacked");
const hash = createHash("sha256");
for await (const chunk of createReadStream(oldInstallerPath)) hash.update(chunk);
assert.equal(hash.digest("hex"), "1ad0c9bbcc0bcbb76064d95e12a4b9f572bd67bbdf90e538865027eef9dde942");

const work = realpathSync(resolve("."));
const root = mkdtempSync(join(work, "installed-170-"));
const target = join(root, "installed");
const userData = join(root, "profile");
mkdirSync(target);
mkdirSync(userData);
assert.ok(realpathSync(target).startsWith(work + sep));
const executable = unpacked ? candidatePath : join(target, "Riwaq.exe");
const electron = resolve("riwaq/node_modules/electron/dist/electron.exe");
const env = {
  ...process.env,
  RIWAQ_DATA_DIR: userData,
  ELECTRON_ENABLE_LOGGING: "1",
};
delete env.RIWAQ_SMOKE;
delete env.ELECTRON_RUN_AS_NODE;
delete env.NODE_USE_ENV_PROXY;
const run = (path, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(path, args, { env, windowsHide: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("exit", (code) => code === 0 ? resolve() : reject(new Error(`Exited with ${code}: ${path}`)));
  });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const metadata = async (path) => {
  const child = spawn("powershell.exe", ["-NoProfile", "-Command", "(Get-Item -LiteralPath $env:RIWAQ_TEST_EXE).VersionInfo.ProductVersion"], {
    env: { ...env, RIWAQ_TEST_EXE: path }, windowsHide: true,
  });
  let result = "";
  child.stdout.on("data", (buf) => result += buf);
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => code === 0 ? resolve() : reject(new Error("Cannot verify ProductVersion")));
  });
  return result.trim();
};
const config = Buffer.from(JSON.stringify({
  u: "synthetic_170", c: { watchlist: true, popular: false, top250: false, likedFilms: true },
  l: [], r: false,
})).toString("base64url");
const oldAddress = `https://api.stremboxd.com/${config}/manifest.json`;
const seed = {
  addons: [{
    transportUrl: oldAddress,
    manifest: { id: "fixture.legacy", name: "Retired fixture", types: ["movie"], resources: ["catalog"] },
    enabled: true,
  }],
  integrations: { letterboxd: { username: "synthetic_170", lastSync: 1, addonKey: "old-key" } },
  connectedLists: [{
    key: "letterboxd-csv", service: "letterboxd", name: "Fixture CSV",
    metas: [{ id: "tt0111161", type: "movie", name: "Fixture title" }],
  }],
  announcements: { enabled: false },
  onboarding: { completed: true },
  settings: { language: "en", quietInterface: false },
};
const helper = join(root, "seed.cjs");
writeFileSync(helper, `
  const { app, safeStorage } = require('electron');
  const { writeFileSync } = require('node:fs');
  app.setPath('userData', ${JSON.stringify(userData)});
  app.whenReady().then(() => {
    if (!safeStorage.isEncryptionAvailable()) app.exit(2);
    writeFileSync(${JSON.stringify(join(userData, "profile.bin"))}, safeStorage.encryptString(${JSON.stringify(JSON.stringify(seed))}));
    app.quit();
  }).catch(() => app.exit(1));
`);

let child, socket;
try {
  if (!unpacked) {
    await run(oldInstallerPath, ["/S", "/currentuser", `/D=${target}`]);
    assert.match(await metadata(executable), /^0\.58\.0(?:\.0)?$/);
    console.log("PASS: installed the checksum-verified official 0.58.0 NSIS package into the isolated directory");
  }
  await run(electron, [helper]);
  assert.ok(existsSync(join(userData, "Local State")), "Electron saved the key for this profile");
  console.log("PASS: created a 0.58.0-shaped profile with Electron safeStorage");
  if (!unpacked) await run(candidatePath, ["/S", "/currentuser", `/D=${target}`]);
  assert.match(await metadata(executable), /^0\.58\.1(?:\.0)?$/);
  console.log(unpacked ? "PASS: testing the unpacked 0.58.1 binary" : "PASS: the candidate NSIS installer replaced the previous executable");

  const listener = createServer();
  await new Promise((done) => listener.listen(0, "127.0.0.1", done));
  const port = listener.address().port;
  await new Promise((done) => listener.close(done));
  child = spawn(executable, [
    `--remote-debugging-port=${port}`, "--host-resolver-rules=MAP *.stremboxd.com ~NOTFOUND",
    "--proxy-server=http://127.0.0.1:9",
  ], { env, windowsHide: false, stdio: ["ignore", "ignore", "pipe"] });
  child.stderr.on("data", (chunk) => process.stderr.write(chunk));
  child.on("error", (error) => console.error(error.name));
  let targetPage;
  for (let retry = 0; retry < 100 && !targetPage; retry++) {
    const pages = await fetch(`http://127.0.0.1:${port}/json`, {
      signal: AbortSignal.timeout(1000),
    }).then((r) => r.json()).catch(() => []);
    targetPage = pages.find((p) => p.url.includes("/dist/index.html") && !p.url.includes("#hud"));
    if (!targetPage) await pause(250);
  }
  assert.ok(targetPage, "installed Electron renderer starts");
  socket = new WebSocket(targetPage.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const cdp = (method, params) => new Promise((resolve, reject) => {
    const id = Math.round(Math.random() * 1000000);
    const timeout = setTimeout(() => reject(new Error(`${method} timed out`)), 10000);
    const receive = (event) => {
      const data = JSON.parse(event.data);
      if (data.id !== id) return;
      socket.removeEventListener("message", receive);
      clearTimeout(timeout);
      if (data.error || data.result?.exceptionDetails) reject(new Error(`${method} failed`));
      else resolve(data.result);
    };
    socket.addEventListener("message", receive);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => (await cdp("Runtime.evaluate", {
    expression, awaitPromise: true, returnByValue: true,
  })).result.value;
  for (let attempt = 0; attempt < 30; attempt++) {
    if (await evaluate('Boolean(window.riwaq?.call)')) break;
    await pause(200);
  }
  const state = await evaluate('window.riwaq.call("init")');
  assert.equal(state.addons.some((a) => a.id === "fixture.legacy"), false);
  assert.equal(state.integrations.find((i) => i.id === "letterboxd").relink, true);
  assert.equal(state.connectedLists.find((item) => item.key === "letterboxd-csv").metas[0].id, "tt0111161");
  assert.ok(!JSON.stringify(state).includes("synthetic_170"));
  await evaluate('window.riwaq.call("integrationSave", {id:"letterboxd",relink:false})');
  console.log("PASS: installed 0.58.1 read the encrypted profile, kept the CSV list, retired the addon and exposed the local relink notice");
  await cdp("Browser.close").catch(() => {});
} finally {
  socket?.close();
  if (child && child.exitCode === null) child.kill();
  const uninstall = join(target, "Uninstall Riwaq.exe");
  if (existsSync(uninstall)) {
    assert.ok(realpathSync(uninstall).startsWith(realpathSync(root) + sep));
    await run(uninstall, ["/S", "/currentuser", `_?=${target}`]);
    assert.equal(existsSync(executable), false);
    console.log("PASS: the test installation was removed");
  }
}
