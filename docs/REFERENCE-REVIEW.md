# Reference review — 2026-09-17

Three projects were read to decide what Riwaq 0.3 should do. Behavior was studied; no implementation code was copied. Riwaq is JavaScript on Electron, none of the three shares that stack, and every module listed in the architecture is written for this codebase.

## Harbor

- License: **MIT** (`harborstremio/harbor`, LICENSE), as THIRD-PARTY.md already recorded. CLAUDE.md previously described the reference apps collectively as GPL, which was wrong for Harbor; that line is corrected. Nuvio Desktop and Stremio Community v5 are GPL-3.0.
- Stack: Tauri 2, React + TypeScript, and a Rust `harbor-core` crate compiled to WASM.
- Source read at commit `0117755855d3f43960bad3f9f62b69ef851d5991` (2026-08-21), the head of the public default branch. `package.json` and `src-tauri/Cargo.toml` both read `0.9.21`. The beta channel Harbor publishes at `harbor.site/updates/latest-beta.json` is **not reachable from this environment** (the network egress proxy blocks the host), so the current beta number could not be re-confirmed for this release and the public source at the commit above is what was actually reviewed.
- What was studied: the `parse -> trust -> score -> rank` shape of `harbor-core` (`types.rs`, `parser.rs`, `trust.rs`, `scoring.rs`), the quality tier enumeration, the IPTV module (`src/lib/iptv/`: `m3u.ts`, `xmltv.ts`, `xtream.ts`, `catchup.ts`), the skip-segment sources, the hotkey action catalog, profiles and parental gating, and the Discord presence and webhook integrations.
- What Riwaq took: the idea that source selection deserves a real pipeline with inspectable reasons, the tier grouping, the five catchup conventions, per-viewer profiles with a PIN, and optional presence and webhooks. Riwaq's scoring weights, Arabic handling, rejection set and every line of the implementation are its own.
- What Riwaq deliberately did not take: debrid account integration, casting, watch parties, DVR, multiview, trickplay previews, the addon index browser, and the theme studio's code editor.

## Nuvio Desktop

- License: GPL-3.0. Stack: Kotlin Multiplatform with Compose.
- Source read at commit `48e1ca3a8eb21708031d6dc9c690d6098e07133a` (2026-09-16), version `0.1.24-alpha` per `composeApp/Configuration/DesktopVersion.properties`.
- The project describes itself as alpha and testers-only. What was studied: the separation of browse, library, player and settings, and the desktop player integration. Riwaq's mini player stays embedded; Nuvio's OS-level PiP is not claimed as implemented here.

## Nuvio HTPC (UmbraProjects/NuvioDesktop), studied 2026-09-26

GPL-3.0, Kotlin/Compose. Studied at `abdf9f0` for player behaviour only; no code was copied into this MIT application. Behaviours that informed Riwaq 0.6: subtitles grouped by language with built-in and addon tabs; a preferred subtitle kind (standard, SDH, forced) as a tiebreaker inside a language rather than a reason to change language; loading an addon subtitle at start in the preferred language; cue-based quick sync with an allowance for reaction time; subtitle styling (colour, outline, shadow, background, bold, ASS handling); a right-click route to quick options; and an "ends at" clock. Riwaq's version keeps the panel beside the picture because HTML cannot paint over its native video surface.

## Harbor beta-branch (0.9.127) and Nuvio HTPC settings, studied 2026-09-26

Harbor (MIT) at `a821e27` on `beta-branch`: a theme studio with a preset gallery, a ten-colour custom palette, font pairs, layout, card and button styles, a navigation editor, draft history and shareable themes. Nuvio HTPC (GPL-3.0) at `abdf9f0`: accent gradients with a direction, an AMOLED black option, an application UI scale, an application font, poster radius, width, depth and hover highlight, hidden poster labels, and a configurable details background. Riwaq 0.7's appearance studio was written from this behaviour; no code from either project was copied.

## Harbor and Nuvio HTPC players, studied 2026-09-28

Harbor beta (`src-tauri/src/mpv.rs`, MIT): MPV embedded with `input-cursor=no` and its child windows pushed to `HWND_BOTTOM` under a transparent WebView2, so the web controls draw over the picture and the page owns the pointer. Nuvio HTPC (`native/windows/player_bridge.cpp`, GPL-3.0): a container window with a transparent WebView2 HUD over MPV, the pointer hidden with `ShowCursor` from the HUD's thread, and system media controls. Riwaq 0.8 reaches the same outcome in Electron with a transparent owned window over the surface; no code was copied. Player behaviours taken as ideas: an in-player sources panel, an episodes panel, stream failover, a next-episode card and media keys.

## Community requests, 2026-10-02 (0.26)

The PR #34 review read open enhancement requests in Harbor's and Nuvio's issue trackers. Riwaq took two of them, by request only (no code was read for these):

- Keeping the source between episodes ([Harbor #1419](https://github.com/harborstremio/harbor/issues/1419)). Riwaq keeps the addon, release group and quality instead of a link, so an expired URL is never replayed.
- Remembering audio and subtitle tracks per series ([Nuvio #611](https://github.com/NuvioMedia/NuvioDesktop/issues/611)). Riwaq matches by language, title and flags, never by track number.

0.27 took two more from the same list: getting the next episode ready before the current one ends ([Nuvio #808](https://github.com/NuvioMedia/NuvioDesktop/issues/808)), as a request for sources only, and turning automatic intro skipping off for one series ([Nuvio #771](https://github.com/NuvioMedia/NuvioDesktop/issues/771)), keeping the manual button.

Different seek lengths ([Nuvio #803](https://github.com/NuvioMedia/NuvioDesktop/issues/803)) became a short and a long step shared by every input.

## Credits and the pointer, 2026-09-29 (0.10)

The owner asked for a title page like Harbor's and Nuvio's with cast, directors, production companies and filming locations, each opening to who they are and what else they made. Neither project's source was re-read for this round; the page is built from the owner's description and two public data sources. Wikidata supplies every viewer with crew, companies, filming locations (P915), settings, countries, awards and reverse links to other works, keyed by IMDb IDs so a work opens straight in Riwaq; TMDB, with the viewer's own key, adds portraits, characters, biographies and a fallback when Wikidata's query service is down. The pointer now hides with Win32 `ShowCursor` on the thread that owns the HUD, the mechanism noted in Nuvio HTPC above; the code is Riwaq's own.

## Nuvio collections and data layout, studied 2026-09-29 (0.12)

Nuvio HTPC (UmbraProjects/NuvioDesktop, GPL-3.0) at `b775bf5` (Release 1.15.0), for behaviour and file formats only; no code was copied.

- **Collections.** A collection holds folders, and each folder gathers sources: addon catalogs keyed by manifest ID, type and catalog ID, plus TMDB and Trakt sources. Folders have a cover image or emoji and a tile shape. A collection can be pinned to the top of home and shown as tabs or rows, and there is a JSON import/export.
- **Riwaq 0.12's collections.** They keep the addon-catalog model and the JSON shape so both directions work. They add folders of hand-picked, ordered titles, which Nuvio has no equivalent for.
- **Account sync.** Nuvio syncs through a Supabase backend (`sync_pull_collections`, the `addons` table, and so on). Its publishable key is injected at build time and is not in the source, so Riwaq does not talk to Nuvio's servers.
- **Local stores.** Nuvio Desktop keeps each profile's data in Java `.properties` stores in its data folder:
  - `nuvio_addons` (`installed_addon_urls_N`, `addon_enabled_states_N`);
  - `nuvio_collections` (`collections_N`);
  - `nuvio_plugins` (`plugins_state_N`, with scraper code);
  - `nuvio_library` (`library_N`);
  - `nuvio_profiles`.
- **Backup.** Its settings backup is a zip of `preferences/*.properties`.
- **Riwaq 0.12's Nuvio link.** It reads those stores directly and never keeps or runs plugin code.

## Title pages and artwork, 2026-10-01 (0.17)

Harbor, Nuvio and Stremio open a title on a page of its own. Nuvio and Stremio show sources there at once; Riwaq now follows the owner's wish and shows them after Play, with an option for the old behaviour. The artwork gallery uses TMDB's image endpoint and fanart.tv's community art with the viewer's own keys. Nothing was copied from the reference apps.

## Badge packs from a link, 2026-09-30 (0.16)

Harbor's packs tab imports a `badges.json` link. Its community packs, such as `harbor.site/badges/harbor-light.json`, are Nuvio-format files (`filters` with `name`, `pattern`, `imageURL`, colours and `tagStyle`). A filter named after a built-in kind replaces that kind's picture; the rest become rules. Riwaq follows the same behaviour in its own code, and also reads Harbor exports (`overrides` + `rules`). It adds HTTPS-only pictures, link checks in main and a matching deadline. Nuvio's `StreamBadgeRules.kt` confirmed the field names.

## Harbor's settings pages, 2026-09-30 (0.15)

The owner shared three screenshots of Harbor's settings (Sources & library, Appearance, Window) and asked for the features. Harbor is MIT; its pages were matched by behaviour from the screenshots and its public descriptions, and written from scratch.

- **Done:** services (streaming catalogs and debrid), home servers (Jellyfin and Emby), source preferences, stream ordering, source picker, stream filters, P2P engine, streaming server, home, poster cards, detail pages (background, spoiler protection), metadata providers, AI search, library (hide watched, hide adult); theme, your themes, logo and icon, fonts, interface (with a screensaver), ambience, window (native, hybrid or Riwaq bar, control styles, frosted top bar, drag anywhere), player layout, stream badges, badge rules, badge packs, award icons.
- **Different on purpose:** debrid keys only read account health; playback stays with the viewer's addons. AI search sends only the typed sentence, on request. Streaming-service rows use TMDB with the viewer's key. Torrent profiles are Riwaq's own values.
- **Not taken:** Plex sign-in through plex.tv; routing playback through debrid.

## Four betas compared, 2026-09-30 (0.14)

The owner asked for the latest betas of four apps to be compared: the best feature they share, and the best of each, brought into Riwaq. Each was read for behaviour only; no code was copied. Harbor is MIT; the others are GPL-3.0.

| App | Read at | Version |
|---|---|---|
| Harbor | `beta-branch` `ccd26f4` (2026-09-30) | 0.9.128 beta. Release notes 0.9.119–0.9.128 read. |
| Nuvio (official) | NuvioMedia/NuvioDesktop `b1e0072` (2026-09-28) | 0.1.26-alpha, testers only. |
| Nuvio HTPC, the "enhanced" Nuvio | UmbraProjects/NuvioDesktop `1389f50` (2026-09-29) | 1.15.0 plus unreleased work. CHANGELOG read. |
| Stremio Community v5 | Zaarrg/stremio-community-v5 `3e96a6f` (2026-08-01) | 5.0.0-beta.22, still the newest tag. |

- **Shared: seek-bar thumbnails.** Harbor has trickplay; Nuvio HTPC 1.15 has seek thumbnail modes (Off, Local for this PC and the home network, Streaming); Stremio Community ships thumbfast. Riwaq 0.14 adds previews with Nuvio HTPC's reach modes, because every preview is a request against the source and debrid hosts rate-limit. The frames come from a separate, silent MPV grabbing one scaled JPEG per slice.
- **Harbor: hold the picture for 2× speed** (0.9.121). Riwaq makes the speed a setting and makes sure the click ending a hold does not pause.
- **Nuvio (official): episode shuffle** (`features/shuffle`). It picks unwatched, released episodes, never repeating until each has come up. Riwaq's version is in `core/shuffle.mjs`.
- **Nuvio HTPC: hide watched content** (1.15.0). It works almost everywhere, spares search, the library, continue watching and up next, and titles leave as soon as they are finished. Riwaq's earlier setting only filtered finished films at load time in discover; it now filters live across home, discover, collections and folder pages.
- **Stremio Community: drag and drop.** A video file plays, and a subtitle file joins the playing video. Riwaq takes drops through Chromium's own file navigation, which both windows already refused, so paths never come from page scripts.
- **Already present in Riwaq and therefore not re-done:** pause on minimize (Stremio Community), sleep timer, screensaver-like idle handling, Discord presence, failover and skip segments.
- **Seen but not taken this round:**
  - Harbor: eBooks, manga, music, sports, and Plex/Jellyfin/Emby.
  - Nuvio HTPC: gamepad, smart lights, AI recaps and P2P engines.
  - Stremio Community: Chromecast and bundled upscaler shaders. Riwaq ships no third-party shaders.

## Torrents without Stremio Service, and the players, studied 2026-10-14 (0.45.1)

A tester asked for a "real Stremio Service inside Riwaq", because the built-in engine does not play every source (#82). The owner then asked how the similar apps solve this, and to study their players after every button froze during playback. Sources read (behaviour only; no code copied):

| App | Commit | License |
| --- | --- | --- |
| Harbor | `harborstremio/harbor` `beta-branch` `fb38106` (2026-10-14) | MIT |
| Nuvio (official) | `NuvioMedia/NuvioDesktop` `51963ee` (2026-10-13) | GPL-3.0 |
| Nuvio HTPC, the "enhanced" Nuvio | `UmbraProjects/NuvioDesktop` `a70cc37` (2026-10-03) | GPL-3.0 |
| Stremio Community v5 | `Zaarrg/stremio-community-v5` `3e96a6f` (2026-08-01) | GPL-3.0 |
| Stremio Enhanced | `REVENGE977/stremio-enhanced` `0bb39a4` (2026-06-26) | MIT |

**How each plays a torrent without the viewer installing Stremio Service:**

- **Stremio Community v5** copies Stremio's own `server.js` and `stremio-runtime.exe` into its release (`build/deploy_windows.js`). That is what Stremio says may not be done outside its apps (stremio-shell#435), so Riwaq does not follow it.
- **Stremio Enhanced** does not ship `server.js`: the viewer places it, or the app downloads and runs the **official Stremio Service installer** from Stremio's GitHub releases (`src/utils/StremioService.ts`), falling back to opening the download page.
- **Harbor** has its own engine on **librqbit** (Rust, vendored with patches) and never uses Stremio's server. To reach sparse swarms it:
  - merges a list of public trackers, including HTTPS trackers for networks that block UDP, into every magnet (`torrent_engine/trackers.rs`);
  - runs a side DHT with seven bootstrap routers that hands the engine up to 40 peers within 3 s;
  - keeps the DHT warm between runs (`dht.json`);
  - uses a 4 s connect timeout and 10 s read timeout;
  - accepts inbound peers on 16881–16931 with UPnP by default, falling back through three tiers;
  - adds a network check (DHT nodes, UDP egress, HTTPS egress) and a self-test.
  Its engine also answers Stremio's server routes (`/{hash}/create`, `/{hash}/{file}`, `/settings`) on an optional LAN port 11470.
- **Nuvio** (official) ships its own native engine (`nuvio-engine`, a prebuilt library).
- **Nuvio HTPC** builds that engine from source on **libtorrent**, with four patches measured against Stremio on the same info hashes (`composeApp/src/desktopMain/native/nuvio-engine/README.md`):
  - DHT bootstrap routers;
  - a 30 s re-announce to all trackers and the DHT while under 40 peers;
  - a 10 s connect timeout with eight strikes;
  - TCP-only outgoing connections;
  - a read-ahead window of up to 1 GiB (256 MiB by default);
  - a 15 s block request timeout;
  - moving a stalled piece's blocks away from peers four times slower than the fastest.
  It keeps **TorrServer** (YouROK, Go, GPL-3.0) as a bundled fallback process checked by SHA-256.

**What this means for Riwaq** (WebTorrent 3, MIT):

- Riwaq already serves on 127.0.0.1 only, runs TCP only (as Nuvio HTPC does) and has WebTorrent's own hotswap of slow peers.
- Riwaq announces only the trackers the addon lists. It has no HTTPS fallback trackers, no warm DHT, no faster re-announce while peers are few, and no network check. Its file pick without `fileIdx` takes the largest video rather than the stream's `behaviorHints.filename`.
- Those are the changes that do not touch Riwaq's rules.
- Inbound connections with UPnP, a Stremio-compatible local port, running the official Stremio Service installer for the viewer, and a GPL TorrServer fallback each change a stated rule, and are the owner's decision.

### What 0.46 took (the owner chose UPnP and TorrServer, 2026-10-15)

- From Harbor: public trackers including HTTPS ones (`PUBLIC_TRACKERS`), DHT bootstrap routers (`DHT_BOOTSTRAP`) and nodes saved between runs, inbound peers through UPnP/NAT-PMP (`torrentIncoming`, on by default as in Harbor; the HTTP server stays on loopback), and a network check (`netcheck`).
- From Nuvio HTPC: asking trackers and the DHT again every 30 s while a torrent has fewer than 40 peers, and TorrServer as the fallback engine. Riwaq downloads TorrServer only on the viewer's click from its pinned upstream release and runs it as a separate program; it is never bundled.
- From both: the file a pack plays is the one the addon names (`behaviorHints.filename`).
- TorrServer, read at MatriX.145.1 (`server/web/auth/auth.go`, `server/web/api/route.go`, `server/web/api/stream.go`, `server/settings/btsets.go`, `server/torr/torrent.go`): `-a` puts the API behind Basic auth from `accs.db`, but `/stream` and `/play` serve a torrent it already holds without it; it advertises itself over Bonjour and runs LAN peer discovery by default, so Riwaq writes its settings file before each start; it numbers files after sorting them by path, so an addon's file index is mapped by name.
- Not taken: a Stremio-compatible LAN port (Harbor's 11470) and running Stremio Service's installer for the viewer.

**Players:**

- **Harbor:** MPV is a child of the window, pushed under a transparent WebView2. MPV gets `input-default-bindings=no` and `input-cursor=no`, so the page owns the pointer, and WebView2's default context menus are switched off.
- **Nuvio HTPC:** a container window with a transparent WebView2 HUD over MPV. Its player menus (anime shaders, an "Advanced (mpv)" submenu) are HTML pages opened by `runJavaScript`, not native menus.
- **Stremio Community:** libmpv on the window with a WebView2 controller above it.
- None of them uses a native OS menu over the video. Riwaq 0.45.0 did: an Electron `Menu` popped up for the non-focusable HUD (or under MPV's always-on-top True HDR window). On Windows such a menu can open out of sight and hold every click until it closes. 0.45.1 replaces it with an HTML menu in the HUD and the theater (`src/components/PlayerMenu.jsx`).

## Stremio Community v5

- License: GPL-3.0. Stack: C++ with WebView2 and libmpv, wrapping the official Stremio web UI.
- Source read at commit `3e96a6f6468dc87016869b1df6d516f92f6ed8cd` (2026-08-01), whose message is "Bump to version 5.0.22" — newer than the `5.0.0-beta.22` release tag.
- What was studied: the MPV surface it exposes (hwdec, gpu-api, upscaling shaders, HDR, advanced audio), multiple preferred subtitle and audio languages with keyword filtering, pause-on-minimize and related window behaviors, Discord Rich Presence, and thumbnail previews via thumbfast.
- What Riwaq took: a wider MPV settings surface, audio delay, secondary subtitles, tone mapping, and a picture-profile concept. Riwaq builds its profiles from MPV's own scalers rather than bundling Anime4K, and has no thumbfast equivalent.

## API and format references

- [TMDB application auth](https://developer.themoviedb.org/docs/authentication-application), [OMDb](https://www.omdbapi.com/), [MDBList](https://api.mdblist.com/), [Fanart API](https://fanart.tv/api-docs/api-v3/).
- [Trakt auth](https://docs.trakt.tv/reference/auth), [device code](https://docs.trakt.tv/reference/postoauthdevicecode), [device polling](https://docs.trakt.tv/reference/postoauthdevicetoken). Token endpoints use `auth.trakt.tv`; refresh tokens rotate and are single-use. Trakt's API is behind Cloudflare and requires a User-Agent identifying the app; without one, requests (including the device code) are refused with 403.
- [Letterboxd API availability](https://letterboxd.com/api-beta/): access requires approval. Lists come from the [Stremboxd](https://stremboxd.com) addon whose address the viewer gets on stremboxd.com and pastes into Riwaq (its developer's rule for third-party apps; Riwaq built the address from the user name until 0.58.0, issue #170); CSV uses the user's official export and TMDB matching.
- [MPV manual](https://mpv.io/manual/stable/) for IPC, `--wid` embedding, scalers, `ab-loop`, chapters and tone mapping. [Koffi](https://koffi.dev/pointers) for Win32 pointer handling.
- [XMLTV DTD](https://github.com/XMLTV/xmltv/blob/master/xmltv.dtd) for the guide format, and the M3U `#EXTINF` attribute conventions (`tvg-id`, `group-title`, `catchup`, `catchup-source`) as used by IPTV playlist providers.
- [Discord IPC](https://discord.com/developers/docs/topics/rpc) for the local socket framing and the activity payload.

This is an original implementation, not a merge of these codebases and not a promise of feature parity. Tests and hardware/account limitations are documented in VERIFICATION.md.
