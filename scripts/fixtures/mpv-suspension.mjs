// Runs in its own Node process, independent of Electron's native input
// queues and the test's observation loop. Holds the validated process handle
// through suspension, resumption and any cleanup.
import { resolve } from "node:path";
import koffi from "koffi";
import {
  isWindow,
  mpvNativeWindow,
  mpvPids,
  pidOf,
} from "../native-fixture.mjs";

const [parentId, targetId, windowHandle, mainHandle, embedded] =
  process.argv.slice(2);
const parent = Number(parentId);
const target = Number(targetId);
const kernel = koffi.load("kernel32.dll");
const nt = koffi.load("ntdll.dll");
const open = kernel.func(
  "void * __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)",
);
const close = kernel.func("bool __stdcall CloseHandle(void *h)");
const image = kernel.func(
  "bool __stdcall QueryFullProcessImageNameW(void *h, uint32 flags, void *path, _Inout_ uint32 *length)",
);
const wait = kernel.func(
  "uint32 __stdcall WaitForSingleObject(void *h, uint32 timeout)",
);
const terminate = kernel.func(
  "bool __stdcall TerminateProcess(void *h, uint32 exitCode)",
);
const suspend = nt.func("int32 __stdcall NtSuspendProcess(void *h)");
const resume = nt.func("int32 __stdcall NtResumeProcess(void *h)");
const access = 0x100000 | 0x1000 | 0x0800 | 0x0001;
let handle;
let held = false;
let watchdog;
let finished = false;

function release(reason) {
  if (finished) return;
  finished = true;
  clearTimeout(watchdog);
  let cleanup = "not-suspended";
  if (held) {
    if (wait(handle, 0) === 0) cleanup = "already-exited";
    else if (resume(handle) === 0) cleanup = "resumed";
    else {
      // This handle still identifies the disposable MPV validated below.
      cleanup =
        wait(handle, 0) === 0
          ? "already-exited"
          : terminate(handle, 1)
            ? "terminated"
            : "failed";
    }
  }
  if (handle) close(handle);
  process.exitCode = cleanup === "failed" ? 1 : 0;
  if (process.connected)
    process.send({ state: "released", at: Date.now(), reason, cleanup }, () => {
      if (process.connected) process.disconnect();
    });
}

process.once("disconnect", () => release("test-disconnected"));
process.once("SIGINT", () => release("interrupted"));
process.once("exit", () => release("guard-exit"));
process.on("message", (message) => {
  if (message === "resume") release("test-request");
});

try {
  if (
    !process.connected ||
    !Number.isSafeInteger(parent) ||
    parent <= 0 ||
    !Number.isSafeInteger(target) ||
    target <= 0
  )
    throw new Error("missing disposable test process identities");
  handle = open(access, false, target);
  if (!handle) throw new Error("cannot open the disposable MPV");
  const name = Buffer.alloc(65536);
  const characters = [name.length / 2];
  const expected = resolve("vendor/mpv/mpv.exe").toLowerCase();
  if (
    !image(handle, 0, name, characters) ||
    name.toString("utf16le", 0, characters[0] * 2).toLowerCase() !== expected ||
    !mpvPids(parent).includes(target) ||
    !isWindow(mainHandle) ||
    pidOf(mainHandle) !== parent ||
    !isWindow(windowHandle) ||
    pidOf(windowHandle) !== target ||
    mpvNativeWindow(target, embedded === "true" ? mainHandle : null) !==
      windowHandle
  )
    throw new Error("MPV binary, parent or window changed before suspension");
  watchdog = setTimeout(() => release("deadline"), 40000);
  if (suspend(handle) !== 0)
    throw new Error("cannot suspend the disposable MPV");
  held = true;
  process.send({ state: "suspended", at: Date.now() });
} catch (error) {
  if (process.connected)
    process.send({ state: "error", message: error.message });
  release("setup-failed");
}
