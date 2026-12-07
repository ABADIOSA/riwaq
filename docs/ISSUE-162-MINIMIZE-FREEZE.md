# Issue #162: the window stops answering after a minimise

Report (ad2004teaster-cmyk, 2026-11-26, on 0.57.0): after Riwaq has been minimised for a while and the viewer works in other programs, restoring it shows the interface "completely frozen": nothing responds to a click, and Riwaq must be closed and started again. No logs, steps or version details came with the report, and it says nothing about whether something was playing.

Baseline: main `ad9e9a866ff0aae4025ada36c88132af20656dd8` (tree `0c3d5a7abc5c3093c994e2738d5b744d766b2c2c`), released as v0.57.0.

## What was not possible here

This work was done in a Linux container without Windows, a GPU or a desktop session. The failure was **not reproduced**. Nothing below was observed on the reporter's machine. The cause is an analysis of Riwaq's code against documented Win32 behaviour, checked with a model of that behaviour in `tests/window-life.test.mjs`, not with Windows itself.

## Candidates examined

| Candidate | Finding |
| --- | --- |
| The HUD (a transparent window owned by the main window) coming back over the window | **Most likely cause.** See below. Matches "it paints but no click lands". |
| A hung MPV window thread holding Riwaq's input (attached input queues) | Possible during a viewing. MPV's `--wid` window is a child of another process, so the two threads share one input queue (CLAUDE.md, "Player controls freezing"). Nothing detected it before. Since round 2 it is reported, not acted on: the viewer's recovery key restarts the player as it was (below). |
| The main page's renderer crashing while hidden (out of memory, GPU loss) | Main handled `render-process-gone` only for the HUD. A crashed main page stayed blank or stale. Now reloaded (below). |
| The main page hanging (an endless loop, a stuck promise) | Not found in the code. No loop depends on wall-clock time, so a sleep's clock jump cannot spin one (`while` loops were reviewed). Timers that tick (countdowns, hero, prayer chip) check `document.hidden`. Now detected and offered a reload (below). |
| Background throttling | The main window keeps Chromium's default throttling, so timers slow down while hidden and catch up on restore. Nothing found that piles up work (`client.account.nudge` is throttled to 30 s). Left as it is. |
| The drag-anywhere timer still following the pointer | It stops after 15 s and on blur. Now it also stops at a minimise. |
| The video surface left hidden after a restore | Possible: a layout report made while the window had no client area hides the native surface, and `VideoHost.refresh` re-places only a visible one. The picture would be missing, not the clicks. Now placed again after a restore. |

## The cause found by analysis

The HUD is a transparent `BrowserWindow` with `parent: window`. On Windows that makes it an **owned** window. When the owner is minimised, Windows hides every visible owned window and marks it. When the owner is restored, Windows shows the marked ones again by itself (`WM_SHOWWINDOW` with `SW_PARENTCLOSING`/`SW_PARENTOPENING`, handled by `DefWindowProc`).

Main hid the HUD only `if (hud.isVisible())`. Electron's `isVisible()` reads `WS_VISIBLE` on the HUD, which Windows cleared when it hid it with its owner. So once the main window had been minimised over a visible HUD, main could no longer hide it: the mark stayed. If the viewing then ended while Riwaq was minimised (the film finished, the viewer stopped it from media keys, a sleep timer ended it), nothing un-marked it. On restore, Windows showed the HUD again, at the size of the old video surface, over a page with no viewing.

The HUD draws nothing when nothing plays (`<div className="hud-stage idle" />`), so the viewer sees Riwaq's page. A transparent Electron window on Windows still receives the clicks over its transparent pixels. It covers the surface's rectangle, which in a full-screen or theater viewing is most of the window, and it is focusable. The page looks frozen: hovering changes nothing, clicks do nothing, and nothing corrects it, because main places the HUD only on player updates and none come without a viewing. It lasts until Riwaq is closed.

Restoring from the taskbar or the title bar both go through this. 0.57's `restore` listener called `placeHud()`, but if Windows re-shows owned windows after `WM_SIZE` (the order Electron's `restore` event comes from), that call ran while the HUD was still hidden.

`tests/window-life.test.mjs` "0.57's placement leaves an invisible HUD…" reproduces this with 0.57's placement rule over a model of owned windows.

## Changes

`core/window-life.mjs` holds the logic, wired by `electron/main.mjs`:

- **HudKeeper** records what main asked of the HUD apart from what Windows did. At a minimise, a HUD main had shown is remembered as one that will return. If the viewing ends while Riwaq is minimised, that HUD is closed (`hud-retired`), and a new hidden one is made after the restore for the next viewing.
- The HUD's `show` event, when main did not ask for it (`hud-returned`), places it again, which hides it unless a viewing needs it.
- **SettlePasses**: a restore, a `show`, a wake from sleep or an unlock re-checks the windows at 0, 150, 500 and 1500 ms (`RESTORE_PASSES`), so the check holds whether Windows re-shows owned windows before or after the `restore` event. Each pass places the HUD (`placeHud()`), places the video surface again if it was hidden while the window had no client area, and sends the window state. A focus runs one pass when none are pending. A pass never shows, restores, focuses or raises the main window and never takes the focus from another program. Its HUD placement follows the one policy every placement follows, `hudPolicy` (core/window-life.mjs, carried out by electron/hud-order.mjs, since round 4): who is in front is read from Win32, not Electron; the HUD takes the focus only from Riwaq's own main window (or its MPV window in the separate layout), so the first press is not eaten by an activation; inside Riwaq's window it is never topmost and is stacked directly above the main window before it shows; over MPV's always-on-top window it is made topmost and raised only while Riwaq or its MPV is in front, and while another program is in front it is withdrawn and MPV's controller stands in; a HUD that is loading or silent is withdrawn too, handing the foreground to the main window if it held it. Round 1 said a pass never focuses anything; that did not describe the nested `placeHud` call (Codex's review, P2). Round 2 limited only the settle passes; Codex's second review found the ordinary placement and the 400 ms follow-up still raising the HUD over a topmost program in front, which round 3 fixes. Codex's final review measured the separate HUD still taking a press meant for a topmost program in front, and the separate HUD not returning after a reload; round 4 replaces round 3's rule with `hudPolicy` (Win32's foreground, withdrawal while another program is in front, a handoff on reload).
- A hidden HUD never stays always-on-top (the true-HDR layout raised it to `screen-saver`).
- **Main page crash** (`render-process-gone` on the main window): a clean exit is left alone; a crash, kill or out-of-memory reloads the page 250 ms later (`CrashGuard`, at most three times in five minutes; after that one question offers to restart Riwaq). Everything the page shows lives in main, so a reload loses nothing but scroll positions.
- **Main page hang** (`unresponsive`/`responsive`): waited for. If it lasts 15 s past Chromium's own detection (`HangWatch`), a question without a parent window offers "Wait" or "Reload the interface". It closes itself when the page answers. A reload forcefully ends the hung renderer and loads the page in a new one.
- **One owner for both** (round 2, `PageRecovery` in core/window-life.mjs, wired by electron/page-recovery.mjs). Round 1 checked `closing` only when the crash arrived; the 250 ms reload, the hang question and the restart question could then run while quitting waited for the player, downloads and the account, and an older question's late answer cleared a newer one's slot (Codex's review, P1). Now every timer and question belongs to the window and contents it was made for and to a generation (`page` for the crash reload and the restart question, `hang` for the hang timer and the reload question); `shutdown()` runs first in `before-quit` and on the window's `close` and cancels all of it; each callback checks its target, its generation and shutdown before acting; each question clears only its own token. Questions are asked only while Riwaq is shown, restored and focused, so they never come up in front of another program; they wait for Riwaq to come to the front. The forced end of a hung renderer is expected and never counted as a crash. `tests/page-recovery.test.mjs` drives the real wiring with a fake clock, windows and a dialog honouring `AbortSignal`.
- **Hung MPV window, reported only** (round 2: `MpvHangProbe`, `Player.checkHang`, `VideoHost.childHung(pid)`). Round 1 restarted the viewing after two hung samples and stopped it after a second hang; the restart opened MPV with pause off, so a paused viewing started playing, samples could join across a minimise or a sleep, and any child window of the surface counted (Codex's review, P1). The automatic action was dropped (Option B): the signal measures message pumping, not playback (an MPV window thread waiting on a message to Riwaq's own busy window reads as hung, and Windows also reports ghost windows), no hung MPV window has been observed, and the cause traced and confirmed on Windows (the HUD) is fixed without it. Now the watchdog asks Windows every 2 s whether a window **of this viewing's MPV process** inside the surface is hung; three samples in a row, each within 5 s of the last, with no minimise, restore, sleep, wake, lock, unlock, new viewing, new process or quit between them, are reported once (`mpv-hung`), and the viewer is told that the recovery key (F8 by default) restarts the player from the same moment. Only then does that key restart MPV instead of reloading the HUD. Nothing stops or restarts by itself. MPV's own true-HDR window is not a child of Riwaq's and is not checked.
- **Every restart keeps the viewing as it was** (round 2, core/restart-state.mjs): a stall's reconnect, a surface restart, a compatibility restart and the recovery key set pause, speed, volume, mute and both delays on the idle MPV before `loadfile`, so a paused file opens paused, then reselect the audio, the subtitle and the second subtitle (by number, language and codec; no guess when ambiguous) and reload an addon subtitle under its opaque key.
- **Diagnostics**: `LifeLog` keeps the last 40 window events (minimise, restore, the restore probe's outcome, sleep, wake, lock, unlock, HUD corrections, page crashes, hangs and reloads, GPU process losses, MPV hang reports and viewer restarts) with event names, times, milliseconds and reason words only. The full diagnostic's check "الاستجابة بعد التصغير" summarises it. Nothing is sent anywhere.
- **The restore probe** (`RestoreProbe`, round 2) measures the time from a restore to the restored page's next `requestAnimationFrame` callback. That says the page runs and scheduled a frame; it is **not** the moment a picture reached the screen, and it says nothing about whether clicks reach the window (the native restore test measures that with `SendInput`). Each restore records one outcome: `restore-frame` (ms), `restore-no-frame` (ms, the page answered without a frame after 2.5 s: covered, hidden or throttled), `restore-stalled` (no answer in 5 s, also logged as an error), `restore-merged` (an earlier probe was still out; not measured on its own) or `restore-cancelled` (the page went away, or the window was minimised again; no time). The summary's `frameMs` counts only `restore-frame`.

Not changed: hardware acceleration, background throttling of the main window (the HUD already ran without it), the HUD's focusability (docs/PLAYER-INPUT-2026-10-15.md), MPV's `--window-dragging=no`, and the input queues (detaching them stays untried, as in CLAUDE.md).

## Verification

| Check | Result |
| --- | --- |
| `npm test` (Linux, Node 22) | Passed, including `tests/window-life.test.mjs` (11 tests: the model, keeper, passes, log, crash guard, hang watch, MPV hang, watchdog wiring, main's wiring, the diagnostic). |
| `node scripts/test-minimize-restore.mjs` (Windows) | **Not run: no Windows here.** Cases: browsing, a dialog open, paused viewing, playing viewing, a viewing ended while minimised (the analysed cause), full screen, maximised, after a profile switch, during a download, 20 minimise/restore cycles with timings and working-set memory. Each case minimises and restores through `WM_SYSCOMMAND`, then hit-tests with `WindowFromPoint` and clicks with `SendInput`. |
| `node scripts/test-player-hud.mjs` (Windows) | **Not run: no Windows here.** Must still pass: the HUD's focus and input paths were not changed. |
| Sleep and resume, lock and unlock, long background periods | **Not run.** Manual steps below. |
| Event-loop responsiveness, memory, restore latency against 0.57.0 | **Not measured here.** The Windows script records restore latency (median, p95, max), main's event-loop lag and working-set memory; run it on 0.57.0's checkout (it needs only the `nativeWindowOver`/`nativeMainClick` helpers, copied over) and on this candidate on the same machine. |

### Manual steps (Windows, isolated data)

1. Build. Set a new `RIWAQ_DATA_DIR` under `.cache` and start Riwaq.
2. Play a local file with the HUD on. Minimise Riwaq. Let the file end (or stop it from the keyboard's media key). Restore from the taskbar. Check whether the inactive HUD is still visible and whether real clicks reach Riwaq over the old picture area.
3. Play, pause, minimise, put Windows to sleep, wake it, unlock, restore Riwaq: the paused viewing and its controls answer.
4. With nothing playing: minimise for an hour, restore, click around.
5. Lock (Win+L) with Riwaq restored and with it minimised; unlock; click around.
6. Settings → System → Full diagnostic: "الاستجابة بعد التصغير" lists the minimises and restores and the slowest first frame.

The issue should stay open until the reporter confirms on their machine.
