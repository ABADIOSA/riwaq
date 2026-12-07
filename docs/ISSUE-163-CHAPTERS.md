# Issue #163: chapters in the player

Report (ad2004teaster-cmyk, 2026-11-26, with a 1920×1080 screenshot of 0.57.0's HUD): chapters showed twice. The timeline was divided at chapter starts, and right under it a second divided strip printed every chapter's name at once. The current chapter's name beside the time was plain text.

Asked:

1. Remove the strip and its names under the timeline; keep the divided timeline.
2. While hovering the timeline, show the chapter at the pointer under the preview, right of the time.
3. Make the current chapter's name a button that opens a list of every chapter, each with its start time followed by its name.

## What changed

All in the shared bar (`src/components/PlayerBar.jsx`), used by the HUD (`Hud.jsx`) and the theater (`PlayerView.jsx`), so both behave the same. Chapters still come only from MPV's `chapter-list`, cleaned by `chapterMarks` (`core/player-time.mjs`): sorted, inside the file, near-duplicates merged, never invented. There is no second chapter state: the list reads the same `useChapters` marks as the ticks.

- **The strip is gone** (`ChapterStrip` and its CSS). The ticks on the timeline (`ChapterTicks`) stay.
- **The chapter under the pointer** (`SeekLabel`): the label under the preview now reads `time | chapter`, the name right of the time, from the same `seekHover.t` the preview is asked for, so a boundary never disagrees with the picture. A long name ends in an ellipsis (200 px) and its tooltip holds the whole of it. It shows with or without a preview (previews off, unavailable, blocked) and stays inside the timeline near its ends. Without chapters it is the time alone, as before. The theater, which has no preview, gains the same label over its range.
- **The chapter list** (`ChapterMenu`): the current chapter beside the counter is a button (`aria-haspopup="menu"`, `aria-expanded`) with a chevron. It opens a list above the bar, clear of the timeline, at the button's start (right in Arabic, left in English), moved back inside a narrow window. Each row is the start time (Latin digits, left to right) then the name; untitled chapters read "الفصل N"/"Chapter N". The playing one is tinted, carries an accent bar at its start, its time in the accent and "الآن"/"Now", and is `aria-checked`. It opens scrolled to and focused on the playing chapter. Arrows, Home, End, Page Up and Page Down move (wrapping with the arrows); Enter or Space picks; Escape closes and gives the focus back to the button. A pick seeks to the chapter's start and closes. A pointer's pick leaves no button focused, so Space pauses afterwards (docs/PLAYER-INPUT-2026-10-15.md); a keyboard pick gives the focus back to the button. A press elsewhere or the window losing focus closes it, and the click that closes it never pauses. The wheel over the list scrolls it, never the volume. None of its keys reach MPV. A new file, or a file without chapters, closes it.
- The HUD keeps its controls awake while the list is open. The theater hides the native picture while it is open, as it does for its other menus.
- Long lists scroll inside the list (at most 420 px or 56% of the height), with the playing chapter in view.
- Looks: the player menu's dark, nearly opaque level-2 glass (it lies over the video, which a HUD cannot blur), in both schemes; Solid and reduced transparency make it opaque; forced colours use system colours with the playing chapter in `Highlight`; the opening fade and the chevron's turn stop under reduced motion (the setting or the system's).

## Verification

| Check | Result |
| --- | --- |
| `npm test` | Passed. `tests/player-bar.test.mjs` adds the strip's removal, the preview's own time and boundaries, one chapter state, keys, focus rules and the HUD/theater wiring. |
| `npm run build && node scripts/test-ui-chapters.mjs` (Chromium, built `#hud` page over a stub bridge) | 22/22. Arabic and English: no strip; the label right of the time under a real preview image, its time equal to the preview's; long names; no preview; opening on and focusing the playing chapter; position (above the bar and timeline, at the button's start, inside a 640 px window); controls awake past the idle time; every key, none reaching the player; Escape; pointer picks; closing click; wheel; 120 chapters; malformed lists; a new file and none; reduced motion; forced colours; text contrast from pixels (≥ 4.5:1). Screenshots in `.cache/ui-chapters`. |
| `node scripts/test-ui-feedback.mjs` (#139–#151 bar check) | Passed with its chapter part moved to the list. |
| `node scripts/test-hud-keys.mjs` | Passed. |
| Real MPV chapters in the native HUD on Windows | **Not run: no Windows here.** `scripts/test-player-hud.mjs`'s fixture has no chapters. Check by hand with a file that has chapters: hover the timeline, open the list, pick with the mouse and with Enter. |
| The theater (HUD off) | Same component; checked in code and by the unit tests only. The web edition plays without chapters (HTML5 video), so no Chromium run reaches it. |
