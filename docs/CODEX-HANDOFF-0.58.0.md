# Codex handoff for Riwaq 0.58.0 Beta

Branch: `claude/inspiring-edison-cyfo7h` (draft PR, see the Arabic report `Riwaq-v0.58.0-Claude-Implementation-AR.md`). Baseline: main `ad9e9a866ff0aae4025ada36c88132af20656dd8`.

Rules for this handoff:

- Work on the same branch, after Claude's last commit; never in parallel with Claude on the same files.
- Small, local fixes may go straight onto the branch. Anything that changes architecture, the window lifecycle (#162), MPV/HUD input, account sync, update signing or the Rust/Flutter prototype goes back to Claude with a note.
- Any change to the candidate invalidates earlier approval: rerun the checks below on the final commit.
- No merge, tag, release, deployment, Cloudflare or production-database action without the owner.
- Cinamix (issue #161) is **not** in this repository or PR. It lives in its own repository (see `Cinamix-Prototype-Benchmark-AR.md`). Do not copy it in.

## 1. Assigned to Codex: the cinematic wordmark (#159)

0.57.0 shipped the official three-arch mark and its adaptive layout (`core/brand.mjs`, `src/components/RiwaqMark.jsx`, `src/components/RiwaqNav.jsx`, `.riwaq-wordmark`, `.riwaq-brand-name` and `.riwaq-drawer-brand` in `src/session.css`). The issue's remaining request (comment of 2026-11-22) is a cinematic typeface for the name beside the mark, in Arabic («رِواق») and English ("Riwaq", the English interface's translation of the same text).

Keep:

- The mark: `BRAND_MARK`'s paths, never mirrored (`tests/brand.test.mjs` pins them).
- `brandLayout`: the mark alone with the wheel compact, the rail collapsed or a narrow window (≤ 760 px); the mark and the name with the wheel open or the rail expanded; the drawer head shows both.
- `.riwaq-wordmark` stays the only brand button, `aria-label="رِواق — الرئيسية"` (English: its translation) in both states, Enter and Space go Home and to the top (`scrollPageToTop`, issue #156).
- `logoStyle` and `logoImage` stay in `safeAppearance`, validated and never read. Never draw them, never request the image, never add a `logostyle-*` root class back.
- Only `logoTint` is a choice; gold on light pages stays `#9c6a22` (4.6:1).

Do:

1. **Choose the font(s).** It must be licensed for redistribution inside an MIT application: the SIL Open Font License 1.1 is the expected fit. Candidates to evaluate, both scripts in one family so the two names match:
   - El Messiri (Arabic + Latin, OFL),
   - Reem Kufi (Arabic + Latin, OFL),
   - Aref Ruqaa (Arabic + Latin, OFL),
   - Lalezar (Arabic + Latin, OFL).

   Record the exact upstream source (a Google Fonts or upstream release URL with version), the license text and its SHA-256 in the change. Check each candidate's OFL header for **Reserved Font Names**: a subset is a modified font, so if the family reserves its name, the subset must be renamed (e.g. `font-family: "Riwaq Wordmark"` with a renamed name table).
2. **Bundle it locally.** Subset to the glyphs the wordmark needs: «رِواق» including its contextual forms, the kasra and its mark positioning, plus "Riwaq". Use `fonttools`' `pyftsubset --text="رِواقRiwaq" --layout-features='*' --flavor=woff2`, so GSUB/GPOS closure keeps `init/medi/fina/isol`, `mark` and `kern`. Expect a few kilobytes.
   - Put the file under `src/` (e.g. `src/fonts/riwaq-wordmark.woff2`) so Vite bundles it into both `dist` and `dist-web`.
   - Declare an `@font-face` with `font-display: swap`, `unicode-range` for Arabic and Basic Latin, and a local fallback stack.
   - Add the font's notice to `THIRD-PARTY.md` and its license file next to it.
   - No remote font request: CSP `default-src 'self'` already blocks one. Keep it so, and keep the electron-builder `files` list unchanged (`dist` carries it).
3. **Apply it to the name only:** `.riwaq-brand-name` (masthead and drawer). Never to `body`, headings, the navigation labels, `.title-wordmark` (a title's own logo) or the HUD. Pick a weight, size and letter-spacing that keep the name on the mark's baseline and its current box: the masthead layout tests measure it.
4. **Typography details:**
   - Arabic: no letter-spacing (it breaks joining), the kasra under ر visible and not clipped (`line-height`, `overflow: visible`).
   - English: optional tracking.
   - The mark-to-name gap unchanged.
   - Glass `glass-solid` and forced colours unaffected: forced colours must still use `CanvasText`/`LinkText`.
5. **Tests.** Extend `tests/brand.test.mjs` (the font file exists, is referenced only by `.riwaq-brand-name` rules, is WOFF2, and the `@font-face` has no `http`) and `scripts/test-ui-brand-glass.mjs` (#159 section):
   - `document.fonts.check('16px "Riwaq Wordmark"')` after load in both languages;
   - no request leaves `127.0.0.1` for a font;
   - the name's computed `font-family` starts with the wordmark family, while `body`'s and `.riwaq-destination`'s are unchanged from 0.57.0;
   - the existing 390–1920 px fit checks still pass in Arabic and English, with the wheel and the rail, open and collapsed, and the drawer;
   - contrast from pixels ≥ 4.5:1 for the name in dark and light (`scripts/fixtures/contrast.mjs`);
   - screenshots of both languages.
6. **Docs.** A short "0.58 wordmark" note in `docs/GLASS-MATERIAL-0.57.md`'s #159 sibling, or a new `docs/ISSUE-159-WORDMARK.md`, with the font, license, subset command, sizes and screenshots. Add the What's new line in both languages (`core/whats-new.mjs` 0.58.0 entry), README "What's new" in both languages, and the CHANGELOG 0.58.0 entry.

Acceptance:

- `npm test`, `npm run check`, `npm run build`, `npm run build:web`, `node scripts/test-ui-brand-glass.mjs` (all checks), `node scripts/test-ui-nav-top.mjs`, `node scripts/test-ui-browse.mjs` pass.
- Arabic shaping looks right at 1×, 1.25× and 2× zoom: joined letters and a visible kasra. Check by eye on the screenshots.
- The packaged app shows the font with no network.

Return to Claude if the font cannot be subset without breaking Arabic shaping, if a layout change beyond `.riwaq-brand-name` is needed, or if the license is unclear.

## 2. Small tasks for Codex

1. **Native Windows runs Claude could not do** (no Windows in its environment):
   - `node scripts/test-minimize-restore.mjs` (new; #162),
   - `node scripts/test-player-hud.mjs` (must still pass),
   - `node scripts/test-packaged.mjs release/Riwaq-0.58.0-win-x64.exe` after `npm run package` (packaging uses `--publish never`).

   Record results in VERIFICATION.md under 0.58.0 as passed, failed, blocked or not run. On a failure in #162's area, return it to Claude with the JSON in `.cache/minimize-restore-test`.
2. **The #162 manual steps** in `docs/ISSUE-162-MINIMIZE-FREEZE.md` (sleep and resume, lock and unlock, an hour minimised), on a real Windows desktop with isolated data.
3. **Real chapters in the native HUD** (#163): play a file with chapters (e.g. one made with `ffmpeg ... -map_chapters`), hover the timeline, open the list, pick with the mouse and with Enter. Screenshots into the PR.
4. **Codex's own review run** of the Chromium suites listed in section 3 on its machine, attaching the result counts.

## 3. Independent review checklist

Correctness and regressions:

- [ ] #162 `HudKeeper` (`core/window-life.mjs`) and its wiring in `electron/main.mjs`:
  - `hudKeeper.showing(false)` runs before `hud.hide()` in `placeHud`;
  - `ownerMinimized()` runs before `placeHud()` on minimise;
  - `viewingEnded` retires only a HUD Windows would bring back;
  - `reconcileWindow` never focuses, raises or sets always-on-top.
- [ ] #162: the HUD stays `focusable: true`. `placeHud`'s focus transfer is unchanged (only while Riwaq's or MPV's window is focused). `--window-dragging=no` stays.
- [ ] #162 main page crash: a reload only on a non-clean exit, not while quitting, at most 3 in 5 minutes, then a question.
- [ ] #162 main page hang: a question without a parent window, closed by `responsive`; `forcefullyCrashRenderer` followed by `reload` only on the viewer's answer.
- [ ] #162 MPV hang (`ChildHang`): `IsHungAppWindow` only, never `SendMessage` to MPV. Restart, then stop. Not judged while minimised. Not for MPV's own HDR window.
- [ ] #162: no global `disableHardwareAcceleration`, no change to the main window's background throttling, no unconditional reload.
- [ ] #163: no second chapter state (the list reads `useChapters`); a new `videoId` closes the list; menu keys never reach `playerKey`/`hudKey`; a pointer pick leaves no button focused (Space pauses after it); the closing click never pauses; the theater hides the native picture while the list is open.
- [ ] #158: no `backdrop-filter` added to a card, row, button or page surface; Solid, reduced transparency and forced colours give no grain, reflection or blur; the rim is a border background that forced colours replace with `CanvasText`.
- [ ] i18n: every new Arabic string has English (`tests/i18n.test.mjs`).
- [ ] Privacy: the lifecycle log stays in memory, bounded (40), with event names, times and milliseconds only; policy 1.4 says so in both languages, `core/privacy.mjs` matches.

Security and privacy:

- [ ] No new IPC method, no new renderer-exposed path or handle. `executeJavaScript` runs a constant string only (`probeRestore`).
- [ ] The diagnostic's `window-life` data holds no title, address, path or account.

Performance:

- [ ] `node scripts/measure-ui-glass.mjs <0.57 dist-web> <candidate dist-web> 5`: no consistent regression beyond noise. Claude's run: scroll mean 16.69 → 16.69 ms, p95 16.7 → 16.8 ms, dropped frames median 2 → 2, heap 23.24 → 23.25 MB; the menu's and dialog's first paint within each other's ranges.

Test commands (Chromium, any OS):

```bash
npm ci && npm test && npm run check && npm run build && npm run build:web
```

```bash
node scripts/test-ui-chapters.mjs
```

```bash
node scripts/test-hud-keys.mjs
```

```bash
node scripts/test-ui-feedback.mjs
```

```bash
node scripts/test-ui-brand-glass.mjs
```

```bash
node scripts/test-ui-browse.mjs
```

```bash
node scripts/test-ui-beta.mjs
```

```bash
node scripts/test-ui-nav-top.mjs
```

```bash
node scripts/test-web.mjs
```

```bash
node scripts/test-ui-review155.mjs
```

```bash
node scripts/test-ui-review155-round2.mjs
```

```bash
node scripts/test-web-durability.mjs
```

Windows only:

```bash
node scripts/test-player-hud.mjs
```

```bash
node scripts/test-minimize-restore.mjs
```
