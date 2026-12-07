/**
 * The interface stages of the native smoke (RIWAQ_SMOKE, tests/smoke-runner.mjs),
 * written against a small driver so the same steps run in two places:
 * - in Electron on Windows, over the main window's webContents, before the
 *   native stages (MPV, the video surface, DPAPI);
 * - in Chromium against the web edition (scripts/test-smoke-ui.mjs), which
 *   proves every stage here is reachable in the current interface without
 *   Windows.
 *
 * Codex's 0.58 review (P2) found the old smoke waiting for a showcase a
 * fresh profile does not draw and for a title dialog the app no longer has,
 * so nothing after its first stage ran. These stages follow what a viewer
 * sees today: the first-run guide, the default navigation, the addon page,
 * Discover's rows, the showcase both ways, the title page and Back, and the
 * sources window that starts the player. Every catalog, picture and stream
 * comes from tests/smoke-fixture.mjs on 127.0.0.1.
 *
 * Driver: { js(code), key(name), shot(name) }. `js` evaluates an expression
 * in the page and returns its (awaited) value; `key` presses a real key.
 */
import assert from "node:assert/strict";
import { SMOKE_ADDON, SMOKE_TITLES } from "./smoke-fixture.mjs";

export function smokeHelpers(driver) {
  const js = (code) => driver.js(code);
  const call = (method, args = {}) =>
    js(`window.riwaq.call(${JSON.stringify(method)}, ${JSON.stringify(args)})`);
  const wait = async (predicate, label, timeout = 30000) => {
    const start = Date.now();
    let last;
    while (Date.now() - start < timeout) {
      try {
        if (await predicate()) return;
      } catch (error) {
        last = error;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Timeout: ${label}${last ? ` (${last.message})` : ""}`);
  };
  const exists = (selector) =>
    js(`!!document.querySelector(${JSON.stringify(selector)})`);
  const click = (selector) =>
    js(
      `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error("Missing " + ${JSON.stringify(selector)}); el.click(); return true; })()`,
    );
  /** A button inside `scope` whose own text is `text`. */
  const press = (scope, text) =>
    js(
      `(() => { const b = [...document.querySelectorAll(${JSON.stringify(scope)} + " button")].find((x) => x.textContent.trim() === ${JSON.stringify(text)}); if (!b) throw new Error("Missing button " + ${JSON.stringify(text)}); b.click(); return true; })()`,
    );
  /** Types into a field React controls, as typing would. */
  const type = (selector, text) =>
    js(
      `(() => { const input = document.querySelector(${JSON.stringify(selector)}); input.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(text)}); input.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`,
    );
  const destination = (label) =>
    click(`.riwaq-destinations [aria-label=${JSON.stringify(label)}]`);
  const poster = (id) => `.poster-card img[src*="/poster/${id}.svg"]`;
  /** A Settings page found through Settings' own search, as a viewer would. */
  const openSettingsPage = async (search, title) => {
    await destination("الإعدادات");
    await wait(() => exists('[aria-label="البحث في الإعدادات"]'), "settings");
    await type('[aria-label="البحث في الإعدادات"]', search);
    await wait(
      () =>
        js(
          `[...document.querySelectorAll(".studio-index-pages button")].some((b) => b.textContent.trim() === ${JSON.stringify(title)})`,
        ),
      `${title} in the settings search`,
    );
    await press(".studio-index-pages", title);
  };
  return {
    js,
    call,
    wait,
    exists,
    click,
    press,
    type,
    destination,
    poster,
    openSettingsPage,
  };
}

/**
 * Runs the interface stages; `record(name, data)` notes each that passed.
 * Leaves the player started from the sources window (the native smoke
 * checks MPV next) and returns the title it played.
 */
export async function interfaceStages(driver, { manifest, record }) {
  const h = smokeHelpers(driver);
  const { js, call, wait, exists, click, press, type, destination, poster } = h;
  const { openSettingsPage } = h;
  const [first, second] = SMOKE_TITLES;
  const discoverFixture = async () => {
    await destination("اكتشف");
    const catalog = '[aria-label="كتالوج الإضافة"]';
    const name = JSON.stringify(SMOKE_ADDON.name);
    const option = `(select) => [...(select?.options ?? [])].find((option) => option.textContent.includes(${name}))`;
    await wait(
      () =>
        js(`!!(${option})(document.querySelector(${JSON.stringify(catalog)}))`),
      "fixture catalog in the Discover picker",
    );
    await js(`(() => {
      const select = document.querySelector(${JSON.stringify(catalog)});
      select.value = (${option})(select).value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
  };

  // 1. A fresh profile: the first-run guide, which Escape skips without
  //    consent, then the default interface.
  await wait(() => exists(".app"), "app shell", 60000);
  await wait(
    () => exists("dialog.first-run[open]"),
    "first-run guide on a fresh profile",
  );
  await driver.key("Escape");
  await wait(
    () => js(`!document.querySelector("dialog.first-run[open]")`),
    "first-run guide closed",
  );
  const init = await call("init");
  assert.equal(init.onboarding.required, false);
  assert.equal(await js("document.documentElement.dir"), "rtl");
  assert.equal(await js("document.querySelector('.app').lang"), "ar");
  assert.ok(await exists(".app.nav-wheel .riwaq-destinations"));
  assert.equal(init.settings.showShowcase, false);
  assert.equal(await exists(".hero"), false, "no showcase by default");
  await driver.shot?.("fresh-home");
  record(
    "Fresh profile: first-run guide skipped with Escape, Arabic RTL, wheel navigation, no showcase by default",
  );

  // 2. The fixture addon, installed through the Addons page.
  await destination("الإضافات");
  await wait(() => exists("#addon-url"), "addons page");
  await type("#addon-url", manifest);
  await js(`document.querySelector(".addon-form").requestSubmit()`);
  await wait(
    async () =>
      (await call("init")).addons.some((a) => a.id === SMOKE_ADDON.id),
    "addon installed",
  );
  await wait(
    () =>
      js(
        `[...document.querySelectorAll(".addon-card")].some((c) => c.textContent.includes(${JSON.stringify(SMOKE_ADDON.name)}))`,
      ),
    "addon card",
  );
  record("Local addon installed from the Addons page");

  // 3. Its catalog on Discover, with pictures that loaded.
  await discoverFixture();
  await wait(
    () =>
      js(
        `[...document.querySelectorAll(${JSON.stringify(poster(first[0]))})].some((i) => i.complete && i.naturalWidth > 0)`,
      ),
    "fixture posters on Discover",
    45000,
  );
  const cards = await js(
    `document.querySelectorAll('.poster-card img[src*="/poster/"]').length`,
  );
  assert.ok(cards >= SMOKE_TITLES.length);
  await driver.shot?.("discover");
  record("Discover renders the local catalog with loaded posters", { cards });

  // 4. The showcase, turned on and off from its own control (Settings ->
  //    Appearance -> Home & showcase), as the viewer does it.
  const showcase = async (choice) => {
    await openSettingsPage("العرض الرئيسي", "الرئيسية والعرض الرئيسي");
    await wait(
      () =>
        js(
          `[...document.querySelectorAll('[role="radio"]')].some((r) => r.textContent.trim() === ${JSON.stringify(choice)})`,
        ),
      "showcase choices",
    );
    await js(
      `[...document.querySelectorAll('[role="radio"]')].find((r) => r.textContent.trim() === ${JSON.stringify(choice)}).click()`,
    );
    await wait(
      async () =>
        (await call("init")).settings.showShowcase === (choice !== "مخفي"),
      "showcase choice saved",
    );
    await click(".riwaq-wordmark");
  };
  await showcase("كامل");
  await wait(() => exists(".hero"), "showcase drawn when enabled", 45000);
  await driver.shot?.("showcase");
  await showcase("مخفي");
  await wait(
    () => js(`!document.querySelector(".hero")`),
    "showcase gone when disabled",
  );
  record(
    "Showcase drawn when enabled and removed when disabled, from its own setting",
  );

  // 5. A title page from a card: My library, then Back to the same card.
  await discoverFixture();
  await wait(() => exists(poster(second[0])), "second fixture card");
  await js(
    `(() => { const card = document.querySelector(${JSON.stringify(poster(second[0]))}).closest(".poster-card"); card.focus(); card.click(); return true; })()`,
  );
  await wait(
    () =>
      js(
        `!!document.querySelector(".title-page") && document.querySelector(".title-page").textContent.includes(${JSON.stringify(second[1])}) && !document.querySelector(".title-page .busy")`,
      ),
    "title page",
  );
  await press(".title-page .title-actions", "أضف إلى مكتبتي");
  await wait(
    async () =>
      (await call("init")).favorites.some((m) => m.id === `smoke:${second[0]}`),
    "added to My library",
  );
  await driver.shot?.("title-page");
  await click(".title-page .back-button");
  await wait(
    () => js(`!document.querySelector(".title-page")`),
    "Back closes the title page",
  );
  await wait(
    () =>
      js(
        `document.activeElement?.closest?.(".poster-card")?.querySelector("img")?.src.includes("/poster/${second[0]}.svg") === true`,
      ),
    "Back returns focus to the card",
  );
  await destination("مكتبتي");
  await wait(
    () => exists(`.poster-grid ${poster(second[0])}`),
    "the title in My library",
  );
  record(
    "Title page from a card, added to My library, Back returns to the card",
  );

  // 6. Play: the sources window, a source, the player.
  await click(`.poster-grid ${poster(second[0])}`);
  await wait(
    () => exists(".title-page .title-play:not([disabled])"),
    "Play ready",
  );
  await click(".title-page .title-play");
  await wait(
    () => exists(".sources-modal .stream-play"),
    "sources window with a source",
  );
  await driver.shot?.("sources");
  await click(".sources-modal .stream-play");
  await wait(
    () => js(`!document.querySelector(".sources-modal")`),
    "sources window closes once a source starts",
  );
  await wait(() => exists(".theater"), "the player's theater");
  record("Play opens the sources window; a source starts the player");
  return { id: `smoke:${second[0]}`, name: second[1] };
}
