// Run with Playwright and Google Chrome available: node --test tests/home.test.cjs
const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const { chromium } = require("playwright");

const entry = process.env.HOME_PAGE_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome" }); });
after(async () => { await browser?.close(); });

test("incident panels reveal their records on hover, focus and touch", async () => {
  const desktop = await browser.newPage({ viewport: { width: 1621, height: 883 }, reducedMotion: "reduce" });
  await desktop.goto(entry + "#incidents");

  const gallery = desktop.locator("#incident-list");
  const panels = gallery.locator("article");
  const buttons = gallery.getByRole("button");
  assert.equal(await panels.count(), 5);
  assert.equal(await buttons.count(), 5);
  const hovered = buttons.nth(1);
  assert.equal(await hovered.getAttribute("aria-expanded"), "false");
  await hovered.hover();
  assert.equal(await hovered.getAttribute("aria-expanded"), "true");
  assert.ok((await panels.nth(1).boundingBox()).width > (await panels.first().boundingBox()).width);
  await desktop.mouse.move(0, 0);
  await buttons.first().focus();
  assert.equal(await buttons.first().getAttribute("aria-expanded"), "true");
  assert.equal(await hovered.getAttribute("aria-expanded"), "false");
  await desktop.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await mobile.goto(entry + "#incidents");
  const controls = mobile.locator("#incident-list article button");
  for (const index of [1, 3]) {
    const control = controls.nth(index);
    await control.tap();
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    assert.equal(await mobile.locator('#incident-list button[aria-expanded="true"]').count(), 1);
    const detail = mobile.locator("#" + await control.getAttribute("aria-controls"));
    assert.ok(await detail.isVisible());
    assert.match(await detail.innerText(), /\p{Script=Han}/u);
  }
  await mobile.close();
});

test("the gallery shows one page control for every five records and keeps keyboard navigation on the current page", async () => {
  for (const count of [1, 5, 9]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.addInitScript(count => {
      // Supply records after parsing the markup and before the deferred homepage script.
      document.addEventListener("readystatechange", () => {
        if (document.readyState !== "interactive") return;
        const gallery = document.querySelector("#incident-list");
        const sample = gallery.firstElementChild.outerHTML;
        gallery.innerHTML = Array.from({ length: count }, (_, i) =>
          sample.replace(/\b(id|aria-labelledby|aria-controls)="([^"]+)"/g, `$1="$2-${i}"`)
        ).join("");
        if (count > 5) {
          gallery.children[0].dataset.category = "其他";
          gallery.children[2].dataset.category = "其他";
        }
      });
    }, count);
    await page.goto(entry);
    const gallery = page.locator("#incident-list");
    const panels = gallery.locator("article:visible");
    const buttons = gallery.getByRole("button");
    const dots = page.locator(".gallery-pages button");
    const currentDot = page.locator('.gallery-pages button[aria-current="page"]');
    const more = page.locator(".more-incidents");
    const pageCount = Math.ceil(count / 5);
    assert.equal(await dots.count(), pageCount);
    assert.equal(await more.isEnabled(), pageCount > 1);
    const recordIds = () => buttons.evaluateAll(els => els.map(el => el.getAttribute("aria-controls")));
    const firstPage = await recordIds();
    const visited = [];
    for (let i = 0; i < pageCount; i++) {
      if (i > 0) await more.click();
      const expected = Math.min(5, count - i * 5);
      assert.equal(await panels.count(), expected);
      assert.equal(await buttons.count(), expected);
      assert.equal(await currentDot.count(), 1);
      assert.equal(await dots.nth(i).getAttribute("aria-current"), "page");
      visited.push(...await recordIds());
      await buttons.last().focus();
      await page.keyboard.press("ArrowRight");
      assert.ok(await buttons.first().evaluate(el => el === document.activeElement));
      await page.keyboard.press("ArrowLeft");
      assert.ok(await buttons.last().evaluate(el => el === document.activeElement));
    }
    assert.equal(new Set(visited).size, count);
    if (pageCount > 1) {
      await dots.first().click();
      assert.equal(await dots.first().getAttribute("aria-current"), "page");
      assert.equal(await currentDot.count(), 1);
      assert.deepEqual(await recordIds(), firstPage);
      await page.getByRole("button", { name: "小Linux", exact: true }).click();
      const expectedCategoryIds = visited.filter(id => !/-(0|2)$/.test(id));
      assert.deepEqual(await recordIds(), expectedCategoryIds.slice(0, 5));
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await more.click();
      assert.equal(await page.locator(".goo-mask").count(), 0);
      assert.deepEqual(await recordIds(), expectedCategoryIds.slice(5));
      await buttons.first().focus();
      await page.keyboard.press("ArrowRight");
      assert.ok(await buttons.nth(1).evaluate(el => el === document.activeElement && el.getAttribute("aria-expanded") === "true"));
      await page.getByRole("button", { name: "全部", exact: true }).click();
      assert.deepEqual(await recordIds(), firstPage);
    }
    if (count === 1) {
      assert.ok((await panels.first().boundingBox()).width > (await gallery.boundingBox()).width * .9);
    }
    await page.close();
  }
});

test("the homepage contains just the cover, incident list and about section", async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(entry);
  assert.deepEqual(await page.locator("main > section").evaluateAll(sections =>
    sections.map(section => section.getAttribute("aria-labelledby"))), ["status-title", "incidents-title", "about-title"]);
  assert.equal(await page.locator('nav, [role="navigation"], #chains, a[href="#chains"]').count(), 0);
  assert.equal(await page.locator("footer").count(), 0);
  assert.equal(await page.locator(".filter-strip button:disabled").count(), 7);
  assert.equal(await page.locator(".filter-strip button:enabled").count(), 0);
  assert.equal(await page.locator("#incident-list article:visible").count(), 5);
  const about = page.locator("#about");
  await about.scrollIntoViewIfNeeded();
  const aboutText = await about.innerText();
  for (const excerpt of ["error.shalr", "奇思妙想实验室的事故档案", "绕过的弯路和意外发现", "素枘生花"]) {
    assert.ok(aboutText.includes(excerpt));
  }
  const botanical = page.locator(".about-columns img");
  await botanical.scrollIntoViewIfNeeded();
  assert.ok(await botanical.evaluate(async img => {
    await img.decode();
    return img.naturalWidth > 0;
  }));
  await page.close();
});

test("homepage category controls filter the gallery with liquid motion", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.goto(entry + "#incidents");
  const strip = page.getByRole("group", { name: "事故分类与更多记录" });
  const categories = strip.locator(":scope > button[aria-pressed]");
  const names = ["全部", "小Linux", "Live2D", "网站/前端", "硬件拆解", "其他"];
  assert.deepEqual(await categories.allTextContents(), names);
  const panels = page.locator("#incident-list article");
  const order = await panels.evaluateAll(items => items.map(item => item.dataset.category));
  for (const name of names.slice(1)) {
    const button = strip.getByRole("button", { name, exact: true });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(await panels.count(), 1);
    assert.equal(await panels.getAttribute("data-category"), name);
    assert.equal(await strip.locator(":scope > .more-incidents").isDisabled(), true);
    if (name === "小Linux") {
      await strip.locator(".goo-mask").waitFor({ state: "attached" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await strip.locator(".goo-mask").waitFor({ state: "detached" });
    }
    assert.equal(await strip.locator(".goo-mask").count(), 0);
  }
  await strip.getByRole("button", { name: "全部", exact: true }).press("Enter");
  assert.deepEqual(await panels.evaluateAll(items => items.map(item => item.dataset.category)), order);
  await page.close();
});

test("the localized cover autoplays muted with a single sound toggle and honors reduced motion", async () => {
  const page = await browser.newPage({ viewport: { width: 1460, height: 788 } });
  await page.goto(entry);
  const hero = page.locator(".hero");
  assert.deepEqual(await hero.locator(".status-label, .cover-kicker, h1, .status-note").allTextContents(),
    ["所有系统运行正常", "官方系统状态", "一切正常", "所有已知问题均已解决"]);
  const sizes = await hero.locator(".cover-kicker, h1, .status-note").evaluateAll(elements =>
    elements.map(el => parseFloat(getComputedStyle(el).fontSize) * el.getBoundingClientRect().height / el.offsetHeight));
  [15, 61.44].forEach((original, index) => assert.ok(Math.abs(sizes[index] - original * .75) < 1));
  assert.ok(Math.abs(sizes[0] - sizes[2]) < .1);
  assert.match(await hero.locator(".archive-link").innerText(), /事故档案/);
  assert.equal(await hero.getByRole("button").count(), 1);
  assert.doesNotMatch(await hero.innerText(), /V1|\d\d:\d\d/);
  const film = page.locator("video");
  await page.waitForFunction(() => document.querySelector("video").currentTime > 0);
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted, v.loop, v.controls]), [false, true, true, false]);
  const contextMenu = page.evaluate(() => new Promise(resolve => {
    window.addEventListener("contextmenu", event => resolve({
      onBackground: event.target.closest(".hero") !== null && !event.target.closest("video, a, button, img"),
      defaultPrevented: event.defaultPrevented,
    }), { once: true });
  }));
  await page.mouse.click(310, 300, { button: "right" });
  assert.deepEqual(await contextMenu, { onBackground: true, defaultPrevented: false });
  const mutedPath = await hero.locator(".sound-state").getAttribute("d");
  await page.getByRole("button", { name: "开启声音" }).click();
  assert.equal(await film.evaluate(v => v.muted), false);
  await page.waitForFunction(d => document.querySelector(".sound-state").getAttribute("d") !== d, mutedPath);
  await page.getByRole("button", { name: "静音" }).click();
  assert.equal(await film.evaluate(v => v.muted), true);
  await page.waitForFunction(d => document.querySelector(".sound-state").getAttribute("d") === d, mutedPath);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted]), [true, true]);
  await page.close();
});

test("the cover scrambles near the pointer and restores its original Chinese text", async () => {
  const page = await browser.newPage({ viewport: { width: 1460, height: 788 } });
  await page.goto(entry);
  const glyph = page.locator("h1 .scramble-glyph").first();
  await glyph.waitFor();
  const active = ".status-copy .scramble-glyph[data-scramble]";
  await page.waitForFunction(selector => !document.querySelector(selector), active);
  const box = await glyph.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.waitForFunction(() => document.querySelector("h1 .scramble-glyph[data-scramble]"));
  assert.equal(await page.getByRole("heading", { name: "一切正常", exact: true }).count(), 1);
  await page.mouse.move(0, 0);
  await page.waitForFunction(selector => !document.querySelector(selector), active);
  assert.deepEqual(await page.locator(".status-copy > *").allTextContents(),
    ["官方系统状态", "一切正常", "所有已知问题均已解决"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(x, y);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.locator(active).count(), 0);
  await page.close();
});

test("the cover stays centered, with full-height sections and balanced desktop margins", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  for (const [width, height] of [[320, 640], [390, 844], [1460, 788], [1621, 883]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      const film = document.querySelector("video");
      const rect = film.getBoundingClientRect();
      const copy = document.querySelector(".status-copy");
      const center = copy.getBoundingClientRect();
      return {
        width: document.documentElement.scrollWidth,
        heights: Array.from(document.querySelectorAll("main > section"), section => section.getBoundingClientRect().height),
        video: [rect.x, rect.y, rect.width, rect.height],
        fit: getComputedStyle(film).objectFit,
        center: [center.x + center.width / 2, center.y + center.height / 2],
        align: getComputedStyle(copy).textAlign,
        background: getComputedStyle(document.body).backgroundColor,
        parallelPanels: Array.from(document.querySelectorAll(".gallery-panel")).every(el => getComputedStyle(el).transform === "none"),
        galleryBottomGap: document.querySelector("#about").getBoundingClientRect().top - document.querySelector("#incident-list").getBoundingClientRect().bottom,
        margins: Array.from(document.querySelectorAll(".sheet-body"), el => {
          const bounds = el.getBoundingClientRect();
          return [bounds.left / innerWidth, (innerWidth - bounds.right) / innerWidth];
        }),
      };
    });
    assert.equal(layout.width, width);
    assert.deepEqual(layout.heights, [height, height, height]);
    assert.deepEqual(layout.video, [0, 0, width, height]);
    assert.equal(layout.fit, "cover");
    assert.ok(Math.abs(layout.center[0] - width / 2) <= 1);
    assert.ok(Math.abs(layout.center[1] - height / 2) <= 1);
    assert.equal(layout.align, "center");
    assert.equal(layout.background, "rgb(250, 250, 250)");
    assert.equal(layout.parallelPanels, true);
    if (width >= 1000) {
      assert.ok(layout.galleryBottomGap > 0 && layout.galleryBottomGap < height * .15);
      assert.equal(layout.margins.length, 2);
      for (const [left, right] of layout.margins) {
        assert.ok(Math.abs(left - .1) <= .01 && Math.abs(right - .1) <= .01,
          `expected about 10% on both sides at ${width}px, got ${left} and ${right}`);
      }
    }
  }
  await page.close();
});
