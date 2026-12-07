# Riwaq's glass in 0.58 (issue #158, continued)

0.57.0's three-level material (docs/GLASS-MATERIAL-0.57.md) stays: controls with no blur, floating surfaces with a 20 px blur, dialogs with 24 px. 0.58 changes only what could be checked and measured. Nothing was rewritten.

## What changed

| Where | 0.57.0 | 0.58 | Why |
| --- | --- | --- | --- |
| Level 1 controls (secondary buttons, choice chips, round tools on hover, the dialog's close button) | One edge colour on all four sides, plus an inner lip on top | `--glass-edges`: a brighter top border, the sides as before, a darker foot (`--glass-edge-top`, `--glass-edge-foot`). Hover brightens all three (`--glass-edges-strong`) | Real glass catches light on its top edge and sits in its own shade at the foot; the slab reads as having thickness. Border colours only: no new layer, pseudo-element or filter |
| Levels 2 and 3 (title menu, prayer times, notices, dialogs) | A uniform hairline | A specular rim (`--glass-rim`): bright where the top edge meets the light, running a little way down each side, fading by the middle, with a faint refracted line at the foot. Drawn as the border's own background (`padding-box` fill over a `border-box` gradient), so it follows the radius | The issue's "more convincing light reflection". The rim is the cheapest physically motivated cue: a static gradient on surfaces that open on demand |
| The player bar (HUD and theater) | Hover on buttons only; pressed only on `.hud-group` buttons; the chosen state an accent edge and colour; the speed/picture buttons, the counter and the new chapter button missing from forced colours | One set of states for every chip: hover (fill and lit edges), pressed (scale 0.96, the lip goes out, an inner shadow), chosen (lit by the accent as chosen glass is in the app: an accent lip, the accent gathered at the foot, a faint glow; includes an open chapter list), focus (one accent ring). The forced-colours and reduced-motion lists cover them all | "Consistent pressed, hovered, selected and focused states" and cohesion across player controls. 0.57 left gaps that a Chromium check now pins |
| The player's menus (right-click, chapters, speed) | The right-click menu had the level-2 look; the speed list was a flat panel with a fixed gold highlight | One nearly opaque surface with the same rim; the speed list's rows use the palette's accent | Cohesion. They stay nearly opaque: the HUD's window has no picture under it to blur |

Fallbacks are unchanged:

- **Solid:** the glass rules do not apply; a plain border stays.
- **Reduced transparency:** opaque surfaces; the edges, which give depth, stay.
- **No `backdrop-filter`:** the same.
- **Forced colours:** `CanvasText` edges, `Canvas` surfaces, no rim, no shadows. An explicit rule replaces the rim's background with `Canvas` and a `CanvasText` border.
- **Reduced motion:** the motion tokens go to 0.

## Evidence

- `scripts/test-ui-brand-glass.mjs` "#158 0.58: controls have a lit top edge; menus and dialogs a specular rim":
  - dark and light: a secondary button's top border differs from its foot; the dialog's background holds the rim gradient and its top border is transparent (the rim is drawn); the dialog still blurs (level 3);
  - Solid: a plain border.
- `scripts/test-ui-chapters.mjs` "#158 bar chips":
  - for the play button, the speed button, the counter and the chapter button, rest, hover, pressed and focus are four different computed looks;
  - every chip has a lit top and a shaded foot;
  - one pressed look across all of them;
  - an open list is lit by the accent;
  - the chapter menu's rim;
  - under forced colours, no glass shadow on any chip.

  Both checks fail on 0.57.0 (uniform edges).
- The existing checks still pass: the three levels, five distinct states, contrast from pixels, Solid/reduced transparency/forced colours, no blur on cards or rows (`test-ui-brand-glass` 27/27, `test-ui-feedback` 26/26).
- Screenshots: `docs/release-0.58/` (before and after).

## Performance

`node scripts/measure-ui-glass.mjs <0.57.0 dist-web> <0.58 dist-web> 5`. Workload: Home with 100 catalogs × 60 titles (101 rows, 2,444 cards), scrolled top to bottom at 1,600 px/s, builds alternating run by run. Headless Chromium 158 with software compositing on Linux (not a Windows GPU).

| Metric (median, range) | 0.57.0 | 0.58 |
| --- | --- | --- |
| Scroll mean | 16.69 (16.68–16.76) ms | 16.69 (16.67–16.79) ms |
| Scroll p95 | 16.7 (16.7–16.8) ms | 16.8 (16.7–16.8) ms |
| Dropped frames of ~1,575 | 2 (1–8) | 2 (0–9) |
| Menu, first paint | 136 (106–156) ms | 144 (106–158) ms |
| Menu again (warm) | 112 (102–130) ms | 124 (97–135) ms |
| Dialog, first paint | 205 (181–317) ms | 179 (157–206) ms |
| Heap after GC | 23.24 MB | 23.25 MB |

No consistent difference beyond run-to-run noise. The menu medians rose and the dialog's fell, all inside each other's ranges.

The changes add no blur, no pseudo-element, no animation and no per-frame work. Cards and rows are untouched.

## Not done, and why

- **Refraction of the backdrop.** Still no CSS primitive does it without per-frame SVG filters. Cinamix (issue #161) tried it in Flutter as an Impeller-only shader filter; it compiled and loaded, but its look and cost were not evaluated (see the Cinamix report).
- **Blur under the bar chips or the sidebar.** Cinamix measured a persistent glass sidebar blurring moving content: it doubled raster time per frame on software rendering (87 against 43 ms). That confirms the rule "no blur over moving content".
- **Animated or pointer-following highlights:** motion and GPU cost for little gain.
