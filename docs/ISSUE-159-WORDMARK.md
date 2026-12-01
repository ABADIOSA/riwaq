# Cinematic wordmark in 0.58.0 Beta

The label beside Riwaq’s three arches uses a locally bundled display face. It applies to `.riwaq-brand-name` in the masthead, drawer and Logo settings preview. The compact masthead continues to show the mark alone. The mark remains 12 px from the name in the masthead and the Home button retains its accessible name.

## Typeface

The review rendered four fonts in both scripts and on light and dark backgrounds. El Messiri Bold gives the Arabic word open counters, a clear kasra and restrained Naskh-derived curves. Its Latin serifs have enough weight to carry the name at 25 px. Reem Kufi’s geometric Arabic and Josefin-style Latin are a viable alternative for a more modern look. Aref Ruqaa’s quill-like strokes and compact forms were harder to read at the navigation size. Lalezar’s poster-style weight gave less space to the counters and kasra.

## Provenance and license

| Item | Version or SHA-256 |
| --- | --- |
| [Google Fonts source](https://github.com/google/fonts/tree/7380f7cebbf2250460c23fd301b51bcbab162edf/ofl/elmessiri) | Commit `7380f7cebbf2250460c23fd301b51bcbab162edf`, name table version 2.020 |
| `ElMessiri[wght].ttf` | `5d58d5259d2accccba39cffe12e1226e88b6afc5150e3605eb2a9c2fe06ccab0` |
| [Original and distributed OFL 1.1 text](../src/fonts/riwaq-wordmark-OFL.txt) | `b69113722df50071b68ea377ad261919f08fd0dd6672f68b8868445586a30770` |
| `Riwaq Wordmark Bold` WOFF2, 2,228 bytes | `c3ee325ae0ba83fe459af2472f8efbd24e0312c10412df0b229ca306dd53f398` |

The upstream license has no Reserved Font Name. The subset uses the distinct internal family name `Riwaq Wordmark` and PostScript name `RiwaqWordmark-Bold` to make its limited glyph coverage explicit. The comparison also checked Reem Kufi’s reserved name `Josefin Sans`, Aref Ruqaa’s `EURM10`, and Lalezar’s license without an RFN.

The subset was built with FontTools 4.69.1 and Brotli 1.2.1. Instantiate the upstream variable font at `wght=700`, then subset with `text=رِواقRiwaq`, all OpenType layout features, name IDs and name languages. Keep the original timestamp. Change internal family, full, preferred and PostScript names for the subset, then save as WOFF2. HarfBuzz matched cluster order, advances and positioning for both words before and after subsetting. The Arabic kasra has zero advance and a positioned offset. The WOFF2 retains `GSUB` and `GPOS`.

The stylesheet uses a local URL at weight 700 and limits the code points to the two words. Vite emits the asset with a content hash and places the unchanged OFL text at `licenses/riwaq-wordmark-OFL.txt` in both builds. The Windows package already includes `dist/**/*`. The wordmark ships under OFL 1.1. Application code uses Riwaq’s own license.

## Verification

- Headless Chromium reported the actual custom PostScript face for both scripts. All font traffic in that run stayed on loopback. The rendered labels remained visible in the offline zoom checks, with the distinct Arabic letter forms and kasra checked in the screenshots.
- Pixel-based contrast of the name measured 16.01:1 in the tested dark theme and 17.96:1 in the tested light theme, in both languages. Forced colours and Solid mode and the 390 px drawer were exercised separately.
- The raw screenshots and a before/after comparison are attached to the independent review. Generated images use local application builds and a synthetic catalog fixture.

![Arabic and English wordmarks before and after the typeface change](release-0.58/codex-wordmark-before-after.png)
