// The main page's recovery in real Electron (Codex's second 0.58 review,
// P1): explicit recovery of a hung page, a really blocked renderer, a
// renderer already gone, an ordinary crash, quitting and a replaced or
// destroyed window. Runs scripts/fixtures/recovery-app with the pinned
// Electron and prints one line per scenario; the JSON goes to
// .cache/recovery-native/.
//
//   node scripts/test-page-recovery-native.mjs              this checkout
//   node scripts/test-page-recovery-native.mjs --ref e69c6fa   a before run
//   RIWAQ_RECOVERY_ONLY=explicit-recovery,ordinary-crash node …
//
// Windows is the platform the defect was found on; elsewhere (Linux under
// Xvfb) the result is real Electron but not Windows evidence. A before run
// is expected to fail its explicit-recovery scenarios on Windows.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const at = process.argv.indexOf("--ref");
const ref = at > 0 ? process.argv[at + 1] : null;
const out = join(root, ".cache", "recovery-native");
mkdirSync(out, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "riwaq-recovery-"));
const blob = (path, rev) =>
  execFileSync("git", ["rev-parse", `${rev}:${path}`], { cwd: root })
    .toString()
    .trim();

// A before run reads the two modules from that revision into a folder of
// their own (page-recovery.mjs imports ../core/window-life.mjs).
let modulePath = join(root, "electron", "page-recovery.mjs");
const sources = {};
if (ref) {
  for (const path of ["electron/page-recovery.mjs", "core/window-life.mjs"]) {
    mkdirSync(join(work, "impl", path, ".."), { recursive: true });
    writeFileSync(
      join(work, "impl", path),
      execFileSync("git", ["show", `${ref}:${path}`], { cwd: root }),
    );
    sources[path] = blob(path, ref);
  }
  modulePath = join(work, "impl", "electron", "page-recovery.mjs");
} else
  for (const path of ["electron/page-recovery.mjs", "core/window-life.mjs"])
    sources[path] = createHash("sha1")
      .update(`blob ${readFileSync(join(root, path)).length}\0`)
      .update(readFileSync(join(root, path)))
      .digest("hex");

const label = ref ? `before-${ref.slice(0, 12)}` : "candidate";
const result = join(out, `${label}-${process.platform}.json`);
const electron = join(
  root,
  "node_modules",
  "electron",
  "dist",
  process.platform === "win32" ? "electron.exe" : "electron",
);
const args = [join(root, "scripts", "fixtures", "recovery-app")];
let command = electron;
if (process.platform === "linux") {
  args.unshift("--no-sandbox");
  if (!process.env.DISPLAY) {
    args.unshift("-a", electron);
    command = "xvfb-run";
  }
}
const env = {
  ...process.env,
  RIWAQ_RECOVERY_MODULE: modulePath,
  RIWAQ_RECOVERY_RESULT: result,
  RIWAQ_RECOVERY_PROFILE: join(work, "profile"),
};
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(command, args, { env, stdio: "inherit" });
// Bounded: every scenario ends by itself; this only guards a stuck run.
const guard = setTimeout(() => child.kill(), 5 * 60000);
const code = await new Promise((done) => child.on("exit", done));
clearTimeout(guard);
const scenarios = JSON.parse(readFileSync(result, "utf8"));
const report = {
  implementation: ref ? `ref ${ref}` : "working tree",
  sources,
  platform: process.platform,
  electron: JSON.parse(
    readFileSync(
      join(root, "node_modules", "electron", "package.json"),
      "utf8",
    ),
  ).version,
  exitCode: code,
  scenarios,
};
writeFileSync(result, JSON.stringify(report, null, 2));
for (const s of scenarios)
  console.log(
    `${s.pass === true ? "PASS" : s.pass === null ? "N/A " : "FAIL"} ${s.name}` +
      (s.status ? ` (${s.status})` : "") +
      (s.state ? ` crashed=${s.state.crashed} budget=${s.state.budget}` : ""),
  );
console.log(result);
const required = scenarios.filter((s) => s.pass !== null);
process.exitCode = code === 0 && required.every((s) => s.pass) ? 0 : 1;
