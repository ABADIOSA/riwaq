# Verification — Riwaq

## 2026-12-22 — Issue #170 hotfix: Riwaq no longer builds Stremboxd addresses (Claude; Linux and Chromium; unreleased, awaiting Codex's review)

[ABADIOSA/riwaq#170](https://github.com/ABADIOSA/riwaq/issues/170).
Branch `claude/admiring-fermat-nrqw0c` from `efe0411`. Read
[docs/STREMBOXD-170.md](docs/STREMBOXD-170.md).

- Linux container, Node 24.24.0, `npm ci`. `npm test`: 1,624 tests, 1,623
  pass, 0 fail, 1 skipped (the existing Windows-only file-sharing test).
  `tests/stremboxd.test.mjs` 16/16; every request in it is a local stub.
- `npm run check`, `npm run build` and `npm run build:web` pass.
- Chromium against the built web edition: `node scripts/test-ui-stremboxd.mjs`
  10/10 (a 0.58.0-shaped backup restored through the real file chooser, the
  Home notice and the Letterboxd card in Arabic and English and at 390 px,
  a foreign and the built address refused with no request, a pasted
  `stremio://` address installed, Remove, hiding the notice across a
  reload). One Stremboxd request in the run, the pasted address's manifest,
  answered inside the browser. `node scripts/test-web.mjs` and
  `node scripts/test-ui-overhaul.mjs` (17/17) pass.
- Not run: the desktop app on Windows, a real stremboxd.com address (neither
  the site nor its backend was contacted), a real account sync with a
  device on 0.58.0 (unit tests only). No version bump or release.

## 2026-12-07 — 0.58.0 Beta final release qualification

**GO for Beta with the owner's accepted limitations.** Native Windows and
packaged-runtime gates passed. The six prolonged minimization trials,
sleep/lock, production-identity NSIS lifecycle, and hardware HDR remain
deferred. The recorded prolonged input loss has no confirmed resolution.
[#162](https://github.com/ABADIOSA/riwaq/issues/162) remains open.
[Arabic qualification and release report](docs/Riwaq-v0.58.0-Final-Release-AR.md)

- Windows 11 x64 with Node 24.19.0. The incoming PR head was `dc8fdec`, tree
  `7802c3b0d3e23667518063c617c5e43fa22ba214`. The final native checkout was
  `fd4c0ed892b218ef9c2d81868e7ff2ece7e4d992`, tree
  `bdc5909f12614056bfb42510945832582593c934`. Its production inputs match
  `257e8c73680094339538d4f55228feddcb2c23a8`. The 3b fixture fix
  `48da65f` verified advancing playback during restore.
- Locked installation, pinned MPV, format, desktop and web builds passed.
  Unit 1,603/1,609, zero failures and six skips. Dedicated NTFS allocation
  was 65,536 bytes for a logical 1 GiB. All 14 Chromium suites passed,
  including feedback 26/26, and all 24 Windows layout measurements had
  zero center deviation. The production audit retained four high entries
  from the inherited `ip` chain and zero critical findings.
- Actual pinned MPV V2–V6 passed, with activation only in V5. Source HUD
  separate 63/63. The first embedded run had external-window interference
  and recorded main-to-HUD activation at one 3a restore. In fresh controlled
  3a comparisons WinForms retained foreground with and without HUD, and
  the 13/13 embedded follow-up also verified the first HUD click, R1/R2,
  recreation and native D1/D2 dialog input. The fixture exposed only the
  disposable covered HUD without activation and rechecked native ownership
  before input. This evidence does not establish a cause for the earlier
  foreground observation. D3/D4 real clicks and D5 confirmed lowering passed.
- With 1,500 ms delay, 12f and 12g passed for both starting layouts in source
  and `win-unpacked`. Each 12f caught WinForms acquiring foreground while MPV
  was still minimized, then a quiet show. Each 12g recorded one authorized
  activation. The raw embedded fixture's unrelated blocked 3a return is
  covered by the independent 13/13 run above.
- Native minimize/restore 11/11, page recovery 8/8 and smoke 16/16 with no
  renderer errors. Actual PageRecovery deferred an injected busy-renderer
  event until a native Stop, then a guarded Enter dismissed its native
  dialog. Windows F8 worked with a suspended MPV; Windows' positive detector
  branch stayed unverified. Profile durability passed.
- Both local x64 packages built with publishing disabled. Their matching
  app and ASAR contain policy 1.5, the offline wordmark and OFL, pinned MPV,
  `ws@8.23.0`, `cross-spawn@7.1.2`, and exclude the admin tool. Portable
  playback, DPAPI, offline wordmark and compatibility recovery passed.
  Source and `win-unpacked` passed playing and paused F8, a first native Stop
  click and subtitle metadata preservation. Ordinary source and portable
  executions produced no exit trace. Installed NSIS operation is deferred.

## 2026-12-07 — 0.58.0 Beta, Claude remediation round 7

**NO-GO for release; ready for independent Windows verification (round 8).**
No Windows machine was available and the owner's active session was not
used, so nothing below ran on Windows. Linux results are not Windows
qualification.
[Result in Arabic](docs/Riwaq-v0.58.0-Claude-Remediation-Round7-Result-AR.md) ·
[Round 8 handoff in Arabic](docs/Riwaq-v0.58.0-Codex-Round8-Verification-Handoff-AR.md)

- [PR #164](https://github.com/ABADIOSA/riwaq/pull/164), branch
  `claude/inspiring-edison-cyfo7h`, started from Codex's head
  `d4aef43e59427d7150c19095eb624a35d4113279` (tree
  `d6b3275c7436fa22b3c4fe1e13f1c6191663ff61`; `94fb5ad` and `a3b42bc` are
  ancestors and unchanged). Behaviour `a42ac2e`; log only `257e8c7` (last
  production change, tree `4d533e4bc17ca9d5b3f19f441a58987876011d07`);
  tooling `d1eef44`, `231c617`, `472a806`; verification candidate
  `52f7c5defd8d357f529b1b525b6ccfe48025c516`, tree
  `3b3365d361fb9895a025070e75696ec1453df5de`. The documents commit above it
  changes only `VERIFICATION.md` and `docs/`.
- **Foreground reads (behaviour).** On Windows `hudFront` reads Win32 only
  (`frontFor`): a read that throws or answers nothing is `unknown`, never
  Electron's stored focus flags, and `unknown` focuses, activates and asks
  nothing and withdraws a HUD over MPV's window (`unknown-front`, a
  diagnostic warning). `mpvMayActivate` needs Riwaq in front at both reads:
  `none` no longer authorizes (Codex's V8 and `hudFront` notes; none of the
  63 presentations in round 7's evidence read `none`). The log writes
  `unknown`, never `none`, for a read that did not happen. Not verified on
  Windows.
- **Scenario 3, embedded inactive restore.** Cause not established, so no
  behaviour change. In both failing runs the HUD held the foreground from
  the first sample with Riwaq's windows above the independent program
  (order hud 39, main 40, independent 43), and the fixture's return clicks
  had been withheld because an unrelated window covered the play button.
  Added: `window` transition entries (minimize, restore, focus, blur, each
  with Win32's front) and, on `focus`/`handoff`, the front the transfer
  acted on and the placement's `origin`; the fixture runs 3 and 3a–3f with
  an independent trace, the transitions since the minimise and
  `classifyRestore` (`stayed-inactive`, `main-then-hud`, `main-only`,
  `hud-direct`, `hud-by-riwaq-unseen-main`, `mpv-direct`); a covered click
  point is BLOCKED with the window's class and process.
- **12f observer.** An independent process (`scripts/fixtures/
  foreground-observer-child.mjs`) with its own message pump for one
  read-only out-of-context `EVENT_SYSTEM_FOREGROUND` hook, `ready`, a 100 ms
  heartbeat, sequence numbers and `end`; `observerVerdict` refuses a trace
  that started late, ended early, missed a heartbeat (400 ms) or a sequence
  number. No input hook, no window titles.
- **D2–D4.** Electron 44.9.3's task dialog puts its buttons below
  `DirectUIHWND`, where `GetDlgItem` never looked, so every Wait press was
  skipped. The fixture walks the dialog's descendants read only and picks
  the one visible, enabled Button of the dialog's process by ID 100 and
  label (UI Automation bounds only as a fallback, never Invoke), and presses
  only while the same dialog holds the foreground and Windows hits that very
  button. D5 and the real PageRecovery path unchanged.
- **#162, long minimised spells.** Environment-blocked (no dedicated
  session). `scripts/test-long-minimized.mjs` now needs `--dedicated` from
  ten minutes, records the session numbers and `remote`, passes a traced
  viewing run only with `seen` from the same HUD generation, and names every
  failed condition (`failed`). It still never sleeps, locks or wakes the
  machine. The isolated NSIS install, upgrade and uninstall procedure is in
  the round 8 handoff.
- **Linux, Node 24.22.3.** `npm ci` passed; `npm test` 1,608/1,609, 0
  failures, 1 Windows-only skip; `npm run check`, `npm run build`,
  `npm run build:web` passed; round 7 model tests 139/139.
  Chromium (Playwright's Chromium): all 14 suites passed (`test-smoke-ui` 8 stages, `test-web`, `test-hud-keys`, `test-ui-overhaul` 17/17, `test-ui-feedback` 26/26, `test-ui-browse` 39/39, `test-ui-beta` 20/20, `test-ui-review155` 20/20, `test-ui-review155-round2` 16/16, `test-web-durability` 35/35, `test-ui-nav-top` 54/54, `test-ui-brand-glass` 28/28, `test-ui-chapters` 23/23, `test-downloads-quality` 46 PASS). `test-downloads-quality`'s first run exited 1 in 0 s because Playwright was not at `/opt/node24/lib/node_modules/playwright`; it passed when rerun with `RIWAQ_PLAYWRIGHT=/opt/node-tools/node_modules/playwright`, as in round 6. `npm test` (1608 pass, 0 fail, 1 skipped) and `npm run check` were run again on `6a42b2a`.
  Evidence in `docs/release-0.58/round7/`.
- **Unchanged.** `package.json` and `package-lock.json` (`ws@8.23.0`,
  `cross-spawn@7.1.2`, WebTorrent not downgraded), the pinned MPV
  (`mpv.exe` `3ad8364b…`), `--ontop`, the minimised start,
  `electron/page-recovery.mjs` and its budgets, `electron/hud-order.mjs`,
  `electron/video-host.mjs`, `src/`, `web/`, `server/`, and the privacy policy
  (1.5: the new log entries are fixed words and small numbers in the bounded
  in-memory log). `npm audit --omit=dev`: 4 high, all the inherited `ip`
  chain through WebTorrent, 0 critical; `--force` not applied.
- **Not verified:** everything on Windows: scenario 3 and 3a–3f, rows
  12a–12g with and without the presentation delay, D2–D5, F8, page recovery,
  smoke, the packaged build, NSIS install/upgrade/uninstall and the six
  60-minute runs.

## 2026-12-05 — 0.58.0 Beta, independent Windows qualification round 7

**NO-GO for release.** The previously observed first-input failure after prolonged
minimization remains unresolved. The only available Windows console was shared,
so the six duration cases and sleep/lock were environment-blocked. The independent
report includes the remaining sequence and the captured Win32 evidence.
[Arabic independent review](docs/Riwaq-v0.58.0-Codex-Round7-Independent-Review-AR.md) ·
[Arabic remediation handoff](docs/Riwaq-v0.58.0-Claude-Remediation-Round7-AR.md)

- [PR #164](https://github.com/ABADIOSA/riwaq/pull/164), branch
  `claude/inspiring-edison-cyfo7h`. Received `c9ff98e5614730ffe2f2443c952e79bc95be4e8c`
  (tree `48ef61958de047cc3ded1b39f0a3bcf5d556e5be`). Windows-tested runtime
  `94fb5ad368ff5185c5dfce5301620189661424a0` (tree
  `0155bf02b8acdbda2fee8bc80012321793301515`). Windows fixtures
  `8f26b93f794da0081d9239b47dafdb5c490edccd` (tree
  `ebd0b7186540540402f7523d05a7c75a11c87142`). Complete-matrix fixture
  `8b6aa423442b3fcebc3b4355eeed91c151755c11`; final D5 witness
  `a3b42bca6c8f02d39d887b268eefb60b16415c16` (tree
  `aac7e0db04262995a13d223340fc54c89fc4b4ea`). The documentation-only head
  and its GitHub identity are recorded in the evidence archive.
- Windows x64 26300.10075, Node 24.19.0, Electron 44.9.3, Chromium 141.0.7390.37,
  pinned MPV 0.41.0. Standalone V0 and V1 reproduced early foreground theft.
  Required V2–V6 passed across the full test and the corrected guarded V5/V6
  rerun. V5 alone activated. Video loaded and advanced after the presented
  window restored to fullscreen. Forced observational V8 captured a native
  activation after the immediate helper result said `refused`.
- The original `keepShown` could bypass the fixture-only presentation hold.
  A second arrival in the start loop could attempt activation again after a
  follow had completed it. Both regressions failed before the runtime changes
  and passed afterward. The duration fixture also requires a provably fresh
  post-click report from the same HUD and renderer document to classify loss.
- Original source F8 passed playing and paused and kept external subtitle
  title, language and opaque selection. Minimize/restore 11/11, deterministic
  smoke 16/16, headless PageRecovery 41/41 and native recovery 8/8 passed.
  Windows F8 handled a suspended MPV, while the production detector-positive
  branch stayed unverified.
- Final host unit suite 1,577/1,583, zero failures, six skips. All 14 Chromium
  suites passed on the incoming commit; the release fixes touch no web inputs.
  On Windows, both exact layout refs passed the original search test and all
  48 companion measurements had zero search-center deviation. Windows NTFS
  and the local TorrServer swarm passed. The production audit had four high
  entries from the inherited `ip` dependency and zero critical findings.
- With the 1,500 ms test hold, both layouts kept MPV minimized through the
  switch and presented it quietly with the independent program in front.
  Separate 12f passed; embedded 12f lacked the matching WinEvent. Both layouts
  passed 12a–12e and 12g and took the first guarded HUD click after returning.
  Full delayed matrix 42/49 embedded and 48/52 separate. Embedded inactive
  restore put HUD in the foreground in that source run and the full packaged
  run. The same row passed the initial source attempts and the separate runs.
- Real PageRecovery deferred an injected `unresponsive` event from a busy
  renderer until a native HUD Stop. It opened a same-process unowned native
  `#32770` dialog and dismissed with native Enter. Targeted D5 confirmed three
  native topmost removals in the source and `win-unpacked`. D2, D3 and D4
  lacked proof of intended button delivery and dismissal by real mouse click.
- Windows x64 NSIS and portable builds succeeded with `--publish never`.
  They are unsigned, and extracted payload identities match `win-unpacked`.
  The NSIS installer wizard, actual installation and installed app launch,
  installed upgrade and uninstall are unverified in Round 7. The actual
  portable passed bundled MPV decoding, DPAPI, two paused compatibility
  restarts and the offline wordmark in both languages. The ordinary portable
  wrote no exit trace. `win-unpacked` passed playing and paused F8 with the
  first native Stop click and retained subtitle metadata and `hdrMode`.
  Targeted packaged 12a–12g passed 7/7 separate and 6/7 embedded, with the
  matching `WinEvent` still missing for embedded 12f. All first return clicks
  passed. HDR hardware output remains unverified.

## 2026-12-04 — 0.58.0 Beta, Claude remediation round 6

**NO-GO for release; ready for independent Windows verification (round 7).**
No Windows machine was available and the owner's computer was not attached,
so nothing below ran on Windows. Linux results are not Windows
qualification.
[Result in Arabic](docs/Riwaq-v0.58.0-Claude-Remediation-Round6-Result-AR.md) ·
[Round 7 handoff in Arabic](docs/Riwaq-v0.58.0-Codex-Round7-Verification-Handoff-AR.md)

- [PR #164](https://github.com/ABADIOSA/riwaq/pull/164), branch
  `claude/inspiring-edison-cyfo7h`, started from `368cef6` (Codex's round 6
  documents; `4c0a594` and `90f2d75` are ancestors and unchanged).
  Implementation `4e7fbeb`, `42e7adc`, `1bf8de9`, `a2540b0` (last production
  change, tree `8c477d897f332258c27b2e8bdc7eff9cd17b512e`); `d210d37`
  (`CLAUDE.md`); verification candidate
  `d85281f0a589418d3264950420f6d1ee2978d651`, tree
  `2debf99173414353d0a75feb9e7767c7f43fce72` (the D5 fixture). The documents
  commit above it changes only `CLAUDE.md`, `VERIFICATION.md` and `docs/`.
- **P1, MPV's own window taking the foreground.** Cause, from MPV 0.41.0's
  source: `update_window_state` (`video/out/w32_common.c`) shows a window
  that is not visible with `SW_SHOW`, which activates, at every
  configuration, so round 5's `windowsHide` start (a launcher's show command
  applies only to a process's first `SW_SHOW`/`SW_SHOWNORMAL`) came back
  activated, as Codex's probe recorded before the idle reply. Fix: every
  separate start on Windows is `--window-minimized=yes` with `windowsHide`
  (MPV's first show is `SW_SHOWMINNOACTIVE`), and Riwaq presents the window
  before `loadfile` (`SW_SHOWNOACTIVATE`, or `SW_SHOWNA` for a hidden one
  after a successful idle reply), throttled, for its own current MPV only.
  It activates only when `mpvMayActivate` holds at presentation, read then
  (`activateMpvWindow`, the only `SetForegroundWindow`, read back). A
  retired, killed or superseded MPV is never presented. `--ontop` unchanged.
  Not verified on Windows.
- **P2, dialogs.** A dialog is identified by its own handle (`#32770`,
  Riwaq's process, owned by the main window or none, never the HUD, not
  natively topmost) and every lifted handle is asked to lower until Windows
  reads it out of the topmost band or gone: A → B, dialog → another
  program, end of viewing, quit. Not verified on Windows.
- **P1, long-duration input and early exit.** Not reproducible here. Added
  evidence only: opt-in exit-trace marks for what asked for a restore
  (`sys-restore`, `second-instance`, `own-show`), the HUD report's own number
  (`seq`) and age at main (`ageMs`), the harness's page `verdict` (seen,
  missing, unreported) and `restorePaths`. The dedicated-session procedure
  and six 60-minute runs are in the round 7 handoff.
- **Native tooling (not run).** `scripts/test-mpv-activation-native.mjs`
  (the pinned MPV alone, V0–V8, with Riwaq's own presentation code);
  `scripts/test-hud-order-native.mjs` rows 12a–12g with and without
  `HUD_ORDER_PRESENT_DELAY_MS` (Riwaq's `RIWAQ_PRESENT_DELAY_MS`, Windows,
  native acceptance only) and the new D5; `RIWAQ_PACKAGED_EXE` for the
  packaged runtime.
- **Linux, Node 24.22.3.** `npm test` 1,580/1,581, 0 failures, 1
  Windows-only skip (on `d210d37` and again on `d85281f`); `npm run check`,
  `npm run build`, `npm run build:web` passed; round 6 model tests 155/155
  (`quiet-start` 18/18). Chromium: smoke 8 stages, web smoke, HUD keys,
  overhaul 17/17, browse 39/39, beta 20/20, review155 20/20 and 16/16,
  durability 35/35, nav-top 54/54, brand-glass 28/28, chapters 23/23,
  downloads 46/0. **`test-ui-feedback.mjs` 25/26:** "#130/#131 en" fails at
  1024 px with the wheel folded, the search 13.265625 px off centre. The
  identical failure reproduced three times on the starting commit's build
  (`368cef6`) and three times on this one, so it predates round 6, which
  changed no layout. The check likely depends on font metrics (this
  container's sans-serif is Inter; not proven); it passed in round 5's
  container and on Windows. Evidence in `docs/release-0.58/round6/`.
- **Unchanged.** `package.json` and `package-lock.json` (`ws@8.23.0`,
  `cross-spawn@7.1.2`, WebTorrent not downgraded), the pinned MPV,
  `electron/page-recovery.mjs`, `core/window-life.mjs`, `electron/hud-order.mjs`,
  `assets/`, `web/`, `server/`, encrypted storage, and the privacy policy
  (1.5: the report number and age are counts and times, the restore marks
  fixed codes, both classes already disclosed). `npm audit --omit=dev`: 4
  high, all the inherited `ip` chain through WebTorrent, 0 critical;
  `--force` not applied.
- **Not verified:** everything on Windows: the activation fixture, rows
  12a–12g, D2/D4/D5, R1/R2, F8, minimize/restore, page recovery, smoke, the
  packaged build and the six 60-minute runs.

## 2026-12-04 — 0.58.0 Beta, independent Windows qualification round 6

**NO-GO for release.** Native background starts still transferred
foreground ownership from a disposable WinForms app to MPV, and also obscured a
Riwaq test dialog that was already open. The source evidence records
`activate:false` and an already visible MPV window.
[Independent review in Arabic](docs/Riwaq-v0.58.0-Codex-Round6-Independent-Review-AR.md) ·
[Remediation handoff in Arabic](docs/Riwaq-v0.58.0-Claude-Remediation-Round6-AR.md)

- [PR #164](https://github.com/ABADIOSA/riwaq/pull/164), branch
  `claude/inspiring-edison-cyfo7h`. Received head
  `0ee5d9d46cde0d78f4f206ed594f529fc206eccf`, tree
  `b7e273aec9fe688fec3cd321ccc66490a6691dbb`. Qualified source fix
  `4c0a59462ec58b8931e143327d9c890bbbd0a2d1`, tree
  `086aedff7f478cf4d242e9b8e241ad814a54672f`. Native fixtures and updated
  privacy disclosure `90f2d7509df3bbc5aa1da04d6e7fb72b44b28698`, tree
  `2e1453dcb34cf9e6414c261783b9121471982ab9`. The subsequent round 6 commit
  contains this entry and the two linked reports. The evidence archive carries
  the final remote identity.
- Windows x64 26300.10075, Node 24.19.0, Electron 44.9.3, MPV 0.41.0,
  Chromium 141.0.7390.37. The Windows baseline `7d18d6e` ran separately with
  test-only instrumentation and reproduced an F8 click that hit the right
  window and failed to reach the renderer or stop playback.
- **F8 with a frozen separate HUD passed** three consecutive fresh runs in
  playing, paused, and playing states. The first native Stop click reached a
  new HUD generation and actually stopped playback each time. Media, source,
  position, pause, speed, volume, mute, selected tracks and persisted HDR
  preference were preserved. The localized fix retains an external subtitle's
  bounded title and language when MPV reloads the selected track. A regression
  test failed before the fix and passed afterward.
- **HUD order gate failed.** The expanded WinEvent matrix reproduced foreground
  theft in 12a, 12b, 12c, 12d and 12f. The isolated pinned MPV startup captured
  Windows showing and activating MPV before a successful `idle-active` reply.
  The identical packaged executable reproduced the issue in 12a and 12b.
  An isolated `SW_SHOWNA` made an existing hidden MPV window visible without
  changing foreground. R1/R2 and HUD recreation passed in the separate
  layout and in the supplemental embedded run. The input guard withheld
  clicks occluded by a non-fixture window in the main embedded matrix.
- **Native maintenance checks.** Minimize/restore 11/11, main-renderer
  recovery 8/8 plus one OS dialog event that Chromium did not emit, fresh
  profile durability, Matroska chapter navigation, and deterministic smoke
  16/16 passed. The production recovery prompt was exercised with an injected
  event while the main renderer was genuinely busy. Actual F8 worked against
  suspended MPV in both layouts. Windows reported no positive
  `IsHungAppWindow` result for the suspended MPV.
- **Unit, browser and dependency checks.** 1,562/1,568, 0 failures and six
  documented skips, 14/14 Chromium suites, web output unchanged byte-for-byte
  after the desktop fix, and Windows TorrServer/NTFS probes passed. Production
  audit retained four high entries linked to inherited `ip@2.0.1`, with zero
  critical entries. `ws@8.23.0` and `cross-spawn@7.1.2` were verified.
- **Final local Windows packaging passed.** The unsigned portable checked
  actual MPV decoding, DPAPI, fresh data, two paused compatibility restarts
  and both offline wordmarks. Native F8 and the first Stop click also passed
  in playing and paused states on the verified packaged application binary.
  Both extracted package payloads contain the fixed runtime and match the
  pinned MPV and font assets. Installer upgrade,
  physical HDR output, Windows sleep/resume and lock/unlock remain
  unverified in this environment.
- **Prolonged background and initial input remain open.** Each of the five
  sequential one-hour trials terminated before its first-click step. WinEvent
  captured an unrequested restore before each clean process exit. Each active
  trace recorded `sys-close`, `wm-close`, `window-close` and `before-quit`
  and reached `will-quit`. The harness sent no close request in those
  trials. The same outcome recurred in the matching `--no-trace` trial.
  The close initiator remains unknown. The prior observed post-hour HUD
  delivery failure remains unresolved.

## 2026-12-03 — 0.58.0 Beta, remediation round 5 after Codex's fifth review (Claude): transitions, quiet MPV starts, Riwaq's dialogs over MPV; Linux, real Electron on Linux and Chromium green; Windows gates not run (GO for independent review only, NO-GO for release)

[PR #164](https://github.com/ABADIOSA/riwaq/pull/164), `claude/inspiring-edison-cyfo7h`, built on `8f484370423b6247aee715db11b4e0bad07cc9d5` (tree `c821bc048c128518243d8270ded1bc9b761943ca`), which matched the brief. Codex's fixtures `caef540` and the qualified runtime `7d18d6e` are ancestors. The last behavioural commit is `0d2c837f4a79062c4da61503c97e7c7a89fd88ce` (tree `d9f25338cf1f521f3228839a19d0fb463f7ae97c`). The final implementation commit is `c02a94ff76ec1101126de260e6e70e229b971f89` (tree `c47de5ec0c89a34b5f914bc5548043ee4b9fb839`): privacy 1.5. The commit above it adds only documentation:

- this record and CLAUDE.md;
- the Arabic [result](docs/Riwaq-v0.58.0-Claude-Remediation-Round5-Result-AR.md) and [handoff](docs/Riwaq-v0.58.0-Codex-Round6-Verification-Handoff-AR.md);
- `docs/release-0.58/round5/`.

**Commits.** Each commit passed `npm test` on its own.

| Commit | Change |
| --- | --- |
| `ef4ae70` | Numbered placements (`core/transition.mjs` `runPlacement`). The foreground is read again right before `hud.focus()` and the handoff, with Windows' answer logged. Adds the transition log and the HUD page's passive input counters. |
| `19bec2d` | F8 in the separate layout makes a new HUD before the compatibility restart. |
| `c96d5c6` | Quiet separate starts (`mpvMayActivate`, `showQuietly`, `showMpvQuietly`). Scenario 12 becomes a matrix. |
| `a96b939` | Riwaq's own dialogs are lifted above MPV's on-top window (`dialogLift`, `dialogTopmost`). Adds D4. |
| `9f08db8` | Exit trace behind `RIWAQ_EXIT_TRACE=1`, and layered first input in the long-run harness. |
| `0d2c837` | The background start and first click after return in the order model. |
| `c02a94f` | Privacy 1.5. |

**Unchanged paths.**

- `package.json` and `package-lock.json` (`ws@8.23.0`, `cross-spawn@7.1.2`, WebTorrent 3.0.21).
- `assets/`, `web/`, `server/`.
- `electron/page-recovery.mjs`, `PageRecovery`, `MpvHangProbe`.
- The store.

`src/` changes only by the passive input probe.

**Environment.** Linux container, Node 24.22.3, npm 11.19.1, Electron 44.9.3 (Linux) under Xvfb, Playwright's Chromium. No Windows, DPAPI, MPV, GPU or HDR.

### P1, F8 (separate → embedded)

**Not proven.** The HUD that lost the first Stop click was the first generation. The harness had frozen it in the debugger and resumed it. Every new viewing gets a fresh HUD, and there the first click works on Windows.

**Fix.** F8 now closes the HUD (`recover`, handing the foreground to the main window first if the HUD held it) and makes a new one. The restart is unchanged: same position, pause, speed, tracks, volume and mute; compatibility for this viewing only; the saved HDR choice untouched.

**Diagnosis if it fails again.** The focus outcome, the HUD window's native messages (`RIWAQ_INPUT_TRACE=1`) and the page's counters say where the click stopped.

### P1, background theft (scenario 12)

**Cause, from MPV 0.41.0's source.** The window is created hidden. At its first configuration it is put topmost without activation, then `ShowWindow(SW_SHOW)`, which activates. `--focus-on` is macOS-only.

**Fix.** The foreground is read as the start is asked for and again before the spawn. Unless Riwaq (main, HUD or MPV) is in front at both, MPV is spawned with `windowsHide`. After its idle reply, before the load, Riwaq shows the window with `SW_SHOWNA`. `--ontop` stays (the owner's decision).

**Unverified assumption.** STARTUPINFO turns MPV's first show into SW_HIDE. The log's `mpv-shown: visible` would falsify it. The model reproduces the theft against the round-4 start and its absence with the quiet start.

**Known gap.** A viewer who leaves after the second read and before MPV's first show (row 12f).

### P2, dialogs

**Fix.** A window of Riwaq's own process in front, not owned by the HUD, while MPV's separate window covers the screen:

- is lifted into the topmost band without activation;
- is held there at each 400 ms follow;
- is returned below the window in front when it leaves the front, the cover ends or Riwaq quits.

Another program's window is never moved. A dialog open before a separate viewing starts makes the start quiet (front `riwaq`) and is then lifted.

**Unchanged.** The recovery question's deferral (`mayAskNow`). The verified recovery path, which used an injected `unresponsive` event, not one Chromium emitted.

### Long runs and exits

**Unresolved.** Neither the lost input after an hour nor the clean exits is resolved, and nothing is attributed. `idleMs` is not a cause.

**Exit trace.** It names the quit path: Riwaq's button, `SC_CLOSE`, a bare `WM_CLOSE`, the session ending, an update, a relaunch, the page's renderer, an uncaught exception. A run that never reached `will-quit` is "unseen". It is on disk only with `RIWAQ_EXIT_TRACE=1`.

**Harness.** It reports the first click after the spell by layer.

Sleep and lock were not performed.

### MPV hang probe

Unchanged and diagnostic only. The positive branch of `restartHung` is unverified on a real MPV.

### Results on Node 24.22.3 against `0d2c837`

- **Passed.**
  - `npm ci`. npm 11 held the native modules' install scripts, so Electron's downloader ran explicitly.
  - `npm test`: 1,568 tests, 1,567 pass, 0 fail, 1 skip (the Windows file-sharing-flag case). Same result again on `c02a94f`.
  - `npm run check`, `npm run build`, `npm run build:web`, on `0d2c837` and again on `c02a94f`.
  - The round-5, model and recovery files (`transition`, `quiet-start`, `exit-trace`, `hud-order`, `hud-lifecycle`, `page-recovery`, `hud`): 110/110. This includes the model's "before" cases: MPV's theft with the round-4 start, and Riwaq's dialog under MPV's window.
  - All 14 Chromium suites:
    - `test-ui-chapters`: 23/23
    - `test-hud-keys`: OK
    - `test-ui-feedback`: 26/26
    - `test-ui-brand-glass`: 28/28
    - `test-ui-browse`: 39/39
    - `test-ui-beta`: 20/20
    - `test-ui-nav-top`: 54/54
    - `test-web`: passed
    - `test-ui-overhaul`: 17/17
    - `test-ui-review155`: 20/20
    - `test-ui-review155-round2`: 16/16
    - `test-web-durability`: 35/35
    - `test-downloads-quality`: 46 PASS, with `RIWAQ_PLAYWRIGHT` set
    - `test-smoke-ui`: 8 stages
  - `tests/page-recovery.test.mjs`: 41/41.
  - `scripts/test-page-recovery-native.mjs` under Xvfb: 8/8 required PASS, `native-hang-dialog` N/A on Linux. Its source fingerprints match `0d2c837`. This is Linux evidence, not Windows acceptance.
- **Unchanged.** `npm audit --omit=dev`: 4 high, all the inherited `ip` chain through WebTorrent, 0 critical. `--force` not applied.
- **Working tree.** Clean before and after the matrix.
- **Evidence.** `docs/release-0.58/round5/`.

### Not run here (Environment-blocked: no Windows)

- `scripts/test-player-hud.mjs` (F8).
- `scripts/test-hud-order-native.mjs`, both layouts: scenario 12a–12g, D2 and D4, R1 and R2. Before on `7d18d6e`, after on the final commit.
- `scripts/test-minimize-restore.mjs`.
- `scripts/test-page-recovery-native.mjs` on Windows.
- `scripts/test-mpv-hang-f8.mjs`.
- `scripts/test-long-minimized.mjs`, with sleep/resume and lock/unlock on an isolated machine only.
- The native smoke, `npm run package`, `scripts/test-packaged.mjs`.

No finding is resolved until Codex's native run.

## 2026-12-03 — Round 5 independent Windows qualification of 0.58.0 Beta (NO-GO)

[PR #164](https://github.com/ABADIOSA/riwaq/pull/164), `claude/inspiring-edison-cyfo7h`. Qualified runtime from `7d18d6e3e4e06de489a526978ecc7d5239d2e4b2`, tree `1f51bb0839fbb6ad541fa1772059e41f6d82b6d1`, built independently beside baseline `cefea4d7205446754326ff67634c65ad9624ee46`. The Windows fixture commits are `b4b59bb`, `fccbf82` and `caef540b37872b7d069d9d3296811300f42439fd` (fixture tree `09b4332af7af50a12a7650816ee196efa9c453e6`). The archive records the verified remote branch head, PR head and tree. [Arabic report](docs/Riwaq-v0.58.0-Codex-Round5-Independent-Review-AR.md) · [Remediation handoff](docs/Riwaq-v0.58.0-Claude-Remediation-Round5-AR.md)

- Windows x64, Node 24.19.0, npm 11.17.0, Electron 44.9.3 and MPV 0.41.0. Locked dependency installation, MPV verification, desktop and web builds, formatting, 1,537 passing unit tests with six skips, and the 14 Chromium suites passed.
- Separate playback with independent WinForms in foreground now withdraws HUD. In the baseline run, Win32 hit-tested HUD over the WinForms button and delivered zero clicks. The candidate hit WinForms and delivered one, with HUD hidden and outside topmost. The separate HUD returned and accepted the first click after reloading in foreground and background and after recreation. Windows sampled the R1 handoff HUD → main → HUD in about 51 ms and pause stayed set. Ordinary WinForms can still be covered by the owner's MPV `--ontop` policy.
- Two full native player/HUD runs reached the previously failing separate reload and passed it. Both failed the first Stop click after frozen-HUD F8 switches back to embedded playback. Win32 hit-tested the HUD and then activated it, but the renderer saw no pointer events and playback continued. Replacing embedded playback with separate MPV also took foreground from the verified WinForms owner twice, after which HUD hit-testing covered its button. These are release blockers.
- Renderer recovery passed eight required Windows Electron scenarios and all 41 unit cases. The optional Chromium-produced native hang dialog did not occur. Minimize/restore passed 11/11, native smoke passed 16/16 with the live Cinemeta check skipped, and the native DPAPI profile durability checks passed.
- All five 60-minute cases were attempted. The embedded paused case reached the hour, with an early transient restore and an ineffective first click after the final restore. Browsing, paused separate playback, browsing with independent foreground (on retry), and paused with independent foreground ended before the hour and before a harness close. Sleep/resume and lock/unlock remain unverified because there was no available isolated Windows environment.
- The independent Win32 hang-signal fixture passed. A busy disposable window produced 12 positive `IsHungAppWindow` samples. A suspended disposable window produced none while all 20 `WM_NULL` calls timed out. Under real guarded MPV suspension, separate F8 entered compatibility mode and an embedded repeat recorded Electron receipt and HUD reload. Both retained pause and position at 14 seconds. A production-confirmed `restartHung` remains unverified.
- A deliberately busy main renderer and an injected `unresponsive` event confirmed the recovery prompt stayed deferred during separate playback, appeared after native HUD Stop and accepted a real Enter press. A native question opened before separate playback could be obscured. D2 and D3 dialog-button pointer delivery and isolated taskbar return remain unverified.
- Production audit exited 1 with four high entries in the inherited `ip@2.0.1` chain and zero critical entries. Source review found the `isPublic` defect outside Riwaq's tracker client path. `ws@8.23.0` and `cross-spawn@7.1.2` were verified in the package. Local TorrServer, the Windows batch argument check and native NTFS sparse allocation passed.
- Local unsigned packages were built with `--publish never`. Portable playback, embedded surface, DPAPI, pause/position preservation and offline wordmark checks passed. The NSIS payload matched the app build and included MPV, WOFF2 and OFL. Portable SHA-256 `c033ae1179f0e0a5ad5eaacfc9b0d90a8a323230015d1d815c512d5a25509344`. NSIS SHA-256 `ec77bfe0f8be3d11412390af0f35da99e48953c50e81e969c8261f4bd303b655`. Installed upgrade is unverified.

## 2026-12-02 — 0.58.0 Beta, remediation round 4 after Codex's final review (Claude): one HUD lifecycle policy; Linux, real Electron on Linux and Chromium green; Windows gates not run (GO for independent review only, NO-GO for release)

[PR #164](https://github.com/ABADIOSA/riwaq/pull/164), `claude/inspiring-edison-cyfo7h`, built on `917cb89e8a8dd61bdd230dae1b8cc68f6ded26d1` (tree `6d86e07b42c206d52ad6f4ba46214dc7e00197ed`), which matched the brief. Codex's tested candidate `cefea4d7205446754326ff67634c65ad9624ee46` (tree `5e2d8310096e8821a548e023ff4461328e81e3dd`) and corrections `32cb3c74be9fb21a42df3a4a3fae000514a1d7f3` are ancestors. The final implementation commit is `7bd8d5e20a2334247b2c3e78618b78fcbce32d6d` (tree `4ec0d403fa2e07063f9f01d3c94be65082f8df1e`). The commit above it adds only this record, the living-doc updates (CLAUDE.md, docs/ISSUE-162-MINIMIZE-FREEZE.md), the Arabic [result](docs/Riwaq-v0.58.0-Claude-Remediation-Round4-Result-AR.md) and [handoff](docs/Riwaq-v0.58.0-Codex-Round4-Verification-Handoff-AR.md), and `docs/release-0.58/round4/`.

- **Commits.**
  - `c6162d1` reproduces both findings with the round-3 rule in a model, adds `scripts/test-hang-signals-native.mjs` and corrects the header of `test-mpv-hang-f8.mjs`.
  - `2ff7951` adds `frontRole`/`hudPolicy` in `core/window-life.mjs`, with the foreground read from Win32.
  - `860db83` adds `mayAskNow` for page-recovery questions.
  - `45b5b49` adds `tests/hud-lifecycle.test.mjs`.
  - `7bd8d5e` adds diagnostics and the native steps R1, R2 and D1–D3, Windows' own window events in the long-run harness, and its end classification.
  - Each commit passed `npm test` on its own.
- **Unchanged paths.** `git diff cefea4d..7bd8d5e` is empty for:
  - `src/`, `assets/`, `package.json`, `package-lock.json` (`ws@8.23.0`, `cross-spawn@7.1.2`);
  - `electron/player.mjs`, `electron/page-recovery.mjs`;
  - `scripts/fixtures/recovery-app`, `scripts/test-minimize-restore.mjs`, `scripts/test-player-hud.mjs`;
  - `web/`, `server/`, and the store and profile files.

  `PageRecovery`, `MpvHangProbe`, `HudKeeper`, `SettlePasses`, `RestoreProbe`, `HudHealth` and `LifeLog` are textually identical.
- **Environment.** Linux container, Node 24.22.3 (official tarball, SHA-256 checked), npm 11.19.1, Electron 44.9.3 (Linux build) under Xvfb, Playwright's Chromium. No Windows, DPAPI, MPV, GPU or HDR.
- **Finding A** (the separate HUD took the Win32 hit over a foreground independent program). The round-3 rule raised the HUD (`moveTop`) whenever Electron's own focus record (`isFocused`) said Riwaq or the HUD was in front. The HUD was also kept visible over MPV while another program was in front. With a lagging focus record, the model reproduces Codex's measured order: HUD over the program, press hits the HUD. That lag is the likely, unmeasured mechanism.

  Now the HUD reads the foreground from Win32 (`GetForegroundWindow` + `GetWindowThreadProcessId`, read-only). Over MPV's window it is withdrawn (hidden, then not topmost; `reason: "other-front"`) while another program is in front. A hidden window is never hit-tested. MPV's own controller stands in, and the HUD returns when Riwaq or MPV is in front again.
- **Finding B** (the separate HUD did not return after its page reloaded). The round-3 rule left a loading HUD as it was, then hid it before its first heartbeat. Hiding the active window let Windows activate another window. With another program in front, the hidden HUD was never shown again.

  Now a loading or silent HUD is withdrawn through one path. When the HUD itself held the foreground, that path first hands it to Riwaq's main window (`window.focus()` within the process), so the HUD comes back by itself at its first heartbeat, focused. Nothing in the harness shows or raises it. Events of a replaced HUD window are ignored (`current()`). Closing the window and `before-quit` withdraw it for good (`hudClosing`).
- **Questions.** Page-recovery questions are asked only when Win32 says Riwaq's process is in front and no separate MPV window covers the screen (`mayAskNow`). A deferred question is asked when the viewing ends (`pageRecovery.foreground()`). Nothing is raised or focused to show one.
- **MPV hang probe.** Unchanged and diagnostic only. `IsHungAppWindow` treats a thread suspended inside its message wait as waiting for input. That is why Codex's suspended MPV gave zero positive samples while WM_NULL timed out. A WM_NULL production probe was rejected: it is a synchronous cross-thread send into a thread that shares Riwaq's input queue. `scripts/test-hang-signals-native.mjs` measures both signals on Windows against a window the script owns. Not run here.
- **Long runs.** Riwaq never sends `WM_SYSCOMMAND` (no `SC_RESTORE`/`SC_CLOSE` anywhere in `electron`, `core` or `src`), and the harness's own success path does not match the recorded 1.386 s gap. The sender of the traced commands remains unestablished. `scripts/test-long-minimized.mjs` now records:
  - Windows' own window events for Riwaq's process (an out-of-context WinEvent hook, not an input hook), each with the system idle time;
  - every harness action before it is sent;
  - a `classification` of how the run ended.

  Codex's close attribution is unchanged. Not run here.
- **Results** on Node 24.22.3 against `7bd8d5e`:

  - **Passed:**
    - `npm ci`. npm 11 held the native modules' install scripts; Electron's downloader was run explicitly afterwards.
    - `npm test`: 1,543 tests, 1,542 pass, 0 fail, 1 skip. The skip is the Windows file-sharing-flag case.
    - `npm run check`, `npm run build`, `npm run build:web`.
    - The HUD/recovery model files: 72/72 on `7bd8d5e`.
    - The round-3 reproduction at `c6162d1`: 2/2, which confirms both findings under the old rule.
    - All 14 Chromium suites:
      - `test-ui-chapters`: 23/23
      - `test-hud-keys`: OK
      - `test-ui-feedback`: 26/26
      - `test-ui-brand-glass`: 28/28
      - `test-ui-browse`: 39/39
      - `test-ui-beta`: 20/20
      - `test-ui-nav-top`: 54/54
      - `test-web`: passed
      - `test-ui-overhaul`: 17/17
      - `test-ui-review155`: 20/20
      - `test-ui-review155-round2`: 16/16
      - `test-web-durability`: 35 PASS
      - `test-downloads-quality`: 46 PASS, after a rerun on the same Node 24 with `RIWAQ_PLAYWRIGHT` set. The first run could not find Playwright under the downloaded Node's global folder and ran no test.
      - `test-smoke-ui`: 8 stages
    - `scripts/test-page-recovery-native.mjs` under Xvfb: 8/8 required PASS; `native-hang-dialog` N/A on Linux. Its source fingerprints match `7bd8d5e`. Linux evidence, not Windows acceptance.
  - **Unchanged:** `npm audit --omit=dev`: 4 high, all the same inherited `ip` chain, 0 critical; `--force` not applied.
  - **No change:** the working tree was clean before and after the matrix.
  - **Evidence:** `docs/release-0.58/round4/` holds the step summary, the audit report, the model and reproduction test lists, and `recovery-native-candidate-linux.json`.

- **Not run here (Environment-blocked: no Windows):**
  - `scripts/test-hud-order-native.mjs`, both layouts, with the round-4 steps R1, R2 and D1–D3 (before on `cefea4d`, after on `7bd8d5e`);
  - `scripts/test-player-hud.mjs`, `scripts/test-minimize-restore.mjs`;
  - `scripts/test-page-recovery-native.mjs` on Windows;
  - `scripts/test-mpv-hang-f8.mjs`, `scripts/test-hang-signals-native.mjs`;
  - `scripts/test-long-minimized.mjs` (four 1-hour runs, sleep/resume, lock/unlock);
  - the native smoke, `npm run package`, `scripts/test-packaged.mjs`, `scripts/test-torrserver.mjs`.

  No finding is resolved until Codex's native run.

## 2026-12-02 — Final independent Windows qualification of 0.58.0 Beta (NO-GO)

[PR #164](https://github.com/ABADIOSA/riwaq/pull/164), `claude/inspiring-edison-cyfo7h`. Reviewed from `2d7363a17a8942d7b4a2eb454f377473b8f7260f` (tree `d839bc0d381dfdf66b16405bbd048bd8325feb7e`), with the previous review in its history. The runtime corrections are `32cb3c74be9fb21a42df3a4a3fae000514a1d7f3` (tree `ca773e98b644fc0b96338ffb38c109e8783d044f`), and the last tested source and fixture commit is `cefea4d7205446754326ff67634c65ad9624ee46` (tree `5e2d8310096e8821a548e023ff4461328e81e3dd`). The final documentation commit is recorded with its confirmed remote commit and tree in the evidence archive. See the [Arabic review](docs/Riwaq-v0.58.0-Codex-Final-Independent-Review-AR.md) and the [round-four handoff](docs/Riwaq-v0.58.0-Claude-Remediation-Round4-AR.md).

- Windows x64 10.0.26300.10075, Node 24.19.0, npm 11.17.0, Electron 44.9.3 and MPV 0.41.0. The locked install, both builds, formatting, 1,519 Node tests (six skips, zero failures), all 14 Chromium suites, 12/12 Arabic chapter keyboard repeats, and the native Matroska chapter case passed.
- Native PageRecovery passed 8/8 required Windows cases and three independent repeats. A real busy renderer stopped answering and was replaced, with expected crash budget 0 and ordinary crash budget 1. The old implementation failed the three expected cases. Real dialog cancellation, including a delayed old result during a newer dialog, passed using injected hang/responsive events. The genuine Chromium hang-dialog event was not produced. Fixed crash classification and timer ownership while a reload is retrying.
- Native HUD ordering is a release blocker. The separate HUD received the Win32 hit over an independently foreground topmost WinForms button, which received zero clicks. The HUD remained above that window even when the independent window was above MPV. A parentless native test dialog was also covered. The player/HUD suite independently failed recovery of visible separate controls after their reload. The embedded setup passed the main independent click paths, with other failures after inactive restoration and replacement documented in the report.
- Minimize/restore passed 11/11, including the inactive-HUD case that failed on v0.57.0 (10/11). The four 60-minute attempts exited before the harness requested closure. Measured times after setup were 394.395 s, 340.848 s, 285.410 s, and 117.021 s. No hour-long attempt reached the final native input. The diagnostic repeat traced Windows restore and close commands before the process ended. The observer now records closure as its own only when it actually sends a close or termination request. Sleep and lock remain unverified.
- The independent guard suspended only the verified disposable MPV. Native WM_NULL timed out while suspended. F8 reached Riwaq in both layouts before release, and the viewing remained paused at 14 s. Windows produced zero positive IsHungAppWindow samples, so the confirmed-hang restart branch stays unverified. No automatic restart or stop was observed before the key.
- The fresh native smoke passed 16/16. The native DPAPI profile-removal tests preserved the last valid data on a deliberately rejected write, isolated users and verified cleanup across restart. The earlier transient EPERM did not recur.
- Matched the new production ws advisory to tracker client usage and advanced the single locked copy to 8.23.0 within its declared ranges. The final audit retained four entries for the same inherited ip advisory and zero critical entries. cross-spawn remained 7.1.2, with a passing Windows batch test. The pinned local TorrServer swarm and the NTFS sparse-file check passed.
- Built the NSIS and portable executables with `--publish never`; both are unsigned local verification artifacts. The portable passed actual video and both paused compatibility restarts at 8 s, with the offline wordmark in both languages. The extracted NSIS ASAR matched the build and contains the expected WOFF2, OFL, MPV and patched dependencies. Portable SHA-256 `971eacc88ef41323e5f6b91e4f6f6f6b1e895e432b7486db0276c368744fb960`; NSIS SHA-256 `6c18e020e53c43bc678097ebc43b7bedd0c1a832011a032efda34389b868daab`. Installed upgrade remains unverified.

## 2026-12-02 — 0.58.0 Beta, remediation round 3 after Codex's second review (Claude): Linux, real Electron on Linux and Chromium green; Windows gates not run (unreleased, NO-GO until Codex's native review)

- Branch `claude/inspiring-edison-cyfo7h` from `90d4197ebd4645e2b7ea9ab5329af2c492eadb9f` (tree `5550ce667c20edb011117b8bd62c5763d43dbee5`, matching Codex's `git-identity.json`); `ad9e9a8`, `ad22d5c`, `27fff07`, `7d9dcbd` and `e69c6fa` matched their recorded trees and are ancestors. Candidate `7559ac9d8d0be7740178c94f990667839009a1f9` (tree `0e1f245a171c2d0bad0b2a5e5641c582f7cd4bfa`); the commit above it adds this record and the Arabic [result](docs/Riwaq-v0.58.0-Claude-Remediation-Round3-Result-AR.md) and [handoff](docs/Riwaq-v0.58.0-Codex-Final-Review-Handoff-AR.md). `git diff e69c6fa..7559ac9` is empty for `src/`, `assets/`, `core/restart-state.mjs`, `core/player-time.mjs`, the smoke files, `scripts/test-packaged.mjs`, `scripts/test-ui-chapters.mjs`, `package.json`, `package-lock.json`, the privacy files, README.md and THIRD-PARTY.md.
- Environment: Linux container, Node 24.22.3, npm 11.19.1, Electron 44.9.3 (Linux build, downloaded for the recovery fixture) under Xvfb, Playwright's Chromium. No Windows, DPAPI, MPV, GPU or HDR.
- **P1, explicit renderer recovery** (`8b24252`): `PageRecovery.recover` is an owned operation (terminating → terminated → reloading → restored | failed | cancelled), registered before `forcefullyCrashRenderer`, reloading only after `render-process-gone` is observed, through the crash path's `RELOAD_DELAY_MS`; bounded by `TERMINATE_MS` (3 s), `RECOVER_LOAD_MS` (15 s) and `RECOVER_ATTEMPTS` (2), with a restart question on failure; expected exits never touch the crash budget; cancelled by shutdown, the window closing, a new target or any end of the page. `tests/page-recovery.test.mjs`: 37 tests (the brief's 18 cases included); **20 fail on `e69c6fa`, 37 pass here**.
- **P1 in real Electron** (`59b853d`, `node scripts/test-page-recovery-native.mjs [--ref e69c6fa]`, results in `docs/release-0.58/round3/`): on Linux/Xvfb `e69c6fa` failed explicit recovery, a really blocked renderer and an already-gone renderer with `crashed=true`, `loading=false` after `renderer-reload → renderer-gone` (Codex's Windows signature); this candidate passed all 8 required scenarios (exit, new load, finish, live renderer, a click through Chromium's input path, budget 0; ordinary crash budget 1; quit before exit and before reload, replaced target and destroyed window reload nothing). Chromium's own `unresponsive` was not produced on this host (recorded `not-produced`). Linux results, not Windows evidence.
- **P2, HUD order** (`93a48bc`): one rule for every placement, `hudOrderPlan` + `electron/hud-order.mjs`: over MPV's window topmost and raised only while Riwaq's window, the HUD or the viewing's MPV is in front, never raised, made topmost or newly shown over another program (kept above MPV with `moveAbove`, or withdrawn); inside Riwaq's window never topmost and stacked directly above the main window before showing. `tests/hud-order.test.mjs` (15) runs main's placement against a model of the Win32 order: the reviewed placement reproduces Codex's `riwaq-hud` hit and fails five scenario groups; this candidate passes all. A model, not Windows.
- **Windows fixtures** (`7559ac9`, not run here): `scripts/test-hud-order-native.mjs` (both layouts, scenarios 1–12, an independent WinForms process, no artificial raise), `scripts/test-mpv-hang-f8.mjs` (bounded `NtSuspendProcess` of the viewing's own MPV, F8 by SendInput), `scripts/test-long-minimized.mjs` (process, window, DevTools and clock observed apart; the harness marks its own closes — Codex's observer recorded exit code 0 after its own `WM_CLOSE`). Shared `scripts/native-fixture.mjs`.
- **profile.bin EPERM**: no defect established; `save()` writes ciphertext to `.tmp` and renames synchronously; a refused rename keeps the last file and undoes the commit. Storage unchanged.
- Results:
  - `npm ci` passed. `npm test`: **1522 tests, 1521 pass, 1 skip, 0 fail**. `npm run check`, `npm run build`, `npm run build:web` passed.
  - Chromium: all 14 on the candidate's build: `test-ui-chapters` 23/23, `test-hud-keys` OK, `test-ui-feedback` 26/26, `test-ui-brand-glass` 28/28, `test-ui-browse` 39/39, `test-ui-beta` 20/20, `test-ui-nav-top` 54/54, `test-web` passed, `test-ui-overhaul` 17/17, `test-ui-review155` 20/20, `test-ui-review155-round2` 16/16, `test-web-durability` 35/35, `test-downloads-quality` 46/46 (with `RIWAQ_PLAYWRIGHT`), `test-smoke-ui` 8/8.
- **Not run (Windows needed):** `test-page-recovery-native.mjs` on Windows, `test-hud-order-native.mjs`, `test-mpv-hang-f8.mjs`, `test-long-minimized.mjs`, `test-minimize-restore.mjs`, `test-player-hud.mjs`, the native `RIWAQ_SMOKE`, `npm run package`, `test-packaged.mjs`, NSIS extraction, sleep and lock.
- Nothing merged, tagged, released or deployed; Cloudflare and D1 untouched; no issue closed.

## 2026-12-01 — Second independent review of 0.58.0 Beta (Windows, NO-GO)

Reviewed [PR #164](https://github.com/ABADIOSA/riwaq/pull/164) on `claude/inspiring-edison-cyfo7h` from `7d9dcbd9c7b93573091287ba9af9301fb1b62c5f` (tree `ccca896cb799560e6f6025b5d65f6f74525b549c`). The tested code and harnesses are `e69c6fa4960dbcb9d18fbfff25d07796bdd7ab9d` (tree `d49b57139da814f52a426918489303022b0c3e1e`). The next commit contains the review documentation. The evidence archive records the exact verified remote head and tree. See the [Arabic review](docs/Riwaq-v0.58.0-Codex-Second-Independent-Review-AR.md) and the [round-three remediation handoff](docs/Riwaq-v0.58.0-Claude-Remediation-Round3-AR.md).

- Windows x64 10.0.26300.10075, Node 24.19.0, npm 11.17.0, Electron 44.9.3, MPV 0.41.0. `npm ci`, the source and web builds, formatting, 1,481 unit tests (zero failures, six skips), and all 14 Chromium scripts passed. The Arabic chapter keyboard case passed 12/12 after the focus fix, which also preserves the assertion that navigation keys stay out of MPV. The chaptered Matroska fixture passed native input verification.
- Native minimize/restore passed 11/11. The 0.57.0 baseline passed 10/11 and left an inactive HUD visible after playback ended while minimized. Embedded and separate native HUD input passed on the isolated run. The source picker stayed populated through an eight-second minimize and closed on a native click. An independent foreground WinForms fixture overlapped by the separate-mode HUD could not receive pointer input at the overlapping point. Windows hit testing returned the HUD while WinForms held foreground.
- The native crash-and-quit scenario stayed in `before-quit` for 700 ms with no late dialog or reload. Crash budget, abort of the actual restart dialog, and abort of native warning dialogs on response and quit passed. The stale warning result could not clear a newer dialog in the injected-event test. A recovery-requested renderer termination left the page crashed after a real force-crash, including on a local file URL. A diagnostic reload after renderer exit worked. This independently blocks release.
- MPV's reported hang path is diagnostic. Real restarts preserved the media, selection, pause/play, saved position, delays, speed and volume. Native F8 recovered a frozen HUD renderer; a genuinely hung MPV and system sleep/lock remain unverified. The longest background run recorded 71 minimized observations over 17 min 30.687 s before the Electron test connection closed. A separate Win32-only monitor last observed the minimized state at 2 min, and the ten-minute paused run did not reach verified restoration. The one-hour and prolonged paused gates remain open.
- Fresh native `RIWAQ_SMOKE` passed 16/16 including DPAPI, resume, real queue EOF and playback, scoped profiles and PIN, Live TV, verified synthetic signed download and window modes. The optional live Cinemeta stage was excluded. The native portable run with `--wordmark` passed both compatibility restarts at 8 s while paused.
- Production audit returned four high entries for the same inherited `ip` advisory and zero critical. `cross-spawn@7.1.2` matched the registry integrity and passed the Windows batch check. Gateway detection could not run without `wmic`. The Windows TorrServer local swarm and NTFS sparse checks passed. The 1 GiB logical sparse fixture allocated 65,536 bytes.
- Both local Windows packages were built with `--publish never` and were unsigned. The extracted NSIS ASAR matched the build, with MPV, the WOFF2 and OFL, and no administrative app. Portable SHA-256 `04701888df9cdb5e9713fa14b7fbc3ee21f0c57e6cdc9e73201e10ab152ee4a2`; NSIS SHA-256 `3389b52c003fe5575ea9cf8894df7844641f8c705f9743b1c9b85723547431e6`. Installed upgrade remains unverified.
- Cinamix was restored independently from the verified attachments. The source archive matched all 77 tracked files and the provided benchmark report; its Windows Flutter build and GPU results remain unverified. The review documents the unequal CPU-composited workloads and the optimization attributable to precomputation.

## 2026-12-01 — 0.58.0 Beta, remediation round 2 after Codex's review (Claude): Linux and Chromium green, Windows gates not run (unreleased, NO-GO until Codex's native review)

- Branch `claude/inspiring-edison-cyfo7h`, from Codex's handoff head `ad22d5c323da9cfd148b1f5aa4c3e690dc092f2d` (tree `ea14954b7e701efbb64f32529a7d9a7b807ec8c3`, verified on GitHub before any change; Codex's `10baf20` and Claude's earlier `b458c9b` trees also matched). Candidate (last code change) `27fff072bb76b0e1a46aa9dd415db4cef4188de1` (tree `e2bd3e27ed85756afe76534b53737f8ddee9162c`); the commit above it adds this record and the Arabic reports only. Codex's work is unchanged: `git diff ad22d5c..HEAD` is empty for `src/`, the font and its OFL (SHA-256 `c3ee325a…f398` and `b6911372…0770`, as in Codex's evidence), `core/player-time.mjs`, both Vite configs, THIRD-PARTY.md, the privacy files, README.md, package.json and Codex's Windows scripts.
- Environment: Linux container, **Node 24.22.3**, npm 11.19.1 (it holds install scripts for approval, so Electron's binary was not downloaded; no Linux suite needs it), Playwright with its Chromium. No Windows, GPU, Electron, MPV or DPAPI.
- Baseline at `ad22d5c` here: `npm test` 1447 tests, 1446 pass, 1 skip, 0 fail.
- **P1, page recovery during shutdown** (`01653b7`, `040f4fb`): `PageRecovery` (core/window-life.mjs) wired by `electron/page-recovery.mjs`. Every timer and question is bound to its window and contents and to a generation (`page`, `hang`); `shutdown()` runs in `before-quit` (after the playback request is cancelled) and on the window's `close`. Questions wait until Riwaq is shown, restored and focused. `tests/page-recovery.test.mjs` (17) drives the real wiring with a fake clock, windows and an AbortSignal-honouring dialog. The same three scenarios on `b458c9b`'s handlers (transcribed into a scratch harness) reproduced all three defects: a reload during shutdown, a question during shutdown, an older answer clearing a newer question.
- **P1, MPV watchdog** (`60c0d0f`): Option B, diagnostic. `MpvHangProbe` reports once per episode after three samples in a row of the same viewing and MPV process, each within 5 s, broken by minimise, restore, sleep, wake, lock, unlock, a new viewing or process and quit; `VideoHost.childHung(pid)` judges only that process's windows. Nothing restarts or stops by itself; the recovery key restarts a reported hang. `core/restart-state.mjs`: every restart of a viewing keeps pause, speed, volume, mute, delays and tracks (pause set before `loadfile`). `tests/mpv-hang-restart.test.mjs` (11) runs the real `Player` over a fake MPV with process IDs. On the previous `Player`: a paused restart opened playing, speed was lost, and a hung window of another process gave restart, stop, stop.
- **P2, focus and the probe** (`bb2f878`): `hudFocusPlan` for every HUD placement (focus only from Riwaq's own focused window or its MPV; a settle pass raises the separate-layout HUD only while Riwaq or its MPV is in front). `RestoreProbe` records `restore-frame`, `restore-no-frame`, `restore-stalled`, `restore-merged` or `restore-cancelled`; the diagnostic says frame callback, not first frame. `tests/restore-focus.test.mjs` (5). Privacy categories unchanged.
- **P2, dependencies** (`ad2ede5`): `cross-spawn` 7.0.6 → 7.1.2 for GHSA-ghv9-86vm-4v8m (patched 7.1.0), resolved inside the declared ranges, one lockfile entry, no override. `ip` (GHSA-2p57-rm9w-gvfp, no patched release): only bittorrent-tracker's UDP tracker-server parser imports it, calling `toString`; `isPublic` is called nowhere and Riwaq runs the tracker client; not changed. `npm ci` reproducible; `npm audit --omit=dev` 4 high, all that one advisory (was 5 with 1 critical). Torrent, TorrServer and download suites: 107 pass, 1 Windows-only skip. `tests/dependency-advisories.test.mjs` (4).
- **P2, RIWAQ_SMOKE** (`f6db9e8`): rebuilt on a local fixture (`tests/smoke-fixture.mjs`) with shared interface stages (`tests/smoke-ui.mjs`); live Cinemeta is opt-in (`RIWAQ_SMOKE_LIVE=1`) and reported apart. `node scripts/test-smoke-ui.mjs` **8/8** in Chromium with every non-local host refused. **The native run was not done.**
- Release notes, What's new, CHANGELOG and docs/ISSUE-162-MINIMIZE-FREEZE.md now describe the round-2 behaviour (`27fff07`).
- Results:

  - `npm ci` passed, before and after the lockfile change.
  - `npm test` on the candidate: **1484 tests, 1483 pass, 1 skip (Windows file-sharing flags), 0 fail**. The matrix's first run, before `040f4fb`, failed two older static checks (player-tuning's raise text, review083's `before-quit` order); both were addressed in `040f4fb`.
  - `npm run check`, `npm run build`, `npm run build:web` passed.
  - Chromium:

    | Suite | Result |
    | --- | --- |
    | `test-ui-chapters` | 23/23 in the matrix and in three later runs; one run in five gave 22/23 on `ar: keys move in the list and never reach the player` (`scripts/test-ui-chapters.mjs:385–397`). Intermittent; the chapter code was not changed in this round |
    | `test-hud-keys` | OK |
    | `test-ui-feedback` | 26/26 |
    | `test-ui-brand-glass` | 28/28 |
    | `test-ui-browse` | 39/39 |
    | `test-ui-beta` | 20/20 |
    | `test-ui-nav-top` | 54/54 |
    | `test-web` | passed |
    | `test-ui-overhaul` | 17/17 |
    | `test-ui-review155` | 20/20 |
    | `test-ui-review155-round2` | 16/16 |
    | `test-web-durability` | 35/35 |
    | `test-downloads-quality` | 46/46 (needs `RIWAQ_PLAYWRIGHT` here: Playwright is not under `npm root -g`) |
    | `test-smoke-ui` (new) | 8/8 |

    The thirteen Chromium suites ran on `f6db9e8`'s build; the candidate's renderer differs only in What's new text (`core/whats-new.mjs`, `27fff07`). On the candidate's own build: `npm test`, `check`, `test-smoke-ui`, `test-hud-keys`, `test-ui-chapters`.
  - `npm audit --omit=dev`: exit 1, 4 high, all the `ip` advisory.

- **Not run (Windows needed):** `test-minimize-restore.mjs`, `test-player-hud.mjs`, the native `RIWAQ_SMOKE`, the shutdown-recovery and paused-restart scenarios, a controlled MPV hang, sleep, lock, an hour in the background, the separate HDR layout, `npm run package`, `test-packaged.mjs` and NSIS with cross-spawn 7.1.2. Exact commands and acceptance criteria: docs/Riwaq-v0.58.0-Codex-Second-Review-Handoff-AR.md.
- **Cinamix (#161):** built in the previous Claude session's container at `/home/user/cinamix` (head `25fa9c75925c64e58ad7fed90be0f720cb68633e`, tree `056b99e9391006869caa7c52a5bf0d7c0d564848`) and never pushed; a git bundle, a source archive and its report were delivered to the owner as chat attachments (SHA-256 in the Arabic report). That container is gone; nothing was rebuilt or re-measured here.
- Nothing merged, tagged, released or deployed; Cloudflare and D1 untouched; no issue closed.

## 2026-12-01 — Independent verification of 0.58.0 Beta

**Release decision: NO-GO.** The local candidate at `10baf20cc0c2114fdef0d1c74ef539ec747588cb` (tree `8fc6aa6f3ebefd71b10158a09d8173e06d132b9d`) was reviewed on the existing PR #164 branch. GitHub still showed draft head `b458c9bcf77e406ce48de8aaef7f5911b74a8bf4`. Its successful Linux source workflow covers the draft head. See the [Arabic review](docs/Riwaq-v0.58.0-Codex-Independent-Review-AR.md) and the [open remediation work](docs/Riwaq-v0.58.0-Claude-Remediation-Handoff-AR.md).

- Windows x64 10.0.26300.10075 with Node 24.19.0, npm 11.17.0, Electron 44.9.3 and MPV 0.41.0. The source build, web build, `npm ci` and formatting checks passed. `npm test` reported 1,441 passed and 6 skipped, with zero failures. Five skips concern Windows symlink permissions and one concerns a sparse-file assertion for a different filesystem.
- The candidate passed all 13 requested Chromium scripts. Chapters 23/23, feedback 26/26, brand/glass 28/28, browse 39/39, beta 20/20, nav top 54/54, overhaul 17/17, review155 20/20, round2 16/16, web durability 35/35 and downloads quality 46/46. HUD keyboard and the full web smoke also passed.
- `test-minimize-restore.mjs` passed 11/11 twice on the candidate. The comparable v0.57.0 run passed 10/11 and still reported a visible inactive HUD after stopping playback while minimized. Twenty paired restore cycles gave median/p95/max 22/30/110 ms on v0.57.0 and 23/30/32 ms on the candidate. The final candidate repeat measured 17/22/23 ms. The run checked real Win32 input, including the first Play click without raising the HUD. The shutdown and MPV watchdog paths remain open, along with sleep, lock and a one-hour recovery scenario.
- A separate Windows Forms process accepted native keyboard input while Riwaq was minimized. After 120 seconds Riwaq restored in 21 ms, and a Win32 click reached Discover. An earlier three-minute attempt lost its Electron automation connection during other checks. That attempt did not establish why the connection closed.
- A real source picker with a local synthetic stream source stayed open and populated after an eight-second minimize and restore. A Win32 click closed it and returned to the title page.
- `test-player-hud.mjs` passed for embedded and separate MPV with Win32 input. A focused run on a chaptered Matroska fixture passed hover, native mouse seek, Arrow Up plus Enter and focus recovery. The test video is SDR. An earlier remuxed fixture run stalled at the speed picker before the focused checks were separated.
- The legacy `RIWAQ_SMOKE` failed on fresh settings while waiting for a hero. On separately seeded settings it loaded 404 live catalog cards and passed RTL and artwork checks, then stopped at the stale details-dialog selector. `test-packaged.mjs --source --offline --wordmark` passed the isolated source checks, including DPAPI and embedded MPV.
- `npm run package` built both targets locally with `--publish never`. The portable `test-packaged.mjs` run passed. Chromium reported the local face for both languages while HTTP(S) was blocked during the font check. The NSIS `app.asar` was extracted without installing and matched the built archive byte for byte. Its WOFF2 and OFL hashes match the source. Both packages lack Authenticode signing. No installed NSIS upgrade was run.
- Five paired glass runs at 1440 × 900 with Chromium 141.0.7390.37, software compositing and a 100×60 catalog fixture found 16.7 ms median and p95 frame times for both builds. Menu cold medians were 102/99 ms. Dialog medians were 134/151 ms with overlapping ranges. Heap medians were 23.06/23.07 MiB. Whole-process Chromium memory and hardware GPU output were outside this benchmark.
- `npm audit --omit=dev` reported five entries from two advisories in the unchanged dependency graph. The Arabic review traces the packages and discusses the application paths. The public search did not locate the specified Cinamix commit or report.

## 2026-12-01 — 0.58.0 Beta candidate (Claude; #162, #163, #158; #159 to Codex; #161 outside the repository): Linux and Chromium green, Windows gates not run (unreleased)

- Branch `claude/inspiring-edison-cyfo7h` from main `ad9e9a866ff0aae4025ada36c88132af20656dd8` (v0.57.0, tree `0c3d5a7abc5c3093c994e2738d5b744d766b2c2c`).
- Environment: Linux container, **Node 22.23.5** (the repository asks for 24; it is not available here), npm 10.9.9, Playwright with Chromium 158.0.8127.36. No Windows, no GPU, no Electron run.
- Baseline before any change:
  - `npm test` 1430 pass, 1 skip, 0 fail;
  - `npm run check`, `npm run build` and `npm run build:web` passed.
- Candidate:
  - **`npm test` 1444 pass, 1 skip, 0 fail** (1445);
  - `npm run check`, `npm run build` and `npm run build:web` passed;
  - Chromium suites, all on the final build:

    | Suite | Result |
    | --- | --- |
    | `test-ui-chapters` (new, #163 and #158 bar chips) | **23/23** |
    | `test-hud-keys` | OK |
    | `test-ui-feedback` | **26/26** |
    | `test-ui-brand-glass` (one new check) | **27/27** |
    | `test-ui-browse` | **39/39** |
    | `test-ui-beta` | **20/20** |
    | `test-ui-nav-top` | **54/54** |
    | `test-web` | passed |
    | `test-ui-overhaul` | **17/17** |
    | `test-ui-review155` | **20/20** |
    | `test-ui-review155-round2` | **16/16** |
    | `test-web-durability` | **35/35** |
    | `test-downloads-quality` | **46/46** |

    No page errors.
- **#162 (minimise freeze).** Not reproduced: no Windows. The cause was found by analysis (docs/ISSUE-162-MINIMIZE-FREEZE.md): the HUD is an owned window that Windows shows again on restore, and 0.57 hid it only when `isVisible()`.
  - `tests/window-life.test.mjs` (11 tests) reproduces the failure on 0.57's placement rule over a model of owned windows, and shows 0.58 leaves nothing over the window. That holds with Windows re-showing owned windows before or after the `restore` event, and for an ended viewing or a HUD that lost its heartbeat.
  - **Not run:**
    - `scripts/test-minimize-restore.mjs`, the new Windows-native cases (browsing, a dialog, paused, playing, ended while minimised, full screen, maximised, after a profile switch, during a download, 20 cycles with timings and memory);
    - `scripts/test-player-hud.mjs`;
    - sleep, lock and an hour minimised.
  - **Not measured:** restore latency, main event-loop lag and memory against 0.57.
- **#163 (chapters).** Chromium against the built `#hud` page over a stub bridge: `test-ui-chapters` 23/23 in Arabic and English, and `test-ui-feedback`'s bar check moved to the list. Against 0.57.0's build the first check fails, showing the strip: `docs/release-0.58/before-chapters-strip-en.png`. **Not run:** real MPV chapters in the native HUD on Windows.
- **#158 (glass).**
  - `measure-ui-glass` 0.57.0 → 0.58, 5 runs alternating, 100 × 60 Home, headless Chromium with software compositing:

    | Metric (median) | 0.57.0 | 0.58 |
    | --- | --- | --- |
    | Scroll mean | 16.69 ms | 16.69 ms |
    | Scroll p95 | 16.7 ms | 16.8 ms |
    | Dropped frames | 2 | 2 |
    | Menu, first paint | 136 ms | 144 ms |
    | Dialog, first paint | 205 ms | 179 ms |
    | Heap | 23.24 MB | 23.25 MB |

    All within each other's ranges (docs/GLASS-MATERIAL-0.58.md).
  - Before and after screenshots: `docs/release-0.58/`.
  - Not a Windows GPU.
- **Not run:** `npm run package`, `test-packaged.mjs`, the native smoke (`RIWAQ_SMOKE`), the upgrade path from v0.57.0, `test-accounts-mixed` (no account change was made).
- **#161:** Cinamix was built and measured in a separate repository, not in this branch. Its findings are summarised in docs/ISSUE-158-GLASS-FLUTTER.md's addendum.

## 2026-11-22 (final readiness) — 0.57.0 Beta after Codex's independent review: Linux regression green, two Windows gates still open (unreleased)

- Same branch `claude/bold-babbage-usgy33`, fast-forward from Codex's reviewed head `c22e4a2` (GitHub's PR head matched; PR #160 draft, mergeable, eight commits, 46 files; its CI `check` passed). Codex's `25d5a28` (subtitle labels), `780f0c1` (brand contrast), `f7de1c9` (glass contrast, Solid in the HUD, dialog backdrop) and `c22e4a2` (README links) are kept unchanged. This record is the only change; no code changed. Version stays 0.57.0. Nothing merged, tagged, released or deployed; Cloudflare and D1 untouched.
- Codex's review of `c22e4a2` (its own report, outside the repository; not re-run here) was on Windows 11 x64 with Node 24.19.0 and Electron 44.9.3. It reported:
  - `npm test` 1,425 pass of 1,431, with 6 Windows skips;
  - `npm run package` (NSIS and portable) and `test-packaged.mjs --offline --stall-layout` 11/11;
  - MPV, the HUD and F8 recovery natively, and an SRT saved byte for byte through the native Save dialog;
  - the portable data upgrade from the published v0.56.0 executable (PIN, profiles, settings, collections, a download and its bytes);
  - `test-accounts-mixed` 175/175 against v0.55.0, and the scroll measurement on an RTX 5070 with no consistent regression.

  Its verdict: CONDITIONAL GO, with two gates left.

- Run on Linux by Claude on `c22e4a2`, **Node 24.22.3**, npm 11.19.1, Playwright 1.63.0 with Chromium 157.0.8103.78:
  - `npm ci` 0; **`npm test` 1430 pass, 1 Windows-only skip, 0 fail** (1431, CI's Linux count); `npm run check` 0; `npm run build` 0; `npm run build:web` 0.
  - Chromium: `test-ui-brand-glass` **26/26**, `test-downloads-quality` **46/46**, `test-ui-feedback` **26/26**, `test-ui-nav-top` **54/54**, `test-ui-beta` **20/20**, `test-web` passed, `test-web-durability` **35/35**, `test-hud-keys` OK.
  - `npm audit` lists the same 10 nodes (6 moderate, 4 high) as v0.56.0's lockfile. `ip` (GHSA-2p57-rm9w-gvfp) is called only in `bittorrent-tracker`'s tracker-server UDP parser, which Riwaq never runs. `minimatch` (GHSA-g3hv-75wg-m249) is in electron-builder's build chain. Neither was found reachable in the shipped app; both stay a separate dependency follow-up.
- Static checks for the upgrade gate (not a substitute for it):
  - The published v0.56.0 `SHA256SUMS.txt` matches GitHub's asset digests: the installer is `b58d15b7…6abb5c` (158,959,646 bytes) and the portable executable is `8af22b4d…a419d8`.
  - `build` in `package.json` is identical between `ecb397b` and `c22e4a2`: `appId` is `app.riwaq.desktop`, `productName` is `Riwaq`, `perMachine` is false, and there is no custom `guid`. electron-builder is 26.18.1 in both lockfiles.
  - Both installers therefore derive the NSIS GUID `fc1261ec-40e1-56ea-b738-fbb49466d632` (uninstall key `…\Uninstall\fc1261ec-40e1-56ea-b738-fbb49466d632`) and install under `%LOCALAPPDATA%\Programs\Riwaq`. Data stays in `%APPDATA%\Riwaq`.
  - `scripts/test-upgrade.mjs` uses its own app ID and product name, so it does not cover this identity.
- Platform for the accessibility gate:
  - Electron 44.9.3 exposes `nativeTheme.prefersReducedTransparency` and, on Windows, `inForcedColorsMode`.
  - Chromium reads Windows' "Transparency effects" from the `EnableTransparency` value under `HKCU\…\Themes\Personalize`.
  - The glass CSS follows `prefers-reduced-transparency` and `forced-colors` without native code. Whether the value reaches Riwaq's renderer on Windows is part of the open gate.
- Codex's P3 (the brand's axis and the wheel's lens) was measured with `wheelLayout`. The lens sits on slot `floor((n−1)/2)`, so an even number of visible destinations puts it off the arc's middle:
  - 4 destinations: 2.3 px compact, 3.4 px open;
  - 6 destinations: 0.9 and 1.3 px;
  - 8 destinations: 0.4 and 0.7 px;
  - the default 9, and every odd count, 0 px.

  At least 3 destinations always show. Deferred: a fix would carry the lens's position from the wheel to the masthead.

- **Not run** (no Windows machine or VM was attached to this session):
  - the upgrade of an installed v0.56.0 NSIS copy to the 0.57.0 installer under the production identity, for the current user and for all users;
  - Narrator in Arabic and English;
  - Windows' real Transparency effects switch and contrast themes.

  These two gates stay open for the release.

## 2026-11-22 — 0.57.0 Beta prepared: #157 Download subtitle, #158 glass in three levels, #159 Riwaq's adaptive brand (unreleased)

- Branch `claude/bold-babbage-usgy33` from `ecb397b` (the v0.56.0 merge of PR #155; v0.56.0 is the newest release and tag, so 0.57.0 is next). Commits: #157, #159, #158 and the release preparation. Design and measurements: [docs/GLASS-MATERIAL-0.57.md](docs/GLASS-MATERIAL-0.57.md); Flutter: [docs/ISSUE-158-GLASS-FLUTTER.md](docs/ISSUE-158-GLASS-FLUTTER.md). Nothing merged, tagged, released or deployed; Cloudflare untouched.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright 1.63.0 with Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1426 pass, 1 Windows-only skip, 0 fail** (1427; new: `brand` 6, two `subtitle-download` cases; `look`, `settings-wiring` and `player-menu-links` moved to the new contracts); `npm run check` 0; `npm run build` 0; `npm run build:web` 0.
- New in Chromium: `scripts/test-ui-brand-glass.mjs` **26/26**:
  - #159: the brand in the wheel and the rail, open and collapsed, Arabic and English, its mark on the icons' axis within 2 px. At 390, 768, 1024, 1440 and 1920 px it never overlaps the search, the drawer trigger or the utilities, and there is no horizontal scroll. The collapse buttons change it at once and it survives a reload.
  - #159: 0.56.0 logo settings (`image` with a link, `name`, `mark` with a link) draw the mark only, are kept as saved, and **no request for the logo link is made**. Enter and Space on the brand open Home at its top, with a visible focus ring. The narrow drawer has its brand head, every button inside, and focus still on the navigation. The Logo page shows the preview of both states and the colour only, and Riwaq gold reaches the masthead.
  - #158: the controls have no blur; the menu blurs 20 px and the dialog 24 px, both with grain; the depth order is controls < menu < dialog. Rest, hover, pressed, focus and chosen are five different computed looks (CDP `forcePseudoState`). Solid, emulated `prefers-reduced-transparency: reduce` and forced colours give no blur, grain or reflection. No backdrop-filter on any card, row, settings card or page surface, and no transition of layout or blur.
  - #158 text contrast from pixels: dark secondary 13.29, menu 11.70, dialog heading 11.12, text 11.60; light 17.81, 15.00, 16.76, 16.62.
- Neighbours, all on the final build:
  - `test-ui-feedback` **26/26**, its glass contrast identical to 0.56.0's (dark: primary 10.07, secondary 17.47, choice 5.56, chosen 10.11, wheel label 14.71; light: 4.96, 6.74, 5.99, 4.96, 14.69; the reflections end above the text line). Its HUD bar check includes #151's chips with the new light.
  - `test-downloads-quality` **44/44** in Arabic and English, "Download subtitle" under "Download video" (run with `RIWAQ_PLAYWRIGHT=/opt/node22/lib/node_modules/playwright`: Node 24's global folder has no Playwright here).
  - `test-ui-nav-top` **54/54**, `test-ui-beta` **20/20**, `test-web` passed, `test-ui-overhaul` **17/17**, `test-ui-browse` **39/39**, `test-hud-keys` OK, `test-ui-review155` **20/20**, `test-ui-review155-round2` **16/16**. No page errors.
- Performance, `scripts/measure-ui-glass.mjs`, v0.56.0's `dist-web` against this branch's, builds alternating. The workload was Home with 100 catalogs × 60 titles, one row per catalog (101 rows, 2,444 cards drawn), scrolled top to bottom at 1,600 px/s; headless Chromium with software compositing, where frames are paced at 16.7 ms.

  | Metric (median, range) | 5 runs, before → after | 7 runs, before → after |
  | --- | --- | --- |
  | Scroll mean | 16.67 → 16.68 ms | 16.69 → 16.68 ms |
  | Scroll p95 | 16.7 → 16.7 ms | 16.8 → 16.8 ms |
  | Dropped frames of about 1,575 | 0 (0–4) → 1 (0–5) | 2 (0–2) → 1 (0–3) |
  | Menu, first paint | 102 (88–160) → 123 (101–178) ms | 112 (103–121) → 110 (89–121) ms |
  | Menu again (warm) | not measured | 107 (83–119) → 95 (86–119) ms |
  | Dialog, first paint | 150 (126–203) → 148 (126–179) ms | 152 (117–158) → 156 (113–174) ms |
  | Heap after GC | 23.20 → 23.07 MB | 23.23 → 23.23 MB |

  No consistent difference beyond run-to-run noise: the 5-run menu median rose and the 7-run one fell, with overlapping ranges. The menu now really has its blur and grain, which 0.56.0's dead selector never gave it.
- Screenshots of both builds (a scratch script outside the repository) cover:
  - 1440 px in Arabic and English, dark and light, the wheel and the rail open and collapsed;
  - 390, 768 and 1024 px, and the narrow drawers in both languages and both navigations;
  - the dialog, the menu and Settings at 2× scale.

  They were compared by eye: no clipping, overflow or misalignment, and no page errors. The issue's own screenshots (#158, #159) could not be opened here: GitHub's attachment host is outside the session's network policy.
- **Not run:**
  - Windows: Electron's real window, its native controls and the HUD window over MPV, DPAPI, packaging (`electron-builder --win nsis portable --x64 --publish never`), installers and the upgrade from v0.56.0.
  - A real GPU (the glass's cost was measured with software compositing only).
  - A screen reader, Firefox, `test-web-durability`, and the accounts scripts (no storage, account, sync, playback, update or Worker code changed).
  - The native Save dialog with a real subtitle (#157 changed labels and English only).

## 2026-11-21 (tenth pass) — PR #155 after Codex's release acceptance: W4 with every carrier lost and a new device joining first (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, fast-forward from `306be5f` (GitHub's PR head matched; PR draft; Codex's `3a66930` and `306be5f` kept unchanged): `8be4754` (W4) and this record. Cause, fix and limit: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Tenth pass"; [docs/ACCOUNTS.md](docs/ACCOUNTS.md) "Clears and released apps". Version stays 0.56.0. Nothing merged, tagged, released or deployed; Cloudflare production and remote D1 neither read nor touched; no Worker change, no migration.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1418 pass, 1 Windows-only skip, 0 fail** (1419; new: `release-0560-w4-lifts` 8; `release-0560-w4-capacity` and `sync-clears` moved to written lifts); `npm run check` 0; `git diff --check` clean; `npm run build` 0; `npm run build:web` 0.
- W4 against the real released code (v0.55.0's own `core/` as the released client, the Worker released with v0.55.0 on 0001–0002 over Node's SQLite): `scripts/test-accounts-mixed.mjs` **170/170** by default and with `RIWAQ_MIXED_FAVORITES` = 0, 1, 4999 and 5000 (scenarios 1–6 are the earlier 94 checks, unchanged; scenario 7 adds 76 in four runs: Codex's sequence, the same with a 409 and a lost reply in the remover's answer, and Codex's two controls), with one stated limit per all-carriers run (a device joining while no copy of the record is left shows the source until the remover syncs; the run checks that copy holds no record or lift). The same script with `RIWAQ_CANDIDATE=306be5f` at 0 and 5000: **155/170** (the 94 earlier checks pass; scenario 7 fails 15: the source held by A and C at revision 7 with A.base 7, kept by both 0.55.0 devices, and the re-add carrying no lift record). Codex's revisions reproduced exactly (2, 4, 5, 6, 7, 7). After the fix: revision 8 is A's answer (no source, the cleared list, the record), C 0 at once, B and D 0 after their next syncs, 0 extra PUTs over three idle rounds after restarts.
- Accounts: `scripts/test-accounts-released.mjs` **3/3** (v0.40.0, v0.54.0, v0.55.0); `scripts/test-accounts-workerd.mjs` with Wrangler 4.141.0 installed outside the repository, local D1, **16/16**. Chromium: `test-web-durability` **35/35**; `test-web` passed.
- **Not run:** Windows (the change is pure merge logic in `core/`, shared by the desktop and web editions; no Electron, MPV, dialog, packaging or DPAPI code changed), a real account on Cloudflare, real provider keys or Stremio sessions (synthetic only).

## 2026-11-21 (ninth pass) — PR #155 after Codex's final acceptance: W4 at 5000 Live TV favourites, issue #157 network and viewing authorization, issue #158 glass (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, fast-forward from `c657bfa` (GitHub's PR head matched; PR draft): `f40b040` (W4), `8cfe8e7` (#157), `3ff31dd` (#158) and this record. Causes, fixes and limits: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Ninth pass"; [docs/ACCOUNTS.md](docs/ACCOUNTS.md) "Clears and released apps"; [docs/ISSUE-158-GLASS-FLUTTER.md](docs/ISSUE-158-GLASS-FLUTTER.md). Version stays 0.56.0. Nothing merged, tagged, released or deployed; Cloudflare production and remote D1 neither read nor touched; no migration; no server change.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright 1.63.0 with Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1409 pass, 1 Windows-only skip, 0 fail** (1410; new: `release-0560-w4-capacity` 13, `release-0560-subtitle-security` 25; `sync-clears` and `subtitle-download` moved to the new contracts, main's menu harness given the save's new dependencies); `npm run check` 0; `npm run build` 0; `npm run build:web` 0.
- W4 against the real released code (v0.55.0's own `core/` as the released client, the Worker released with v0.55.0 on 0001–0002 over Node's SQLite): `scripts/test-accounts-mixed.mjs` **94/94** by default and with `RIWAQ_MIXED_FAVORITES` = 0, 1, 4999 and 5000 (scenarios 1–5 are Codex's 50 checks; the new scenario 6 adds 22 at 4999 and 22 at 5000). The same script on `c657bfa` (`RIWAQ_CANDIDATE=c657bfa`): scenarios 1–5 **50/50 at 4999 and 46/50 at 5000** (Codex's four failures, reproduced before any change), scenario 6 **20/44**; totals 70/94 and 66/94. `scripts/test-accounts-released.mjs` **3/3**; `scripts/test-accounts-workerd.mjs` with Wrangler 4.141.0 installed outside the repository, local D1, **16/16**.
- #157: `tests/release-0560-subtitle-security.test.mjs` 25/25 (fake resolver and request for public names, a loopback fixture as the configured local addon; no real private service touched); `scripts/test-downloads-quality.mjs` **44/44** in Arabic and English (run with `RIWAQ_PLAYWRIGHT` pointing at the preinstalled Playwright).
- #158 in Chromium: `scripts/test-ui-feedback.mjs` **26/26**; its pixel-measured glass contrast is identical on the build before and after the change (dark: primary 10.07, secondary 17.47, choice 5.56, chosen 10.11, wheel label 14.71; light: 4.96, 6.74, 5.99, 4.96, 14.69). A scratch script (outside the repository) took 24 screenshots of both builds at 390, 768 and 1440 px, Arabic and English, dark and light, with a dialog: no horizontal overflow, no page error, at most 1% of a page's pixels changed (about 10% inside an open dark dialog), the largest change 15/255; computed styles show the reflection and inner shade under Glass, none of the sheen under reduced transparency, none of either under Solid, and page animation at 0 s under reduced motion.
- Neighbours: `test-ui-beta` **20/20**; `test-web` passed; `test-hud-keys` OK; `test-ui-browse` **39/39**; `test-ui-nav-top` **54/54**; `test-ui-review155` **20/20**; `test-ui-review155-round2` **16/16**; `test-web-durability` **35/35**.
- **Not run:** Windows, the native Save dialog and a saved SRT on NTFS after this change, Electron and MPV with real subtitle tracks, a real local or public subtitle addon, DNS rebinding against a real resolver, packaging and installers, the upgrade from the published v0.55.0 installer with the original app ID, a v0.55.0 *desktop app* (the released client ran as its `core/` in Node), real accounts, the Worker on Cloudflare's edge, Windows' reduced-transparency setting (emulated in Chromium), the issue #158 screenshot (its host is outside this environment's network policy).

## 2026-11-20 (eighth pass) — PR #155 after Codex's seventh review: release blocker W4 with released apps in the loop, issue #157 (Download subtitles), 0.56.0 prepared (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, fast-forward from Codex's pinned head `dc07e73` (GitHub's PR head matched; its `c5db511` and `dc07e73` kept unchanged): `c42d856` (W4), `1258c26` and `4ea18cf` (#157), and the release-preparation commit (0.56.0 version, in-app highlights, README, release notes, changelog, privacy policy 1.2, this record). Causes, fixes and limits: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Eighth pass"; the mixed-version contract: [docs/ACCOUNTS.md](docs/ACCOUNTS.md) "Clears and released apps". Nothing merged, tagged, released or deployed; Cloudflare production and remote D1 neither read nor touched; no migration.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1371 pass, 1 Windows-only skip, 0 fail** (1372; new: `sync-clears` 11, `subtitle-download` 9, one main-menu harness case); `npm run check` 0; `git diff --check dc07e73..` clean; `npm run build` 0; `npm run build:web` 0.
- W4 against the real released code: **`scripts/test-accounts-mixed.mjs` 50/50** (v0.55.0's own `core/` as the released client, the Worker released with v0.55.0 on 0001–0002 over Node's SQLite; five scenarios with cloud revisions, PUTs, device bases and counts); the same script with `RIWAQ_CANDIDATE=dc07e73` **24/50** (cloud source count 0 → 1 after the v0.55.0 sync, the candidate and new devices holding it again, an updated device signed in again after a Stremio sign-out, 12/6/5 extra PUTs in idle rounds). `scripts/test-accounts-released.mjs` **3/3**; `scripts/test-accounts-workerd.mjs` with Wrangler 4.141.0 outside the repository, local D1, **16/16**; the round-7 W4 suite 9/9 unchanged.
- #157 in Chromium: `scripts/test-downloads-quality.mjs` **44/44** in Arabic and English (the item right under "Download video" at its width, the subtitle's name, mouse and keyboard saves with the viewing identity, the choice list, a long name and the unavailable note never widening the menu, Back, the disabled state and its reason); with `QUALITY_BASELINE=1 DOWNLOADS_QUALITY_REF=dc07e73` the 14 new checks fail and the 28 others pass. `test-ui-feedback` **26/26** (its #150 HUD width check caught the first version's note at 210 px; fixed in `4ea18cf`).
- Codex's list and neighbours: `test-web-durability` **35/35**; `test-ui-nav-top` **54/54**; `test-ui-review155` **20/20**; `test-web` passed (accounts, sync between two devices, deferral during a video, usage opt-in/out); `test-hud-keys` OK.
- **Not run:** Windows, the native Save dialog and a saved file on NTFS, DPAPI, Electron and MPV with real subtitle tracks, packaging (`electron-builder --win nsis portable --x64 --publish never`), installers, the upgrade from the published v0.55.0 installer with the original app ID, a real addon's subtitles, real Stremio/Trakt/Simkl accounts, the Worker on Cloudflare's edge, a remote D1, production; a v0.55.0 *desktop app* (the released client ran as its `core/` in Node, which holds all of its sync code).

## 2026-11-19 (seventh pass) — PR #155 after Codex's sixth review: overlapping clean-ups (W1), committed consent (W2), Stremio import claim (W3), secrets-sync clears (W4), refresh during disconnect (W5), issue #156 (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, fast-forward on top of Codex's head `5238e75` (its W6–W9 commits kept as they are; no force push): `e77e310` (W1), `0331edb` (W3), `c9423e8` (W5), `f89cb3d` (W4), `f9e98fc` (W2), `6b333f3` (#156) and the documentation commit. Causes, fixes, tests and limits: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Seventh pass". Nothing merged, tagged, versioned (0.55.0), released or deployed; Cloudflare production neither read nor touched.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78, Electron 44.9.3 for Linux (release zip, SHA-256 matching Electron's SHASUMS256.txt) under Xvfb: `npm ci` 0 (11.2 s); **`npm test` 1350 pass, 1 Windows-only skip, 0 fail** (1351; new: `review-pr155-round7-offline` 7, `-stremio` 8, `-integrations` 7, `-sync-clears` 9, `-consent` 8) (31.5 s); `npm run check` 0; `git diff --check 5238e75..HEAD` clean; `npm run build` 0; `npm run build:web` 0.
- Chromium: `test-web-durability` **35/35**; `test-ui-review155` **20/20**; `test-ui-review155-round2` **16/16**; `test-ui-beta` **20/20**; `test-ui-feedback` **26/26**; `test-ui-overhaul` **17/17**; `test-ui-browse` **39/39**; `test-hud-keys` OK; `test-web` passed; new `test-ui-nav-top` (#156) **54/54**, no page errors. Warnings: Vite's chunk-size notice (as before).
- Accounts: `scripts/test-accounts-released.mjs` **3/3** (v0.40.0, v0.54.0, v0.55.0); `scripts/test-accounts-workerd.mjs`, Wrangler 4.141.0 outside the repository (its proxy notice only), local D1 **16/16**; the account, backup, merge, Live TV and review suites with W4's **348/348**.
- Real Electron main (Linux; stand-ins outside the repository, loaded by a wrapper folder through `RIWAQ_ELECTRON_APP`: a resolve hook swapping only `electron/video-host.mjs` for a no-op, and Chromium's basic store with plain-text mode for the OS keyring): `scripts/test-profile-remove-native.mjs` `ok: true` (refused removal keeps record and bytes across a language save and a restart, the written removal deletes only B's file, a crash after the write is finished at the next start; its held-file step Windows-only, skipped). A Linux port of Codex's `native-overlap.mjs` (real IPC, real downloads from a loopback addon, the encrypted `profile.bin`; `chattr +i` holding B's two files): on `5238e75` C's removal reported **`pending: 2`, B's leftovers**; here **0**, with B's 2 reported to B; on both, B's entries survive a restart while held and the start sweep deletes them once released, A's bytes unchanged. The overlap timing itself could not be reproduced natively here: Node's `rm` turns an immutable file's EPERM into ENOTDIR, which `removeFile` does not retry, so the Windows retry window does not exist on Linux; the timing is covered by `review-pr155-round7-offline` over real files (7/7, 0/7 on `5238e75`).
- Before/after (on `5238e75` / here). Codex's scripts, paths pointed at a tree, assertions untouched: `overlapping-cleanup.mjs` reproduces (`secondMediaRemained: true, secondPendingAdvertised: 0, retryScheduled: false`) / fails at its defect assertion (`secondMediaRemained: false, secondMediaTracked: false`); `stremio-activation-order.mjs` title and 14 s position written / neither, `libraryWarning: true`; `check-sync-clears.mjs` with "no resurrection" expected: last source and Stremio sign-out 1/1/1 / 0/0/0, one-of-two 1/1/1 on both; `check-integration-effects.mjs` W5 block `failedDisconnectRestoredSpentToken: true, spentTokenPersistedAgain: true` / renewed token restored and on disk before any other save, 0 revocations, its five controls passing on both. New probes outside the repository: W2 usage pulse while the opt-in is written and then refused 1 / 0; Trakt history 1 / 0, Trakt scrobble 2 / 0, Simkl 1 / 0, AniList 2 / 0; W4 configured addon and Discord app ID 1/1/1 / 0/0/0. The new unit files on `5238e75`: offline 0/7, stremio 1/8, integrations 2/7, sync-clears 3/9, consent 2/8 (the passes are the stated controls). `test-ui-nav-top` on `5238e75`'s build **14/54** (exactly the 12 Back checks and 2 named-button checks pass), here **54/54**.
- **Not run:** Windows, DPAPI, NTFS and a Windows lock, MPV and the native HUD, packaging (`electron-builder --win nsis portable --x64 --publish never`), installers and upgrade; Firefox; a screen reader; real Stremio, Simkl, Trakt or AniList accounts; the Worker on Cloudflare's edge, a remote D1, production.

## 2026-11-19 (sixth pass) — PR #155 after Codex's fifth review: downloads deleted after the removal is written (V1), reversible actions as commits (V2) (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, on top of Codex's head `47a32cf` (its V3 accessibility fix kept as it is; no force push): `f60f6b9` (V1), `dc042ac` (V2) and the documentation commit. V1, V2, the classification of every plain save and the limits: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Sixth pass". Nothing merged, tagged, versioned (0.55.0) or published; Cloudflare production neither read nor touched.
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78, Electron 44.9.3 for Linux under Xvfb: `npm ci` 0 (6.8 s); **`npm test` 1310 pass, 1 Windows-only skip, 0 fail** (1311; new: `review-pr155-round6-offline` 10, `review-pr155-round6-durability` 38) (27.8 s); `npm run check` 0; `git diff --check 47a32cf..HEAD` clean; `npm run build` 0; `npm run build:web` 0.
- Chromium: `test-web-durability` **35/35** (adds case 12, V2: Codex's three refusals in the real sealed IndexedDB, both backups, a later language save, reload, retry); `test-ui-review155` **19/19**; `test-ui-review155-round2` **16/16**; `test-ui-beta` **20/20**; `test-ui-feedback` **26/26**; `test-ui-overhaul` **17/17**; `test-ui-browse` **39/39**; `test-hud-keys` OK; `test-web` passed.
- Accounts: `scripts/test-accounts-released.mjs` **3/3** (v0.40.0, v0.54.0, v0.55.0); `scripts/test-accounts-workerd.mjs`, Wrangler 4.141.0, local D1 **16/16**. Focused: the round 4–5 durability, sessions and collection suites with backup and account **105/105**; offline, Live TV, profiles and scrobbling **86/86**.
- Real Electron main (Linux; stand-ins outside the repository for the Win32 video host and the OS keyring, loaded by a wrapper folder): `scripts/test-profile-remove-native.mjs` on `47a32cf` fails where Codex said (after the refused removal, `profile.bin` unchanged, B listed, its media ENOENT); here it passes: refused removal keeps record and bytes across a language save and a restart, the written removal deletes only B's file, a crash after the write is finished by the next start without touching a live record's file. Its held-file step is Windows-only and reported as skipped.
- Before/after: `tests/review-pr155-round6-durability.test.mjs` fails 35/38 on `47a32cf` (the three left do not depend on the change). Codex's harnesses (paths pointed at a given tree, assertions untouched, run against disposable stores): `check-plain-sync.mjs` on `47a32cf` revision 1→2 and `secondReceived: true`, here 1→1, no PUT, `secondReceived: false`; `check-profile-durable.mjs` on `47a32cf` all three Phase D violations, here none, its three Q6 cases passing on both; `sync-commit-order.mjs` output identical to Codex's own fixed-head log; `sync-liveness.mjs` and `session-generation.mjs` **6/6**. A Node replay of main's old removal order on `47a32cf`: `mediaExistsAfterRefusal: false`, `recordAfterLaterSaveAndRestart: 0`.
- **Not run:** Windows, DPAPI, NTFS, a file held by another program, MPV and the native HUD, packaging (`electron-builder --win … --publish never`), installers and upgrade; Firefox; the Worker on Cloudflare's edge, a remote D1, production.

## 2026-11-18 (fifth pass) — PR #155 after Codex's fourth review: profile commits, sync on committed state, account boundaries (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, new commits on top of Codex's head `215c3de` (its six commits Q1–Q5, Q11 kept; no force push). Q6–Q10: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Fifth pass"; Q9 and production: [docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md](docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md) "Fifth pass". Nothing merged, tagged, versioned or published; production Cloudflare only read (`rows_written: 0`).
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1262 pass, 1 Windows-only skip, 0 fail** (1263; new: `review-pr155-round5-durability` 21, `-sessions` 6, `-collections` 6, `accounts-round5-boundaries` 22); `npm run check` 0; `git diff --check 215c3de..HEAD` clean; `npm run build` 0; `npm run build:web` 0. The same suites also passed under Node 22.23.5 during the work.
- Chromium: `test-web-durability` **31/31** (adds Q6 cases 10–11: refused removal of an inactive profile with a collection and a picture, through reload, an unrelated save and the sweep; the active PIN profile; refused switch, create and rename); `test-ui-review155` **19/19** (adds Q8 in Arabic and English); `test-ui-review155-round2` **16/16**; `test-ui-beta` **20/20**; `test-ui-feedback` **26/26**; `test-ui-overhaul` **17/17**; `test-ui-browse` **39/39**; `test-hud-keys` OK; `test-web` passed.
- Before/after on `215c3de` (a worktree): the new Node files fail there 17/21 (durability), 5/6 (sessions), 4/6 (collections), 16/22 (account boundaries); the rest are guards that already held. Codex's harnesses: `sync-pending-write.mjs` reproduced Q7 on `215c3de` exactly; here (with the refusal released while sync waits) `uploadedBeforeStorageResolved: false`, `uploadedAfterRefusal: 0`, `secondDeviceReceivedRefusedEdit: false`, and unmodified it now stops after 15 s ("still being saved") instead of sending; `check-durability.mjs` with `REVIEW_EXPECT_FIXED=1`: 8 scenarios, no error, the profile case `existsInMemory: true`, `existsAfterUnrelatedSave: true`; `check-state-contract.mjs` with the actual `b9d946e` source: the unanswered Merge is refused with the folder question (its recorded "error"), and answered it asks once, Update keeps one folder (also on a repeat), Copy keeps both.
- Q9 demonstrated on `215c3de` by a staged local race: a pre-0003 session of a deleted, re-registered account read the new owner's sealed data (200) and its next upload overwrote it. Here: 401 throughout.
- Accounts: the six account suites **87/87**; `scripts/test-accounts-released.mjs` **3/3** (also with `72e2ffc` as the previous Worker); `scripts/test-accounts-workerd.mjs`, Wrangler 4.141.0, local D1 **16/16**; Codex's `workerd-independent.py` (Linux copy, process-group kill instead of `taskkill`) **21/21**.
- Production, read only: D1 has 0001 and 0002 applied (not 0003); 2 accounts, 7 sessions, none without an account or older than it; one Worker, last modified 2026-10-18.
- **Not run:** Windows, Electron, MPV, the native HUD and picture dialog, DPAPI and the desktop's real `profile.bin` (the desktop path ran through a synchronous throwing store in Node), NTFS, packaging, installers and upgrade (Codex's Windows results are for `215c3de`); Firefox; the Worker on Cloudflare's edge, a remote D1, Time Travel, a staging environment; whether `accounts-production` exists with required reviewers.

## 2026-11-18 (fourth pass) — PR #155 after Codex's third review: IndexedDB durability, account identity, deployment gate (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, new commits on top of the third reviewed head `72e2ffc` (no force push). N1–N12, CF1/CF2/N9, the deploy gate and the web smoke: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Fourth pass"; accounts: [docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md](docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md) "Fourth pass". Nothing merged, tagged, versioned or published; production Cloudflare only read (`rows_written: 0`).
- Run on Linux by Claude, **Node 24.22.3**, npm 11.19.1, Playwright's Chromium 157.0.8103.78: `npm ci` 0; **`npm test` 1206 pass, 1 Windows-only skip, 0 fail** (1207; new: `review-pr155-round4-durable` 16, `-sessions` 6, `-collections` 14, `accounts-instances` 19, `accounts-workflow` 5); `npm run check` 0; `git diff --check 72e2ffc..HEAD` clean; `npm run build` 0; `npm run build:web` 0.
- Chromium: new `scripts/test-web-durability.mjs` **24/24** (real sealed IndexedDB: Codex's abort, a request `ConstraintError`, abort after the request succeeded, concurrency, the sweep, a real `QuotaExceededError` through CDP, a reload mid-write, a late picture read); `test-ui-review155-round2` **15/15** (adds N7 ×4, N8, N10, the masthead at fixed clocks); `test-ui-review155` **17/17**; `test-ui-beta` **20/20**; `test-ui-feedback` **26/26**; `test-ui-overhaul` **17/17**; `test-ui-browse` **39/39**; `test-hud-keys` OK; **`test-web` passed in all six runs** (three before and three after the masthead fix).
- Before/after on `72e2ffc` (a worktree build): `test-web-durability` **5/23** (the success-before-commit and every refusal case fail; case 9 was added later); the N7/N8/N10 checks **0/6**; the masthead check fails on the previous CSS; `tests/accounts-workflow.test.mjs` fails on the previous `accounts.yml`. Codex's own harnesses on this build: `check-web-persistence.mjs` reproduced N1 on `72e2ffc` exactly; `still-frames.mjs` 13/13 samples still (Reduce and normal, APNG behind `.jpg` and a `.jpg` redirect included); its offscreen target no longer requested before scrolling; `folder-transitions.mjs` (its last step adapted to sample the hero, since the failed backdrop is now removed): the previous folder's pixel is gone.
- Accounts: `node --test` of the five account suites **65/65**; `scripts/test-accounts-released.mjs` **3/3** (v0.40.0, v0.54.0, v0.55.0 clients across the v0.55.0 Worker, migration 0003 applied while it serves, and this Worker; also 3/3 with 72e2ffc's Worker as the previous one); `scripts/test-accounts-workerd.mjs` with Wrangler 4.141.0 + workerd 2026-09-25 and a local D1 **16/16** (0003 on legacy rows, applied twice, the deploy's live smoke against it); actionlint 1.7.12 on every workflow: nothing reported.
- Web smoke cause: at 980 px in English the masthead's utilities overlapped the search box by 8–15 px whenever the prayer chip read "Dhuhr 12:08 PM" or "Maghrib 5:41 PM" (fixed-clock probe over 24 hours, en/ar, 1440–390 px, letter-spacing 0 and 0.05em). After the fix no overlap at any hour; masthead screenshots at 1920, 1440, 1280 and 1100 px are byte-identical before and after in both languages; 980–780 px changed (the search narrows instead of being covered).
- `measure-ui-browse` (`72e2ffc` → this build, five alternating runs, medians [min–max] ms): cold 291 [239–315] → 256 [243–278], Home 107 [96–144] → 104 [99–139], Discover 125 [104–148] → 118 [110–126], See all 230 [218–286] → 203 [114–216], Details 141 [109–155] → 141 [115–228], Back 103 [94–142] → 115 [96–141]; JS 2,352,964 → 2,363,604 bytes (+0.45%), CSS 246,751 → 246,763; heap 8.33 → 8.36 MB; DOM nodes 4118 → 4120. Every range overlaps; not called faster or slower.
- GitHub Actions: "Check source" had failed on every PR #155 head since `98c3088` at `playwright install --with-deps chromium` ("does not support chromium on ubuntu26.04-x64": `ubuntu-latest` became 26.04); its unit tests, format check and builds passed. The job now runs on `ubuntu-24.04`. "Account service (tests)" (the new tests-only workflow) passed on every head it ran on.
- **Not run:** Windows, Electron, MPV, the native HUD and picture dialog, NTFS links and junctions on a real volume, DPAPI, packaging, installers and upgrade (Codex's Windows runs were at `72e2ffc`); Firefox (not installed here); the Worker on Cloudflare's edge, a remote D1, Time Travel, a staging environment (none exists); whether the `accounts-production` environment exists with required reviewers; live TMDB, live addons, live FR-Badges pictures.

## 2026-11-18 (later) — PR #155 third pass after Codex's second review, and the Cloudflare accounts audit (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, new commits on top of the second reviewed head `b9d946e` (no force push). R1–R10, the remaining F-gaps and artwork ownership: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md) "Third pass"; the accounts service: [docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md](docs/CLOUDFLARE-DATABASE-AUDIT-2026-11-18.md). Nothing merged, tagged, versioned or published; nothing changed on the live Cloudflare account.
- Run on Linux by Claude (Node 22.23.5; Node 24 not available here), pre-installed Chromium through Playwright: **`npm test` 1146 pass, 1 Windows-only skip, 0 fail** (1147 tests; new: `tests/review-pr155-round2.test.mjs` 32, `tests/accounts-integrity.test.mjs` 14); `npm run check`; `git diff --check`; `npm run build`; `npm run build:web`. Chromium: new `scripts/test-ui-review155-round2.mjs` **8/8** (R1 ×2 through the real state event, R7 APNG ×2 with Reduced Motion on/off plus a control that animates, R8, R9, F2 paste preview after A → B → A), `test-ui-review155` **17/17**, `test-ui-beta` **20/20**, `test-ui-feedback` **26/26**, `test-ui-overhaul` **17/17**, `test-ui-browse` **39/39**, `test-hud-keys` OK, the complete web smoke OK; no page errors in any.
- Harness changes, each because the behaviour changed on purpose: `test-ui-review155` F8 and `test-ui-beta`'s two GIF checks read the still PNG as a drawn canvas (R7: a PNG may be an APNG); its F9 check finds the refusal in the form, not a toast (R9); its F2 Undo check reads profile B before the page loads (its helper switches A → B → A behind the page, which now ends the page's activation, as the review asked). `tests/review-pr155-profiles.test.mjs` "rapid switches" now expects B's download refused after five round trips (same reason).
- Before/after on `b9d946e` (a worktree): `test-ui-review155-round2` **1/8** (only the control) with React #300 page errors. Codex's `check-collections.mjs` on this tree: 15/16 (the 16th expects Add to return quietly; it now refuses by name like Update). `tests/accounts-integrity.test.mjs` on the previous Worker: CF1 ×2, CF2 ×3, CF4 and the plan check fail.
- Accounts under the real runtime: Wrangler 4.141.0 (the deploy's pin) `--local`, workerd + local D1, outside the repository: migrations on an empty database; `scripts/test-account-live.mjs` end to end; a D1 check (stale pieces healed, three-piece upload, conflict writing nothing, sessions older than their account refused and removed, the cron's `cleanup`, a bounded chunked body). The previous and the new code both failed to start there until the entry exported only `default` (CF5).
- Cloudflare, read-only on the live account: one Worker and one D1 database (`riwaq-accounts`), no KV, R2 not enabled; schema and migrations match the repository; the deployed Worker source equals the PR base's; aggregate integrity checks all zero; query plans read. Synthetic measurements (previous → new Worker): rows written by a conflicting upload 6 → 0; sync read p99 0.862 → 0.334 ms with 20,000 counters.
- Bundle: JS + CSS 2,593,585 → 2,599,715 bytes (+0.24%) over `b9d946e`. `measure-ui-browse` (`b9d946e` → this build, five alternating runs, medians [min–max] ms): cold 272 [246–326] → 252 [235–265], Home 98 [95–115] → 97 [95–140], Discover 127 [88–134] → 102 [88–114], See all 205 [172–217] → 214 [196–277], Details 135 [128–166] → 142 [125–158], Back 110 [89–155] → 105 [102–107]; DOM nodes 4118 both; heap 8.32 MB both. Every range overlaps; not called faster or slower.
- **Not run:** Windows, Electron, MPV, the native HUD, the native picture dialog, NTFS links and reparse points, DPAPI, packaging, installers, upgrade (Codex's Windows runs were at `b9d946e`); Node 24; the Worker on Cloudflare's edge and a remote D1 (no staging; production untouched); live TMDB (the four "Based on" keyword IDs), live addons, live FR-Badges pictures in the app.

## 2026-11-18 — PR #155 remediation after Codex's independent review (unreleased, draft)

- Same branch `claude/loving-noether-3jcr1i`, new commits on top of the reviewed head `98c3088` (no force push). Every finding's cause, change, test and limit: [docs/REVIEW-PR-155.md](docs/REVIEW-PR-155.md). Nothing merged, tagged, versioned or published.
- Run on Linux by Claude (Node 22.23.5, the pre-installed Chromium through Playwright) on the committed code `48f6196`: **`npm test` 1100 pass, 1 Windows-only skip, 0 fail** (1101 tests); `npm run check`; `npm run build`; `npm run build:web`. Chromium: new `scripts/test-ui-review155.mjs` **17/17** (F1, F2 ×3, F4, F5, F6, F8 ×5, F9 ×2, F10 ar/en at 390–1440 px, #147), `test-ui-beta` **20/20** (now against the real pinned FR Frost file), `test-ui-feedback` **26/26** (its stub HUD now reports the level the slider sent, as MPV does), `test-ui-overhaul` **17/17**, `test-ui-browse` **39/39**, `test-hud-keys` OK, the complete web smoke OK; no page errors in any.
- Before/after: the new unit files run against `98c3088` (a worktree with them copied in) pass 1 of 25 collection/source tests (the one about keeping the list's order); the profile and artwork files cannot load there (the profile-bound APIs did not exist). `scripts/test-ui-review155.mjs` against `98c3088`'s builds: 2/17 (a control, and the FR switch check, which passes there only because that build fetches the unpinned `main/` file the script does not serve).
- Real data read here: FR-Badges' three Lite files at the pinned commit `3fae65b…3901` through the new fetcher (195 rules and 24 chip pictures each, sizes and SHA-256 as pinned; two picture URLs answered 200). The checks answer FR and image hosts locally; the app's own background requests were refused as in the other suites.
- **Not run (no Windows here):** Electron, MPV, the native HUD (`test-player-hud`, whose title-click check was made diagnostic, not changed in meaning), NTFS links and junctions, DPAPI, the native picture dialog, packaging, installers, live TMDB (the four "Based on" keyword IDs stay unverified), screen readers, touch, real hardware.

## 2026-11-17 — issues #144–#154, badge appearance, collections with moving covers (unreleased)

- Branch `claude/loving-noether-3jcr1i` from main `3e9945f` (0.55.0 Beta). [Every issue, cause, change, evidence and limit](docs/BETA-2026-11-17.md); before/after screenshots in `docs/beta-2026-11-17/` (same fixtures).
- Run on Linux by Claude (Node 24.22.3, headless Chromium with real scrollbars for the beta suite): baseline **1015 pass, 1 skip**; now **`npm test` 1050 pass, 1 Windows-only skip, 0 fail**, `npm run check`, `npm run build`, `npm run build:web`. Chromium: new `scripts/test-ui-beta.mjs` **20/20** (#146, #148 in both directions, #149 en/ar with real scrollbars, #152, #153 with no dialog event, #154 en/ar, Liquid Glass and FR Frost badges with a failing picture, the Nuvio paste flow en/ar, moving covers with request counting, reduced motion, a broken GIF, the editor's preview and `.gifv` refusal, templates, cards in ar/en × light/dark at 1440–390 px); `test-ui-feedback` **26/26** (its HUD check now also covers #144 alignment within 1 px, #151 chips, #147 round level for a key and the wheel with the bar asleep, #150 width); `test-ui-overhaul` **17/17**; `test-ui-browse` **39/39**; `test-hud-keys` OK; the complete web smoke (after updating its compact-wheel width from < 100 to ≤ 100 px, #146's follow-up).
- Timings (`measure-ui-browse`, main's build against this branch's, five alternating runs, this container, medians with ranges): cold start 290 (249–309) → 311 (265–442) ms, Home 119 (102–122) → 111 (100–143) ms, Discover 117 (108–124) → 120 (111–149) ms, See all 227 (186–274) → 217 (201–226) ms, Details 168 (150–192) → 170 (161–198) ms, Back 106 (102–143) → 115 (94–161) ms; DOM nodes 4121 → 4118, heap 8.21 → 8.29 MB, long tasks 2 → 2. Every range overlaps; not called faster or slower.
- Real data read here as data only: FR-Badges' `badges.json`, `badges-frost.json`, `badges-minimal.json` (219 badges each, 14 groups) and its MIT licence. In the checks, FR-Badges' file and pictures and Kaptain's still and GIF are answered by local fixtures; no other request reached the internet (the app's own background requests were refused as in the other suites).
- Fixed on the way: the stream engine missed "DDP5.1", "DD+ 5.1" and "HDR10+" before a space; the old badge pack install could drop the viewer's own rules past 250; re-importing Riwaq's own Nuvio export duplicated collections (a second `nuvio-` prefix); the collections heading overflowed at 390 px; the collection emoji field read "PIN" in English.
- **Not run (no Windows here):** Electron, MPV, the native HUD window (its bar was checked in Chromium over a stub bridge), the desktop local-picture path (dialog, files, data URLs; the file backend is unit-tested on a real filesystem), DPAPI, packaging, installers, live TMDB (blocked here) and the four "Based on" keyword IDs, live FR-Badges and Kaptain hosts, screen readers, touch hardware.

## 2026-11-07 — PR #142 continuation: Codex's fixes imported, review gaps closed (unreleased, NO-GO)

- From the original head `bcf3bf4` (main `7e6815e`, unchanged): Codex's seven local fixes applied with `git am`, same tree `5430c07` and the same `patch-id` for each commit; then seven commits of this continuation. [Findings, gate log and remaining blockers](docs/REVIEW-PR-142-CONTINUATION.md).
- Found and fixed: light-scheme glass buttons over the showcase read 3.24:1 and 3.61:1 (now 4.96 and 6.74); axe colour-contrast in the dark scheme 18/2/18/2 → 0 (card subtitles, footers, section subtitles took literal greys). The "Back to Home" 81 → 418 ms in Codex's measurement was the wheel's turn, not the page (a click in the page reaches Home's first card in 38 ms, main 39); the timer now reports the turn apart.
- New tests that fail on main and the original head and pass here: real-socket artwork boundary (no socket reaches loopback; rebinding refused), torrent-cache links (on main and the original head the swarm's bytes were written through a symbolic link into a file outside the cache under a size cap), and feedback checks that exercise what their names claim (#133, #134, #137, #141, all nine wheel destinations, glyph contrast, HUD network).
- Run on Linux by Claude at `02b329a` after `npm ci` (Node 24.22.2, Chromium 153): **1014 pass, 1 Windows-only skip**; check and both builds; web smoke, HUD keys, ui-feedback 26/26, ui-browse 39/39, ui-overhaul 17/17, carousels, downloads; TorrServer MatriX.145.1 (Linux build) against a local swarm; `measure-ui-browse` 7 alternating runs, every median within +50 ms of main.
- Version and notes prepared for 0.55.0 Beta. **Nothing tagged, dispatched, merged or published.** Not run here (no Windows): Electron/MPV/HUD native suites, NTFS allocation and junctions, the native text menu and clipboard, MPV's own OSD and real chapters, packaging, the packaged smoke, NSIS install/upgrade/uninstall, Authenticode, real-hardware performance, screen readers, physical touch and live accounts. Codex's `Riwaq-Security-Diff.md` (SHA-256 `4c9d0893…06464`) arrived afterwards: its two findings (CWE-918 artwork, CWE-59 cache links) are remediated in source as it recommends, and a new test keeps main from passing a `request` that would bypass the artwork transport (1015 pass, 1 skip).

## 2026-11-05 — November reports #130–#141, the wheel and glass (unreleased, draft PR)

- Branch `claude/charming-wozniak-ltgpdp` from main `7e6815e`. [Every report, cause, change, evidence and limit](docs/USER-FEEDBACK-2026-11-05.md); before/after screenshots in `docs/user-feedback-2026-11-05/` (same fixture, 1440×900, dark).
- Run on Linux by Claude (Node 24.22.2, headless Chromium): **`npm test` 997 pass, 0 fail** (962 at baseline; new: real-swarm torrent cache release and sparse files, download posters, cancelled starts, the text menu, the player bar, the wheel and its migration), `npm run check`, `npm run build`, `npm run build:web`. Chromium: the new `scripts/test-ui-feedback.mjs` 18/18 (against main's build the seven report checks fail for the reported reasons: background scroll 700 → 1515 px, frame scrolling beside the close button, the grab cursor in gaps, gutters 32 vs 12 px and the search 105 px off centre, Stremio's panel first); `test-ui-browse` 39/39; `test-ui-overhaul` 17/17; the complete web smoke (26 steps); `test-quality-carousels` 36/36; `test-downloads-quality` 30/30; `test-hud-keys` OK. Harness changes: the web smoke clicks Discover by its accessible name and checks the wheel's open/compact toggle; See all may show a second page when the wider grid reaches its end; `test-hud-keys` hovers the volume before using its folded slider. Windows-only harnesses updated but **not run**: `test-session-ui` toggles `wheelOpen`; `test-player-hud` (new `nativeHudHover`) and `test-review083-native` rest the pointer on the volume first, and `test-player-hud` reads the clock from the new counter.
- Measured contrast from pixels: primary button 10.1:1 dark / 4.9:1 light; the open wheel's current name 16.0:1 / 17.8:1.
- Timings (`measure-ui-browse`, main's build against this branch's, five alternating runs, this container): cold start 334 → 320 ms, Home 132 → 155, Discover 148 → 132, See all 293 → 256, Details 153 → 166, Back 127 → 138 (medians; every range overlaps), DOM nodes 4,093 → 4,119, heap 7.50 → 7.64 MB. Long tasks over the whole journey: median 0 → 2 (0–154 ms → 78–192 ms). An earlier wheel animated its measured layout in on load and drew 90 tick lines; fixing that (draw once measured, turn after the first frame, two tick paths) brought the cold start back within main's range. Builds without the glass stylesheet, without the page fade, or with the old sidebar kept one extra long task too, so the remainder is not one feature; it is reported, not called smoother.
- **Not run (no Windows here):** Electron, MPV, the native HUD window and its input, the text menu's native popup, NTFS sparse files and real torrent disk space (#138), the volume keys' OSD in MPV (#139), chapters from real files (#140), touch, the separate HDR window, `test-player-hud`, `test-review083-native`, `test-session-ui`, `test-torrserver` with the real binary, `npm run package`, `test-packaged`, installers. No live poster hosts (the proxy blocks them) or accounts.

## 2026-11-02 — Riwaq 0.54.0 Beta: preparation, merge, release and verification (PR #128)

- Prepared on PR #128's branch on top of the Codex-reviewed head `ed3a666` (corrective code `e6451ff`), with the owner's authorization to merge and publish a Beta. Main and the merge base were still `c6f7fb5`; the PR was open, mergeable, without review threads, and its `check` run on `ed3a666` had passed. No v0.54.0 tag or release existed; the latest release was v0.53.1 (prerelease).
- Version, lockfile, the Arabic and English in-app highlights, README, release notes, changelog and the packaged-smoke path agree on 0.54.0. Before merging, the release-prep commit `317ed11` passed PR CI ([run 41354042549](https://github.com/ABADIOSA/riwaq/actions/runs/41354042549)) and, on Linux by Claude after a clean install, 962 tests, Prettier, both builds, `test-ui-overhaul` 17/17, `test-ui-browse` 39/39, the complete web smoke and `test-hud-keys`.
- **Merged** at the owner's authorization: PR #128 → merge commit `903f602` (parents `c6f7fb5` and `317ed11`, same tree as `317ed11`); CI on main passed ([run 41354277538](https://github.com/ABADIOSA/riwaq/actions/runs/41354277538)).
- **Released** by the official workflow, dispatched on main with tag `v0.54.0` and channel `beta` ([run 41526937931](https://github.com/ABADIOSA/riwaq/actions/runs/41526937931)): the Windows job ran `npm ci`, the pinned MPV fetch, `npm test`, `npm run check`, `npm run package`, signing, checksums, a draft upload and then publication as a prerelease; the web jobs ran the tests, the build and the Chromium site smoke on the same commit and deployed GitHub Pages (deployment for `903f602`, "Reported success", <https://abadiosa.github.io/riwaq/>). [Release v0.54.0](https://github.com/ABADIOSA/riwaq/releases/tag/v0.54.0): prerelease, published 2026-11-02 21:23 UTC, tag `v0.54.0` → `903f602`.
- **Verified by Claude from the public downloads** (Linux): `riwaq-update.json` passes `verifyManifest` with `assets/update-public-key.pem` (unchanged), version 0.54.0, channel beta; the installer's size (158,848,477 bytes) and SHA-512 match it; `SHA256SUMS.txt` matches both executables and GitHub's own asset digests (installer `45b14404…c350c4d0`, portable `bb5f7f75…9701eb38`). The installer and the portable carry the same `app.asar` (SHA-256 `da443b2c…87fd1ca7`): Electron 44.9.3, app 0.54.0, MIT, MPV 0.41.0 (`.riwaq-build`), the native modules unpacked, no `admin/` file and no private key material. Riwaq's own `pickLatest` reads v0.54.0 from the live API, and `eligiblePackage` offers it to a 0.53.1 install on the beta channel and not on stable. The privacy policies on main and the release page answer 200.
- **Not done here:** loading the live site (this environment's proxy refuses github.io and the artifact storage host; the deploy log is the evidence), and installing or running the published packages on Windows (no Windows here; Codex's pre-merge Windows run covered locally built packages of the same source, not these bytes).
- Issues #127, #126, #125, #124, #122 and #111 were closed with a link to the release; #123 got a follow-up note. Still open as follow-ups (docs/REVIEW-PR-128.md): the immediate-cancel connection message (P2, pre-existing), the stale Admin/music/legacy-smoke harnesses (P3), hardware and live-account certification, and the owner's privacy points (operator identity, jurisdiction, private contact).


## 2026-11-02 — independent PR #128 Windows review (unreleased)

- Original PR `12e700f`, actual main/merge base `c6f7fb5`; corrective implementation `e6451ff`. [Full independent findings, acceptance matrix, commands and limits](docs/REVIEW-PR-128.md).
- **962 Node tests pass**, zero failures/skips; main independently passes 934 and original PR 954. Formatting and both builds pass. Chromium: web smoke 26 steps; browse 39/39; overhaul 17/17; carousel 36 named checks; downloads/menu 30; HUD keyboard passes.
- Corrected root-junction cache deletion, startup cleanup/engine ordering, unsafe engine cache links, pale light-mode Details text (2.06:1 → 6.54:1 on Pure White), profile title-bar repaint, privacy platform claims and stale consent navigation. Added seven real filesystem/engine tests and one title-overlay regression. Real native acceptance visits all six rooms/44 pages in both languages and verifies legacy DPAPI state, profile separation, nativeTheme switching, restart and initial window background.
- Actual Windows MPV/HUD embedded/separate paths, SendInput, tracks, seek, speed/volume, Stop, frozen-renderer/F8 recovery and native download/profile ownership gates pass. Pinned TorrServer passes a real local swarm. Local NSIS/portable packages build with no publishing; 150 extracted source/build/legal files match in each, ASARs/MPV match and Admin is absent. Actual portable playback with stalled layout passes; NSIS option test cancels before Install; isolated signed upgrade preserves DPAPI data.
- Both main and PR reproduce stale ancillary Admin/music smoke failures and connection-error replies on immediate playback cancellation. The legacy `RIWAQ_SMOKE=1` gate requires a default-disabled hero and leaves fresh onboarding open, timing out at its “live catalogs” predicate on both builds; deterministic local native gates pass. Stop prevents late playback and no owned MPV remains after stress. These are documented follow-ups/limits, not hidden passes. Fresh audit remains 19 affected package nodes; reachability and compatible-patch limits are in the review.
- READY FOR OWNER REVIEW with the stated limits; no merge/release/deployment, live-account mutation or version/license change. Real HDR/Dolby Vision/RTX, physical multi-DPI/touch/screen-reader configurations and live provider accounts are not certified. New privacy URLs on main need a post-merge publication check. Local passes are separate from final remote CI.

## 2026-11-01 — engineering overhaul (unreleased): #127, #126, #125, #124, #122, #111, privacy

- Branch `claude/fervent-pasteur-gzqpy4` from main `c6f7fb5`. [Traceability, decisions and limits](docs/OVERHAUL-2026-11-01.md).
- Run on Linux by Claude: **954 Node tests pass** (934 at baseline), Prettier, both production builds. Chromium: the new `scripts/test-ui-overhaul.mjs` 17/17 (six settings rooms in Arabic and English with no Arabic on English pages, Link Trakt/Simkl/AniList, light/dark/system with a live OS switch and ≥ 4.5:1 text, equal showcase gutters at 1920–390 px, adjacent row arrows at 1440/740/390 in both `rowArrows` modes, vertical dragging over See all, a row and Discover's grid); `test-ui-browse` 39/39; the complete web smoke (26 steps, accounts and usage opt-in/out included); `test-hud-keys`, `test-quality-carousels`, `test-downloads-quality`.
- The web smoke's second-device resize fails in this environment on main's own build and script too ("restore it to normal state first" after picture-in-picture); the script now restores that window through CDP for that error only.
- Timings, main's build against this branch's, five alternating runs (`measure-ui-browse`): cold start 288 → 291 ms, Discover 108 → 123, Home 136 → 131, See all 277 → 252, Details 136 → 141, Back 141 → 112 (medians; ranges overlap), heap 7.42 → 7.49 MB, DOM nodes 4093 both, bundle +17 KB JS and +8 KB CSS. Home re-entry crosses the 50 ms long-task threshold intermittently in every build here, including one without the new light stylesheet.
- Not run: anything on Windows (Electron 44.9.3, MPV, HUD, F8, DPAPI, the light title bar, packages, installer); `test-review083-native.mjs` and `test-session-ui.mjs` were updated for the six rooms but not run; real accounts; TheIntroDB's live spec (blocked here).

## 2026-10-28 — after 0.53.0: the player menu exactly as #113 asks

- The owner said #113 was not done as asked and chose what "Copy torrent link" copies: the address the torrent plays from on this computer, for another player such as VLC. The menu is Take a screenshot, Copy torrent link, Copy magnet link, Download video. Only a torrent engine's own loopback address is copied (`localTorrentLink`); debrid and home-server addresses never are. [Record](docs/UI-VERIFICATION-2026-10-28.md#follow-up-after-0530-113-exactly).
- Run on Linux by Claude: 934 Node tests, Prettier, both production builds, and `test-downloads-quality` 30/30 (Arabic and English).
- Not run: a real torrent on Windows with the copied address opened in VLC.
- Released as 0.53.1 Beta at the owner's request. The version, lockfile, Arabic and English in-app highlights, README, release notes, changelog and packaged-smoke path all say 0.53.1. Also at the owner's request, `announcements/feed.json` gets one notice for every platform for 30 days, in Arabic and English, asking viewers who like Riwaq to star it on GitHub. Its only link is the repository page. It was built with `cleanAnnouncement`/`cleanFeed`, as the publisher does, and the test notice that expired on 21 October is dropped.

## 2026-10-28 — 0.53.0 beta: interface rebuild by journey

- Branch `claude/new-session-zcr5p9` from main `3cf5281`. See all is a page of the content area (#112), Home brings resuming and titles up, the player menu says why it has no torrent link (#113), and row images never start a native drag (#111, not reproduced). [Research](docs/UI-RESEARCH-2026-10-28.md), [design and parity map](docs/UI-DESIGN-2026-10-28.md), [full record](docs/UI-VERIFICATION-2026-10-28.md).
- Run on Linux by Claude: **932 Node tests pass**; Prettier and both production builds pass; `scripts/test-ui-browse.mjs` 39/39; the web smoke's 22 #110 quality checks pass, then it stops at the second device's `setViewportSize`, where main also stops in this Chromium 153 build (CI pins Playwright 1.56.1); `test-downloads-quality` 28/28, `test-quality-carousels` 36/36, `test-hud-keys` pass.
- Not run: anything on Windows (Electron, MPV, HUD, F8, packages); `test-session-ui.mjs` was updated for the new Home defaults but not run.
- CI on #120's head passed the complete web smoke (including the account-sync steps this environment could not finish) and the HUD keyboard.
- Released as 0.53.0 Beta at the owner's request: version, lockfile, Arabic/English in-app highlights, README, release notes, changelog and the packaged-smoke path agree on 0.53.0. The release workflow runs `npm test` on Windows and builds and signs the packages; Windows MPV/HUD checks were still not run by hand.

## 2026-10-27 — 0.52.0 beta release preparation

- Prepared on #119's branch (`codex/quality-110`, based on main `d79fec3`) after Claude's review. The review added one fix: a title page scrolls on its own since this change, outside `.content`'s bottom padding, so the Spotify and local music bars covered its end (measured in Chromium against the built CSS: 36 px and 88 px; none on main). `.title-page` now takes the same padding; a Chromium quality check failed before (38 px, Arabic and English) and passes after, and `tests/title-page.test.mjs` keeps the rules together. README dropped its "under review" section; CLAUDE.md records the PR's behaviour. Version, lockfile, Arabic/English in-app highlights, README, release notes and changelog agree on 0.52.0.
- Run on Linux by Claude on the release branch: **921 Node tests pass**, zero failures/skips; Prettier and desktop/web production builds pass. The complete Chromium web smoke passes with **21 #110 quality checks**; `scripts/test-quality-carousels.mjs` (36) and `scripts/test-downloads-quality.mjs` (28) pass, as does `scripts/test-hud-keys.mjs`. The stand-in music bars use the real classes with typical heights (62 and 110 px), not a playing bar.
- Not run here: Windows. Codex's Windows Electron/MPV run (embedded and separate HUD, tracks, seek, Stop, F8, real HTTP download/offline playback, Reveal, profile-cleanup failure) was on #119 before the CSS fix and was not repeated. The release workflow still runs `npm test` on Windows and builds and signs the packages. No real HDR/Dolby Vision, live provider account, touch hardware or all-users installation was exercised. #111's exact row was not reproduced: portrait rows drag in Chromium on main and on this branch. [Request coverage and limits](docs/QUALITY-2026-10-25.md).

## 2026-10-24 — 0.51.0 beta release preparation

- Prepared from main `c21aa6f`, the merge of #108. A clean release checkout keeps the five private Admin Setup edits and the separate licensing work out of the public package. Version, lockfile, Arabic/English in-app highlights, README, release notes and changelog agree on 0.51.0. No new feature or dependency is introduced by release preparation.
- **904 Node tests pass**, zero failures/skips. Prettier and desktop/web production builds pass; Vite's existing large-chunk warning remains. The complete Chromium web smoke passes on this version, including mirrored/compact navigation, showcase persistence, hidden-session divider, retired Shift+F10, right-click/Menu key actions, real video, encrypted account sync and opt-in-only local usage aggregation.
- Real Windows Electron/MPV controls pass again on 0.51.0: embedded and separate-window subtitle/audio panels and tracks, seek, paused reload, Stop, Space, frozen-HUD fallback and F8 recovery. First-run setup is skipped through its actual UI without enabling usage sharing. The media fixture is SDR; this is not certification of real HDR/Dolby Vision, every GPU, live provider OAuth or an all-users installation/UAC.
- Local evidence: `.cache/release-tests.log`, `.cache/release-format.log`, `.cache/release-build*.log`, `.cache/release-web.log`, `.cache/release-native.log`, `.cache/web-smoke/` and `.cache/player-hud-test/` in the release checkout. CI must still build and sign the distributable installer and portable package from the merged release commit. Public download/signature/package checks are a separate publication step, not inferred from these source checks.
- [Complete user-request coverage and remaining limits](docs/USER-FIXES-2026-10-23.md). Earlier MIT rights, third-party notices, free access, account encryption and usage consent are unchanged. The release remains Beta; it is not a declaration of Stable or a legal-compliance approval.

## 2026-10-22 — #104 feedback candidate (unpublished)

- Based on main `02c6807`. Reviewed all 15 public issues and their comments, including the latest poster-context-menu request. [Request matrix and limits](docs/USER-FIXES-2026-10-22.md). Adds optional per-profile volume memory, separated volume readout, mouse-drag rails, unified responsive navigation with a Home icon, and poster library/collection/queue actions. Existing privacy, encryption, account sync, MPV window ownership and free access remain intact.
- **902 Node tests pass**, zero failures/skips. Prettier, desktop and web production builds pass. Real Chromium checks Arabic/English at 1440/980/740/390px, RTL/LTR dragging without accidental navigation, prayer popup bounds/Escape, context-menu mouse/keyboard actions and persisted saves, actual video volume/reload, existing filters/episodes/playback, encrypted account synchronization and opt-in-only local usage aggregation. HUD tests cover volume spacing, Home/End, focus, pause, popup scrolling, held Space and seek preview. The web download pill no longer covers quick actions.
- Windows source/native MPV integration passes both embedded and separate-window paths: real subtitle/audio tracks, seeking, speed, pause/Space, volume persistence, reload/Stop, frozen-renderer fallback and F8 recovery. An earlier Space assertion was intermittent; a diagnostic rerun and the final run passed, with an explicit paused-state precondition retained. This is not evidence that every reported hardware configuration is fixed. The fixture is SDR even when selecting the HDR window path.
- Final local NSIS and portable packages build successfully, retaining **0.49.1 for review only**. Extraction verifies 140 files against current source/build in each package, identical ASAR hashes, the vendor MPV binary and existing license/notice/public-update-key files; Admin is absent. The actual portable passes offline first-run/encryption/native-video checks with animation frames stalled. NSIS all-users option is enabled; the wizard test cancels before installation. The package smoke selector now checks the search/content/navigation shell, since profiles moved into More. No machine-level installation or UAC approval was performed.
- Evidence is in ignored `.cache/feedback104-*.log`, `.cache/feedback104-packages/result.json`, `.cache/web-smoke/`, `.cache/player-hud-test/` and `.cache/packaged-test/results.json`. The separate licensing checkout's 123 tracked snapshot files remain byte-identical. No real provider credentials, public torrent swarm, HDR/Dolby Vision display, production metrics, Authenticode certificate or commercial-distribution approval was validated. Existing large-chunk/Node compatibility build warnings remain. This entry records local checks, not release publication; CI and any future published artifacts require separate verification.
- The first PR CI run passed unit/format/build stages but exposed a web settings persistence race on immediate reload. The settings bridge now waits for its encrypted IndexedDB write before acknowledging success. The browser regression deliberately delays WebCrypto by 100ms before changing language and immediately reloading; this preserves encryption while making the acknowledgement durable. This follow-up affects the web adapter only, not the packaged desktop binaries above.
- Poster menus now dismiss on deliberate wheel/touch scrolling outside the menu, outside pointer presses, Escape/Tab or resizing. Background scroll anchoring/catalog reflow no longer closes a menu between opening and selecting an action. The regression explicitly scrolls programmatically before adding a collection and separately verifies wheel dismissal; this addresses the subsequent Linux Chromium CI failure without retries or relaxed assertions.
- Final browser verification exposed a lost resume tap when a delayed pause notification arrived between Space keydown and keyup. A deterministic HUD regression failed against the old build (no command sent). Pausing now stops pending acceleration while retaining the unconsumed tap; an already active speed hold still restores its previous speed without toggling pause. The same regression passes with the fix, with unit coverage for pending/active/replaced gestures. This shared hook affects desktop and web controls; their builds, playback checks and packages are refreshed after this fix.
- One full-suite run returned HTTP 504 instead of 206 in the existing local torrent-host range test; its log is retained as `.cache/feedback104-tests-network-timeout.log`. The unchanged complete suite then passed all 902 tests. No torrent implementation or timeout was changed, and the cause of that isolated failure is not established.

## 2026-10-20 — v0.49.1 beta / TheIntroDB client identification

- Based on published v0.49.0 / main `59adbba`. Implements the optional [provider follow-up on #96](https://github.com/ABADIOSA/riwaq/issues/96#issuecomment-6297441224): the existing skip-request User-Agent now includes the running app version (`Riwaq/<version>`), with `dev` as a source-run fallback. No new account/device identifier or relay. Existing skip consent, Bearer-key handling, response cache and failure/retry rules remain unchanged.
- **896 Node tests pass**, zero failures/skips; formatting and the web production build pass. Added keyless/dynamic-version checks and an actual loopback HTTP request that verifies the transmitted header. The existing browser-adapter test also checks TheIntroDB: the browser keeps its own User-Agent and an existing Bearer token is preserved. No replacement custom header, query identifier or proxy is introduced for web users.
- Release highlights/README/changelog/package metadata identify 0.49.1 as a free beta. Source tests do not claim that the provider has inspected production traffic or that a new binary has reached users; Windows packages, signed release assets and the live website are checked separately during the authorized release. Prior MPV, HDR and external-account verification limits still apply; no player, encryption, monetization or licensing change.

## 2026-10-20 — v0.49.0 beta user-feedback release candidate

- Started from current main `e25bbed`; preserved the unpublished first-run guide as `883a941`. Audited all 14 public issues and their comments, including #100's five new requests and #93's browsing-presence request. [Per-request results and limits](docs/USER-FIXES-2026-10-20.md). Existing advanced picture controls remain reachable from the title's player options; the duplicate toolbar trigger is removed rather than deleting those functions.
- **894 Node tests pass**, zero failures/skips. Prettier, desktop and web builds pass. HUD Chromium verifies outside-click dismissal without pause, menu/panel scrolling without volume changes, native control keyboard focus, and Space hold/release/blur/replacement-video cancellation. The CI source check now runs this HUD regression script alongside the existing web smoke.
- CI's real web playback exposed a timing race after selecting 1.5× and immediately holding Space: the asynchronous HTML ratechange event could leave the gesture saving the previous rate. Web speed commands now publish the applied rate immediately, and gestures sample the previous speed when acceleration activates. Added deterministic tests for both boundaries; the browser test still requires restoring exactly 1.5× without pausing.
- Main advanced to `e787478` during PR creation with an Admin-published notification. Its bytes/content were preserved by merging main. Fixed a previously unreported CI failure: the runtime feed is intentionally minified by the existing publisher and is now excluded from source-format enforcement, with a checked-in feed size/schema test instead. No notice was sent, edited or republished by this work.
- Chromium web smoke passes: actual video accelerates and restores its previous speed, short Space taps pause/resume, Home's label survives hiding the session, and catalog/episode/ratings regressions pass. First-run Arabic/English and compact widths, optional offline TMDB setup, encrypted reload, local HTTP/SQLite opt-in/out, and consent isolation through account sync pass.
- Windows Electron + actual MPV embedded/separate-window tests pass, including **Windows SendInput held Space** changing real MPV speed and restoring 1.5× without pausing, tracks/subtitles, seek, reload while paused, Stop and F8 recovery while the HUD renderer is suspended. The SDR fixture is labelled HDR only to select the native window path; this does not certify real HDR output, Dolby Vision, GPU shaders or the reporting user's hardware.
- Windows offline integration passes: a cancelled pending engine cannot start playback late, direct download completes without MPV, native-window pointer input remains responsive with HUD disabled, offline playback/profile-delete failure retention/music and Arabic/English episode labels remain correct.
- Built local Windows NSIS and portable 0.49.0. Extracted **139 source/build/legal/key files** per package match, ASARs match each other, MPV matches the pinned vendor binary, and Admin is absent. Portable execution verifies a fresh guide can be skipped without metrics consent, encrypted storage and actual native playback even with requestAnimationFrame deliberately stalled. NSIS wizard inspection confirms the all-users option, cancelling before Install; no real machine-wide install/UAC claim.
- Local evidence is under ignored `.cache/release-0.49.0/`, with native screenshots under `.cache/player-hud-test/`, `.cache/review083-native/`, `.cache/packaged-test/` and web screenshots under `.cache/web-smoke/`. A restricted-sandbox suite attempt could not use local networking and was superseded by the complete unrestricted pass. A stale source-shape assertion was updated to test effective custom seek bindings, and two test-only selectors were corrected; final runs pass.
- This entry records pre-publication checks. A successful PR/CI, merged main, signed published assets and matching live Pages deployment must be verified separately; local packaging does not prove publication. Windows Authenticode is unconfigured (independent of updater Ed25519 signatures). No real external provider-account test, public-swarm guarantee, stable certification, licensing transition, Admin publication, broadcast, payment or DRM is included.

## 2026-10-18 — first-run guide (local review, unpublished)

- Branched from current main `e25bbed` after the published v0.48.0. Added a four-step Arabic/English guide: introduction, optional metadata keys, optional usage sharing, and a choice of Home/addons/Stremio import. Existing installations are migrated without forcing setup; the guide can be reopened from either Settings mode. Escape/direct entry skip it without enabling metrics. No new analytics fields, account requirement or paid feature.
- `core/onboarding.mjs` owns a device-global marker. A failed encrypted write leaves it pending; switching profiles does not reset it, and backups/account sync cannot transplant it. Provider keys still use the existing guarded DataHub save/test paths and encrypted store; the field clears after save, and an offline test does not block continuation. No upstream implementation code or new assets/dependencies were imported. The interaction study used [Plex's skippable wizard](https://support.plex.tv/articles/200288896-basic-setup-wizard/), [Jellyfin's optional setup steps](https://jellyfin.org/docs/general/post-install/setup-wizard/) and [TMDB's token documentation](https://developer.themoviedb.org/v4/docs/authentication-application).
- **886 Node tests pass**, 0 fail/skip (882 + 4 lifecycle/privacy regressions); formatting and desktop/web production builds pass. Chromium exercises the real guide, both languages, 980×680 and 390px layouts, encrypted optional key saving with an offline provider, completion/Escape without consent, remembered dismissal after reload, settings reentry, and consent/deletion against local HTTP/SQLite metrics. No real credentials or synthetic production metrics were used.
- Actual Windows startup/dismissal passes with consent off, followed by native embedded/separate MPV controls, subtitle/audio tracks, seeking, renderer-freeze recovery and F8. The first HUD fixture attempted playback beneath the unfinished guide and lost a click during setup teardown; it now takes the actual user path through the visible skip control before playback, then passes with full native pointerdown/up/click delivery. No player implementation was changed. The fixture remains SDR; HDR hardware and live provider accounts are unverified.
- Local review NSIS/portable builds include matching guide/key/notice code: 138 files match source/build, both ASARs are identical, MPV matches the vendor binary and Admin is absent. The portable passes actual MPV decoding/native visibility with stalled RAF; the installer wizard/all-users check passes and cancels before Install. Logs/packages: `.cache/onboarding-2026-10-18/`; `Preview-Riwaq.cmd` launches the review portable with a separate `preview-profile`. Visual evidence: `.cache/web-smoke/welcome-*.png` and `.cache/player-hud-test/first-run-native.png`. These packages retain version 0.48.0 for local review only; the published v0.48.0 is unchanged. No commit, push, announcement or release is part of this work.

## 2026-10-18 — v0.48.0 beta release preparation

- Prepared from main `0277edb` after PR #98 merged. This release changes version metadata, bilingual release highlights, download links and release documentation only; the merged application code and dependencies are preserved.
- Re-ran all **882 Node tests: 882 pass, 0 fail/skip**, Prettier and both production builds at version 0.48.0. Chromium web smoke passes, including local HTTP/SQLite metrics, opt-out deletion, encrypted accounts and deferred settings. The earlier Windows/MPV, offline download and private Admin inspections below cover the unchanged application code.
- Built v0.48.0 Windows NSIS and portable packages. Actual portable playback passes with bundled MPV and deliberately stalled RAF. The installer wizard passes the all-users-option check and is cancelled before Install. In both extracted packages 136 source/build/key/notice files match, ASARs are identical, MPV matches the pinned vendor binary and Admin is absent. Windows publisher-signature status is NotSigned. Logs and package-inspection JSON: `.cache/release-0.48.0/`.
- Account deployment on main completed successfully. A read-only production check returned health 200 and unauthorized usage-read 401 after the owner configured the metrics secret. No admin key was requested/read, no usage counts were accessed and no synthetic production pulse was sent.
- Publication is owner-authorized, **beta only**, through the existing Windows build / Ed25519 signing / draft-first publication / web deployment workflow. This preparation entry does not itself attest that the release or website has published. Windows Authenticode remains unconfigured; no stable certification, machine-wide installation, real HDR hardware or live provider-account validation is implied.
- The private Admin app is excluded from the public release. No public notification, licensing transition, payment, subscription, DRM, premium restriction or change to account encryption is included.

## 2026-10-18 — user requests, TheIntroDB v4 and private Admin metrics

- Started from main d49e6af / 0.47.0 after the Claude review and PR #95; preserved that work. [Arabic request matrix and evidence](docs/USER-FIXES-2026-10-18.md) covers #89–#97 and older regressions, without closing issues or claiming private support access.
- #97: immediate seek-preview loading frame, retired-reply cancellation, dedicated subtitle/audio/episodes/source controls, a direct Fit/Crop/Stretch cycle, direct source downloads with resumable partials, and an optional session home section. Existing advanced controls remain usable. HTTP resume checks entity/range/size before append and restarts on 200; unsupported/expired sources are not promised resumable.
- #96: shared TheIntroDB URL is v4; official OpenAPI accepts IMDb addressing, returns TVDB identity and can return non-segment lists. Fixtures cover these bodies. No guessed episode mapping, new dependency or submission endpoint.
- Private Admin dashboard reads all public release pages and distinguishes EXE download events from consenting active devices. Usage is off by default, device-local outside backups/accounts, contains random token/version/platform only, and has separate secret-protected aggregate reads. SQLite tests cover auth, duplicate pulses, opt-out tombstones, retention, payload and rate limits. No production metrics deployment or secret creation was performed; setup is in docs/ADMIN.md.
- **882 Node tests pass**, 0 fail/skip (+11 from base); Prettier and desktop/web production builds pass. Chromium web smoke includes real local HTTP/SQLite usage counts, account-consent isolation and opt-out deletion. HUD keyboard tests verify an immediate 200×112 loading frame and refusal of an obsolete preview response.
- Windows native MPV embedded/separate controls, actual keepaspect/panscan cycle, audio/subtitles, seeking, frozen renderer and F8 pass. Windows offline review verifies starting a download without opening MPV, playback without its source, shutdown, native clicks/hold and profile-removal failure retention. Real provider accounts, public swarms and HDR hardware remain untested.
- Admin Windows fixtures pass at 980×780, including credential clearing, counts and existing composer/source/inbox behavior. Private Admin portable starts successfully with its packaged dependency closure and reads actual GitHub counters: **219 EXE downloads (140 installer, 79 portable), 63 releases at inspection**. Active usage remains unknown until deployment/consent; no numeric current-user claim is made.
- Built local viewer NSIS/portable and private Admin portable. Viewer portable decodes via actual MPV with deliberately stalled RAF. Extracted 133 core/Electron/dist files in each viewer package match source/build, ASARs match, MPV matches vendor and no Admin ships with the viewer. Twelve Admin/core files match its private package; fixed missing notice-publisher and added account-server dependencies in Admin packaging.
- NSIS wizard/all-users inspection passes, cancelling before Install. The test now waits for visible controls and does not hide the NSIS wizard with STARTUPINFO; its hidden initial-dialog failure is documented. No machine-wide installation/UAC/update test. Artifacts remain unsigned and unpublished, app version unchanged.
- All 123 earlier licensing-checkout hashes still match. No licensing, payment, premium, DRM, account-crypto or public announcement changes. Logs/screenshots/packages: .cache/user-fixes-2026-10-18/.


## 2026-10-17 — PR #94 review: seek-preview hint (#89) and Simkl resume (#92)

- **Preview hint.** `previewBlocked` names a source the `local` mode leaves out (internet, either torrent engine); main's `trickplay` answers `{ blocked: true }` before fetching anything. In a real Chromium (the built `#hud` page over a stub bridge, Arabic and English, 1280×720) the timeline says previews are off, a card above it offers every source once per profile, and its first button saved `{ seekThumbnails: "all", seekHintSeen: true }` and closed the card. The first English render showed the timeline note covering the card; the note now stays hidden while the card shows (screenshots checked again).
- **Simkl resume.** Simkl's API site is not reachable from this environment; the request and response shapes come from the last full Apiary blueprint in github.com/SIMKL/API (commit `44dd9cd`, frozen 2026-05-22): `GET /sync/activities`, `GET /sync/playback` (percent `progress`, `paused_at`, movie/show/anime IDs, AniDB and TVDB episode numbers). Unit tests use its own example response. A separate opt-in (`resume`) reads paused sessions on a manual sync only when the activities' playback marks changed for that profile; `importResume` keeps newer, same-place and marked local progress and `hiddenAt`, and an anime watched under its Kitsu ID resumes under that key.
- **Exact start.** Real MPV 0.37 (Linux) on a 20-second file with the exact `--start` argument `playerArgs` builds: `startPercent` 40 → started at 8.0 s, 75.5 → 15.1 s, plain 5 s → 5.0 s. The bundled `web/player.js` in a real Chromium on the same length: 40% → 8 s, 75% → 15 s, 5 s → 5 s. That run first found Chromium firing `durationchange` before `loadedmetadata`, which applied the estimated seconds over the percentage; fixed, then passed. A real encrypted backup round trip keeps `startPercent`.
- **871 Node tests pass** (862 + 9: two preview, seven Simkl resume); one structural pattern in `tests/torrent-engine.test.mjs` follows main's `serverUrl` now being a variable. Prettier, both production builds, `scripts/test-hud-keys.mjs` and the Chromium web smoke pass. Not run: a live Simkl account (no credentials, and api.simkl.org is unreachable here), Windows/Electron, and the HUD card inside Electron on Windows.

## 2026-10-17 — completion of the October 16 user-report fixes

- Base remains `83a7219` / preview v0.46.1 (PR #88), freshly checked against public main after resuming. Work is prepared for the owner-authorized pull request on `codex/urgent-user-bugs-2026-10-16` in a separate checkout. The commercial licensing checkout and its 123 previously changed files are preserved; no licensing research or transition resumed.
- Reviewed all five public issues created in the October 16 Saudi-time window (#89–#93), the one new issue comment, older issues updated that day, and available PR/release feedback. Separated requests for UI redesign from defects. See [the Arabic inventory, causes, exact files and limits](docs/BUGS-2026-10-16.md).
- Fixed #92's invalid Simkl library route, missing list statuses/anime without IMDb, missing opt-in Simkl playback events; AniList's missing statuses, stalled retries and writes after opt-out. New interactive Simkl grants cannot inherit old activity/consent. #90 now exposes declared addon filter options, retains them on pagination, and ignores obsolete page replies. Existing Trakt behavior, encrypted stores, MPV architecture and updates remain unchanged.
- Native input uncovered a further HUD defect: Arabic C is `key=ؤ`, `code=KeyC`. Physical-letter fallback outside text fields fixes it while preserving Latin layouts, IME and keyboard accessibility. Native fixtures now send scan codes. The regression fails before the fix; Windows SendInput succeeds afterwards.
- **862 Node tests pass, 0 fail/skip**, including 18 new tests. Prettier and both production builds pass; Vite's existing large-chunk warning remains. Chromium web smoke passes real local addon filtering (including empty results), poster-rating visibility, playback/subtitles, encrypted backup, local account service and two-device/deferred settings at 980×680. No live provider credentials were used.
- Completed the owner's requested follow-up to #89/#91/#93: exact episode-number jumping (Arabic/Persian digits, missing/future safeguards), full selected-episode overview, compact accessible rating marks, direct audio/speed/aspect controls, and episode artwork beside the Discord cover when a known public HTTPS CDN provides it. Generic/off presence stays private; addon URLs and signed/query-bearing episode links are not shared. No new brand artwork or external assets were bundled.
- Actual browser input exposed a toast blocking the speed menu: toast text now passes pointer input through, while its close button remains interactive. MPV-only quick choices remain available in the separate HDR HUD independently of hidden main-window settings. Chromium verifies arrow/Enter navigation stays in the picker; Windows input changes actual MPV speed/aspect in both window modes. After deliberately suspending and resuming the renderer, the native recovery test waits for both renderer readiness and the embedded HUD before targeting Stop, and confirms the actual clicked DOM button.
- Actual portable playback exposed native video bounds waiting on a suspended rendering frame in an occluded main page. `surfaceReporter` coalesces RAF with a 120 ms fallback and invalidates disposed callbacks. Two regressions cover stalled frames, latest bounds, no duplicate report and disposal. Source Electron and the final portable EXE both pass `scripts/test-packaged.mjs --offline --stall-layout` with rendering frames deliberately suppressed and native visibility/size assertions retained. The pre-fix failure remains in the local evidence logs. The web filter test now waits for the actual response before checking empty results.
- Windows Electron/MPV native HUD integration passes embedded/separate window controls, actual subtitle/audio tracks, seek, volume, pause/reload/stop, keyboard input, renderer suspension/fallback and native F8 recovery. The fixture has SDR pixels: no real HDR/Dolby Vision/GPU certification. The existing Thumbnailer extracts a real JPEG via bundled MPV; its internet-source opt-in remains unchanged.
- Actual Windows TorrServer with a private local swarm passes file/path/index selection, byte/range reads, password enforcement, cancellation and shutdown. No public torrent was used.
- Built local NSIS and portable review packages. Actual portable EXE passes bundled MPV decoding/native surface/encryption checks. NSIS wizard inspection confirms all-users is enabled and cancels before Install; machine-wide installation/UAC/update is untested. Extracted both final packages: 131 core/Electron/dist files match the current source/build, both ASAR payloads are identical, and MPV matches vendor. Artifacts and logs are under `.cache/bugs-2026-10-16/`.
- Still needs real-account Simkl/AniList/Discord validation and any reporter-specific source/GPU reproduction. Importing Simkl remote resume positions into local history is not implemented. The owner authorized committing/pushing a review PR; no merge, deployment, release or issue closure is authorized or performed.

## 2026-10-15 — PR #88 review: HUD keyboard after a mouse press

- Reproduced in a real Chromium (Linux, the built `#hud` page over a stub bridge, `scripts/test-hud-keys.mjs`) on PR #88's head `3a5ae47`: after a mouse press on the volume slider, Space, F, M and Esc reached nothing (`hudKey` returned null for every key inside a slider or tab list); after a click on the panel button, Space pressed that button again and closed the panel instead of reaching the player.
- Fixed: a slider or tab list keeps only the keys it moves with, and the HUD blurs a button a pointer pressed (`pointerFocus`), so Space reaches the player; a button reached with Tab keeps Space and Enter. The same script fails on `3a5ae47` ("Space after volume") and passes on the fix, including that the clicked button still works.
- Root cause of the owner's report, read in source (not run on Windows here): Chromium's `HWNDMessageHandler::OnMouseActivate` returns `MA_NOACTIVATEANDEAT` for a window widget that cannot activate, and Electron's `focusable: false` calls `SetCanActivate(false)`, so the HUD's button-down was discarded and only the button-up arrived. Why Codex's clean Windows baseline still accepted clicks is not explained.
- **844 Node tests pass** (842 + 2 keyboard tests in `tests/hud-input.test.mjs`). Not run here: Windows, Electron, MPV; `scripts/test-player-hud.mjs` is unchanged.

## 2026-10-15 — player input after published 0.46.0

- Reviewed published v0.46.0, main `dc0b7e3`. The owner reports tooltips working while every control click is ignored. This exact persistent failure was not reproduced on the clean local profile; the earlier CDP-only checks did not test Windows activation.
- Made the HUD focusable, transfer focus only from our main/owned MPV window, forward the viewer's keyboard map through a keyboard-only IPC method, and keep F8 recovery in main ahead of a frozen renderer. Diagnostics now include HUD focusability/focus. Losing focus also releases hold-to-speed-up.
- Windows x64 Electron/MPV integration passes real SendInput clicks on subtitle/audio tabs, timeline, volume, Pause and Stop; actual keyboard volume arrows, Space, C and Escape; paused reload; embedded fullscreen and MPV's separate HDR window path. Native F8 while the HUD renderer is deliberately suspended resumes inside Riwaq at the saved position and keeps the HDR preference. The fixture contains SDR pixels: this does not certify HDR output or the owner's GPU.
- **842 Node tests pass** (839 baseline + 3 keyboard regressions). Native evidence: `.cache/hud-native-final.log`; the script records DOM down/up/click delivery for Windows input. The test raises only its own HUD above the remote host browser, verifies the HWND before each press and restores the cursor. No user profile or public stream is used.
- Source fix for review, not a new published installer. See [implementation, regression details and limits](docs/PLAYER-INPUT-2026-10-15.md).

## 2026-10-15 — PR #87 Windows and user-report audit

- **838 Node tests pass** (831 baseline + 7 regressions). Fixed late TorrServer launches after Stop, cancellable metadata/API waits and lease cleanup, stale fallback ownership after Stop/new picks, and ambiguous episode filenames. Both engines preserve path hints and refuse ambiguous or missing explicit names. See [the full report and user-issue matrix](docs/REVIEW-PR-87.md).
- Real Windows TorrServer (production-pinned SHA-256) passes full/range bytes, index/name/path mapping with duplicate episode basenames, authentication, reference counts, unavailable-torrent cancellation and shutdown. Its script uses local discovery and disables router port mapping.
- Actual Windows MPV child HWND received press/move/release messages with the HUD off; subsequent HUD volume/click/hold/menu/stop and final close remain responsive. Current source native download/profile/musical-library guards and Arabic/English checks pass. Existing embedded/separate HUD, tracks, seek, reload/freeze recovery and F8 script also passes. No real HDR colour certification or reproduction of the owner's exact hardware freeze is implied.
- Built the Windows x64 NSIS installer. Its actual all-users radio button is enabled (#86), verified by class/type and IsWindowEnabled. The automated test cancels before Install; it neither chooses all-users nor approves UAC. Machine-wide install/update remains untested here.
- Prettier, both production builds and Chromium web smoke pass. No installer was published or installed. #87 is updated for review; no issue closure, merge to main or notification delivery is inferred from these tests.
- **Review of that follow-up (72a9f59), same day:** the cancellation, ownership and TorrServer generation changes hold up; 838 tests, formatting, both builds, the web smoke and the real TorrServer script (Linux build, Codex's duplicate-name cases included) pass here, and CI is green. One regression was fixed: with a filename hint that matched nothing, both engines now refused every file, so a film whose addon sends the release name without its extension (one video beside an .nfo) no longer played; 0.45 played it. Such a name now plays the torrent's only video (`soleVideo`); an ambiguous name, or one that matches nothing in a pack of several videos, is still refused. **839 Node tests pass** (838 + 1).

## 2026-10-15 — 0.46.0: the player controls freeze (after 0.45.1)

- The owner reported that the controls still freeze during playback on 0.45.1. It was not reproduced here: no Windows desktop, MPV window or HUD window in this environment.
- **Cause found in MPV's own source (v0.41.0, the build Riwaq ships, commit 41f6a64):**
  - With `window-dragging` and `input-builtin-dragging` at their defaults (yes), a left press on MPV's window that moves 3 px (`input-dragging-deadzone`) queues `begin-vo-dragging` (`input/input.c`).
  - The window thread then runs `begin_dragging` (`video/out/w32_common.c`): `ReleaseCapture()` and `SendMessage(WM_NCLBUTTONDOWN, HTCAPTION)`, which enters Windows' modal move loop on MPV's window. It is not skipped for an embedded (`--wid`) window, only in MPV's own full screen.
  - It starts asynchronously (a voctrl sets `start_dragging`, read at the next window message), so it can begin after the button is already up; the loop then holds the mouse until another click.
  - MPV's window is a child of Riwaq's surface, and a cross-thread (here cross-process) parent/child relationship attaches the two threads' input queues (Raymond Chen, "Is it legal to have a cross-process parent/child or owner/owned window relationship?"). While the loop runs, Riwaq's windows, the HUD included, get no mouse input. Firefox saw its whole window hang through the same attachment with plugin windows (bug 818059).
  - A press reaches MPV whenever the HUD does not cover the picture: the first moments of each viewing, before the HUD's first heartbeat; the theater layout; the HUD turned off; and the HUD hidden after a missed heartbeat.
- **Fix:** MPV gets `--window-dragging=no`, in Riwaq's window and in its own. In 0.41 that switch stops both the voctrl path (`mp_input_test_dragging`) and the built-in dragging (`dragging_button_down` needs it). `--input-builtin-dragging` is not passed: mpv 0.37 (installed here) refuses it with "option not found" and would not start, and a viewer may choose an older MPV. mpv 0.37 accepted `--window-dragging=no` and played a test source.
- **Less work in main on every player update** (measured with a synthetic heavy library: 2,000 library titles, 800 progress records, 1,000 list entries, 15 addons, 3 profiles):
  - the saved state is 5.2 MB of JSON: `JSON.stringify` alone took 20 ms warm (285 ms cold) on this machine, before DPAPI and the file write, every 5 s during a viewing. A position alone is now written at most every 20 s (`persistProgress`); any other change, the end of a viewing and quitting write it at once;
  - the public state is 1.3 MB per window and went to both windows every 5 s (about 12 ms to serialize each). Now at most every 30 s during a viewing and once at its end; the HUD gets settings and progress only (0.4 MB here);
  - `demuxer-cache-time`, `cache-buffering-state` and `video-bitrate` were published at once on every report (MPV reports the cache every 0.25 s while it fills), each time re-placing the HUD window and resending the player state to both pages. They are coalesced with the position now (a test: 80 reports in a burst give 2 updates, and `paused-for-cache` still goes out at once);
  - `placeHud` calls `setBounds` only when the rectangle changed, and its 400 ms timer runs only for MPV's own window;
  - Discord presence was written on every player update; it is now written only when it changed (`samePresence`).
- **831 Node tests pass** (825 + 6 in `tests/controls-freeze.test.mjs`; two older tests updated for the new code shape).
- **Not run:** any of it on Windows. Not tried: detaching the input queues (`AttachThreadInput(…, FALSE)`) after MPV's window appears; Firefox reverted that for a focus regression. If a freeze remains with the HUD covering the picture, that and a main-process stall trace are the next steps.

## 2026-10-15 — 0.46.0: torrents that reach more peers, TorrServer as a fallback, all-users install

- **Issue #86 (installer):** the screenshot shows electron-builder's assisted installer with "Anyone who uses this computer (all users) (must run as admin)" greyed out. electron-builder's `multiUserUi.nsh` disables that choice when `allowElevation` is false, which Riwaq's config had. It is now true; `perMachine` stays false, so the per-user default is unchanged. The NSIS installer was not built or run here (no Windows): the change is checked against electron-builder's template and by a test of the config, not by installing.
- **825 Node tests pass** (806 + 19). New or changed:
  - the built-in engine: public trackers (HTTPS included) added once beside the addon's own, DHT routers and saved nodes (cleaned, at most 200, written on close), asking again every 30 s while a torrent has fewer than 40 peers and never after close, router ports only with `torrentIncoming`, offline tests asking nobody, the network check's shape, a pack's file by the addon's name over a real two-file local swarm, and the engine process restarting when incoming peers change;
  - TorrServer: the pin (one upstream file, size, SHA-256), its settings file (every field TorrServer 145.1 keeps; Bonjour, LAN discovery and DLNA off), the file mapping through TorrServer's sorted ids (Ep2 before Ep10) and its refusal to guess, a protocol-faithful fake run (fixed argv on 127.0.0.1 with `-a`, no inherited environment, a random password outside the stream address, MPV's address without the password, counted releases, idle stop), restarts for new settings only when nothing plays, refusal of a TorrServer that runs open or ignores the settings, a changed file deleted before it runs, and downloads that follow only GitHub's release hosts and keep only the pinned bytes;
  - main: the fallback only for a dead built-in torrent with the setting on and TorrServer installed, the built-in address failing meanwhile not starting the next source, a cancelled attempt ending the chain, the engine choice unreachable from IPC, TorrServer's torrents watched and released, the Settings room lock on install and remove.
- **The real TorrServer, MatriX.145.1 Linux build, against a local swarm** (`node scripts/test-torrserver.mjs`): a WebTorrent seeder shared two episodes through a tracker on 127.0.0.1, and Riwaq's `TorrServerHost` started the program, which read Riwaq's settings and had the metadata in about 1.3 s. By index (mapped through the torrent's own file list) and by name, it served the right episode byte for byte, and a byte range too. An index it could not map was refused. Requests without the password got 401 (add, shutdown). A torrent stayed while another viewing held it and was gone (401) after the last. The program stopped with no process left. This run found two defects that the fake had not: a property shadowing `release()`, and a failed start dropping a torrent another viewing still used (now counted).
- The Windows binary pinned for download (63,547,904 bytes, SHA-256 `d8bf93ab…51ed`) and the Linux one were downloaded from the MatriX.145.1 release; Go's build information in both names `vcs.revision=5b294b0b…`, the tag's commit. MatriX.145.1 (2026-09-30) was chosen over 145.2–146.2 (2026-10-04 to 2026-10-14) for age; 145.2 adds a large SSL rework.
- TorrServer's own network behaviour, read in its source and seen in the run: it resolves themoviedb.org at start (falling back to public DNS servers if the system's fails), looks up the public IPv4 address (icanhazip.com, OpenDNS) for 3 s, and fetches ngosang tracker lists from GitHub mirrors. Bonjour advertising and LAN peer discovery are on by default; the run without Riwaq's settings file showed both, and with it neither.
- **Chromium, mock bridge, the P2P page in Arabic and English at 980×680 and 1440×900:** the incoming-peers switch, the network check (DHT nodes, UDP, HTTPS, incoming, and the "applies from the next viewing" note), and the TorrServer card not installed, downloading (42%) and installed. No page errors, no horizontal overflow, no Arabic left in English. A bidi fault in "شبكة DHT: 148 عقدة" and "(GPL-3.0)" breaking at its hyphen were fixed after the first render.
- `npm run check`, `npm run build`, `npm run build:web` and `node scripts/test-web.mjs` pass.
- **Not run:** Windows; a real router's UPnP/NAT-PMP; a public swarm or the public trackers (this environment's proxy blocks BitTorrent and UDP); TorrServer on Windows, its firewall prompt, or a fallback during a real viewing with MPV; the all-users install.

## 2026-10-14 — 0.45.1: the player menu no longer holds the controls

- The owner reported that, on 0.45.0, every button froze once a title played. It was not reproduced here: this environment has no Windows desktop, MPV window or HUD window.
- 0.45.0 had added the only native OS menu over the video: an Electron `Menu.popup` owned by the non-focusable HUD, or sitting under MPV's always-on-top True HDR window, opened from every right click on the picture. A Windows menu that opens out of sight keeps every click until it closes, which matches the report.
- Harbor, Nuvio HTPC and Stremio Community, read the same day, draw their player menus in the page over the video and never use a native menu (docs/REFERENCE-REVIEW.md).
- 0.45.1 removes the native menu (`Menu` is no longer imported by main) and draws an HTML menu in the HUD and the theater.
- A Chromium render of 0.44.1 and 0.45.0 (100 rows × 60 titles, four player updates a second for 6 s) found no main-window slowdown during playback (no long tasks either way), so the home page re-rendering is not the cause.
- **806 Node tests pass** (805 + 1). The menu test now requires the magnet-only copy inside `playbackAction` and the same-viewing check. A new test requires:
  - no native menu in main;
  - MPV's right click turned into the HTML menu;
  - both methods in the HUD and preload allowlists;
  - both pages rendering `PlayerMenu` without calling the menu directly;
  - capture-phase outside-press closing;
  - the theater hiding the native picture while the menu is open.
- **Chromium, mock bridge, the HUD page in Arabic and English (1280×720):**
  - a right click opens six items at the pointer, inside the window;
  - the screenshot item sends `playbackAction` for this video and closes the menu;
  - a click elsewhere closes it without pausing, and a later click on the picture pauses;
  - a control button still sends its command;
  - `hudCommand {type: "menu"}` (MPV's own right click) opens the same menu;
  - no page errors.
- **Theater:**
  - the menu shows five items with download disabled, as the options asked;
  - the native picture is reported hidden while it is open and shown again after;
  - Escape closes it without sending stop;
  - `playerRequest {type: "menu"}` opens it.
- `scripts/test-review083-native.mjs` now drives the HTML menu: a real right click, no copy item for a direct source, a closing click that does not pause, and downloading through `playbackAction`. It has not been run yet: it needs Windows.

## 2026-10-14 — final #83 download review: deletion retry and episode identity

- **805 Node tests pass** (801 + 4). Profile cleanup now reports a persistent delete failure, keeps the profile and undeleted records, saves completed cleanup progress for restart/retry, refuses a playing file and serializes offline operations during deletion. Tests cover locked-file failure, recovery from saved state, another profile's files and concurrent actions.
- Download records keep only bounded episode season/number/title; metadata links and full video lists are dropped. Tests cover a real disk download/restart, legacy IDs, opaque IDs, season 0, malformed stored fields and English season/episode formatting. Movies do not acquire episode numbers.
- Native Electron/MPV script adds a main-IPC deletion failure with an injected EPERM syscall, preserving the downloaded video's record, its profile and an imported WAV music library. It also downloads two episodes over local HTTP and verifies distinct Arabic/English labels and original titles. Uses isolated data; no user file or public announcement touched.
- Desktop/web builds and Prettier pass. See [the final download review](docs/REVIEW-PR-83.md). These are source changes for review on #83; no merge to main, installer or release is performed here.

## 2026-10-14 — #84 merged into #83, review findings fixed

- PR #84 was merged into #83's branch (`54b487c`), then reviewed. Fixed there: the menu copies only a torrent's magnet (a direct URL may carry a debrid or home-server token); a `{cancelled: true}` play no longer closes the sources, opens the theater or advances autoplay; removing a profile stops its download and deletes its files and records (`forgetProfile`); the quiet interface switch uses the standard toggle.
- **801 Node tests pass** (798 + 3 in `tests/review083.test.mjs`): `forgetProfile` with a running job (aborted, files and records gone), the magnet-only copy and the cancelled guards in Details and App, and that `play()` checks its request after every awaited step before `player.start(` and that Stop, profile switch, profile lock and quit cancel it. `tests/performance.test.mjs` now expects the cancelled guard before the sources close.
- `npm run check`, desktop and web builds and the Chromium web smoke (local addon and account fixtures) pass on this run.
- Not run again after these fixes: Codex's Windows fixtures (`scripts/test-review083-native.mjs` now expects no copy item for a direct source and clicks the toggle by role). No installer, release or public swarm.

## 2026-10-14 — follow-up audit of PR #83 (source, not released)

- Baseline #83: 789 Node tests. Follow-up: **798 passed**, Prettier and desktop/web builds passed.
- Reproduced Stop during deferred engine URL preparation against #83's exact main; the follow-up cancels the request and keeps MPV inactive. Playback tickets also cover live/offline starts, profile changes/locks and shutdown. Failed/cancelled next-source attempts return false; torrent start polling is single-flight.
- Actual Windows Electron/MPV fixtures passed volume drag/keys, picture click and hold/release, a real native right-click menu (programmatic item selection), copy source, HTTP download, playback from disk while source returns 503, delete protection, post-stop deletion and closing during playback with MPV exiting. Basic/advanced and quiet UI passed Arabic/English at 980×680.
- Existing native HUD integration passed embedded and separate modes, panels, seeks, reload/recovery and F8. A repeat F8 run timed out because the HTTP fixture could not seek (MPV log: stream not seekable). The fixture now answers byte ranges; this is a test-source correction, not a new F8 production fix. No actual HDR colour validation is inferred from an SDR fixture labelled HDR.
- Chromium web smoke passed with local addon/account fixtures; current bundle-size warning remains. Arabic advanced-navigation PNG bytes match before/after enabling the new screen CSS; new basic/download screens intentionally differ. No new installer, release, announcement, public swarm or real provider account tested/published here.
- Every user request and implementation limit is mapped in [REVIEW-PR-83.md](docs/REVIEW-PR-83.md). The earlier 0.45 section below records #83's original author's checks, before this Windows follow-up.

## 2026-10-14 — 0.45.0: issue #82 (a user's report on 0.44.1)

- The report's screenshots name the crash: "A JavaScript error occurred in the main process: TypeError: Object has been destroyed at WebContents.send ← emit ← Player.onState ← Player.setOverlay ← BrowserWindow". Main's `emit` checked the window but not its contents; while the window closes, its contents go first and the owned HUD's `closed` handler reports the viewing to them. Every send now goes through `sendTo`. A static test keeps one `webContents.send(` in main. The close itself was not reproduced here (no Windows).
- **789 Node tests pass** (782 + 7). New or extended:
  - The real offline local swarm reports a torrent's start: before a peer, no metadata and no bytes; after the reads, metadata and every byte counted. Through the engine's own process (`TorrentHost.status`), only `bytes,down,metadata,peers` cross.
  - `torrentDead`: nothing at 40 s gives way; peers with the details but no data count the same; any data is slow, not dead. `startLine` in both languages.
  - Main watches only built-in torrents, ends the watch with the viewing or the torrent, tries the next source, and stops with a sentence when there is none.
  - The Player publishes a torrent status only during a viewing.
  - Volume mapping: 100% fills the main part, round trips for maxima 100–600, and the near miss at 100%. Both players use the shared slider.
  - input.conf: `MBTN_LEFT cycle pause` is the first binding, so a viewer's own click binding wins.
  - The JSX runtime translates a fragment's text, and keeps unchanged props.
  - Credits ask Wikidata for `ar,en` labels in Arabic and `en,ar` in English, and nothing else.
  - Continue watching: `dismiss` stamps every record of the title, keeps the progress, survives a backup restore, and the next viewing brings the title back.
  - The root-class test covers `rowarrows-*`.
- **Chromium, mock bridge, Arabic and English, 980×680 and 1440×900:**
  - HUD: the torrent line under the loading text ("12 مشاركاً · 1.5 م.ب/ث", "12 peers · 1.5 MB/s").
  - The volume slider: 100% fills 75% of the track. Dragging from 20% to 50% shows 67 at once, sends 4 commands, and never pauses. The right arrow adds 5.
  - Home: a shelf's arrows sit side by side beside its heading, in the right direction for each language, scroll the row, and no arrow sits over the posters.
  - The continue card's ✕ sends `dismiss` and the card goes. The banner's ✕ hides it.
  - The interface language opens from Appearance.
  - The title gallery reads fully in English: "Backdrops 2 · Posters 2 · Logos 1 · Fan art 0", "For a bigger gallery, add your free TMDB and Fanart.tv keys.", "5 images from the title's addon and Metahub."
  - No page errors and no horizontal overflow.
- Not done: Windows (closing during a viewing, a real dead torrent, the slider in the real HUD window, MPV's click), a public swarm, and an Arabic pixel comparison: the row arrows, volume bar and timeline change the Arabic screens on purpose. Downloads for offline viewing, a right-click menu in the player, simpler settings and a standalone mode are not in this release. Stremio's server.js still may not be bundled.

## 2026-10-13 — 0.44.1: owner devices (the public app as the notice tool on chosen devices)

- The owner asked how to turn the public app into the admin app, choosing which devices may. 0.44.0 had no way, so owner devices were built: `electron/owner.mjs`, `src/components/OwnerTools.jsx`, and the publisher moved from `admin/github.mjs` to `core/notice-publisher.mjs` (Admin extends it with its releases list).
- **782 Node tests pass** (775 + 7, `tests/owner.test.mjs`), with GitHub mocked:
  - Only a token GitHub answers for as ABADIOSA with push access activates a device. Another account, no write access and a 401 are refused, and nothing is written.
  - The sealed file never holds the token as text, and the state returned to the interface never holds it.
  - A restart reopens a remembered device without any GitHub request until the tools open.
  - A refused token (401) deletes `owner.bin`. A network failure keeps it. "Cancel this device" deletes it.
  - Session-only keeps no file, and without Windows encryption remembering is refused.
  - Publishing needs a preview, its nonce and the native "yes". A "no" sends no PUT, and the one PUT goes to `announcements/feed.json`.
  - Wiring: no `owner*` method is in the HUD's bridge; the actions are behind the Settings lock; all seven are desktop-only on the web; GitHub's token page is the only page opened; `owner.bin` is read by no backup, account, client or diagnostic module; the seven-tap entry is skipped on the web.
- `tests/admin-private.test.mjs` still passes: Admin's own tools (`admin/`) stay out of the viewer package, the site and every workflow. The built `dist/` and `dist-web/` contain neither Admin code nor the publisher; only `electron/owner.mjs` imports it on the viewer side.
- **Chromium, mock bridge, Arabic and English at 980×680 and 1440×900:**
  - Six taps on the version badge open nothing; the seventh opens the owner tools.
  - Activation, the composer, the preview and the publication all render, with one publish call.
  - The "Owner tools" button appears next to the badge afterwards.
  - No page errors, no horizontal overflow in the dialog, and no Arabic left in the English screens.
  - The text areas were restyled to match the inputs after the first screenshots.
- Prettier, both Vite builds and the Chromium web smoke pass.
- Not run here: Windows (safeStorage/DPAPI sealing of `owner.bin`, the native confirmation dialog), a real fine-grained token against GitHub, and a real publication.

## 2026-10-13 — 0.44.0: PRs #78 and #79 with the second review, Admin kept private

- The owner asked that the Admin app reach nobody else before merging. Checked:
  - The viewer package's `build.files` takes only `dist/`, `electron/`, `core/`, `assets/` and three root files, so `admin/` is never packaged.
  - No file under `src/`, `electron/`, `core/` or `web/` imports `admin/`, and neither Vite config mentions it. The built `dist/` and `dist-web/` contain no Admin code.
  - The release workflow attaches only `release/*.exe`, `SHA256SUMS.txt` and `riwaq-update.json`.
- **The one leak found:** `.github/workflows/admin.yml` (from #79) built Admin and uploaded it as an Actions artifact, which any signed-in GitHub account can download from a public repository. It had never run (no runs, no artifacts). It was deleted before merging. Admin is now built only on the owner's machine.
- `tests/admin-private.test.mjs` (4 tests) fails on any packaged path outside the viewer's folders, any viewer or Vite import of `admin/`, any workflow that builds, uploads or names Admin, a release step that attaches anything else, or an Admin that stops refusing accounts other than ABADIOSA with push access. Run against the tree with `admin.yml` still present, the workflow test failed, as it should.
- **775 Node tests pass** (771 + 4). Prettier, both Vite builds and the Chromium web smoke pass.
- The Admin source stays readable in the public repository like the rest of Riwaq. It holds no keys, and publishing still needs the owner's token.

## 2026-10-13 — second review of PRs #78 and #79 (source, unreleased)

- Read both PRs and ran their tests on #79's head (766 pass). Four defects and one listed opportunity were handled on top of them; details in [docs/REVIEW-2026-10-13-PLAYER.md](docs/REVIEW-2026-10-13-PLAYER.md).
- **771 Node tests pass** (766 + 5). Prettier, both Vite builds and the Chromium web smoke pass. New tests:
  - `HudHealth.alive`: the HUD layout holds through a new viewing's first report and through a reload, a mismatched report never extends the grace, and a silent or frozen page loses the layout after 3.5 s. Main drives `setOverlay` from it.
  - F8 inside Riwaq's window sends `reloadControls` and never calls `restartSafe`. Main closes and recreates the HUD for it.
  - The admin's releases call uses `RELEASES_LIMIT` (2 MiB, read without the owner's token) while other admin calls keep 256 KiB. Measured on GitHub: ten releases were 206,858 bytes at 0.43.1, each new release adding about 12 KB net.
  - Main and the web bridge pass a notice's link through `announcementLink` before opening it.
  - The full diagnostic's `player-controls` check: skip without a source, ok with no viewing, ok with the HUD turned off and with the picture hidden behind another page, and warn when the HUD has not reported or does not cover MPV's own window.
- Checked against GitHub: the `X-GitHub-Api-Version: 2026-03-10` header the admin sends is accepted, while an invented version is refused with 400.
- Not run here: Windows (the layout at viewing start, F8 inside Riwaq's window, the new diagnostic check on a real viewing) and any real publication.

## 2026-10-13 — separate Admin and viewer inbox foundation (unreleased)

- Based on the player-review source `cff8c86b005ef6d08c4f9d9d9c9446ce6a8fae61` (PR #78, still unmerged during implementation). No viewer version bump, public release, real announcement or real publishing-token use in these checks. Setup and scope: [docs/ADMIN.md](docs/ADMIN.md).
- **766 Node tests pass** (753 + 13). Announcement tests cover schema/text/size/link rejection, duplicate IDs, platform/time/semver targeting, cached read state, exclusion from account/backup payloads, offline retention, single-flight/throttled fetching, opt-out with a late response, stream cancellation, owner verification, preview-only writes, conditional SHA conflicts without retry, consumed/expired previews, serialized UTF-8 feed size after retention pruning, fixed task commands, secret-free child environments and package/bridge boundaries. Prettier and both production Vite builds pass.
- `scripts/test-admin.mjs` passes on Windows with actual Electron, renderer and IPC. GitHub and native chooser use fixtures. Draft save/reload, session-only owner connection, cleared token input, edit invalidation, manual native confirmation, mock conditional write, release listing, native checkout selection and real Node/Vite build work. The launch uses the chosen checkout's Electron executable, passes the selected source path and assigns an Admin sandbox; a test bootstrap injects offline fetch fixtures into the actual Riwaq main and records its real data path and windows before normal quit. It verifies sandbox ownership, not a second installed production profile.
- The same native smoke exercises Riwaq's actual inbox IPC, fetch, unread badge, mark-all-read and reception toggle. Arabic/English screenshots at 980×680 were inspected, with no page errors or horizontal overflow. An Arabic shell pixel comparison with the new bell hidden/visible finds **zero changed pixels outside the topbar**; this isolates the intended bell/header reflow, not a full prior-release visual baseline.
- Chromium web smoke passes with the feed intercepted as a local fixture: inbox render/read state, real local video/subtitles, encrypted store, one-tab lock, reload, cross-edition backup, two-device accounts and deferred sync still work. No external feed is published or contacted by this smoke.
- `npm run package:admin` produces the separate Windows portable executable. The admin ASAR contains 13 entries and **no node_modules, MPV, viewer main or signing key**. Its unpacked packaged executable and the actual portable wrapper both pass startup, real main/preload IPC, local draft save and restore on relaunch with no credential or broadcast (`scripts/test-admin-package.mjs`). The portable wrapper is controlled via its actual renderer/CDP because Playwright's Electron main-process hook times out through NSIS; this is not an application startup failure. Files and screenshots are local ignored build artifacts.
- Limits: live GitHub publishing with the owner's real token/branch policy, CDN delivery timing, a new viewer installer/upgrade, OS/background push and delivery receipts are not verified or supplied by this foundation. Reception requires this source change to be released and the client/site open; currently published 0.43.1 has no inbox. Admin source testing requires Node 24, Git and a trusted installed checkout; it is not a full IDE or automatic branch/update installer. The previous player/HDR verification limits remain unchanged.

## 2026-10-13 — review after 0.43.1: missing controls and torrent shutdown (source, unreleased)

- Base `1a672ba38a688f3110ebc375fafc4b89ea9a51a8` (main after PR #77). The user's latest-version report had True HDR on and no subtitle/audio menus, timeline or exit button. On Windows a paused HUD reload reproduced an idle page with zero buttons; it now hydrates the current viewing and reports a bounded heartbeat before replacing fallback controls. Details: [docs/REVIEW-2026-10-13-PLAYER.md](docs/REVIEW-2026-10-13-PLAYER.md).
- **753 Node tests pass** (746 + 7): HUD heartbeat ownership/expiry/reset, Escape in a separate viewing with Riwaq behind it still full screen, F8's per-viewing recovery preserving saved HDR preferences, close with a stalled HTTP reader, a late engine start after stop, failed port-send cleanup and bounded unresponsive-process shutdown. The Escape, stalled reader and late start cases fail against the unchanged base modules and pass here. Formatting and both Vite builds pass.
- `scripts/test-player-hud.mjs` passed on Windows with real Electron/MPV and local fixtures: embedded and separate windows; subtitle/audio panels clicked; actual audio and subtitle tracks; timeline seek and its visible clock; paused reload hydration; Stop clicked. Pausing the HUD's JavaScript with the debugger makes readiness/coverage/visibility fall away, restoring fallback, then recovery succeeds after resume. The recovery command mapped to F8 resumes inside Riwaq from the saved position without changing its saved True HDR preference. New `diagnostics.controls` reports readiness, visibility, coverage and separate-window rectangle.
- `scripts/test-packaged.mjs --source --offline` passes: startup, DPAPI, actual MPV video decoding, visible native output covering the surface, both picture-recovery stages and stop. The Chromium web smoke passes (playback, subtitles, encrypted store, cross-edition backup, two-device accounts and deferred sync).
- Bounds: the HUD test uses a locally encoded SDR fixture labelled HDR to select the separate-window path. Its screenshots show the transparent controls renderer, not composited HDR output. This is Windows source validation, not a new installer or a certified HDR/GPU result. The user's original media/display, public torrent swarms, installed-engine playback and an upgrade remain unverified. F8 converts HDR to SDR for that viewing only; the normal HDR setting is unchanged. No release published.

## 2026-10-13 — 0.43.1: Riwaq's HUD over MPV's true-HDR window

- The report: a screenshot after 0.43.0 showing MPV's own full-screen window with MPV's bottom-bar controller instead of Riwaq's HUD. The cause was read from the code, not from the viewer's settings. `separateWindow` opens MPV's own window only with `hdrMode: "window"` ("True HDR") and an HDR source, and `parseStream` marks `2160p…DV.HDR` torrent names as HDR (checked). Before 0.43.0 torrents did not play on that machine, so 4K HDR/DV torrents ranked first only now.
- **746 Node tests pass** (743 + 3). Prettier, both Vite builds and the Chromium web smoke pass. Changed and new tests in `tests/player-tuning.test.mjs`:
  - `hudVisible` shows the HUD over MPV's window without an embedded surface. It still hides it with the overlay off, in the mini player, when minimised and with no viewing. An embedded viewing still needs its surface.
  - MPV's controller is `auto` until `setCovered(true)`, `never` while covered, and `auto` again when the HUD goes. Inside Riwaq's window the old rule is unchanged.
  - The HUD's `fullscreen` command and the full screen key cycle MPV's own full screen there, never Riwaq's window. Esc still stops.
  - `separateRect`: DIP conversion of the client area, negative coordinates for a monitor on the left, and null when the window is not found, minimised, hidden or too small. `SEPARATE_HIDDEN` holds the mini player, settings and full screen buttons.
  - Wiring: main looks MPV's window up by `player.child.pid`, converts with `screen.screenToDipRect`, sets the HUD always on top (`screen-saver`), calls `moveTop()`, reports `setCovered`, and follows the window every 400 ms. `video-host.mjs` finds class `mpv` windows with `FindWindowExW`, matches them with `GetWindowThreadProcessId`, and never moves or restyles them. The HUD page hides `SEPARATE_HIDDEN` controls only over MPV's window.
- Headless Chromium, the built HUD page (`#hud`) with a mock bridge, Arabic and English: inside Riwaq's window 12 buttons, including the mini player, settings and full screen. Over MPV's window (`separate: true`, 1920×1080) 9 buttons, with those three left out. A double click on the picture asks for full screen in both cases. No page errors, no horizontal overflow.
- koffi on Linux parsed the six new Win32 prototypes (`koffi.proto`). Against libc it also confirmed what the lookup relies on: one-element arrays and `_Inout_` struct objects are filled in, and a null pointer is falsy. `user32.dll` itself cannot be loaded here.
- Not run here:
  - No Windows run: finding MPV's window, the HUD staying above MPV's always-on-top full screen window, and pointer hiding over it were not seen on a machine.
  - No HDR display: that HDR stays intact with a transparent window composed over MPV's swapchain is expected from how Windows composes HDR, but was not seen.

## 2026-10-13 — 0.43.0: a built-in torrent engine and guided Stremio Service setup

- **Option 1 (bundling Stremio's server.js) was rejected on its licence, not tried.** Stremio's lead developer wrote in Stremio/stremio-shell#435 (May 2025) that server.js "includes proprietary code and is not meant to be used / distributed outside of an official Stremio app". The MIT re-implementations found (stremio-server-go, stremio-native/stream-server) are early and listen on every interface without authentication by default. Riwaq neither bundles nor downloads server.js.
- **743 Node tests pass** (731 + 12). Prettier, the desktop and web Vite builds, and `node scripts/test-web.mjs` (the Chromium web smoke, with the account service) pass.
- `tests/torrent-engine.test.mjs` (12 tests):
  - The pure rules: engine choice, options (whole bytes per second, as WebTorrent requires), trackers and magnets, file choice, byte ranges, cache pruning (empty folders first, then the oldest, never one in use) and public stats.
  - A real local swarm with no internet: a WebTorrent seeder and the engine on the same machine, DHT and trackers off, the peer added directly. The engine serves byte ranges, HEAD, a 416 for an impossible range and the whole file, and the bytes match the seeded file.
  - The HTTP server refuses a foreign Host header (403), other methods (405), a wrong token or unknown hash (404), and metadata that never arrives (504).
  - A release deletes a title's pieces after the grace period with the "viewing" cache; a size cache keeps them, and "clear" empties it.
  - `TorrentHost` with the real host module behind a fake `parentPort` and a local bittorrent-tracker: start, play, stats, release, and a crashed process started again on the next play.
  - Wiring: uTP, LSD, UPnP and NAT-PMP off, 127.0.0.1 only, the `ask`/`auto`/`builtin` choice, `NEEDS_ENGINE` thrown by main and the web bridge and caught by App (play and autoplay), the utility-process fork, release when the viewing ends, the replay guard (a replay of the same torrent keeps it), seek previews counting the engine as remote, stop on quit, the fixed Stremio Service download page, settings applied live, `serviceUp` refusing redirects, the preload allowlist and the default `ask`.
- Electron on Linux (xvfb, Electron's own Linux build): `utilityProcess` started `electron/torrent-host.mjs`, WebTorrent and its native modules loaded, and the first 1 MiB range of a locally seeded file arrived correct in 1.2 s. The cache folder was empty after stop. With uTP on, the same check took 42 s (each connection stalled about 40 s before TCP took over), which is why uTP is off.
- Throughput on the local swarm: about 6.9 MB/s with the balanced profile; the calm profile held at its 1.6 MB/s cap.
- Headless Chromium against the built interface with a mock bridge, Arabic and English:
  - The torrent guide: "use the built-in engine" saves `auto` and plays the same source again; Stremio Service found by the 3-second check plays it again; on the web only the Stremio Service option is offered.
  - The P2P engine settings card in both languages.
  - No page errors and no horizontal overflow.
- Windows packaging dry run from Linux (`electron-builder --dir --win` with the repository config, minus `electronDist`): the native `.node` files land in `app.asar.unpacked` and only `win32-x64` prebuilds remain. `app.asar` grows from 38 to 61 MB and `app.asar.unpacked` from 2 to 12 MB (`node_datachannel.node` is 9 MB); compressed with 7-Zip, the app files grow from 2.3 to 7.1 MB.
- The release run (Windows runner, Node 24, before packaging): all 743 tests passed, including the 12 engine tests. So WebTorrent loaded node-datachannel's Windows binary under Node, the offline local swarm streamed byte-identical ranges, and released pieces were deleted from a Windows disk. The published portable copy carries Windows PE binaries for node-datachannel and utp-native in `app.asar.unpacked` (with bufferutil, utf-8-validate and fs-native-extensions), no other platform's prebuilds, and the engine files in `app.asar`. The installer is 149.2 MB against 143.1 MB for 0.42.0.
- Not run here:
  - No Windows desktop run: the engine inside a packaged Electron build on Windows, Windows Firewall's first-run prompt, and MPV playing from the engine.
  - No public swarm or real addon torrent: DHT and public trackers were never contacted, so start-up time and speed on real torrents are unmeasured.
  - No real Stremio Service: its download page is blocked from this environment, and the guide's detection ran against a mock.

## 2026-10-12 — 0.42.0: English interface and issue #74

- **731 Node tests pass** (706 + 25). Prettier, the desktop and web Vite builds, and `node scripts/test-web.mjs` (the Chromium web smoke, with the account service) pass.
- New and changed tests:
  - `tests/i18n.test.mjs`:
    - Every Arabic string in `src/` and in `core/`, `electron/` and `web/` has English. Coverage counts only translations that leave no Arabic; short patterns such as «لون {1}» used to count as covering whole sentences, and 227 such sentences were found and given English. The exceptions are listed: the copied diagnostic report stays Arabic, folding-table letters and the clock's ص/م.
    - The dictionary is well formed: placeholders match, no Arabic or Arabic quote marks in English, every pattern keeps Arabic words of its own, and no two patterns with the same words say different things.
    - Number placeholders match numbers only. A pattern that translates fully beats one that leaves Arabic. Lines split at « · ». Quote marks beside an expression become English ones. The JSX runtime translates host elements only and skips `translate="no"`.
    - The setting survives `safeSettings`. Settings search knows every page in English. Main's dialog titles go through `t()`, and Discord presence speaks the interface language.
    - Layout CSS uses logical sides outside the elements forced to `direction: ltr`. Against the CSS from before the change, the same check finds 64 physical declarations in `styles.css` alone.
  - `tests/whats-new.test.mjs`: the newest release has an English block of the same length, and English shows only releases that have one.
  - `tests/resume.test.mjs` (from the #74 commit): exact key, same addon and group, gone, and external links never started.
- Headless Chromium against the built interface with a mock bridge:
  - English, riwaq and classic styles, 980×680 and 1440×900: home, Discover, library, title page, settings (theme, video, sources, window, language, player, ambience) and the HUD. No page errors, no horizontal overflow, and no Arabic left except title data from the fixture and «العربية» in the language picker.
  - Arabic: 34 screens (both styles, both sizes, home, Discover, library, title page and five settings pages) were taken before and after the CSS change with a fixed clock and compared pixel by pixel: no difference. A first pass found Latin titles on Arabic cards moving left (`text-align: start` follows `dir="auto"`); `--align-start` fixed it before the final comparison.
  - Continue watching (#74), four cases: the saved key plays with no list; a changed link plays the closest offer from the same addon; a source that is gone opens the sources window with a notice; with the setting off, nothing starts. During every resume the theme song is fetched for its button but never plays. A normal open plays it once with the first-time hint, and pressing Play pauses it and opens the sources window.
- The web edition with its real bridge and core in Chromium: Arabic to English through Settings, kept across a reload from the encrypted store, the web pill and the language page following, and back to Arabic. No page errors.
- Not run here:
  - No Windows run. The English interface, save dialogs, the window title, MPV's on-screen message and the sign-in result pages in English were not seen on a real machine.
  - No Discord client.
  - No real addon streams for the resume flow; its stream objects were built in the shape `core/client.mjs` returns.

## 2026-10-12 — 0.41.0: release merge (PR #68, deferral fix, README)

- PR #68 (account timing and playback-safe sync) was merged into main first, then main into this branch. The only conflict was this file, and both sides were kept.
- Deferral fix (`core/account.mjs` `sync`): while a remote change waits for the video, `sync()` makes no request.
  - Before, the revision was not advanced while deferred, so every save, timer pull, nudge and flush downloaded and decrypted the whole envelope again only to defer again.
  - The new test counted 4 extra requests on the old code and none with the fix. After the video ends one sync applies the change and the other device receives the local addition.
- **706 Node tests pass** (691 + 14 from #68 + 1). Prettier and both Vite builds pass.
- The first release run ([38261939133](https://github.com/ABADIOSA/riwaq/actions/runs/38261939133)) failed in `npm test` on Windows before anything was built or published. One shader test compared player paths with a `/data/...` prefix, but the player joins with `node:path`, which uses backslashes on Windows; the application was right. The test now joins its expected prefix the same way. Running the player tests with `node:path` redirected to `path.win32` reproduced the failure with the old assertion and passes with the new one. The AniList, presence, integrations and audio-tag tests also pass under that redirect.
- README.md is now a short bilingual (Arabic, English) page under the app logo, covering 0.41.0 only. The former README moved unchanged to docs/CHANGELOG.md, with relative links re-pointed. The README's settings page names were checked against the app; one wrong name («مكتبة البيانات») was corrected to «مزوّدو البيانات الوصفية». GitHub's markdown renderer is not reachable from here, so the page was not rendered.

## 2026-10-12 — 0.41.0: issues #69–#71 (Simkl V2, Discord, shaders, AniList)

- **691 Node tests pass** (658 + 33). Prettier and the desktop and web Vite builds pass.
- New and changed tests:
  - `tests/integrations.test.mjs` (Simkl AUTH V2): device code, pending and slow-down answers, then a token. Expired or refused tokens refresh once at a time. A refused refresh keeps the client ID. A V2 client sent to the PIN reads in Arabic. The V1 mock now answers the device endpoint with 401 `invalid_client`, as Simkl does.
  - `tests/presence.test.mjs` (Discord): the Watching activity, episode line, poster and icon, IMDb button, timestamps (none when paused, start only for live), field lengths and the generic mode.
  - `tests/shaders.test.mjs`:
    - The Anime4K chains are compared file by file with Anime4K's own `GLSL_Windows_High-end`/`Low-end` `input.conf` templates, fetched from raw.githubusercontent.com here.
    - Shader file names refuse folders and traversal. Presets resolve from a pack, or from a folder that holds every file. The anime scope, forced picks, the viewer's chain and the legacy single file are covered.
    - `fetchPinned` refuses other hosts, plain HTTP, credentials, a wrong size and a wrong digest. `zipFiles` keeps only wanted flat names.
    - The store: a failed download leaves no folder, a stale marker counts as not installed, and the folder scan keeps files only. Live switching and the shader key work, compatibility mode plays nothing, and a Settings change reaches the running viewing once.
  - `tests/anilist.test.mjs`:
    - Targets and the IMDb first-season rule. Pasted tokens and redirect addresses. ARM's single-entry rule.
    - `nextListEntry` (never lower, never touch COMPLETED, last episode completes). List import with AniList-only covers.
    - Sign-in, the 90% gate and opt-in. Kitsu through ARM and MAL through `idMal`. A rate limit pauses the queue and an unmapped work is counted.
    - A reply after a disconnect and reconnect writes nothing, and disconnect clears everything.
- Shader packs, checked once against the real upstream files:
  - The Anime4K 4.0.1 zip (776,303 bytes) and both FSRCNNX 1.1 files were downloaded from GitHub here, and their SHA-256 values are what `SHADER_PACKS` pins.
  - Running `ShaderStore.download` against those bytes through a stub fetch (GitHub → release-assets redirect) installed 14 Anime4K files plus the marker and both FSRCNNX files. All 14 presets became available.
  - GitHub redirects these downloads to `release-assets.githubusercontent.com`, which is in `SHADER_HOSTS`.
- Headless Chromium render with a mock bridge at 980×680 and 1440×900:
  - Shader card: packs with install state, download, the preset groups (Anime4K HQ and Fast, FSRCNNX after its download, your folder), scope, and the chain builder. Settings calls were `shaderPreset`, `shaderScope` and `shaderChain`.
  - AniList card: steps, the PIN paste box, then connected with the expiry note and the tracking toggle.
  - HUD: the shader menu with 16 entries, the active preset marked, the preset as a quality chip, and a pick sending `glsl:fsrcnnx-8`.
  - No page errors and no horizontal overflow.
- Not run here:
  - No live Simkl, AniList or ARM request: api.simkl.org, graphql.anilist.co and arm.haglund.dev are refused by this environment's proxy. Request shapes follow their documentation and are checked with mocks only.
  - No Discord client.
  - No Windows run, and no MPV playback with any GLSL chain on a real GPU. Anime4K and FSRCNNX cost and look are unverified here.

## 2026-10-12 — 0.41.0: song tags for local music

- **658 Node tests pass** (642 on main + 16 new). Prettier and both the desktop and web Vite builds pass.
- `tests/audio-tags.test.mjs` builds each format in memory:
  - ID3v2.3: UTF-16 text, "n/total" track, and a front cover chosen over a back cover.
  - ID3v2.4 (syncsafe frame sizes) and ID3v2.2 (three-letter frames).
  - ID3v1, and Arabic in Windows-1256 read as Arabic.
  - FLAC comments and picture behind a 200 KB seek table. Under 2 KB is read, counted.
  - Ogg Vorbis with a METADATA_BLOCK_PICTURE cover, and an Opus comment packet spanning two pages.
  - MP4 with `moov` after a 3 MB `mdat`. Under 4 KB is read.
  - WAV INFO plus an `id3 ` chunk.
  - Eight broken or hostile inputs and a throwing reader all give empty tags without throwing.
  - File-name fallbacks.
- `tests/music-tags.test.mjs` uses real temporary files through `electron/music-library.mjs`:
  - Import reads tags and falls back to the file name, and paths stay out of the view.
  - A 0.40-shaped library is tagged in batches of 40, keeping favourites.
  - Tags read during a profile switch are refused and nothing is written.
  - Covers come from an injected thumbnail maker, one per album, are forgotten on `revoke()`, are refused for another profile, and are absent without a maker.
  - `web/music.js` gives the same tags and covers from `File` objects.
  - The album, artist and track ordering and the compilation label are checked.
- Headless Chromium render with a mock bridge at 980×680 and 1440×900:
  - The songs list shows artist and album lines and covers loaded when visible.
  - Search finds by artist, and the Albums grid, album page (track numbers, year, count) and Artists cards all render.
  - The player bar shows the cover, counts use `arabicCount`, and there are no page errors or horizontal overflow.
  - The render caught album card text squeezed to zero width by `.local-music button { display: inline-flex }`; fixed before commit.
- Not run here: Windows, Electron's `nativeImage` thumbnails, real music collections, Windows' media overlay showing the artwork, or the web edition with real picked files.

## 2026-10-11 — review after 0.40.0: account timing and playback-safe sync (source, unreleased)

- Base: `e3da9c3254176d9adc4f0cb3c1090146ac777e48` (main after PR #67). Details and follow-up opportunities in [docs/REVIEW-2026-10-11.md](docs/REVIEW-2026-10-11.md).
- **656 Node tests pass** (642 baseline + 14). The account tests use the real Worker over SQLite with delayed replies to cover cancelled/overlapping auth, Settings locking during auth, immediate logout and replacement sessions, old sync/proof errors, an upload with a changing secrets choice, final idle status returned to IPC, deferred remote changes with retained conflict priority, network failure without spinning, and a remote PIN change preserving the active viewing's final progress. Four regressions were run against the unchanged base account/client modules and fail there: cancelled login, immediate local logout, a choice changed mid-upload, and the completed sync's returned idle status.
- Prettier, the desktop build and the web build pass. Chromium 141 / Playwright 1.56.1 web smoke passes: existing account flows plus the manual button re-enabling, real video playback, the waiting message during mini playback, and applying remote settings after Stop at 980×680 without horizontal overflow. Screenshots under `.cache/web-smoke/` were inspected.
- Native source smoke (`scripts/test-packaged.mjs --source --offline`) passes: Electron startup, DPAPI, embedded MPV fixture decoding, and its output window visible at 2560×1440 covering the native surface. The forced-stop lifecycle test now requires an inactive state with no child even when MPV emits no exit event.
- Local music UI smoke passes: real WAV decode/position and IPC (only chooser stubbed), transport, persistence without autoplay, video/profile isolation and 980×680. The deferred account merge covers video only.
- Not run here: a new installer/upgrade, Windows account sign-in through the interface, long-lived sync against the deployed service, or the user's original grey-frame media/GPU/HDR conditions. No release published; source validation does not claim those flows.
- CI exposed a smoke-harness dependency on live Cinemeta CORS responses after all new playback/account assertions passed. The Chromium contexts now abort non-loopback HTTP(S) as offline; all tested addon, video and account requests still use the real local servers. Application exceptions remain asserted. This removes live-service timing from this test and does not verify production catalog availability.

## 2026-10-11 — 0.40.0: optional, end-to-end encrypted Riwaq accounts

- What: `core/account.mjs` (keys, sealing, pull–merge–push), `core/sync-merge.mjs` (three-way merge), `server/accounts/` (Cloudflare Worker + D1, deployed by `.github/workflows/accounts.yml`), the Settings page `src/components/settings/AccountPage.jsx`, IPC `account*` in preload, main and the web bridge. Details in docs/ACCOUNTS.md. `core/account-server.mjs` points at `https://riwaq-accounts.abadiosa2007.workers.dev` (the Worker's name on the subdomain shown in the owner's Cloudflare dashboard); an empty value turns accounts off.
- **641 Node tests pass** (629 + 12):
  - `tests/account.test.mjs` (6): the merge rules; usernames, recovery codes, key wrapping bound to user and kind, the sealed format; the real Worker in-process over `node:sqlite` with several clients (sign-up, wrong password refused, a second device receives favorites and settings, changes flow both ways, keys only after turning them on, recovery sets a new password and signs other devices out without touching their data, wrong current password, deletion empties the tables, two devices changing at once both kept and a removal not undone, the Settings lock, no server configured sends nothing). The service's tables never contain the title, its ID, the password, a setting name or the provider key.
  - `tests/accounts-server.test.mjs` (5): sign-in limits per account and address, sign-up limits, unknown users answered like wrong passwords, web origins, a short pepper refused, the 7 MB text limit, revisions and 409, pieces of old revisions removed, 304, 180-day sessions, 20 devices.
  - `tests/web-edition.test.mjs` (+1, and stronger): the shims now load the npm `buffer` polyfill in Node (`buffer/index.js`) instead of Node's own Buffer, which had hidden that the polyfill lacks `base64url`: 0.39.0's Spotify PKCE and Letterboxd bridge failed on the web only. `web/shims/buffer.js` adds it; the two affected tests fail without it. HMAC and the callback scrypt match Node.
- `node scripts/test-web.mjs` passed in headless Chromium: besides the 0.39 checks, a second copy of the site built against the local service; on one browser context an account is made through the Settings page and the recovery code shown; the service holds no title, ID, password or setting name; a second context signs in through the page and receives the favorite, the seek step and the addon; a favorite added there reaches the first after a sync. Screenshots of the three account states were checked.
- Deployed to Cloudflare by `.github/workflows/accounts.yml` (D1 created, migration applied, `AUTH_PEPPER` generated once and kept on the next run). `/v1/health` answered `{"ok":true,"version":1}`, and `scripts/test-account-live.mjs` passed against the deployed Worker: sign-up and upload, a wrong password refused, a second client signed in and received the favorite and seek step, changes on both merged both ways, the account deleted and its sessions ended. The deploy workflow now cleans a pasted token (the secret had `CLOUDFLARE_API_TOKEN=` in front of it) and never replaces the pepper when listing secrets fails.
- Not run: the Windows app signing in on a real PC, the published site signing in, and long-running sync between several active devices.

## 2026-10-11 — 0.39.0: Riwaq on the web

- What: the same `src/` and `core/` built for a browser (`vite.web.config.mjs`, `web/`), published to GitHub Pages by `.github/workflows/web.yml`, which `release.yml` now calls after every published release. Details and limits in docs/WEB.md.
- **629 Node tests pass** (618 + 11):
  - `tests/web-edition.test.mjs` (10): every `electron/preload.cjs` method is answered by `web/bridge.js` or listed in `web/desktop-only.js` (adding a fake preload method made it fail); every event exists; every `node:` import in `core/` has a browser alias; the shims give Node's bytes for SHA-256, scrypt, AES-256-GCM (tampering rejected), gzip and raw inflate; a backup sealed by `core/backup.mjs` over the shims opens with Node's, and the other way round; the playback plan (HLS, mixed content, Stremio Service conversion URL); sign-in callbacks; the fetch wrapper and `cleanError`; web local music limits; the release hook.
  - `tests/client.test.mjs` (1): an addon installed while Cinemeta is still being asked at first start survives Cinemeta's failure. It failed before the fix (`init()` replaced the addon list); found by the web smoke in an environment where Cinemeta is unreachable.
  - `tests/undefined-names.test.mjs` now also walks `web/`.
- `node scripts/test-web.mjs` passed in headless Chromium (Playwright 1.56.1) against the production build and a local addon with CORS, no internet: the bridge starts and the interface renders; an addon installs; the IndexedDB record is AES-GCM ciphertext without the addon's name; a second tab is refused; after a reload the store reopens with the addon; Discover shows the addon's posters; a WebM recorded by Chromium plays inside `.theater .video-surface`; the addon's SRT subtitle is chosen automatically (series-memory/automaticSubtitle path) and shows as a text track; pause, stop and saved progress work; a backup downloaded from the site decrypts with `core/backup.mjs` under Node.
- Checked by screenshots: home, Discover, the player in browser full screen with the controls over the picture, and Settings on the web (watching shows 5 pages without MPV's picture and sound pages, the window page and key map are gone, the updates card explains the site updates itself). Prettier, `npm run build` and `npm run build:web` pass.
- Not run: a real deployment to GitHub Pages (Pages must be switched to "GitHub Actions" in the repository settings first), sign-in with real Stremio, Spotify or Trakt accounts from the site (the Stremio callback depends on how stremio.com appends the key to `appCallback`), a real Stremio Service's `hlsv2` conversion and torrents, IPTV sources, Safari and Firefox, and phones.
- Seen while testing, not changed: the interface can be shown before its first `init` returns, and when `init` resolves the profile effect sends the view back home. With Cinemeta unreachable that takes up to 16 s; it applies to the desktop too.

## 2026-10-08 — 0.38.4: the "lineless video" option retired (the reported cause)

- Report: 0.38.3 still showed sound without a picture. The diagnostic's settings had `linelessVideo: true`, `videoQuality: high`, `renderer: gpu-next`, `displayPanel: oled`, `hdrMode: window`, `rtxUpscale`/`rtxHdr: true`, and `hdr: true`.
- Its error log was empty: no 0.38.3 surface correction happened. The MPV log shows gpu-next rendering normally.
- Generated MPV arguments for those settings: `separateWindow` was false because `linelessVideo` blocked it, so the viewing was embedded with `--d3d11-flip=no`, among other options.
- Cause:
  - A BitBlt-model swapchain in a child of a Chromium (DirectComposition) window draws into the redirection surface, beneath Chromium's own layer. The picture is hidden while every MPV property stays healthy.
  - The option arrived in 0.37.0, when the reports began.
  - `repairVideo` (stage 1) turns it off, which is why the button worked.
  - This reasoning was not reproduced on Windows here.
- **618 Node tests pass** (615 + 3 in `tests/lineless.test.mjs`, plus a changed tuning assertion):
  - With the reported settings, no MPV argument list, embedded or separate, carries `--d3d11-flip`.
  - Client load, profile buckets and an old backup's `safeSettings` drop the option. A `window` mode it blocked becomes `tonemap`; one chosen afterwards is kept.
  - Each test failed with its fix removed. Prettier and the Vite build pass.

## 2026-10-08 — 0.38.3: MPV's window kept at the surface's size

- Report: on 0.38.2 the first viewing showed a grey picture with sound, and «إصلاح الصورة» fixed it.
- Diagnosis, from code rather than a reproduction:
  - The host is a hidden 1×1 `STATIC` until `bounds()`. Its default background is the light grey seen under the HUD.
  - MPV (master `eb0ee10`, `w32_common.c`) creates its child at `GetClientRect(parent)`. It resizes only from a `SetWinEventHook(EVENT_OBJECT_LOCATIONCHANGE, WINEVENT_OUTOFCONTEXT)` callback (`resize_child_win`), which the parent must trigger after the hook exists.
  - Since 0.38.2, MPV starts idle with `--force-window`, so `idle_loop` creates that child immediately, typically before React has reported the surface. In 0.38.1 and earlier, the window was created only after the demuxer opened (`handle_force_window(mpctx, false)` returns early before `open_demux_reentrant`).
  - A restart finds the host already sized, which is why the repair worked.
  - MPV's properties stay healthy with a 1×1 window, so `checkPicture` could not see it.
- **615 Node tests pass** (607 + 8):
  - `tests/surface.test.mjs`: rectangle scaling and clamping, a 1×1 or hidden child corrected, rounding tolerated, the diagnostic's fit test, and one restart per viewing.
  - Player tests: `prepare` runs before the spawn and never for MPV's own window; a correction on `file-loaded` and `vo-configured` is reported; persistent corrections restart once with identical arguments apart from position and pipe.
  - A diagnostic test: a visible 1×1 child in a 1600×900 surface is named and warned.
  - Each new test failed with its fix removed. Prettier and the Vite build pass.
- Not run here: the Win32 calls in `electron/video-host.mjs` (`prepare`, `syncChild`, `ShowWindowAsync`). Their syntax was checked, and they follow the bindings already proven on Windows. Also not run: Windows itself, MPV, a GPU, and the user's source.

## 2026-10-08 — 0.38.2: picture repair and MPV lifecycle (review of #56 plus follow-ups)

- Includes the reviewed #56 commit `f6cd471` unchanged, plus follow-ups found in review. **607 Node tests pass** (602 from #56 + 5). Each new test was run against a copy of `electron/player.mjs` with its fix removed and failed there: `osc-idlescreen=no` in both window modes; a `loadfile` reply after 5 s (mocked timers) still starts, and one that never comes gives up after `LOAD_REPLY_MS`, not 3 s; a playlist `end-file` with reason `redirect` keeps the watchdog; a start superseded while its pipe connects kills its MPV without waiting out the 1.5 s quit timeout. Prettier check and Vite build pass.
- MPV source read (master `eb0ee10`, `video/out/w32_common.c` and `player/playloop.c`): with `--wid` MPV creates its child `WS_CHILD | WS_VISIBLE` and `reinit_window_state` jumps past `ShowWindow` when embedded, so the STARTUPINFO flag behind `windowsHide` cannot hide it; dropping the flag is harmless but not a cause. In idle mode with `--force-window=yes`, `idle_loop` creates the VO before IPC commands are dispatched, which is why `loadfile` now waits up to 20 s; OSC draws its idle logo whatever `osc-visibility` says, hence `osc-idlescreen=no`.
- MPV command lines for a default-settings network viewing, generated from the v0.36.0, v0.37.0 and v0.38.1 sources: 0.37.0 differs from 0.36.0 only by `--volume-max=150`; 0.38.1 adds the buffer options. The 0.37 regression therefore came from the MPV build (replaced in 0.38.1), the per-start `vf remove` (removed in 0.38.1) or a non-default picture option; the repair button bypasses the last for one viewing.
- Headless Chromium render with a mock bridge (`#hud`, 980×680 and 1440×900): the repair section is inside the dock with the panel's margins (it was flush with both edges before the CSS follow-up), sends `playerCommand` `repairVideo`, reads «إصلاح الصورة بالمعالج» once `compatibilityStage` is set, is disabled while loading; no page errors, no horizontal overflow.
- Not run here: Windows, MPV, a GPU, the user's Dolby Vision file, HDR or RTX hardware. The grey picture's cause remains unconfirmed; a diagnostic taken while it shows now separates Riwaq's surface from MPV's own window.

## 2026-10-07 — MPV lifecycle and picture recovery (review of #56, released in 0.38.2)

- Base `f92794eda4019ed60a1ab100ea890e15b7a9be10`; reviewed updates 0.35–0.38.1 with emphasis on player changes. No version bump, installer, tag or update publication.
- **602 Node tests pass** (593 baseline + 9 regression tests). Production Vite build and repository Prettier validation pass; the existing large-bundle advisory remains.
- New behavioral tests cover subscribe-before-load, immediate file-loaded, cancellation while waiting for an old process, retired sockets and pending commands, forced exit without an exit event, safe-mode shader/RTX exclusion, overlapping RTX changes and stale replies, initial-load timeout, and actual MPV child visibility in diagnostics.
- Downloaded the existing SHA-256-pinned upstream MPV v0.41.0 build with `scripts/fetch-mpv.mjs`; the earlier local binary was the June daily build. Tested the **stable** binary on Windows with `node scripts/test-packaged.mjs --source --offline`. Initial playback and both compatibility stages decoded the synthetic Y4M HTTP fixture, resumed from the recorded position and exposed a visible MPV child at 2560×1440. Stop made playback inactive. This asserts native visibility and decoding, not pixel correctness or HDR fidelity.
- `scripts/test-music-ui.mjs` passed: real WAV decoding/IPC, music-to-MPV handoff and profile isolation, no renderer errors, 1440×1000 and 980×680. Its first attempt navigated before profile initialization and timed out; the runner now waits for the ready-only session page rather than the early masthead. No production music change was necessary.
- `scripts/test-session-ui.mjs` passed: session/taste/library/settings/classic navigation at both sizes, no renderer errors.
- The user's grey-picture-with-sound file was not supplied or reproduced. The initial stable SDR fixture also passed before the fixes. These are confirmed lifecycle/recovery defects plus a preventive removal of Windows' hidden-window launch flag, **not proof of the grey frame's root cause**. Real HEVC/HDR10/Dolby Vision/RTX hardware, receiver passthrough, remux/network interruptions, mixed DPI and installed-upgrade validation remain outstanding.
- MPV's estimated-vf-fps is a timestamp-derived rate, not a present counter, and video-out-params describes filter output. Neither proves that pixels reached the display: https://mpv.io/manual/stable/#properties . The null-output diagnostic now explicitly says it tests decoding without display.

## 2026-10-05 — embedded local music and stability review (unreleased after 0.34.0)

- Base: `e8564b493d157bd54f4aaeca077989ed291a6597`, including released 0.31–0.34 changes. No version bump or installer is produced by this change.
- **539 Node tests pass** (528 baseline + 11 new tests), repository Prettier check and Vite build pass. New tests execute the transport with controlled audio elements, filesystem library/capability responses, byte ranges, missing files, profile/PIN gates, persistence, backup exclusion, stale starts/resumes, shuffle/repeat, and delayed Spotify credential responses after disconnect/account replacement.
- `node scripts/test-music-ui.mjs` passed in actual Electron on Windows, with an isolated encrypted profile and silent synthetic WAV files. Only the native file chooser is stubbed to return the fixture selections; library IPC, protocol streaming, Chromium decoding, time progression, pause/resume/seek/next/end-of-queue, playlist/favorite/queue persistence and navigation are real. Screenshots at 1440×1000 and 980×680 were inspected. No horizontal overflow or renderer exceptions. No autoplay on renderer reload; profile switching stops audio and exposes an empty library for the other viewer. Starting MPV with a generated Y4M fixture stops music and rejects new local music sources while video is active.
- `node scripts/test-session-ui.mjs` passed, retaining session/taste/queue/settings/navigation checks and both responsive layouts.
- `node scripts/test-packaged.mjs --source --offline` passed: Windows DPAPI, bundled MPV decoding, queue consumption and a visible native child surface at 2560×1440. This is one successful source run; it does not establish the cause of the earlier intermittent native-surface failures reported in the October 3 review.
- Limits: WAV is the codec decoded in the real fixture test; other accepted extensions were not exhaustively tested. No listening-quality measurement, gapless/crossfade, ID3/cover-art extraction, real Spotify account, system media-key hardware, native file-picker interaction, packaged installer, upgrade, HDR or multi-monitor validation. Vite emits its advisory about the existing main bundle exceeding 500 kB; build succeeds. Stock Electron playback is for the viewer's local audio; streaming subscriptions are not unlocked or downloaded.
- Local file paths remain in main and encrypted state, never general `publicState`. The scheme serves a short-lived opaque capability and rechecks profile/PIN ownership and file membership on each request. Library files/playlists are device-local and excluded from portable backups; corrupt/moved tracks report an error without an automatic skip loop.

## 2026-10-03 — local taste compass (unreleased, based on 0.30.1 / 4e161e0)

- **472 Node tests pass** (462 baseline + 10 meaningful taste tests), with Vite production build and repository Prettier validation. The tests cover genre aliases, bounded/validated storage, reasons, reversible feedback, future/watched/runtime exclusions, diverse and familiar discovery, interleaved catalogs, session affinity, profile isolation/stale owners, restart/backup sanitization, PIN gating, and home-section migration.
- Real Electron renderer/main IPC test `node scripts/test-session-ui.mjs` passed with a local HTTP addon and isolated profile: 1440×1000 and 980×680 layouts; actual horizontal row scrolling; genre ranking and explanation; like/hide/undo/reset; saved preferences after reload; hidden works absent from generated sessions. Prior session, queue, navigation, settings and classic-layout assertions also pass. Zero renderer exceptions. Screenshots use synthetic artwork and titles.
- A read-only request to Cinemeta's live movie top catalog returned HTTP 200; the first three records carried genres and runtimes. This is a narrow metadata-shape check, not verification of all addons, accounts or playable sources.
- Windows MPV source smoke eventually passed three consecutive times: DPAPI, Y4M decoding, a visible clipped native surface at 2560×1440 and consumed queue item. Two initial attempts decoded video but did not observe a visible surface, and one stopped at the local fixture install request. No production playback fix is claimed: the cause of those intermittent failures remains unresolved. The runner now captures renderer exceptions and a failure screenshot/DOM snapshot to make recurrence diagnosable. Successful runs contained no renderer exceptions.
- No new installer/release/upgrade test; no live account writes; no cross-device sync, HDR or multi-monitor validation. Local ranking is an explicit genre heuristic, not an ML model or evidence of higher recommendation quality than a commercial service.

## 2026-10-03 — Riwaq sessions and navigation (unreleased, based on 0.26.0)

- **427 Node tests pass**, zero failures (419 merged baseline + 8 session tests). New coverage includes strict runtime parsing, measured remaining time, released/unwatched episodes, budget and intermission constraints, alternatives, metadata concurrency/cancellation/failure, malformed metadata, validated profile preferences and rejection of a late queue write after a profile switch.
- Vite production build and repository Prettier check pass.
- `node scripts/test-session-ui.mjs` runs the real Electron main/IPC and production renderer with an isolated data directory and a local HTTP Stremio addon fixture. Home and settings were checked at **1440×1000 and 980×680**, with screenshots inspected, no horizontal overflow and zero renderer exceptions. It exercises session creation, replacement, queue persistence, title navigation, Escape on the tools panel, the classic/new layout switch and budget persistence across reload.
- The UI test caught a startup race that reset a saved budget to 90 before profile state loaded. The session component now mounts only once startup is ready.
- `node scripts/test-packaged.mjs --source --offline` passed on Windows: DPAPI available; MPV decoded the Y4M fixture; native child and parent visible at **2560×1440**; queue entry consumed. The runner now accepts either the classic hero or the new session home as the ready state.
- These are source Electron/production-renderer checks, **not a newly packaged installer or an upgrade test**. Fixture titles and artwork in screenshots are synthetic. Live third-party account flows, arbitrary real addon runtime metadata, HDR and multiple monitors were not revalidated here. The planner does not verify source availability before proposing a title.

## 2026-10-02 — review of 0.25.1 (unreleased fixes)

- 407 Node tests passed (402 baseline): subtitle filename requests over local HTTP, scheduler retry timing, target-profile protection edits, and list sync across profile switches.
- Vite build and repository Prettier check passed.
- Windows source smoke passed via `node scripts/test-packaged.mjs --source --offline`: DPAPI available, MPV decoded Y4M, native child surface and parent visible at 2560×1440, queue item consumed. No installer build or release in this review.
- The runner now selects the main renderer rather than the new HUD, pauses the short fixture for inspection, and avoids `windowsHide` for a GUI visibility test. `--offline` skips external-catalog assertions; it is not a network isolation flag.
- Real external account flows, HDR, multiple monitors and an NSIS upgrade remain unverified here. Review findings and community sources: [Arabic review](docs/REVIEW-2026-10-02.md).

## 0.38.1 — sound without a picture: the cause in MPV's source

**Report:** on 0.38.0, with SDR conversion (the default), a Dolby Vision episode still played sound with no picture. HDR was not the cause.

What was found:

- Arguments: the MPV arguments of 0.36.0 and 0.38.0 were compared by running both versions of `playerArgs`. 0.37.0 added only `--volume-max`; 0.38 added the buffer and the log.
- MPV build: 0.37.0 also changed the bundled build, from shinchiro 20260610 (mpv 0.41.0-744) to 20261007 (0.41.0-1104).
- Since 0.37, `refreshRtx` sent `vf remove @riwaqrtx` at every start, with RTX off.
- MPV's source at eb0ee10, the bundled build's commit:
  - `edit_filters` → `m_option_parse`, which only warns when a label is absent and returns success;
  - then `set_filters` → `reinit_video_filters` → `recreate_video_filters`, a full video chain rebuild with `VIDEO_RECONFIG`;
  - all of this while hardware decoding is starting.

What changed:

- **No stray filter command.** `vf remove` is sent only after Riwaq added an RTX filter.
- **Stable MPV.** Riwaq now bundles MPV's own stable release v0.41.0 (git 41f6a64, MinGW, SHA-256 pinned). It was downloaded here and checked: it carries every option Riwaq passes, including d3d11, gpu-next, d3d11vpp with `nvidia-true-hdr`, `target-contrast`, the cache options, `audio-spdif` and the log.
- **Stronger picture check.** The check now runs throughout the viewing (`video-out-params` and `estimated-vf-fps`, absent values recorded as null), skips pause and buffering, and throttles the frame-rate updates.

Executed:

- `npm test`: **593 passing, 0 failing**, including:
  - a viewing without RTX sends no filter command;
  - RTX removes only what it added;
  - a mid-viewing picture loss is reported;
  - a deselected video track counts and cover art does not;
  - frames stopping is detected, with absent values not kept stale.
- `node scripts/fetch-mpv.mjs` was run in a scratch copy: it downloaded, verified, extracted to `mpv.exe` plus DLLs, and was skipped on the second run.
- `npm run check` and `npm run build` pass.

Not executed: MPV on Windows. That the stray `vf remove` (or the daily build) hid the picture is a conclusion from the source and the timing, not a reproduction.

## 0.38.0 — a player that does not stall or lose its picture

**Owner's request:** the picture must never disappear and the player must never freeze. Learn from Netflix and Disney+, and play the largest Blu-ray remux.

What changed after the HDR-modes work below:

- **No embedded true HDR.** `HDR_MODES` is `tonemap` and `window`. True HDR always uses MPV's own full-screen surface, as the large services present HDR from a dedicated full-screen surface. RTX Video HDR also opens SDR sources there.
- **Buffer.** `bufferArgs` covers network sources: the demuxer buffer follows memory (up to 2 GiB), the first frame waits for an initial fill, the stream buffer is 4 MiB, and lavf reconnects on drops. Live and local files are untouched.
- **Watchdog.** `checkStall`: 15 s without movement while playing, or 30 s waiting on the network. It triggers one reconnect from the same moment, then the next ranked source. A buffering pill shows in the HUD.
- **Staged compatibility restart.** `safeVideo(1)` switches to the older renderer; `safeVideo(2)` adds CPU decoding. Dolby Vision keeps gpu-next.
- **Passthrough.** `audioPassthrough` adds `--audio-spdif`.
- **Source tags.** Dolby Vision, REMUX, IMAX and Atmos are taken from the label and shown in the chips.

What large services do that Riwaq cannot: switching bitrate mid-file (ABR) needs several encodings of one title. An addon link is one file, so the speed cap and the buffer stand in for it.

Executed:

- `npm test`: **591 passing, 0 failing**. The new tests cover:
  - buffer sizes by memory, and the buffer arguments (with none for local files and live);
  - passthrough;
  - source tags and chips;
  - the watchdog thresholds, once-only reporting and pause handling;
  - the two-stage compatibility mode and the Dolby Vision exception;
  - the reconnect keeping the window;
  - the separate window rules.
- `npm run check` and `npm run build` pass.

Not executed: any of this with MPV on Windows. That includes a real remux over a debrid link, a dropped connection, a stalled stream, passthrough to a receiver and MPV's HDR window on an HDR display.

### Earlier in this cycle: sound without a picture, and HDR modes

The owner then sent a Harbor support thread. True HDR in Harbor's embedded window is not treated as HDR by Windows, so Harbor added a separate MPV window without controls, and users complained they could not pause or leave it. 0.37.0 had made the old "HDR signal" switch prominent on the new video page.

Riwaq now has three HDR modes:

- `tonemap`: the default. The old switch alone no longer signals HDR, so a viewer who turned it on returns to SDR conversion.
- `window`: MPV's own full-screen, on-top window, for streams labelled HDR. It has MPV's controller, its pointer hiding, Esc to return to Riwaq, and double click for MPV's own full screen.
- `embedded`: experimental.

Tests added: the HDR signal per mode; the `separate` arguments (no `--wid`, full screen, on top, controller visible); the HUD standing aside; keys acting on MPV's window; and the compatibility restart leaving the separate window. The render shows the three choices and writes `hdrMode`.

Not executed: MPV's own HDR window on a real Windows HDR display.

**Report:** on 0.37.0 a 4K HDR10 HEVC episode played sound, and the HUD read its quality, but no picture appeared.

What is known:

- The default picture arguments are unchanged from 0.36. The MPV build did change, from 20260610 to 20261007 (v0.41), because the old build was removed upstream.
- Which optional picture settings the viewer had on is not known yet.
- The cause was not found: there is no Windows machine here.

What changed:

- Detection: `Player.watchVideo` (`vo-configured` false six seconds after loading, with a selected video track) triggers a single restart from the same position in `SAFE_VIDEO`.
- Logging: each viewing writes an MPV log. The diagnostic shows its sanitized problem lines (`mpvLogProblems`).

Executed:

- `npm test` (then): **586 passing, 0 failing**. The new tests cover:
  - reporting once after six seconds, and never with a picture or without a video track;
  - the restart keeping the URL, the position and the sound settings while applying `SAFE_VIDEO` and `safe`;
  - `--log-file` in the arguments;
  - the log filter dropping command lines and headers and reducing URLs to their host.
- `npm run check` and `npm run build` pass.

Not executed: MPV on Windows. Whether `vo-configured` stays false in the reported case (as opposed to a configured but black output) is unverified; the first diagnostic report will show it.

## 0.37.0 — the player studio (Harbor's player pages)

**Request:** the owner sent Harbor's Player engine, Audio, On-screen controls, Intro skipping and Video quality pages and asked for them to be studied, improved and added.

What was built, all from MPV options and FFmpeg filters MPV ships:

- `core/player-tuning.mjs`: quality profiles, decoder, renderer, two compatibility modes, display panel, NVIDIA RTX filters, sound profiles, normalising, downmix, volume ceiling, output device, and the HUD's quality chips.
- `Player.applyTuning` applies the live properties during a viewing. RTX filters are added at runtime and tried in order.
- HUD:
  - quality chips;
  - a sleep menu by minutes or episodes, with the episode count surviving autoplay starts and stopping the advance;
  - a volume popup while the controls sleep;
  - an option to keep the controls hidden on pause.
- Full screen can be kept after a viewing.
- Skipping: recaps have their own choice, the button can step aside after a few seconds, and AniSkip is opt-in (`core/skip-online.mjs`).
- Sources: a speed cap with a labelled penalty (`neededMbps`) and a Cloudflare speed test (`core/speed-test.mjs`).
- Settings: four new pages under watching, the speed card on the sources page, and the moved items removed from the playback page.

Bug found during the render check and fixed: after choosing a sleep option, the menu closed under the pointer and the controls never slept, because Chromium sends no leave event for a removed node. The HUD now reads hover from the pointer's target on every move.

Executed:

- `npm test`: **580 passing, 0 failing**, including 32 new tests in `tests/player-tuning.test.mjs`, `tests/skip-speed-sleep.test.mjs` and `tests/theintrodb.test.mjs`. They cover:
  - the filters are built from the profile's gains;
  - the MPV device listing is parsed and unsafe names are refused;
  - start-up options and `playerArgs` integration, with a single `--hwdec`;
  - the volume ceiling;
  - the RTX candidate order and the reported status;
  - quality chips;
  - settings validation, and the backup leaving the audio device out;
  - AniSkip and ARM parsing, including a failure returning silence;
  - TheIntroDB URLs, millisecond parsing with open ends, the Bearer key and failures not being cached;
  - TheIntroDB's key never reaching `publicState` and travelling only in a secrets backup;
  - segment merging, the recap mode, the hidden button and recap auto-skip;
  - the speed penalty and ranking, and the speed test arithmetic;
  - sleep by episodes.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render (render-51), at 980×680 in Riwaq's interface and 1440×960 in classic:
  - every new page renders and writes the right setting;
  - the device list fills from the mocked `audioDevices` reply;
  - the speed test result offers and applies 50 Mbps;
  - the playback page no longer shows the moved items;
  - 0 overflow, 0 errors.
- HUD render:
  - chips read `4K · HDR10 · HEVC · E-AC3 5.1 · RTX VSR`;
  - the sleep menu sends `sleepEpisodes 1` and labels it;
  - the controls sleep, and a volume change then shows the popup in the chosen position, which leaves after 1.3 s;
  - a pause keeps the controls hidden when asked;
  - a `hidden` skip button is not drawn;
  - the slider maximum follows `volumeMax`.

MPV build: the first 0.37.0 release run failed at "Fetch the pinned MPV build" with a 404, because shinchiro removed the 20260610 release upstream (it keeps only recent builds). The pin moved to `mpv-x86_64-20261007-git-eb0ee10315.7z`, SHA-256 `6720298e…c96f81`, read from the release page's published digest. `scripts/fetch-mpv.mjs` verifies it on download, and THIRD-PARTY.md records the provenance.

Not executed:

- MPV itself on Windows, so the audio filters, the downmix, `--profile=fast/high-quality`, `--target-contrast`, `--d3d11-flip=no` and `--d3d11-output-format=rgba8` were not heard or seen on real hardware.
- RTX Video on an NVIDIA card. The true-HDR output format name varies by build, so three forms are tried.
- A real audio device listing.
- Live TheIntroDB, AniSkip, ARM or Cloudflare requests (egress is blocked here).
  - TheIntroDB's request and response shape was read from its official MPV script (github.com/TheIntroDB/mpv-script), since theintrodb.org itself is blocked here.
  - A render (render-52) checked its key field: save, show/hide, test, the site link, and its absence from the data providers page.

## 0.36.0 — official theme songs, no fan uploads

**Report:** the owner said the theme music can be a fan-made track, not the official one, and asked whether an API key would help.

**Answer in code:** no new key. Wikidata (keyless, already used for credits) knows many works' official soundtrack album (P406) with its Spotify (P2205), Apple Music (P2281) and Deezer (P2722) IDs, and the composer (P86). The viewer's existing TMDB key adds composers from the crew (`Original Music Composer`, `Music`, `Main Title Theme Composer`).

What changed:

- `officialMusicQuery` (IMDb ID validated) and `parseOfficialMusic` (IDs validated by pattern, at most three each) in `core/theme-song.mjs`.
- `client.themeSong` tries the official album first (Spotify `albumTracks` when linked, then iTunes lookup, then Deezer album tracks) through `pickOfficialTrack`, then falls back to the search.
- The `themeSongTrust` setting: `official` (default) or `relaxed`. With `official` and a known composer, other artists are refused. With no known composer, an album without soundtrack or theme words is refused.
- `BAD_WORDS` now refuses plural covers and tributes, "inspired by", piano and epic versions, lo-fi, medleys, renditions, "fan made", sleep and relaxing music.
- Details shows a «رسمية» badge with the composer in its tooltip.

Executed:

- `npm test`: **548 passing, 0 failing**, including 5 new tests in `tests/theme-song-official.test.mjs`. They cover:
  - the composer filter;
  - refusal of fan words;
  - SPARQL ID safety;
  - the pick from the official album;
  - the client using the album before any search (only the Wikidata and iTunes lookup hosts are asked).
- `npm run check` and `npm run build` pass.
- Mocked-bridge render (render-50): the chip shows «رسمية» for Spotify Premium, for the viewer's own music playing, and with no Spotify. The not-found note still offers a platform search. 0 errors.

Not executed: real Wikidata, iTunes, Deezer or Spotify requests (egress is blocked here), and audio on Windows. Wikidata coverage of soundtrack albums varies by title. Without an album or a known composer, `official` trust keeps the stricter search or stays silent.

## 0.35.0 — theme songs fixed, full tracks on Spotify

**Report:** the owner said music does not play when they open a title.

**Cause found in code:** with a TMDB key, `dataHub.enrich` replaces `name` with the title in the metadata language. "Game of Thrones" became «صراع العروش». The theme search used that name against iTunes and Deezer, whose album names are English, so `pickThemeSong` never matched and the page stayed silent.

What changed:

- **Names:** `metadataOf` keeps `addonName` and TMDB enrichment adds `originalName`. `themeNames` searches those first (Latin script first, at most two).
- **Spotify:** when linked, Spotify is searched too (`searchTracks`, `fromSpotify`) and the song carries `spotifyUri`. Details plays the full track through `src/lib/theme-spotify.js` when `themeSongSource` is `auto` and the account is Premium:
  - never while the viewer's own Spotify music plays;
  - it pauses only the theme it started;
  - it falls back to the preview when there is no device.
- **Feedback and logging:** a "not found" note offers a search on the preferred platform by the original name, and theme-search failures go to the ErrorLog.

Executed:

- `npm test`: **532 passing, 0 failing** (528 + 4 in `tests/theme-song-names.test.mjs`), including a regression test where the stored meta is named «صراع العروش» with `addonName` "Game of Thrones" and the theme is found. The page-guard test was updated to the new flow.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render, four cases:
  - **Premium, Spotify idle:** `play` on the theme URI, chip "كاملة على Spotify", and `pause` on leaving.
  - **The viewer's own Spotify music playing:** no command, no preview, and their track still playing after leaving.
  - **No Spotify:** the preview played.
  - **Not found:** the note, whose button opened `youtubemusic` with "Game of Thrones soundtrack theme".
  - 0 errors.

Not executed: real iTunes, Deezer or Spotify requests (egress is blocked here), a real Spotify device, and audio on Windows.

Not done: Spotify audio decoded inside Riwaq itself. That needs a Widevine-enabled Electron (castLabs ECS) signed through a castLabs EVS account that belongs to the project.

## 0.34.0 — Spotify as Riwaq's player, and theme songs

The owner asked for:

- Riwaq as the player for linked music platforms;
- a title's theme song that plays on its page, with an off switch.

What was possible:

- Riwaq uses stock Electron 44 with `--ytdl=no`. Playing Spotify, Apple Music or TIDAL audio inside it would need a Widevine build (castLabs ECS plus VMP signing), an architectural change not made without the owner's approval.
- What was built:
  - **Spotify Connect:** Riwaq shows and controls the viewer's Spotify; the audio comes from their Spotify app.
  - **Theme songs:** Riwaq plays them itself, from official 30-second previews.

What changed:

- **`core/spotify.mjs`:**
  - PKCE with the viewer's Client ID, and a fixed loopback redirect served once by main with a state check;
  - encrypted tokens with one-in-flight refresh and rotation, removed on a refused refresh or on disconnect;
  - playback, devices, playlists and validated controls;
  - Arabic messages for Spotify's refusals.
- **Interface:** `MusicBar.jsx` and the music-room Spotify card, with playlists. Saved Spotify links play through Riwaq.
- **`core/theme-song.mjs`:** keyless iTunes and Deezer searches, strict matching, preview and art host allowlists, and a day's cache.
- **Players:**
  - `src/lib/audio.js` plays one song, never over Spotify, a viewing or a hidden window.
  - The title page has a song chip with pause and "مو هذي".
  - Settings: auto, button or off, plus volume.
  - CSP `media-src` gains exactly the two preview hosts.

Executed:

- `npm test`: **528 passing, 0 failing** (513 + 7 in `tests/theme-song.test.mjs` + 8 in `tests/spotify.test.mjs`). They cover:
  - preview and art host allowlists and the CSP;
  - queries, parsing, and strict matching: covers rejected, silence over a guess, the 1984 Dune refused for the 2021 film (this caught a real scoring bug: the year penalty was raised from −3 to −6);
  - the client's own-meta rule, day cache and retry;
  - settings;
  - the page's guards;
  - PKCE and the authorize URL (no secret);
  - the exchange, with tokens kept out of public state;
  - a single refresh with rotation, and a refused refresh removing credentials;
  - control bodies (track vs context), device query and validation;
  - Arabic refusals;
  - checked pictures, the backup secret list, and main and preload wiring.
- A second bug was found while testing: `foldArabic` joins words (it is built for search), so the theme matcher got its own normalizer that keeps word boundaries.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 (Riwaq interface, Spotify not linked) and 1440×960 (classic, linked):
  - **Theme song:**
    - on "auto" it played on entry and paused when the page closed;
    - with Spotify playing it did not play;
    - on "button" it waited for a press;
    - "مو هذي" saved `series:tt0944947` and hid the chip.
  - **Spotify:**
    - the card asked to connect with the Client ID;
    - when linked, the bar showed the track and time;
    - playlist play, pause/play and device transfer sent the expected commands;
    - controls now read left to right, and the page is padded under the bar.
  - 0 errors and 0 overflow.

Not executed:

- linking a real Spotify account;
- real iTunes or Deezer searches (egress is blocked here);
- audio output on Windows.

## 0.33.0 — music room and title theme

What changed:

- **`core/music.mjs` and `Music.jsx` (view `music`):**
  - nine platforms with exact host lists and their own search pages;
  - saved links validated (HTTPS, no credentials or port, an exact platform host, at most 600 characters), with their kind read from the path;
  - per-profile `settings.music` (at most 120 items), validated on restore.
- **Opening:** IPC `musicOpen` re-checks every address in main before `shell.openExternal`. It is main-window only and absent from the HUD. Title pages gain "موسيقى العمل".
- **`core/title-theme.mjs`:**
  - the artwork colour comes from a 48×32 canvas sample, or the genre colour when there is none;
  - the accent is clamped to stay readable;
  - variables go on `.title-page` only.
  - The setting `titleTheme` (artwork, genre or off) lives on Settings → Ambience.

Executed:

- `npm test`: **513 passing, 0 failing** (500 + 7 in `tests/music.test.mjs` + 6 in `tests/title-theme.test.mjs`). They cover:
  - host checks, including look-alike hosts, http, credentials, ports and whitespace;
  - kinds, and encoded searches that stay on each platform's hosts;
  - the soundtrack phrase;
  - validation, limits and de-duplication;
  - add/refuse and preferred platform;
  - main and preload wiring, and HUD exclusion;
  - colour conversion, the dominant colour (vivid vs grey), genre colours in Arabic and English, readable accents on dark and light palettes, theme modes, and page scoping.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 (Riwaq interface, through "⋯") and 1440×960 (classic sidebar):
  - choosing Anghami and Spotify, then making Spotify first, saved `["spotify","anghami"]`;
  - a foreign link was refused with the Arabic sentence;
  - two links were saved, with platform chips;
  - opening sent `{url}`, `{platform:"anghami",query}` and the soundtrack search `{platform:"spotify",query:"فيلم رعب 2024 soundtrack"}`;
  - a title page with a teal backdrop got `--accent:#38E6DA` (`theme-artwork`), and "off" left the page unthemed;
  - 0 errors and 0 overflow.

Not executed:

- opening any platform page (egress is blocked here);
- whether real artwork hosts (image.tmdb.org, metahub) allow the CORS canvas read on Windows. Playwright's routed images could be read even without a CORS header, so the genre fallback is covered by unit tests only.

## 0.32.0 — finding a source in a long list

What changed:

- `core/source-view.mjs` adds the source search (every word, Arabic folded) and five quick chips with counts. Direct and torrent together mean either. In addon order, one foldable section heads each run of one addon copy.
- Details shows the tools above more than four sources. They filter only what is displayed: "recommended" stays the first ranked source, and autoplay and failover use the full list. A new request clears them.

Executed:

- `npm test`: **491 passing, 0 failing** (487 + 4 in `tests/source-view.test.mjs`). They cover:
  - words, groups and qualities, and Arabic folding;
  - chip combinations and counts;
  - sections per addon copy and the home copy;
  - the view-only wiring.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 (addon order) and 1440×960 (Riwaq order) with 14 sources from two addons:
  - "remux" leaves 4, with "يعرض 4 من 14";
  - "عربيه" finds the "عربية" source;
  - "مخزّن" leaves 4, and adding "تورنت" leaves none with a clear button that restores all 14;
  - folding AIOStreams leaves Torrentio's 6;
  - the recommended mark stays on one source;
  - 0 errors, and no page or dialog overflow.

Not executed: a real addon's long list on Windows.

### Stability review before release (same version)

The owner asked for a full review before merging. Two code-review passes ran:

- one over everything since 0.30.1;
- one over the whole of `electron/main.mjs`, `electron/player.mjs`, `core/client.mjs`, `core/hud.mjs` and `electron/video-host.mjs`, for crashes, races, leaks and null access.

Fixed:

1. **Addon health and removal (shipped broken in 0.30.1–0.31.1):** stored addons have no `key`, so health results never matched the page, and "احذف المتوقفة" / "عطّل اللي ما تستجيب" did nothing. The earlier test passed only because its fixtures added a synthetic key. `probeAddons` now fills `keyFor(transportUrl)`, `removeAddons` matches it, and a new test uses stored-shape addons with `publicState()` keys.
2. **Two close plays spawned two MPVs:** a double click, or a pick during failover or autoplay, left one MPV unowned. Starts are now serialized by a token.
3. **Shutdown error dialog:** MPV exiting after the window closed called `isFullScreen()` on a destroyed window. Fixed with a guard.
4. **Unresponsive MPV pipe:** MPV kept playing with no control. It is now killed.
5. **Spawn errors:** a failed spawn kept a dead child, and a later kill error was misreported. Both fixed.
6. **Auto-skip:** it sent a seek on every frame while inside a segment. It now sends one per entry.
7. **Secondary subtitle:** a hard-coded track ID 2 was used. It now uses MPV's own ID.
8. **Subtitle cache:** a list was cached when every addon failed. That no longer happens.
9. **Unbounded maps:** the streams, subtitles and metas maps grew without limit. They are now bounded.
10. **Source runs:**
    - a reuse during an in-flight run returned an empty list, and now waits;
    - a run was reused after addon changes, and is now replaced;
    - expired runs were never freed, and are now pruned;
    - the late count included duplicates and rejects, and now counts only new kept sources.
11. **From the PR #43 review:**
    - TMDB rows dropped the full release date, so this year's upcoming films passed the taste shelf's future check;
    - session seeds were ordered by taste alone, and now keep their origin bands, with affinity computed once and rows sliced to what is read;
    - the taste key is memoized.
12. **Sources view:**
    - addon headings repeated when a source moved out of its run;
    - the search tools vanished while a filter was still on;
    - "يعرض" now uses `arabicCount`.

Rejected after checking: the claim that taste sorting drops in-progress titles from a session. `sessionSeeds` cuts to 18 before the sort and `prepareSession` reads every seed, so nothing was dropped. Bands were kept anyway.

Not changed: progress is still persisted every 5 s during a viewing. Debouncing it trades crash safety for speed, and needs measuring on Windows first.

Executed after the fixes:

- `npm test`: **500 passing, 0 failing** (491 + 4 source-run and late-count tests + 1 stored-shape addon test + 4 player tests).
- `npm run check` and `npm run build` pass.
- Mocked-bridge renders of the sources tools, late sources, the order switch and Sorting page, the Discover taste shelf and the session home were re-run at 980×680 and 1440×960: 0 errors, 0 overflow.

Not executed: any of the player fixes against a real MPV on Windows (double-click play, closing during a viewing, a slow pipe). The player tests use the real `Player` class with stubbed `stop`/`send`, plus source checks.

## 0.31.1 — addon order that keeps each addon's own order

The owner reported that sources did not follow their addons' order.

Causes found in code:

- In "ترتيب إضافاتي", `applyStreamPrefs` grouped streams by addon but kept Riwaq's engine rank inside each addon. An addon that sorts its own results (AIOStreams, Torrentio sorting options) lost that order.
- Priority was keyed by manifest ID alone, so two copies of one addon had the same rank and their streams interleaved by Riwaq's score. The Sorting page also listed such copies by a shared React key.
- The order could only be changed deep in Settings, and the list's heading always said "مرتبة بمحرّك رِواق".

What changed:

- Ranked streams carry `order`, their place in the replies as the addons sent them (run order, then each addon's own order), and `addonKey`.
- Addon order sorts by priority ID, then the copy's install position, then `order`. `streamOrderInside: "riwaq"` keeps the previous inside ranking.
- The Sorting page shows one entry per addon ID with a copy count, and a "داخل كل إضافة" choice.
- The sources list has an order switch that saves `streamOrder` and re-ranks with `again: true`; its heading names the order used.
- From the PR #43 review: the taste shelf names no addon, starts collapsed on Discover, and uses `LIKES`/`EXCLUDED` counts.

Executed:

- `npm test`: **487 passing, 0 failing** (471 + 3 in `tests/stream-prefs.test.mjs` + 3 in `tests/taste-discover.test.mjs`, plus #43's 10). They cover:
  - each addon's own order;
  - Riwaq inside an addon;
  - priority over install order;
  - two copies of one ID;
  - settings validation;
  - the client end to end with two addons, using `again`.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 and 1440×960:
  - the switch reorders "B.2160p A.1080p B.720p A.720p" to "A.720p A.1080p B.720p B.2160p" through one `again` call, and the heading changes;
  - the Sorting page lists "AIOStreams (2 نسخ)" once;
  - the inside choice and priority moves save;
  - the Discover taste panel starts closed with no addon wording;
  - 0 errors and 0 overflow.

Not executed: the owner's real addons on Windows.

## 0.31.0 — sources without waiting for the slowest addon

Why: the owner's real report showed addons that time out (NexoTV) or fail slowly. `getStreams` awaited every addon with `Promise.all`, so one dead addon held the whole source list for its full 16 s request timeout.

What changed:

- `core/source-wait.mjs` `gatherSources`: the list shows when every addon has answered, 4 s after the start once one addon has returned a stream, or (past 4 s with nothing) at the first stream plus 1.2 s. With no stream anywhere it still waits for every addon.
- Late addons keep running and fill a per-title run kept five minutes. Main emits `sources` (title, count, failed names) to the main window only. Details shows "ما زالت تبحث" and then a button that re-ranks the run with `again: true`, making no new request. `playerSources` reuses the run.
- Details matches a late report against the request it made (a ref). A mocked render first showed that comparing against the page's current `meta.type` accepted a report for the wrong kind after the page's metadata changed; this was fixed before commit.
- TMDB rows now carry genre names from TMDB genre IDs (Arabic for an Arabic metadata language), so session moods match Riwaq's own rows. "فانتازيا" joined the "wonder" mood. This also gives PR #43's taste ranker something to rank on those rows.
- The ready-sources count uses `arabicCount` (`READY_SOURCES`).

Executed:

- `npm test`: **471 passing, 0 failing** (462 + 9 in `tests/source-wait.test.mjs`). The new tests use real timers and fake addons. They cover:
  - early display and the soft and grace limits;
  - waiting for everyone when nothing is found;
  - run reuse for five minutes;
  - a late success and a late failure through `Client.getStreams`, with no addon address in the event;
  - `again` making no new request while keeping existing keys valid;
  - a replaced run staying quiet;
  - main and preload wiring, and HUD exclusion;
  - TMDB genre naming and mood matching.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 (popup) and 1440×960 (on the page):
  - the late line appears;
  - reports for another title or another kind are ignored;
  - the button reads "وصل مصدران من إضافات تأخرت · أضفها للقائمة";
  - pressing it shows 3 sources through one `again` call;
  - 0 errors and 0 overflow.

Not executed: timings against real addons on Windows, a real slow or dead addon in the packaged app, and the player's source panel with late results.

## 0.30.1 — first real diagnostic report

The owner sent the first report from a real machine. It showed:

- **System:** Windows 11 build 26200, i7-14700F, RTX-class NVIDIA GPU, two displays (one 10-bit at 240 Hz).
- **Checks:** 11 ok and 4 warnings.
  - DPAPI, data folder, MPV 0.41 version and the 30-frame decode passed on Windows. This is the first real run of these checks.
  - Cinemeta, GitHub, TMDB, Wikidata and metahub were reachable.
- **Errors:** none recorded.

Findings and what changed:

- **Video surface:** "not clipped" while hidden is a false alarm, because `bounds()` sets clipping when the surface is shown. A hidden, embedded surface is now ok and says to run the check during a viewing.
- **Trakt 403:** the probe sent no `trakt-api-key`, which Trakt always refuses. It now sends the viewer's own Trakt headers, and without a client ID a 403 reads as "reachable, needs a client ID". The key never enters the report.
- **Addons, 7 of 57 failing:**
  - "Local Files" is served by the local Stremio Service, which was not running. It is now reported as "needs Stremio Service".
  - Three answered 404 (gone), one timed out, and two failed (521 and a connection error).
  - Two "AIOMetadata" entries are the same addon installed twice.
  - New `core/addon-health.mjs` classifies each addon as ok, slow, gone, down or needs-server, and flags duplicates.
  - The Addons page gained "افحص الإضافات" (IPC `addonsHealth`, behind the addons lock, results by key and name only), "احذف المتوقفة" (`removeAddons`, two-step confirm) and "عطّل اللي ما تستجيب".
- **Sanitizer:** the local service's port is now kept in the report (`http://127.0.0.1:11470/…`).

Executed:

- `npm test`: **462 passing, 0 failing** (456 + 6 in `tests/addon-health.test.mjs`). They cover classification, duplicates, the probe returning no addresses, bulk removal behind the lock, main and preload wiring, and the four report fixes.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render of the Addons page at 980×680 and 1440×960:
  - the health summary and per-addon chips appear;
  - removal needs a second click and sends only the gone addon's key;
  - disabling targets only the unresponsive addon;
  - 0 errors and 0 overflow.

## 0.30.0 — full diagnostic

Owner request: a settings button that runs a full diagnostic on Windows and produces results the owner can send back.

Executed:

- `npm test`: **456 passing, 0 failing** (449 + 7 in `tests/diagnose.test.mjs`). They cover:
  - `sanitize`: addon URLs reduced to their host, query strings, 32+ character keys, JWTs, e-mails, the Windows user folder and the home folder;
  - the error ring: capped and sanitized, with renderer errors re-sanitized;
  - `runCheck`: never throws, times out by itself and clears its timer;
  - `reportSettings`: choices only, never lists, paths or images;
  - a full `runDiagnostics` with injected fakes for Electron, the client, MPV runs and the network:
    - every area is checked;
    - a dead addon is named with its timeout, a missing Stremio Service is a warning, and a 401 from TMDB without a key counts as reachable;
    - the finished text holds no secret or addon path;
    - missing DPAPI and MPV are reported as failures, not crashes;
  - main gating the run behind the Settings lock, logging IPC, player and process errors, and keeping the methods off the HUD (source checks).
- `npm run check` and `npm run build` pass.
- Headless Chromium with a mocked bridge, at 980×680 (Riwaq's interface) and 1440×960 (classic):
  - the settings search for "تشخيص" finds the card;
  - while running it shows a busy label, then a summary and a list of checks;
  - the interface's own recent errors are sent with the request;
  - copy and save call main;
  - the preview renders line by line;
  - 0 errors and 0 overflow.

Not executed: the diagnostic on a real Windows machine. MPV spawning, `statfs`, the GPU info and the network probes there will be first exercised by the owner's report.

## 0.29.0 — what's new, shortcuts, settings search

Executed:

- `npm test`: **449 passing, 0 failing** (443 + 6 in `tests/whats-new.test.mjs`). They cover:
  - every release carrying its own highlights (the newest entry must equal `package.json`'s version), unique and newest first;
  - numeric version comparison and `seenVersion` validation;
  - "what's new" opening after an update (a profile used before the feature last saw 0.28.1), at most four releases, never on a fresh install and never twice;
  - the running version as the source and `seenVersion` written on close or silently;
  - "?" ignored in text fields;
  - binding labels for every playback key;
  - settings search folding Arabic and requiring every word.
- `npm run check` and `npm run build` pass.
- Headless Chromium with a mocked bridge, at 980×680 in Riwaq's interface and 1440×960 in the classic one, plus a fresh profile:
  - "what's new" showed 0.29.0 alone for a used profile with no record, and four releases for a profile that had seen 0.26.0;
  - closing it wrote `seenVersion: "0.29.0"`;
  - a fresh profile recorded the version without opening the window;
  - "?" in the search box typed a character, while on the page it opened the shortcuts with 31 playback keys;
  - "خصّص اختصارات المشاهدة" opened the hotkeys page;
  - settings search found pages for "إقتراحات" and "خطوة تقديم", showed the empty state for "زرافة", and its button cleared the search;
  - 0 errors, 0 overflow.

Not executed: Windows.

## 0.28.1 — settings that did nothing

Owner report: some settings buttons do not work because they come from older updates and do not match the current version.

How the problems were found (all scripts in the session scratchpad):

- **Static wiring.** Every `call`/`act`/`update` method in `src` was checked against the preload allowlist and main's `methods`. None were missing; the three window buttons go through `windowControl`.
  - Every `select` option and `toggle` in the settings components was checked through `safeSettings`: 78 values, all kept.
- **Behavioural page audit.** In headless Chromium with a mocked bridge, in both interfaces, each of the 35 settings pages was opened. Every toggle, select and non-destructive button on it was pressed.
  - Result: 0 page errors and 0 calls to methods main lacks.
  - The update switches and the adult-content toggle stayed unchanged, because the mock does not emulate `updatesConfigure` or `profileUpdate`. Both were confirmed in code: they save and return the public state.
- **Visual effect audit.** For each look option, the computed styles of sample elements were compared across values on home and on a title page.
  - Six options had no effect in Riwaq's interface: card corners on the card frame, the corner style, the accent gradient, logo style, logo tint, and (only in the classic interface) the logo tint against the default accent.
  - A targeted probe then measured each of these on the exact element. After the fixes, every value changes its element in Riwaq's interface: card frame radius 0→28 px, search box 4→18 px, gradient on the main button, monogram and name shown or hidden per logo style, gold tint against a blue accent.

Fixed:

- `session.css`: the card frame, search box and session button now follow `--poster-radius`, `--radius` and `--accent-fill`, plus a gold tint rule for the monogram.
- `RiwaqNav.jsx`: honours `logoStyle`.
- `HomeEditor`: hides the hero section in Riwaq's interface, and its move buttons skip it.
- The hero-only glow mode no longer shows a hidden hero's art, and is labelled "صفحة العمل فقط".
- `SessionHome.jsx`: Arabic plural forms (`arabicCount`) and an initial for a pick without a poster.

Executed:

- `npm test`: **443 passing, 0 failing** (440 + 3 in `tests/settings-wiring.test.mjs`). The new tests keep the IPC wiring, the option validation and these look fixes from regressing.
- `npm run check` and `npm run build` pass.
- The session page was re-rendered at 980×680 and 1440×960: 0 errors, 0 overflow.

Not executed: Windows.

## 0.28.0 — Discover arranged by Riwaq

Owner request: arrange Discover by Riwaq's own categories, as home is, and name no addon there.

Executed:

- `npm test`: **440 passing, 0 failing** (433 + 7 in `tests/discover.test.mjs`). They cover:
  - the sections with and without a TMDB key;
  - unique `d-` keys that never collide with home's rows;
  - every TMDB row building a valid request, with "recent" windows from today;
  - plan entries carrying only opaque keys and Riwaq's labels;
  - the Cinemeta URLs;
  - addon catalogs folded into sections without names or keys that open them, and de-duplicated against Riwaq's rows;
  - the tabs offered;
  - `Client.catalogPlan({ discover })`, the full-page plan and `catalog` serving a Discover row, through a mocked `request`;
  - the generic failure notice in `App.jsx`.
- `npm run check` and `npm run build` pass.
- Headless Chromium render with a mocked bridge, at 980×680 with TMDB and at 1440×960 without:
  - three addon catalogs with distinctive names were loaded alongside, plus a failing addon;
  - the page text never contained any addon or catalog name, and the failure read "بعض الأعمال لم تصل بعد";
  - the tabs were correct, the hint showed for Arabic without a key, and the sports tab came from an addon catalog;
  - "عرض الكل" opened the paged full page;
  - 0 errors, 0 horizontal overflow.

Not executed: live TMDB or Cinemeta (both blocked here), Windows.

## 0.27.0 — next episode ready, per-series skip

Owner request: develop further, and review PR #36. PR #36 was reviewed (427 tests, build, mocked-bridge render at 980×680 and 1440×960 with no errors or overflow) and merged on the owner's instruction. This branch merged locally with it passes 433 tests.

Executed:

- `npm test`: **425 passing, 0 failing** (419 + 6 in `tests/next-episode.test.mjs`). They cover:
  - `prefetchDue`: autoplay on, a series, more than two minutes long, and four minutes left or 90% watched; never live, films or unknown durations;
  - `prefetchTarget`: the queue head first, otherwise the next released episode, and nothing after the last;
  - `prefetched`: used only for the same title and profile within ten minutes;
  - `advance` using the early answer and asking again when it has no playable source, and the effect asking once per episode and profile (checked by reading `src/App.jsx`);
  - `skipPreferences` and `cleanSkipExcept`: an excluded series turns "auto" into "button" and never turns skipping on;
  - the `Player` reading live skip preferences, so an exclusion stops the automatic seek at once while the button stays.
- `npm run check` and `npm run build` pass.
- Mocked-bridge render at 980×680 on a series page with `skipIntro: "auto"`: the "تخطٍّ تلقائي للمقدمة هنا" toggle shows, starts checked, and adds the series to `skipExcept`; 0 errors, 0 overflow.

Not executed: real consecutive episodes with MPV on Windows, real addons, real chapter-based intros.

## 0.26.0 — series memory and one seek step

The owner asked for further development and a look at PR #34. That review (Codex, `codex/review-0.25-stability`, CI green, 407 tests passing locally) left two open playback findings. This release fixes both and adds the two most requested community items it listed: Harbor #1419 (keep the source) and Nuvio #611 (remember audio and subtitle tracks).

Executed:

- `npm test`: **414 passing, 0 failing** (402 + 12 in `tests/series-memory.test.mjs`). They cover:
  - `inputConf` no longer containing a fixed `seek N`, and the shipped `assets/player-input.conf` matching it;
  - `seekAmount` for both steps, with out-of-range fallbacks;
  - the running `Player` reading the step from `settingsNow` at each `riwaq-seek` message;
  - `safeSettings` for `seekStep`, `seekLongStep`, `rememberSeries` and `seriesMemory`;
  - source and track identities that never carry a URL;
  - track matching by language, title and flags, with forced versus full kept apart and "off" remembered;
  - the memory capped at 200, newest first, merged per series and forgettable;
  - `preferRemembered` staying inside the filter band;
  - `Client.getStreams` putting the remembered release of episode 1 first for episode 2, so the first supported stream (the one autoplay takes) is the same release. This runs on a mocked addon `request`.
  - The stale-subtitle guard and the record-only-viewer-choices rule in `electron/main.mjs`, checked by reading the source, since main needs Electron.
- `npm run check` and `npm run build` pass.
- Headless Chromium render with a mocked bridge (`scratchpad/ui/render-29.mjs`) at 980×680 (sources popup) and 1440×960 (sources on page):
  - the "مصدرك السابق" chip appears on the first source only;
  - the note above the list is shown, and "انسَ اختياري" sends `forgetSeries` with the series ID;
  - the settings toggle, the long-step select and the "المسلسلات المحفوظة" row are present;
  - 0 page errors and 0 horizontal overflow.

Not executed:

- No real MPV viewing of consecutive episodes on Windows. Track restoring and the keyboard seek through MPV's script message were not exercised with a real file or MPV build.
- No live addon streams.

## 0.25.1 — Trakt connection

The owner reported problems connecting to and talking with Trakt, with a screenshot of the generic toast "تعذّر إكمال العملية. تحقق من الاتصال والإعدادات ثم أعد المحاولة."

- That sentence comes from main's `cleanError`. It replaces any error message that is not Arabic, so Trakt's "HTTP 4xx" answers were hidden.
- Trakt, its documentation and its developer site are blocked from this build environment (egress proxy). The diagnosis therefore rests on web search results and on the reference apps.
- Trakt's documentation ("Required Headers") and developer reports say that Trakt's API sits behind Cloudflare and refuses requests without a User-Agent with 403, including `/oauth/device/code`. Riwaq sent no User-Agent on any Trakt request.
- The same sources confirm that OAuth requests now belong on `auth.trakt.tv`, which Riwaq already used. Harbor and Nuvio in `refs` still use `api.trakt.tv` for some of them.
- The activation page Riwaq showed, `auth.trakt.tv/activate`, was not Trakt's `verification_url`. The apps-page link `app.trakt.tv/settings/apps` was replaced with the documented `trakt.tv/oauth/applications`.

Executed:

- `npm test`: **402 passing, 0 failing** (398 + 4 in `tests/trakt-connection.test.mjs`). They cover:
  - device code, API and refresh requests all carrying `User-Agent: Riwaq/<version> (+https://github.com/ABADIOSA/riwaq)` with the API key and version headers;
  - the activation page taken from Trakt's reply only when it is HTTPS on trakt.tv;
  - 403 at connect, 401, 429, 5xx and other codes read as Arabic sentences, with `status` kept;
  - device polling 409/410/418 explained;
  - main's `cleanError` showing bare status codes.
- The scrobble test (409 means already recorded) passes, now reading `error.status`.

Not executed: a real Trakt account (blocked here), Windows.

## 0.25.0 — home by Riwaq's own categories, Discover by groups

The owner asked for a default home organisation for viewers who build no collections or who have so many addons that one row per catalog spoils the page, and the same for Discover's tabs (screenshot: arabcity-akwam, wecima, youtube, Berserk, DC, Marvel, Starwars, Sport…).

- A first version grouped the addon catalogs into shelves. The owner replied that they meant Harbor's approach: titles arranged by the app's own categories, not by addon.
- Harbor's home builds TMDB rows with a key and Cinemeta genre rows without one, and was studied for behaviour only.
- 0.25.0 therefore puts Riwaq's own rows (`core/feed.mjs`) first on home, and keeps the addon groups only for what those rows do not cover.

Executed:

- `npm test` before the Trakt section: **394 passing, 0 failing**. New since 0.24.1: 4 in `tests/smart-groups.test.mjs` and 5 in `tests/feed.test.mjs`. They cover:
  - the owner's catalogs classified into groups;
  - layouts with and without collections;
  - the groups kept beside the feed;
  - feed plans with and without a key, carrying keys and labels only;
  - hidden rows;
  - TMDB trending, chart, upcoming and Arabic/Korean discover requests;
  - backdrops from chart results;
  - Cinemeta URLs by genre and skip;
  - `Client.catalogPlan`/`catalog` serving `feed:` keys from a fake TMDB and a fake Cinemeta, including planning a single feed row for its full page.
- `npm run check`, `npm run build` and `tests/undefined-names.test.mjs` pass.
- Rendered in Chromium at 1440×960 with a mocked bridge, 12 addon catalogs modelled on the owner's and mocked feed rows:
  - With a TMDB key, home showed the 21 TMDB rows in order (رائج هذا الأسبوع … قريباً في السينما). Below them were shelves for مقترحة لك, عربي, قنوات وبث مباشر, رياضة and يوتيوب وفيديو (no films, series or anime shelves). The hero was taken from the first feed row.
  - Without a key, home showed the 16 Cinemeta rows, with an anime shelf among the addon shelves.
  - A feed row's "عرض الكل" showed 15 cards, and "تحميل المزيد" requested page 2 and showed 30.
  - Discover never requested the feed and showed only addon catalogs.
  - The settings card listed 21 Riwaq rows, and hiding "رعب" saved `feedHidden: ["horror"]`.
  - No page errors, no overflow.
- Found by the render and fixed: a feed row's full page planned no catalog, because `catalogPlan` with a `catalogKey` only searched addons.
- The earlier Discover group tabs render from the first version still applies: 10 tabs with counts, and "عربي" left only the Arabic catalogs.

Trakt suggestions (asked for after the feed: "a section of suggestions linked to Trakt"):

- `tests/trakt-suggestions.test.mjs` (4 tests) covers:
  - the request URL and bearer token;
  - dropping titles without an IMDb ID;
  - the 30-minute cache and `force`;
  - "not interested" sending `DELETE /recommendations/movies/tt…` and removing the title;
  - nothing requested without a token;
  - a reply refused when the account changes mid-request;
  - disconnect clearing the cache;
  - the section joining a pre-0.25 arrangement after "upnext" but not one saved with `homeSeen`;
  - the IPC staying off the HUD bridge.
- The section-count test now expects 8.
- `npm test`: **398 passing, 0 failing**.
- Rendered in Chromium with a mocked bridge and a profile whose saved `homeSections` predates the section:
  - Connected: the section appeared after "upnext" with 8 film cards. "مو مهتم" removed one and showed "لن يقترح تراكت «…» بعد الآن". The series chip showed 5 cards, "تحديث" asked with `force`, and a card opened its title page.
  - Not connected: the invitation's "اربط تراكت" opened the settings.
  - No page errors, no overflow.

Not executed: real TMDB or Cinemeta responses (Cinemeta is blocked from this build environment), the first-load cost of matching TMDB rows to IMDb IDs on a real key, a real Trakt account's suggestions, Windows.

## 0.24.1 — Discover without a sideways scrollbar, "عرض الكل" restored

The owner sent a screenshot of a window-wide horizontal scrollbar on the Discover page.

Reproduced on a build of the published 0.24.0, with Discover holding 18 types (AIOLists-style names such as "Top Fantasy/Sci-Fi Movies"):

- The page overflowed by 1083 px at 980×680, 639 px at 1440×960 and 85 px at 2000×1100. The overflowing elements were the type buttons in `.filter-tabs`, a single non-wrapping flex line.
- Pressing "عرض الكل" threw `liveRows is not defined` and rendered nothing. 0.22.0 had moved `liveRows` inside the `shownRows` memo, but the full-catalog grid still used it.

Fixed:

- The type tabs are a `ScrollRow` with arrows; buttons do not shrink and long names are ellipsized with a `title`.
- `.content` has `overflow-x: clip`.
- The grid uses `shownRows`.
- New `tests/undefined-names.test.mjs` parses every `src`, `core` and `electron` module with rolldown's parser, walks its scopes, and fails on any undeclared identifier. It fails on the old App.jsx (`liveRows`) and passes now.
- A global ESLint `no-undef` run over the same files found nothing else.

Executed:

- `npm test`: **385 passing, 0 failing** (382 + 2 in `tests/undefined-names.test.mjs` + 1 layout test in `tests/performance.test.mjs`).
- Same render after the fix: overflow 0 at all three sizes, "عرض الكل" showed 30 cards, and there were no page errors. The tab arrows sit centred on the buttons.

- The first release run of 0.24.1 failed on the Windows runner before packaging, so nothing was published. The new test built its root with `new URL("..", import.meta.url).pathname`, which reads `/D:/a/…` on Windows and joined into `D:\D:\a\riwaq\riwaq\src`. Pull-request CI runs on Linux and had passed. The test now uses `fileURLToPath`; `path.win32.join` of the runner's URL gives `D:\a\riwaq\riwaq\src`.

Not executed: Windows, the owner's actual addon set.

## 0.24.0 — the artwork glow follows the pointer

The owner noticed that the artwork glow was tied to the hero's title. They asked for it to follow the title under the mouse, with settings to customise it.

Executed:

- `npm test`: **382 passing, 0 failing** (378 + 4 in `tests/ambient.test.mjs`). They cover:
  - defaults (follow the pointer, return on leave) and field-by-field validation of all seven settings;
  - every blur choice covering the window (size × scale ≥ 120);
  - card art: backdrop first, metahub's backdrop for an IMDb ID without one, HTTP and credential-bearing addresses refused, and data attributes read safely;
  - layer styles carrying their own picture, strength and fade, with no `ambient` variable among the root's theme variables.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 1440×960: three cards with distinct blue, red and green artwork, a 250 ms delay and no fade. The blue title was on the hero.
  - Follow the pointer, return on leave: 100 ms on the red card kept blue. At 550 ms it was red, then green on the green card, then back to blue (the hero) 900 ms after the pointer left.
  - Stay, with posters: the red poster, then the green poster, and still the green poster after leaving.
  - Hero only: blue throughout.
  - Two layers, no page errors.

Not executed: Windows, a real GPU's cost for the crossfade, real artwork.

## 0.23.0 — sources in a window

Before merging 0.22.1, the owner asked that pressing Play show the sources in a popup window. 0.23.0 carries that and the 0.22.1 resolution fix below.

- `sourcesPopup` (default on) makes Play open the sources section inside a `Modal`.
- The heading (with the quality filter and refresh) is sticky while the list scrolls, and the close button stays visible.
- A started stream closes the window, and so do Escape and the close button; the title page stays.
- "اعرض المصادر" reopens the window without a new stream request.
- With `sourcesOnOpen`, or with `sourcesPopup` off, the sources stay on the page as in 0.17.

Executed:

- `npm test`: **378 passing, 0 failing** (377 + 1 in `tests/performance.test.mjs`). The order test in `tests/credits-more.test.mjs` now checks where the sources section is placed instead of where its markup is written. The new test covers the setting's default and validation, that `sourcesOnOpen` keeps the page layout, and that a started stream closes the window.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960, with 12 mocked sources, including the two from the owner's screenshot:
  - before Play there is no dialog, and the hint says sources open in a window;
  - after Play, 12 sources are in the dialog and none are on the page, with the HiDt release shown as 1080p and the FraMeSToR remux as 4K;
  - after the list scrolled 600 px, the close button stayed inside the dialog and the heading stayed 27 px from its top;
  - Escape closed only the dialog, "اعرض المصادر" reopened it, and pressing a source's play button sent `play` and closed it;
  - with `sourcesPopup` off, the 12 sources were on the page;
  - no page errors, no overflow.

Not executed: Windows, real addon responses, real playback after choosing a source.

## 0.22.1 — resolution from the stated line count

The owner sent a screenshot of two sources for The Fantastic Four: First Steps, both marked 4K. The addon labelled the first "HD" and the second "4K".

- The first stream's chips name the group HiDt, BluRay, x265, HDR10 and Dolby Vision at 12.29 GB. That matches HiDt's "1080p UHD BluRay … DV HDR10 x265" releases.
- `parseResolution` tested `2160|4k|uhd` before `1080`, so "UHD", which names the 4K disc the encode came from, made it 2160.
- It now takes a stated line count first, highest first: `4320`, `2160`, `1440`, `1080`, `720` with `p`/`i`, or bare when not followed by a size, rate, frame rate or decimal. Only then does it read words: `8K`, `4K`/`UHD`, `2K`, `FHD`, `HD`.
- The owner's imported NardBadges pack defines its 4K badge the same way (`2160|4k|uhd` without `1080|720`). Its picture replaces the built-in resolution chip, so the chip follows the corrected value.

Executed:

- `npm test`: **377 passing, 0 failing** (376 + 1 in `tests/stream-engine.test.mjs`). The new test covers:
  - the HiDt-style filename gives 1080, DV+HDR10, tier `1080p_HDR`;
  - a FraMeSToR 2160p UHD remux stays 2160;
  - "4K Remastered 1080p" gives 1080;
  - "UHD BluRay" alone gives 2160;
  - "4K … 720 MB" and "1080 kbps 4K" give 2160;
  - "1080i", "FHD" and "HD" give 1080, 1080 and 720.
- The existing remux, scoring and badge-pack tests still pass.

Not executed: the owner's actual addon response, Windows.

## 0.22.0 — lighter and faster

The owner said Riwaq felt heavy and slow. I measured a mocked home page in headless Chromium at 1440×960: 100 addon catalogs of 60 titles each, artwork ambience on, using `scratchpad/ui/perf.mjs`. These are renderer measurements without a GPU, and not Windows ones.

|                                                      | before                        | after                                                                 |
| ---------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------- |
| Home page fully loaded                               | 20.3 s (19.2 s of long tasks) | 3.6–4.0 s (2.7 s)                                                     |
| DOM elements / poster cards                          | 127,513 / 6,002               | 52,921 / 2,450                                                        |
| 3 s of 30 Hz player updates: frame rate / long tasks | 4 fps / 63.2 s                | 58–60 fps / 0 s                                                       |
| 10 hero turns, extra time                            | 16.9 s                        | 0.7–1.0 s (scripting 55–74 ms, style 65 ms, layout 52–64 ms in total) |

Causes found and fixed:

- **Player updates:** `electron/player.mjs` emitted the whole player state on every MPV `time-pos` change, which happens on every frame. Each emission re-rendered the whole app, including every mounted rail, and the HUD.
- **Rails:** every rail mounted 60 cards.
- **Re-renders:** nothing was memoized, and callbacks were new on every render.
- **The finished set:** its identity changed on every progress save, so every card re-rendered.
- **Rating badges:** each poster's badge carried a `backdrop-filter`.
- **Ambience:** the layer blurred a full-window image by 90 px, and its variable sat on the app root, so every hero turn restyled the whole document.

Executed:

- `npm test`: **376 passing, 0 failing** (372 + 4 in `tests/performance.test.mjs`). They cover:
  - sixty position updates in a burst produce one immediate and one coalesced emission with the latest position;
  - a pause change goes out at once and folds in a pending position;
  - a pending position is dropped when the viewing stops;
  - source checks that `Rail` and `Poster` are memoized, that rails start at 12 cards, that the glass rating has no backdrop filter, that rails keep `content-visibility`, and that the ambient variable is off the app root.
- `npm run check` and `npm run build` pass. The startup bundle went from 612 KB to 437 KB. Settings, add-ons, library, live TV and folder pages are separate chunks, and each opened without errors in Chromium.
- In Chromium:
  - a catalog rail grew to its 60 cards as its forward arrow was pressed;
  - the hover frame on an arched card is not clipped;
  - the 0.21 hero and logo render check and the 0.20 countdown render check still pass, with no page errors and no overflow.

Not executed: Windows, a real GPU, real MPV playback (the 4 Hz position updates in the HUD were not watched on a real film), and a real account with many add-ons.

## 0.21.0 — title logos, hero arrows, prayer popover

The owner asked why the hero typed a title's name instead of its logo (Arabic or original language), and why the hero had no arrows. They added that clicking the prayer chip was broken: its popover opened beneath the hero.

Executed:

- `npm test`: **372 passing, 0 failing** (367 + 5 in `tests/logos.test.mjs`). They cover:
  - Arabic-first and original-first ranking, with French and other languages left out;
  - only validated IMDb/TMDB IDs and languages enter requests;
  - fallback from TMDB to the addon logo, then metahub, with credential-bearing addon logos refused;
  - setting validation;
  - `Client.titleLogos` against a fake TMDB: one `find` and one `images` call per title and mode, nothing without a key, nothing in text mode.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960, with four hero titles:
  - one has a mocked TMDB Arabic logo, one has no logo anywhere (metahub 404), one has only metahub's logo;
  - the hero showed the TMDB logo with the name as alt text, then the typed name, then the metahub logo;
  - the arrows went next and previous, and the left arrow key went next;
  - left untouched for 9.5 s it turned to the next title; hovered for 12 s it did not;
  - the prayer popover is the topmost element at its centre and bottom corner;
  - the title page showed the same logo;
  - no page errors, no horizontal overflow.
- Found by the render and fixed: the title page lacked the `TitleLogo` import, which blanked the app on opening a title.

Not executed: real TMDB logos, Windows.

## 0.20.0 — countdowns to upcoming titles

The owner shared a YouTube live countdown and, asked what it was (YouTube is blocked in this build environment), said it was the countdown to Avengers: Doomsday. Riwaq now counts down to any upcoming film or next episode, and can pin it to the home page.

Executed:

- `npm test`: **367 passing, 0 failing** (363 + 4 in `tests/countdown.test.mjs`). They cover:
  - local-midnight targets and the remaining days, hours, minutes and seconds;
  - a series' nearest numbered unaired episode;
  - TMDB's Saudi theatrical date chosen over digital;
  - pinned list validation and the limit of 12.
  - The home-section count test now expects 7 sections.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge and a fixed clock (2026-10-01 15:20, Asia/Riyadh) at 980×680 and 1440×960, for a film released 2026-12-18 with a mocked Saudi cinema date of 2026-12-17:
  - the title page reads "السينما في السعودية بعد" with 76 days 08:39:56, then 08:39:53 three seconds later;
  - it lists both dates and hides "ends at";
  - pinning adds the home section right after the hero, and the home card ticks;
  - removing it clears both;
  - no page errors, no horizontal overflow.
- Found by the render and fixed: in the Riwaq identity a long Latin hero title was cut at the hero's fixed height. Titles now scale with the window and stay within two lines.

Not executed: real TMDB release dates, Windows.

## 0.19.0 — Riwaq's own identity, prayer times, episodes with stills

The owner said the interface felt like Harbor's and wanted something only Riwaq has. They also asked why episodes had no pictures or descriptions. The addon's episode `thumbnail` and `overview` were never shown.

Executed:

- `npm test`: **363 passing, 0 failing** (353 + 4 in `tests/season-details.test.mjs` + 6 in `tests/prayer.test.mjs`), all mocked or pure.
  - Prayer tests:
    - every listed city and season keeps the order Fajr < sunrise < Dhuhr < Asr < Maghrib < Isha, with Dhuhr between 11:15 and 12:50;
    - Makkah on the June solstice is within 3 minutes of remembered Umm al-Qura times (4:12, 12:22, 3:42, 7:05). These come from memory, not a fetched timetable;
    - Isha is Maghrib + 90, and 120 on a Ramadan day;
    - Hanafi Asr is later, MWL Isha is angle-based;
    - next prayer and prayers inside a span; clocks, runtimes and settings validation.
  - Season tests:
    - TMDB parsing, generic names dropped, English filling, addon-first merging;
    - the client caching both the TV ID and the season.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge and a fixed clock (2026-10-01 15:20 in Jeddah) at 980×680 and 1440×960:
  - the root carries `identity-riwaq`, poster corners compute to the 50% 26% arch, and the heading font is Sakkal Majalla. This Linux build has no such font, so it fell back; on Windows it is present;
  - the prayer chip reads "العصر 3:37 م · بعد 17 د", and its card lists the six times with Asr marked;
  - a 2 h 46 m film reads "يخلص 6:06 م · يمر فيه أذان العصر (3:37 م)" (Maghrib at 6:11 is correctly not crossed);
  - episode cards show stills, Arabic titles and descriptions from the mocked TMDB season, a watched check, a progress bar, and blurred spoilers;
  - switching the city to Riyadh shows Dhuhr 11:43, and the auto-pause toggle saves;
  - switching identity to classic and back works;
  - no page errors, no horizontal overflow.
- Two defects caught by the render and fixed before this result:
  - the arch lost to `.app.cardstyle-* .poster-image`;
  - a relative heading size shrank hero titles.

Not executed:

- `checkPrayer` in main (a real viewing reaching an adhan).
- Real TMDB season requests.
- Windows rendering of Sakkal Majalla.
- Comparison against an official Umm al-Qura timetable file.

## 0.18.0 — arrows instead of horizontal scrollbars

The owner asked for the horizontal scrollbar to be replaced by arrows that reveal the cast and titles a row could not show.

Executed:

- `npm test`: **353 passing, 0 failing**. No logic changed in core.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960:
  - A 40-title catalog row (previously cut to 14) showed only "التالي" at the start. One press moved it 619 px at 980 wide and 983 px at 1440. It then showed both arrows, and at the end only "السابق"; "السابق" moved it back.
  - 24 actors and 30 episodes on a title page each moved with their arrows.
  - No scrollbar remained: offsetHeight equalled clientHeight on every row.
  - The first render found the cast row stretched to its content inside the page grid (6740 px wide, nothing to scroll). `min-width: 0` on the wrapper and on the title page's children fixed it before this result.
  - No page errors, no horizontal overflow.

Not executed: Windows, a touch screen.

## 0.17.1 — update checks that survive GitHub's rate limit

The owner's installed 0.16.0 showed "لم يكتمل التحديث" with "المتاح 0.16.0" after 0.17.0 was published.

Diagnosis from the code (not a Windows log):

- The stored latest version stayed 0.16.0, so the release list request failed before the new list was stored.
- The generic message appears only for a non-Arabic error. That points to an HTTP status from the anonymous GitHub API: most likely its 60-per-hour limit, which carrier NAT shares, or a server error.

Executed:

- `npm test`: **353 passing, 0 failing** (347 + 6 new in `tests/update-fallback.test.mjs`, mocked). They cover:
  - the Atom feed read like the API list;
  - a 403 from the API falling back to the feed and still verifying the signed manifest;
  - a tampered manifest refused through the feed;
  - a release without a manifest left manual, and a beta never offered on the stable channel;
  - a specific reason and code when both routes fail, with a retry after 20 minutes but not after 10;
  - error descriptions that never carry addresses.
- Existing updater tests are unchanged and pass.
- `npm run check` and `npm run build` pass.

Not executed:

- The github.com feed was not fetched live: this build environment's proxy refuses github.com paths outside the session's API scope, so the parser was tested against a fixture in GitHub's documented feed shape.
- No Windows run.
- An installed 0.16.0 still checks with its old updater, so it needs the limit to reset or a manual download to reach this version.

## 0.17.0 — a page for every title, sources after Play, an artwork gallery

The owner asked for a standalone page per title with all its information and a gallery of backgrounds, posters, logos and fan art, and for sources to appear only after pressing Play.

Executed:

- `npm test`: **347 passing, 0 failing** (340 + 7 new in `tests/artwork.test.mjs`), all mocked. They cover:
  - TMDB image ordering and sizes, including whole SVG logos;
  - Fanart.tv tabs, previews, likes and the host filter;
  - the keyless addon and metahub images, merging and the browser-open host list;
  - the `sourcesOnOpen` setting;
  - the client gathering TMDB and Fanart.tv art with keys never in the result, then caching it;
  - missing keys named, and a Fanart.tv 404 not counted as a failure.
- The makers-above-sources check now matches the streams section by class alone.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960, using generated images:
  - a poster opens a page, not a dialog, with the home view hidden;
  - no stream request is made until Play, then exactly one, and the sources appear;
  - "about" lists seven facts, and the gallery shows 7 backdrops, 9 posters (3 when filtered to Arabic), 2 logos and 4 fan art kinds;
  - the viewer moves with the arrow keys and sets a backdrop as the wallpaper;
  - Escape closes the viewer, then the page, and the home view returns at the same scroll position (300);
  - in a series, picking an episode requests nothing, and clicking it again shows its sources under "م1 · ح2";
  - the back button works;
  - no page errors, no horizontal overflow.

Not executed: live TMDB or Fanart.tv image requests with real keys; anything on Windows.

## 0.16.0 — badge packs from a link

The owner asked for links such as https://harbor.site/badges/harbor-light.json to be accepted. harbor.site is refused by this build environment's egress policy, so that file was not fetched here. Its format was read in Harbor's MIT source (`stream-badges.ts`, `packs-tab.tsx`: Harbor lists it as a Nuvio-format pack) and in Nuvio's `StreamBadgeRules.kt` (behaviour only).

Executed:

- `npm test`: **340 passing, 0 failing** (328 + 12 new in `tests/badge-packs.test.mjs`). They are mocked, and cover:
  - Nuvio and Harbor formats, name-to-chip mapping and art replacement rules;
  - pictures and styles carried into the picker;
  - Java pattern and ARGB colour normalization, and forgiving JSON;
  - a 300-badge pack capped at 250 rules, and the export round trip;
  - public-HTTPS link checks and the redirect rules;
  - the safe `(?:[^.]*\.)` run and the matching deadline.
- **Live, real pack:** NardBadges (106 badges, same Nuvio format, served from raw.githubusercontent.com) was fetched through the real `fetchPackText` in Node and imported whole:
  - 30 built-in pictures and 76 rules, none refused;
  - 300 realistic stream titles matched in about 335 ms, and the worst single rule on an adversarial 400-character title took about 40 ms.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960, using the real NardBadges text as the fetched pack and generated PNGs as its pictures:
  - an http link is refused;
  - the preview lists 30 pictures and 76 rules, and installing adds them;
  - the rules page hides the 76 pack rules until asked;
  - the picker shows pictures for 4K, DV+HDR10, HEVC, REMUX and Atmos 7.1, plus rule pictures (Atmos+DV, REMUX 1, PRIME, WEB 1), with sizes and seeds left as text;
  - no page errors, no horizontal overflow.

Not executed: fetching harbor.site itself (blocked here, not by Riwaq); anything on Windows.

## 0.15.0 — Harbor's settings pages

The owner shared three screenshots of Harbor's settings and asked for those features. Built in four commits: grouped settings with window, ambience, themes, logo and screensaver; stream filters, ordering, picker and badges; services, debrid, home servers and the torrent engine; AI search, spoiler protection, player layout, award icons and library filters.

Executed:

- `npm test`: **328 passing, 0 failing** (296 + 32 new), all mocked:
  - `tests/look.test.mjs` (5): appearance fields, saved themes, window settings and root classes.
  - `tests/stream-prefs.test.mjs` (7): filters, source mode with fallback, addon priority, pattern guard, rule badges and packs.
  - `tests/services.test.mjs` (9): debrid requests and account parsing for five services, watch providers and chosen services, home-server helpers, streaming-server values and profiles. Also, with a mocked `request`:
    - debrid keys kept out of `publicState` and checked without redirects;
    - a Jellyfin sign-in keeping only the token, with "your copy" first among streams, its token-bearing URL only in main, and disable/remove;
    - service rows reporting `needs: tmdb` without any request;
    - a streaming-server change verified by re-reading it.
  - `tests/wave4.test.mjs` (11): adult addons and titles, spoiler IDs, HUD presets and settings, the watched-mark class, award families and AI requests. Also:
    - defensive parsing of AI replies and name/year matching;
    - AI search through mocked TMDB, with the key never in `publicState`;
    - a rejected key reading as rejected;
    - a hide-adult profile skipping an adult addon and a flagged title, with turning it off gated by the Settings lock.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960 (HUD at 980×552):
  - every new page opens in Harbor's order;
  - services: choosing two adds their home section and two home rows; a saved debrid key shows "ends soon · 5 days";
  - home servers: a wrong password adds nothing and clears the password field; a right one lists the server with its item count, and the toggle works;
  - P2P: the profile moves from balanced to fast and the cache to unlimited; the server page reports connected with its version;
  - details: episodes 3–5 blurred after episode 1 is finished and 2 is current; trophies read "2 الأوسكار", "1 غولدن غلوب", "+1 أخرى";
  - AI search: a saved key clears its field; the results page asks on demand and shows a suggestions row;
  - player layout: custom hides the chosen controls; the HUD shows 11 controls in full, 7 in minimal and 4 in cinema, and hides the title in cinema;
  - a finished film carries the watched mark; hide adult and the details background save;
  - window, filters, sorting, picker, badge rules and packs were rendered in the earlier commits.
  - No page errors, no horizontal overflow.

Not executed:

- Nothing ran on Windows: frames, drag-anywhere, taskbar icon or relaunch.
- No real debrid key, Jellyfin/Emby server, Stremio Service settings write, Groq or OpenRouter key, or live TMDB watch-provider list was used.
- No real adult-flagged addon was tried.

## 0.14.0 — the best of Harbor, Nuvio, Nuvio HTPC and Stremio Community

The owner asked for a comparison of the latest betas and the best shared feature plus the best of each. Sources were read at:

- Harbor `beta-branch` `ccd26f4` (0.9.128);
- NuvioMedia/NuvioDesktop `b1e0072` (0.1.26-alpha);
- UmbraProjects/NuvioDesktop `1389f50` (1.15.0 plus unreleased work);
- Zaarrg/stremio-community-v5 `3e96a6f` (5.0.0-beta.22).

All were read for behaviour only; see docs/REFERENCE-REVIEW.md.

Executed:

- `npm test`: **296 passing, 0 failing** (284 + 12 new, mocked):
  - `tests/trickplay.test.mjs` covers home-host detection, the three modes (torrents through the local server and live excluded), slices, safe MPV arguments and headers, the HUD method and setting, a fake-MPV grab returning a data URL with caching and temp-file cleanup, a newer request cancelling an older one, and three failures stopping previews.
  - `tests/best-of.test.mjs` covers the shuffle candidates (no specials, duplicates, future or watched episodes) and no repeats; finished films only for hide-watched, with search exempt; drop kinds with both windows routing navigation to the drop handler; and hold-speed validation with the swallowed click.
- **Real MPV frame grabs (Linux mpv 0.37 in the build container):** the actual `Thumbnailer` grabbed 320×180 JPEGs from a generated two-minute video in 80–115 ms each. Distinct frames came from 5 s, 61 s and 110 s, both from the local file and over HTTP with Range requests. Against an unreachable host it failed three times, then stopped.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×552/1440×810 (HUD) and 980×680/1440×960 (main):
  - no thumbnail while the pointer moves; one request and a preview after it rests, clamped inside the window at the edge;
  - holding the picture shows "2×" and sends speed 2, then 1 on release, with no pause; a short click still pauses;
  - with hide-watched on, a finished film is gone from home while an unfinished one stays;
  - the random episode picks an unwatched episode, switches the season, announces it and scrolls it into view.
  - No page errors, no horizontal overflow.

Not executed: previews through Windows mpv.exe, against real debrid, NAS or torrent streams; drag and drop on Windows; any of this in a Windows session.

## 0.13.0 — a page of its own for every folder

The owner confirmed the U.N.E folders now work, and asked for a standalone page when a folder is opened from the home page.

Executed:

- `npm test`: **284 passing, 0 failing** (279 + 5 new in `tests/folder-view.test.mjs`), mocked:
  - round-robin "all" without repeats;
  - tab, type, Arabic-folded search and every sort;
  - further pages appended once, and a page adding nothing ends the source;
  - random pick bounds;
  - `collectionSource`: a catalog with `skip` offers more and one without does not; the custom type is encoded in the skip URL; TMDB discover stops at the last page; an unknown row key is refused.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with a mocked bridge at 980×680 and 1440×960:
  - a pinned U.N.E-style collection on home, whose folder tile opens the folder page;
  - the tabs, where a series tab plus two "load more" presses end the button;
  - the type filter, search and an empty-search state, "newest" sort and the rows layout;
  - sibling folder switching, which returns to the top;
  - the random pick opening details;
  - "back" returning home, and the page opened from the collection view with "back" returning there.
  - Zero page errors, zero horizontal overflow.

Not executed: live addon, TMDB or Trakt paging; Windows.

## 0.12.4 — parity with Nuvio's collection sources

**Root cause found from the owner's shape-only diagnostic report.** In U.N.E, every addon source's `type` is a catalog name, such as "Trending Movies on Trakt", "IMDb's Top Drama Movies" or "Top Fantasy/Sci-Fi Movies". List addons such as AIOLists give each catalog its own custom type. Riwaq's `TYPE` pattern refused spaces, apostrophes and slashes, and capped the length at 40. As a result, nearly every source in every U.N.E folder was dropped into `unsupported`, and folders came across empty. A type is now any printable text up to 200 characters, and it is URL-encoded in the catalog request (a test checks `Top%20Fantasy%2FSci-Fi%20Movies`). Imported IDs are now stable (`nuvio-` plus Nuvio's ID with unsafe characters removed), so importing again replaces the earlier copy instead of duplicating it.

Further differences, found by comparing against Nuvio's model:

The owner uses the community collection U.N.E ("Ultimate Nuvio Experience"). nuvio.tv is blocked by this build environment's network policy, so the page was not read. Riwaq's importer was also compared against Nuvio's own collection model and TMDB resolver (GPL-3.0, read for behaviour only, nothing copied). Those differences, fixed:

- **Exclusion filters were dropped.** `withoutGenres`, `withoutKeywords`, `withoutCompanies` and `withoutWatchProviders` were dropped, so a discover folder fell back to generic popular titles. They are now sent as `without_*`.
- **The provider filter was ignored without a region.** A watch-provider filter with no `watchRegion` was ignored. Like Nuvio, Riwaq now assumes `US` and sends the monetization types.
- **Language and country were too strict.** Several original languages or origin countries, spaces, or unusual letter case were refused. They are now normalized and accepted.
- **Folders with an empty title were discarded.** Nuvio allows such a folder, with its name hidden behind a cover. It now takes the first source's title, or a numbered name. A missing cover falls back to `heroBackdropUrl` or `focusGifUrl`.
- **Limits were lower than community collections need.** They rise to 60 collections, 100 folders and 40 sources per kind.
- **The pasted JSON had to be a list.** A single collection, or `{collections: [...]}`, is now accepted as well.

Executed:

- `npm test`: **279 passing, 0 failing** (276 + 3 new), mocked:
  - U.N.E-shaped custom catalog types kept, resolved and encoded;
  - the Nuvio discover filters reach the TMDB query;
  - a nameless folder is kept with a cover fallback;
  - a single pasted collection is accepted;
  - 70 folders survive import.
- `npm run check` and `npm run build` pass.

Not executed:

- the U.N.E collection itself: only its shape report was seen, and the page host is blocked;
- live TMDB, Trakt or addon requests;
- Windows.

## 0.12.3 — Nuvio folders still empty for the owner

On 0.12.2, after re-running the Nuvio link, the owner still saw folders with only «المجلد فارغ» and no source rows. That means those folders arrived with zero sources Riwaq could read. The owner's data was not available, so this release widens what is accepted and adds a way to see the exact shape:

- Addon IDs and types were checked against strict patterns, which silently dropped sources. They are now refused only for whitespace, quotes or angle brackets. A source without a type matches its catalog by ID alone. A source that still fails is kept by name in `unsupported` instead of vanishing.
- `nuvioScan` reads every known Nuvio folder and picks the one written most recently, instead of the first one found.
- The preview lists every folder with its readable and unsupported source counts before import.
- A «نسخ تقرير التشخيص» button copies a shape-only report: store names, field names, provider and kind tags, and folder names. It carries no URLs, addon IDs or keys. It is gated by the Settings room lock and needs the current scan token.
- An imported folder with no sources says so and points to the report.

Executed:

- `npm test`: **276 passing, 0 failing**:
  - the preview's `folderList`;
  - a diagnostics report that contains no addon URL or key;
  - a typeless addon source kept.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium with mocked bridge data: the Nuvio dialog shows the per-folder list with no errors or overflow.

Not executed: the owner's actual Nuvio data; the clipboard copy on Windows; Windows.

## 0.12.2 — some folders were still empty

The owner reported that some Nuvio folders were still empty after 0.12.1. No screenshot was available, so every silent path to an empty folder was closed and made to explain itself:

- Rows with no titles rendered as nothing.
- Unknown Nuvio source providers were dropped.
- TMDB titles without an IMDb ID vanished.
- A folder with many TMDB sources could exceed TMDB's rate limit, since every external-ID lookup ran unthrottled, which lost titles quietly.

Executed:

- `npm test`: **275 passing, 0 failing** (271 + 4 new):
  - one row per source with its note: working, empty, failed, needs a search, addon missing, needs a TMDB key, needs a Trakt client ID, unsupported Nuvio source;
  - TMDB titles without IMDb hidden and counted, or shown as `tmdb:ID` through an addon that accepts that prefix, with TMDB posters;
  - TMDB calls never more than four in flight, with one retry;
  - an unknown Nuvio provider kept by name.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium at 980×680 and 1440×960: a folder with a working row, a TMDB source needing a key, an unsupported Nuvio source and a failed source shows each reason and a retry button. Every earlier scenario still passes. Zero page errors, zero overflow.

Not executed: live TMDB, Trakt or addon requests; the owner's actual Nuvio data; Windows.

## 0.12.1 — Nuvio folders were empty

The owner reported that folders came across from Nuvio but showed empty. The cause was Riwaq's own import: it kept only addon-catalog sources and counted TMDB and Trakt sources as skipped. Nuvio builds most folders from TMDB collections, studios, networks, discover queries and people, or from Trakt public lists.

Executed:

- `npm test`: **271 passing, 0 failing**. Five new tests, and the Nuvio tests updated now that those sources carry over:
  - TMDB requests for every Nuvio source kind, including the TV date sort, discover filters and no people filter on TV;
  - result parsing: a film collection in release order, a director's directing credits only, mixed lists, network kind;
  - Trakt public list requests and IMDb-carrying metas;
  - pasted TMDB and Trakt addresses; add, duplicate and remove source edits; a discover source without filters;
  - `Client.collectionFolder`:
    - reports `needs` without sending anything when no key exists;
    - reads TMDB with the key and matches IMDb IDs, dropping an unmatched title;
    - caches matches;
    - sends Trakt with the client ID and `redirect: "error"`;
  - the Nuvio TMDB key: the preview says only that a key exists, the key goes to the encrypted provider store, and it never reaches the interface state;
  - a Nuvio round trip keeping TMDB and Trakt sources.
- `npm run check` and `npm run build` pass.
- Rendered in Chromium at 980×680 and 1440×960, with the real core logic behind the stub bridge:
  - an imported Nuvio folder with a TMDB source shows the "needs a TMDB key" message and its settings button;
  - the folder editor lists the TMDB source, adds a network preset and a pasted Trakt list;
  - every 0.12.0 scenario still passes.

  There were zero page errors and zero overflow. The render also caught a second gap before release: a Nuvio discover source without filters was refused. It is now accepted as TMDB's popular titles.

Not executed:

- No live TMDB or Trakt request, since the environment's proxy refuses them. The endpoints follow TMDB's and Trakt's public APIs and Nuvio's resolvers, and are verified against fixtures only.
- No real Nuvio data and no Windows run.

## 0.12.0 — collections, Nuvio linking, home editor

The owner asked for the largest interface and settings update yet, including Nuvio-style collections and linking with Nuvio so collections, addons and plugins move over. Nuvio HTPC (GPL-3.0) was studied at `b775bf5` for behaviour and file formats only (see docs/REFERENCE-REVIEW.md).

Executed:

- `npm test`: **266 passing, 0 failing** (253 + 13 new).
  - Collections:
    - field-by-field validation: IDs, HTTPS-only covers without credentials, shapes, views, deduplicated catalogs and titles, and limits;
    - every edit action, including hand-picked order and an empty rename keeping the name;
    - catalog resolution by manifest ID, falling back to a forked addon;
    - available catalogs, with no search-only catalogs and no addon URLs;
    - Nuvio JSON in both directions: TMDB/Trakt sources counted, legacy `catalogSources`, round trip;
    - a re-import updating by ID;
    - per-profile storage;
    - backups carrying collections and re-validating them on restore;
    - home arrangement, and the settings validation for it;
    - the new actions staying off the HUD bridge.
  - Nuvio:
    - `.properties` text written like `java.util.Properties.store` (escapes and `\uXXXX` surrogate pairs for Arabic and emoji) parsing back exactly, plus continuations and escaped keys;
    - profile discovery and preview counts;
    - addon URLs deduplicated, completed with `/manifest.json` and refused when not HTTP(S), keeping their enabled state;
    - plugin repositories kept without their scraper code;
    - the backup zip reader (deflated and stored entries) opening only the known stores and never an auth store;
    - Windows folder candidates;
    - an import through `Client.importNuvio`: addons installed via the manifest check, with a failing addon reported, Nuvio's disabled state kept, library and collections merged, and plugin repository URLs kept out of `publicState`.
  - The run caught three defects before release, all fixed:
    - an empty rename threw instead of keeping the name;
    - two test fixture mistakes.
- `npm run check` and `npm run build` pass.
- Rendered in headless Chromium at 980×680 and 1440×960. The stub bridge ran the real `editCollections`, `availableCatalogs`, `fromNuvio`, `mergeCollections`, `nuvioPreview`, `nuvioProfile` and `safeSettings` in Node. Covered:
  - a collection created from a template;
  - a catalog with a genre added and a folder added;
  - two titles added from Details through "أضف لمجموعة" and reordered;
  - the Nuvio dialog: scan, profile and parts preview with Arabic counts, import, result;
  - pinned collections on home;
  - the home editor moving pinned collections to the top and hiding a catalog, with home following that order;
  - the Nuvio plugin list on the Addons page.

  There were zero page errors and zero horizontal overflow. Rendering caught a real defect: after switching folders in edit mode, the previous folder's editor stayed on screen, because two siblings shared a React key. It was fixed.

Not executed:

- **No real Nuvio installation, backup or export was read.** The formats come from Nuvio's open source; the fixtures are built to match it.
- Nuvio's servers are not contacted and no Nuvio account is used. Plugins are listed, never run.
- Nothing in 0.12.0 has run on Windows: real file dialogs, clipboard, the `%LOCALAPPDATA%`/`%APPDATA%` scan, and live addon catalogs inside folders.

## 0.11.0 — makers above sources, series rows, people search, trailers

The owner confirmed on Windows that 0.10's pointer hiding and credits page work, and asked for the makers above the sources and for more development.

Executed:

- `npm test`: **253 passing, 0 failing** (244 + 9 new):
  - series rows in part order with the current title marked, keeping the earliest year and preferring the most specific series; rows without the title, single-title series and unresolved labels dropped;
  - series queries excluding episodes and seasons;
  - search phrases cut to one line of at most 80 characters;
  - people search in Arabic and English merged in search order, only validated QIDs reaching the VALUES query, only people with an IMDb name ID, one-letter searches sending nothing, caching, and an error only when both searches fail;
  - series rows joining a title's credits;
  - trailer IDs read from the metadata's `trailerStreams` and `trailers`, junk refused, and main reading its own cached metadata before opening a fixed youtube.com watch page;
  - the new actions staying off the HUD bridge;
  - the makers and series rows placed above the sources in Details.
- `npm run check` and `npm run build` pass.
- Rendered in headless Chromium at 980×680 and 1440×960 with a stubbed bridge. Checked:
  - the Details order: cast, makers, series row, sources;
  - the trailer button calling `openTrailer` with the title's type and ID;
  - a series row with numbered parts and the current one marked; another part opening its own Details with `flexible` metadata;
  - a search showing a people row above the catalog results; a person opening the explore dialog, and one of their works opening Details.

  There were zero page errors and zero horizontal overflow.

Native Windows verification of 0.10 by the owner (reported, not re-run here): the pointer hides over the picture, and the credits page shows cast, makers and filming locations.

Not executed:

- No live Wikidata, TMDB or YouTube request from this environment; the egress proxy refuses them. `wbsearchentities` and the P179 query are verified against fixtures only.
- Nothing in 0.11.0 has run on Windows.

## 0.10.0 — credits and the pointer, again

The owner reported that the pointer still did not hide in 0.9 (HUD clicks worked, so the HUD was on screen), and asked for a title page with cast, directors, production companies and filming locations that open to each one's details and other works.

The pointer: CSS `cursor: none` in the HUD did not hide it on Windows. The HUD window is non-focusable, and Windows applies a new cursor on the next mouse message, which is the very movement that should wake the controls. 0.10 hides it from main with Win32 `ShowCursor` on the Electron UI thread that owns the main window and the HUD (`core/cursor.mjs`).

Executed:

- `npm test`: **244 passing, 0 failing** (228 + 16 new).
  - Pointer: hides only when still for 2.5 s over the picture; the HUD's asleep state decides with the HUD on, focus and pause without it; never for the mini player, a minimised window or outside the picture; the Win32 display counter stays balanced across repeated calls and failures; closing the HUD, the HUD closing and quitting all give the pointer back.
  - Credits: parsers for fixture SPARQL replies shaped like query.wikidata.org's (crew by role, one entry per person and role, unresolved labels dropped, companies and distributors, filming locations with coordinates, settings, countries, awards, cast in billing order, entity facts, works newest first with series detected and non-title IDs dropped); injection-shaped IMDb, QID and TMDB IDs refused before any request; image URLs limited to their hosts; map tiles and pin, including the antimeridian; TMDB covering a Wikidata outage, filling a short cast and matching Arabic Wikidata names to TMDB by TMDB ID; a TMDB-only person opened through Wikidata or TMDB alone with works resolved to IMDb IDs; an hour's cache; SPARQL requests carrying a User-Agent and refusing redirects; credits kept off the HUD bridge; a work opened from credits trying the other film/series kind once.
- `npm run check` and `npm run build` pass.
- Rendered the Details page in headless Chromium at 980×680 and 1440×960 with a stubbed bridge whose credits came from the real parsers over fixture SPARQL: a cast rail of eight, six crew roles, companies, four filming locations, setting, countries and awards; a person opening with birth date and place, occupations, citizenship, awards and twelve works; Escape closing only the explore dialog; a place opening with a four-tile map; a work opening its own Details; a credits failure shown as one line without disturbing the page. Zero page errors and zero horizontal overflow. Rendering caught a nested-dialog padding defect before release.

Not executed:

- **No live Wikidata or TMDB request was made**: this build environment's egress proxy refuses query.wikidata.org and www.wikidata.org (CONNECT 403), and TMDB too. The SPARQL queries are unverified against the live service; the parsers were verified only against fixtures shaped like its replies. Images (Commons, TMDB, metahub, OpenStreetMap) did not load in the render; initials and poster placeholders showed.
- Nothing in 0.10.0 has run on Windows. `ShowCursor` hiding the pointer over the HUD and over the bare MPV surface is unverified natively.

## 0.9.0 — controls over the picture

The owner reported that the pointer still did not hide in 0.7 and asked for a player like Harbor's and Nuvio's. Studying both showed the cause: they draw their controls in a transparent web layer over MPV, so their own page owns the pointer. Riwaq's MPV surface sits above the page, so the pointer over the picture belonged to MPV, and MPV did not honour `cursor-autohide` inside the embedded surface. 0.8 adds a transparent HUD window over the surface.

Executed:

- `npm test`: **228 passing, 0 failing** after merging 0.8 (222 + 6 new): the HUD rectangle in screen DIPs including page zoom and clipping, when the HUD shows (never for the mini player, a hidden surface or a minimised window), the HUD bridge being a subset of the preload allowlist that excludes backups, logins, installs, live sources, updates and profile switching, failover choosing the next ranked playable source and giving up after three failures, the new settings, and MPV's controller staying hidden while the HUD draws controls.
- `npm run check` and `npm run build` pass.
- Rendered the HUD page in headless Chromium at 980×552 and 1440×810 with a stubbed bridge: controls visible on movement and hidden with `cursor: none` after 3 s still; a click pausing, a double click toggling full screen without also pausing, the wheel raising volume, a right click opening the panel; the sources room listing ranked sources with the unsupported one disabled and switching to another; the episodes room jumping to an episode; the next-episode card appearing in the last 45 s with the skip button raised above it. Zero page errors.

Not executed:

- Nothing in 0.9.0 has run on Windows. Unverified natively and the main risk of this release: a transparent owned BrowserWindow compositing over the MPV child surface, its placement through moves, resizes, zoom and full screen, non-focusable clicks, media keys, and failover against real failing streams. The setting **أدوات التحكم فوق الصورة** turns the HUD off and restores the 0.7 player.

## 0.8.0 — signed in-app Windows updates

Executed on Windows x64 with Node.js 24 and Electron 44.4.1:

- **222 Node tests pass**, including 18 new update tests: pinned signatures, metadata identity, download bounds and hashes, cache tampering, downgrade prevention, stable/beta selection, cancellation/retry, opt-outs, portable restrictions, shutdown deferral, Settings protection and installer launch failure.
- Formatting and production Vite build pass.
- **13 Windows source smoke groups pass**, with no uncaught renderer errors. Includes live Cinemeta (84 posters), library/queue, settings, native MPV playback/pause/seek/Arabic subtitles, encrypted progress/resume, real EOF queue advancement, profile isolation, IPTV/EPG fixtures, PIN gates and native video geometry.
- The new Arabic update room runs through real Electron IPC with a signed fixture: check, download, hash verification, ready state, progress and preferences. Screenshots at 1440×960 and 980×680 were inspected. The fixture version is not a published production release, and its installer hook cannot execute.
- **A real isolated NSIS upgrade passed**, from `0.8.0-test.0` to `0.8.0-test.1`: the production updater downloaded and verified the fixture installer, NSIS replaced the running application, the new version relaunched, and DPAPI-encrypted library/settings/progress survived. The test uses a unique product/app ID, workspace installation and separate data directory, then uninstalls the fixture. It does not replace the user's Riwaq.
- The final **0.8.0 packaged portable passed** launch/version, live catalogs, a clean isolated profile, DPAPI encryption, bundled Koffi/MPV, actual video decoding, native visibility/clipping and queue consumption. The final NSIS installer and portable were built on Windows in `release-final` (an earlier output directory could not be overwritten under the sandbox). Local release metadata was signed with the matching key.

Final local artifacts: installer **149,737,676 bytes**, SHA-256 `a0fc6243f3aef32bbfc49e9ccc497c440de02eafe41e29c66a8bf189fcb09803`; portable **149,531,588 bytes**, SHA-256 `0b0cd169ae3c775e64768cae43e517bc4aa1b002a9458cba26ca0104283738a9`. CI rebuilds have their own checksums. These executables have no Authenticode publisher signature.

Production rollout still requires the matching `RIWAQ_UPDATE_PRIVATE_KEY` Actions secret and a published signed release. Ed25519 authenticates update packages; Windows Authenticode is not configured. Real third-party account flows and hardware combinations listed below remain unverified. Earlier entries are historical reports; the Windows smoke above supersedes their shared smoke paths, not every untested feature they list.

See [UPDATES.md](docs/UPDATES.md) for the update trust model, release process and repeatable NSIS test.

## 0.7.0 — appearance studio and the pointer

The owner reported that the pointer stayed visible during playback, and asked for settings as rich as Nuvio HTPC's and Harbor's latest beta so each viewer can make Riwaq their own.

Executed:

- `npm test`: **204 passing, 0 failing** (195 + 9 new): every preset keeping body text at 7:1 or better and secondary text at 4.5:1; field-by-field validation including a font name that tries to carry CSS; presets as fresh palettes and older accent choices carrying over; variables and classes; root classes never reusing an element class; the scale floor at 980×680; share codes carrying appearance only, refusing junk and keeping Arabic; the settings; main hiding the pointer only on change and only during a viewing.
- `npm run check` and `npm run build` pass.
- Rendered in headless Chromium at 980×680 and 1440×960: ten presets, choosing the royal green preset recolouring the whole app, radius, density, hover and font changes reaching the root, a custom accent turning the design custom, undo, a share code copied and applied back, a junk code refused, and a hidden navigation item. Zero page errors and zero horizontal overflow. Rendering caught a real defect before release: the details background class `detail-backdrop` on the app root collided with the element of that name and turned the whole app translucent and unclickable; the classes were renamed and a test now guards against it.

Not executed:

- Nothing in 0.7.0 has run on Windows. Unverified natively: MPV honouring `cursor-autohide=always` inside the embedded surface (the fix relies on it), the interface zoom from main, the clipboard write, and fonts that are not installed falling back to Segoe UI.

## 0.6.0 — subtitles and audio

The owner reported, with screenshots, that choosing subtitles was far harder than in Harbor, Stremio or Nuvio: the list covered the whole picture, and every row read only "· ara". The renderer showed a `provider` field the main process never sent, and the button background was the invalid colour `#fff05`. The owner asked for Nuvio HTPC's behaviour (UmbraProjects/NuvioDesktop); it is GPL-3.0, so it was studied for behaviour and nothing was copied (see docs/REFERENCE-REVIEW.md).

Executed:

- `npm test`: **195 passing, 0 failing** (180 + 15 new): language tags to one code and Arabic name; forced and SDH detection; ranking by language then kind without ever changing language for the kind; language groups; automatic addon subtitles only in the first language and only when the file has none; SRT and WebVTT cue parsing; cues around now with the current delay; the quick-sync delay including reaction time and clamping; style validation into MPV properties and options; the new settings; MPV starting with the saved style; addon subtitles labelled, deduplicated, cached and never carrying URLs to the interface; tracks reporting an addon subtitle only by key; loading once and reselecting as main or second line; live style changes; the panel opening from MPV by C or right click; audio labels.
- `npm run check` and `npm run build` pass.
- Rendered in headless Chromium at 980×680 and 1440×960 with realistic tracks and six addon subtitles: the panel opens beside the picture (surface 932×486 → 526×486 and 1392×766 → 958×766, still visible), Arabic is the starting filter with its four entries first, labels show release names with provider and format, SDH and forced are marked, the sync room turns a picked cue into a 1.7 s delay, the style room applies and saves colours, the audio room reads "الإنجليزية · Dolby Atmos · EAC3 · 7.1", and in full screen the picture shares the window with the panel. Zero page errors and zero horizontal overflow. Rendering caught a leftover 0.2 `.player-dock` rule that broke the layout and a language filter that started before addons answered; both fixed.

Not executed:

- Nothing in 0.6.0 has run on Windows. Unverified natively: `sub-add` with title and language, secondary subtitles, the right-click binding reaching Riwaq while MPV's controller is visible, `sub-border-style` on the pinned MPV build, and automatic subtitles against real addons.

## 0.5.1 — the first real Windows feedback

The owner ran v0.5.0 on a Windows desktop and reported two problems with screenshots: the home screen took a very long time to show anything with 49 addons installed, and playback never filled the screen, the picture sitting small inside a frame.

Causes found in the code:

- Catalogs were requested in lockstep batches of eight, each batch waiting for its slowest addon (up to a 16-second timeout), and the interface rendered nothing until every catalog had answered.
- The player always kept a 78 px header, a 116 px control bar and 24 px side padding around the video, because HTML cannot paint over the native surface; entering full screen did not change that layout.
- The surface's scale is taken from the window's client area when React reports, and during a full screen transition that area keeps changing afterwards.

The screenshot also shows the picture about 12% smaller than its frame and centred, which none of the causes above fully explains. It is not confirmed whether 0.5.1 removes that part; see below.

Executed:

- `npm test`: **180 passing, 0 failing** (169 + 11 new): one slow addon no longer holding up the catalogs behind it (this test fails on 0.5.0: it waits forever for the batch), bounded pooled concurrency with a 10-second catalog timeout, a plan made of opaque keys with no addon URL or secret in it, a failing addon remembered for two minutes, the two new settings and their validation, MPV starting with its controller hidden and the chosen fill mode, the controller shown in full screen and never in the mini player, Escape leaving full screen before closing, live fill toggling, and the Escape binding.
- `npm run check` and `npm run build` pass.
- Rendered in headless Chromium at 980×680 and 1440×960 with a stubbed bridge: with 24 catalogs, one of which fails after 4 s, the first rows appear after about 0.4–0.5 s in plan order and the rest fill in, with the failure listed once; the normal player surface covers 68%/77% of the window, and in full screen it covers the whole window at 0,0 with the header and controls hidden; Escape sends `exitFullscreen`. Zero page errors and zero horizontal overflow.

Not executed:

- Nothing in 0.5.1 has run on Windows. Unverified natively: automatic full screen, MPV's on-screen controller appearing over the picture (it needs the Lua build of MPV, which the pinned build is expected to include), the Arabic hint text in MPV's OSD, the surface being placed again after the transition, and whether the picture now fills its frame.

## 0.5.0

Date: 2026-09-26. Linux x64 container, Node.js 22 for the test run, Chromium 1194 (headless) for rendering. Built on pull request #3 (head `3068f05`), whose own Windows results are kept below because the paths they cover are unchanged or extended.

This environment has **no Windows desktop session, no MPV binary and no DPAPI**, so nothing below is a native or packaged run.

## Executed for 0.5

- `npm test`: **169 passing, 0 failing**. The 105 tests from 0.4 plus 64 new:
  - Arabic folding (5): spelling drift, digits and spacing, empty queries, library and Live TV search agreeing, and plural agreement including 103 → "103 حلقات".
  - Review fixes (4): a manual mark on an earlier episode leaves the episode in progress in continue watching; marking the episode in progress keeps its playback time; `Profiles.check()` answers without changing state; removing the last profile is refused before anything stops.
  - Backup (13): addon classification; a data-only payload carrying no secret and counting what it left; the file being ciphertext; wrong passphrase, edited header and edited ciphertext all refused; an Arabic passphrase opening regardless of Unicode composition; the eight-character minimum; version and KDF bounds checked before scrypt; a full restore on a new machine including the child profile's PIN; a data-only restore keeping this machine's keys, configured addons and MPV path; restored state starting locked with caches reset; a crafted payload cleaned field by field; a payload without a valid profile refused; a locked Settings room blocking export, preview and restore.
  - Up next and calendar (14): followed series; no "next" for an unstarted series; the first released episode after the furthest one finished; the fresh flag; an episode in progress left to continue watching; caught up until the next airing; specials excluded; ordering; the calendar window; undated episodes left out; day grouping in Asia/Riyadh versus UTC; labels; the overview skipping a series whose metadata fails; watched-up-to-here.
  - Trakt scrobbling (17): body shapes; opt-in and dependence on history tracking; play/pause/resume/stop mapping; the completion queue standing down; an early stop saving position only; offline fallback to the queue; 409 as recorded; a held entry not sent while its stop is in flight; an abandoned hold lapsing; never-started playback; live, local and non-IMDb titles excluded; switching titles without a gap; bounded settle; disconnect clearing the session; the final frame's position counting; no Trakt entry created by observing; a late reply never writing into a newly connected account.
  - Update checks (11): version parsing; semantic-version precedence including prerelease identifiers; only this repository's release pages accepted; drafts, odd tags and foreign links ignored; availability; the daily limit and forcing; turning checks off; a failed check keeping the last known release; the page main opens always validated; the request carrying only Accept and `User-Agent: Riwaq/<version>`; a malformed version unable to inject a header.
- `npm run check` (Prettier) and `npm run build` (Vite) pass.
- **Rendered in headless Chromium** at 980×680 and 1440×960 against state produced by the real `Client`, with the preload bridge stubbed: the up next rail, the library calendar tab, Details with the episode watched actions, the backup room with a passphrase entered and secrets ticked, and the updates card with an available release and the Settings badge. Zero page errors, zero console errors, zero horizontal overflow at both sizes. The screenshots were reviewed by eye and surfaced five defects that a green build did not, all fixed before this record: Arabic number agreement, an invisible Settings badge, a checkbox laid out above its label, Umm al-Qura dates beside Gregorian ones, and hardcoded version labels that had drifted to 0.3 and 0.2.0.
- **Live GitHub contract**: the real release list for this repository parsed, and its only release, the prerelease `v0.3.0`, was picked, which `/releases/latest` would have skipped. A direct check from this network returned HTTP 403 "API rate limit exceeded" (60 unauthenticated calls per hour per IP); the checker recorded the failure quietly and kept its last known release, as tested.

## Not executed for 0.5

- The Windows source smoke run and the packaged portable. None of the 0.5 surfaces (backup, up next, calendar, scrobbling, update checks) has run inside Electron on Windows. `tests/smoke-runner.mjs` was not extended, to avoid adding assertions that have never run.
- The file dialogs, the DPAPI round trip of a restored profile, and `profile.before-restore.bin` being written.
- A real Trakt account: scrobble requests were verified against the documented API shape with a stubbed client.
- A real update notice inside the app; the live check was run from Node, not from Electron.

## Executed for 0.4 (Codex, pull request #3)

- 105 Node tests passed, zero failures. Includes the 97 existing 0.3 tests plus queue validation/deduplication/order/capacity, migration and profile isolation, locked-library mutations, completion history, independent title identity, Arabic search and future-episode exclusion.
- Production React/Vite build passed; formatting check passed.
- Windows source smoke passed 12 scenario groups: live Cinemeta catalogs (84 posters), metadata/library/queue UI, addon and settings navigation, real MPV playback/pause/seek, Arabic subtitle selection, encrypted saved progress/resume, native video decode, full/mini child-surface geometry, fullscreen, HTML modal visibility, native clipping and zero uncaught renderer errors.
- A real MPV EOF advanced to a queued title through addon metadata and stream requests, and consumed the entry only after file-loaded. Autoplay remains disabled by default.
- Switching profiles during playback stopped and saved the outgoing viewer first; the incoming viewer retained empty progress and queue.
- The existing 0.3 live TV fixture now ran on Windows: local M3U + XMLTV → channel grid → EPG blocks → live playback by opaque key. The previous smoke setup called IPC directly without applying the returned UI state; the fixture now publishes the state update the real UI normally applies.
- Profile PIN hashing, room gating and stream ranking explanations passed in the native smoke run.
- Queue screen captured and visually reviewed at 1440×960. Latest playback records are grouped by type and ID before completed records are excluded.

## Portable (0.4)

The final Windows-built portable passed launch/version 0.4.0, live catalogs, a clean isolated profile, DPAPI encryption, packaged Koffi/MPV, actual Y4M video decoding, native visibility/Chromium sibling clipping and file-loaded queue consumption. The test waits for the native surface separately from video decoding because React may report its bounds after decoding starts. The initial immediate assertion exposed that test timing race; the bounded visibility check passed.

Executable: `Riwaq-0.4.0-win-x64.exe` (134,586,752 bytes), unsigned. SHA-256: `cbf1b1cc047f1e8aeec6a80a020da64da7d4d756d29536d3c937dddfccc5de15`. Final build used `electron-builder --win portable --x64 --config.directories.output=release-final` after a sandbox EPERM when replacing an earlier build directory; it used the final production assets and unmodified build configuration otherwise.

## Remaining limits

No real third-party accounts/API keys, IPTV subscriptions, Discord client/webhooks or torrent media were used. Authenticated flows, notification delivery and parsing use test fixtures; no messages were sent to real recipients. HDR output, mixed-DPI/multi-monitor behavior, picture profiles on varied GPUs and unusual audio devices remain unverified. Windows Authenticode remains unconfigured; 0.8 adds separately authenticated automatic updates. Torrent playback still requires a separate Stremio Service.

Queue and manual history edits are local per-profile data. Manual completion does not write tracker history. GitHub CI results are reported separately from local checks.
