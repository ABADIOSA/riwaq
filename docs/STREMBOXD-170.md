# Stremboxd linking in Riwaq 0.58.1

Riwaq 0.2–0.58.0 generated a Stremboxd addon address from a Letterboxd username. Stremboxd's developer reported this in [issue #170](https://github.com/ABADIOSA/riwaq/issues/170) and blocked the generated addresses. Its [third-party policy](https://github.com/esp4ce/stremio-letterboxd-addon#third-party-apps) permits installing an address issued on stremboxd.com and reserves account, sign-in and address creation operations for Stremboxd.

In Settings → Accounts & linking → Letterboxd, get an address from stremboxd.com and paste it. Riwaq checks the address and installs it using the addon manifest. The Addons page lets you manage each installed addon individually. Letterboxd CSV import remains available in the same settings card.

## Migration and privacy

- Startup, backup restore and account pulls remove the exact serialization written by Riwaq. The field order matters because historic addresses issued by the site can also have unsigned public configuration data. Riwaq never tries a retired address. Copying one into Addons, importing a file or importing a Stremio account does not restore it.
- The migration drops the old Letterboxd setting and preserves official addresses, other addons and CSV lists for every profile. A device-local notice offers to reinstall. Dismissing it persists across account pulls. Explicitly restoring a legacy backup can show the notice again.
- Old clients could clear CSV imports when they synced or disconnected the Letterboxd integration. If an account update from an affected version omits a CSV import that the updated device still has, Riwaq keeps the import for that profile. A list already lost on every device requires a backup or re-import.
- Stremboxd addresses can carry secrets. They stay in encrypted storage and travel in encrypted backups or encrypted account sync that include secrets. Plain addon exports leave them out. Configure opens stremboxd.com directly. Manifest, resource and health requests use HTTPS, omit credentials and referrers, and refuse redirects.
- An older installation can still attempt its former requests until updated. The fixed application does not contact Stremboxd's private account or address-creation endpoints.

## Repeatable checks

Run `npm test`, `npm run check`, `npm run build` and `npm run build:web`. Run `node scripts/test-ui-stremboxd.mjs` with local Chromium. The Stremboxd responses in these checks are fixtures so production accounts and Stremboxd's backend are not contacted.
