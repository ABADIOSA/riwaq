# Issue #170 — Riwaq no longer builds Stremboxd addresses (P0 hotfix)

[ABADIOSA/riwaq#170](https://github.com/ABADIOSA/riwaq/issues/170), reported
by Stremboxd's developer on 22 December 2026. Branch
`claude/admiring-fermat-nrqw0c`, from `main` at `efe0411` (0.58.0). Not
released, not merged and the issue is not closed: Codex reviews first.

## The report and the rule

Riwaq built a Stremboxd addon address from the viewer's Letterboxd user
name and called `api.stremboxd.com` with it. Stremboxd's developer blocked
those addresses and asked for the builder to go. Stremboxd's rule
([third-party apps](https://github.com/esp4ce/stremio-letterboxd-addon#third-party-apps)):

- The Stremboxd backend (`api.stremboxd.com`) is not a public API.
- Addon addresses are issued on stremboxd.com, and nowhere else.
- An address you got there can be installed in any app that supports
  Stremio addons.
- Other apps must not sign users in, ask for their Letterboxd password, or
  build addon addresses themselves. Send users to stremboxd.com and let them
  paste their address.

## Root cause

`Integrations.sync("letterboxd")` (`core/integrations.mjs`, lines 968–990
at `efe0411`) took the saved Letterboxd user name, wrapped it in a fixed
configuration (`{ u: <name>, c: { watchlist: true, popular: false,
top250: false, likedFilms: true }, l: [], r: false }`), encoded it as
base64url, built `https://api.stremboxd.com/<that>/manifest.json`, fetched
the manifest from Stremboxd's backend and installed it, keeping
`integrations.letterboxd = { username, addonKey, lastSync }`. The Settings
card asked for the user name and said it was sent to `api.stremboxd.com`.
The builder came in with Riwaq 0.2 (`dbe3416`, 2026-09-17) and kept the same
shape through 0.58.0. It was the only place that made such an address; no
other path (Stremio's import, Nuvio's import, backups, accounts) built one,
but all of them could carry one Riwaq had built.

## What changed

- `core/stremboxd.mjs` (new, no I/O): `stremboxdAddress` checks a pasted
  address; `builtByRiwaq` recognises the address Riwaq used to build
  (host `api.stremboxd.com`, a first path segment that decodes to that fixed
  configuration and nothing else), also in spellings a server reads the same
  way (trailing dot, port, query, `http:`, padding, the standard base64
  alphabet, percent-encoding, any path after the configuration); `retireBuiltLinks` removes those
  addresses and the stored user name from a state. The module decodes to
  recognise and never encodes; a test fails if it ever can.
- `core/integrations.mjs`: the builder is deleted. `linkStremboxd(input)`
  checks the paste and installs it through `Client.install`, the path every
  addon takes. Letterboxd counts as linked while any addon on a Stremboxd
  host is installed, whoever installed it. Remove (`detachStremboxd`) takes
  those addons only, as one commit whose undo puts them back where they
  were; CSV lists stay (they did not before). `save` refuses a user name and
  `sync("letterboxd")` refuses before anything is created or requested. The
  Letterboxd card is never `configured` and never shows a user name.
- `core/client.mjs`: the state is retired at load; `install` refuses a built
  address before any request; Stremio's import skips one (counted as
  skipped).
- `core/backup.mjs`: `restoreState` retires, so a backup restore and every
  account pull do too.
- IPC `stremboxdLink` (main window, Addons room lock in core): preload, main
  and the web bridge.
- Settings → Accounts & linking → Letterboxd: one field for the address,
  three steps, a button to stremboxd.com, Install, and Remove once linked.
  CSV import is unchanged. Home shows a notice (hidden under the quiet
  interface) to viewers whose built address was removed; it closes when an
  address from the site is installed or when the viewer hides it.
- English for every new string (`core/i18n/en/stremboxd-170.mjs`); obsolete
  entries removed.
- Privacy policy 1.6 (22 December 2026), both languages. The in-app summary
  says nothing about Letterboxd and is unchanged.
- `docs/ARCHITECTURE.md`, `docs/REFERENCE-REVIEW.md`, `docs/WEB.md`,
  `CLAUDE.md`.

## The pasted address

`stremboxdAddress` accepts only a string of at most 8192 characters without
spaces or control characters; `stremio://` becomes `https://`; the scheme
must then be HTTPS, with no user name, password or port; a fragment is
dropped; the host must be `stremboxd.com` or one of its subdomains; the path
must end in `/manifest.json`; and the address must not be one Riwaq built.
Everything else is what `Client.install` already does for any addon: the
manifest is fetched and validated like any addon's, and an addon that
needs configuring is refused.

What stays private:

- The address carries the viewer's own token. It is stored like any
  configured addon (the encrypted state), never in `publicState` (the page
  sees a key, an ID and a host), never in a backup without secrets
  (`isPlainAddon`), and never in an error: every refusal is a fixed
  sentence, and a test checks that none contains the address, the token,
  `http:`, `https:`, `stremio://` or a backslash (main's `cleanError` would
  otherwise replace it with a generic sentence).
- Nothing about Letterboxd is logged. The diagnostic already names addons
  by name and reduces addresses to their host.
- Riwaq contacts Stremboxd only by fetching the pasted address and its
  catalogs, like any addon.

## Existing data

What a 0.58.0 state holds and what this version does with it:

| Held by 0.58.0                                             | Now                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| The built address in `addons` (shared by every profile)    | Removed at load, restore, account pull; refused by install and Stremio's import |
| `integrations.letterboxd.username`, `addonKey`, `lastSync` | Deleted; `relink: true` is set when a built address or `addonKey` was there     |
| A Stremboxd address the viewer installed by hand           | Kept as it was (enabled or not); it links the card                              |
| Any other addon, configured or not                         | Kept                                                                            |
| CSV lists (`letterboxd-csv`, per profile)                  | Kept, in every profile                                                          |
| Trakt, Simkl, AniList and the rest                         | Untouched                                                                       |

The retirement runs in memory and is written with the next save; it is
idempotent (a state without those fields comes back as the same object).
A device still on 0.58.0 keeps its own copy until it updates, and an
account payload from it cannot bring the address back here.

## Compliance with Stremboxd's rule

- Not a public API: Riwaq calls nothing on `api.stremboxd.com` except an
  address the viewer pasted, like any Stremio app installing an addon. No
  runtime file outside `core/stremboxd.mjs` names that host, and that module
  only compares it (test).
- Addresses issued on stremboxd.com only: Riwaq builds none, derives none
  and changes none beyond what every Stremio app does (`stremio://` read as
  `https://`, a `#fragment` dropped), and sends users to stremboxd.com.
- Installable in any app: the paste goes through the ordinary addon install.
- No sign-in, no password, no building: Riwaq asks for neither a user name
  nor a password, and refuses a user name sent by an older interface.
- The block is not worked around: the old addresses are retired and refused,
  not repaired, replayed or rebuilt in another form.

## Verification (this container, Linux, Node 24.24.0)

- `tests/stremboxd.test.mjs`, 16 tests, all pass: no builder or backend
  host in runtime code; user name refused; sync refused with no request;
  paste installs (`https`, `stremio`, with a fragment) with one request and
  no token in `publicState` or a plain backup; 18 bad inputs (empty,
  plain HTTP, credentials, a port, look-alike hosts, other hosts, the
  configure page, spaces and line breaks, `javascript:`, `file:`, an
  oversized address, the built address in both schemes, non-strings) refused
  before any request and without the address in the message; 403 and
  `configurationRequired`; install and Stremio's import refuse the built
  address; migration across two profiles keeping CSV lists, a manual
  Stremboxd address (disabled), a configured debrid addon and Trakt;
  idempotence; exact-shape recognition; 14 spellings of the built address
  refused by install and the paste with no request, and retired; backup restore (pure and through a
  real encrypted export); an account payload from 0.58.0; the notice; Remove
  keeping CSV lists and undoing a refused write; profiles sharing the addon
  and the Addons room lock; CSV import after migration. Every request is a
  local stub.
- `npm test`: 1,624 tests, 1,623 pass, 0 fail, 1 skipped (the existing
  Windows-only file-sharing test).
- `npm run check`, `npm run build`, `npm run build:web`: pass.
- `node scripts/test-web.mjs` (the web smoke) and
  `node scripts/test-ui-overhaul.mjs` (17/17, the six settings rooms in both
  languages): pass.
- `node scripts/test-ui-stremboxd.mjs` (new, Chromium, the built web
  edition, Arabic and English): 10/10. A backup exported by the site and
  given 0.58.0's fields is restored through the real file chooser; the
  built address and the user name are gone, the fixture and a disabled
  manual configured addon stay; Home's notice and the card read fully in
  English; a foreign address and the built one are refused with no request;
  a pasted `stremio://` address installs (its manifest answered inside the
  browser) and the token never reaches the page; Remove keeps the other
  addons; hiding the notice survives a reload; the card fits at 390 px.
  Exactly one Stremboxd request was made in the run: the pasted address's
  manifest, answered locally. Nothing reached Stremboxd.

Not verified: a real stremboxd.com address (the site and backend were not
contacted, on purpose), the desktop build on Windows, and a real account
sync between a 0.58.0 device and this one (covered by unit tests only).

## Other integrations checked

No other integration builds an address for a third party's private
backend or signs users in on a service's behalf. Every addon path (install,
Stremio's and Nuvio's imports, backups, accounts) goes through the checks
above. OAuth and key-based services (Trakt, Simkl, AniList, Spotify, TMDB,
OMDb, MDBList, Fanart.tv, debrid accounts, Groq, OpenRouter, Jellyfin and
Emby) use their public APIs with the viewer's own credentials. Recorded for
the owner, with no change in this hotfix:

- `core/speed-test.mjs` measures against `speed.cloudflare.com/__down`,
  Cloudflare's speed test endpoint, which is not a documented public API
  (only on the viewer's click).
- `core/credits.mjs` loads `tile.openstreetmap.org` tiles; the
  OpenStreetMap tile usage policy (identification, caching, no heavy use)
  was not checked against what Riwaq sends.
- `images.metahub.space` addresses are built from IMDb IDs, as Stremio's own
  apps do; no published terms were checked.
- Stremio's account API (`api.strem.io`) is used for the one-way import, as
  before.

## Residual risks

- A viewer on 0.58.0 (desktop, or the web edition until it is published
  again) keeps calling the blocked backend until updated: the fix reaches
  people only with a release.
- `builtByRiwaq` refuses an address that decodes to exactly the old
  configuration. Stremboxd's README says its addresses carry encrypted
  tokens, so the site should never issue that plain shape; if it does,
  Riwaq would refuse such an address with a sentence pointing to
  stremboxd.com. Worth confirming with Stremboxd's developer.
- Any address on a Stremboxd host counts as Letterboxd being linked, and
  Remove takes all of them: by design, since only the site issues them.
- No version bump, What's new, README or CHANGELOG entry: release
  preparation is left to the owner after Codex's review.
