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

test("both previews keep their order through expansion and navigation", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  for (const [selector, initialCount] of [[".incidents .more", 3], ["#chain-preview .more", 4]]) {
    const button = page.locator(selector);
    const items = page.locator("#" + await button.getAttribute("aria-controls")).locator(":scope > *:visible");
    const preview = await items.allTextContents();
    assert.equal(preview.length, initialCount);
    await button.click();
    const expanded = await items.allTextContents();
    assert.ok(expanded.length > preview.length);
    assert.deepEqual(expanded.slice(0, preview.length), preview);
    await page.locator('#incidents nav a[href="#about"]').click();
    await button.click();
    assert.deepEqual(await items.allTextContents(), preview);
    await button.click();
    assert.deepEqual(await items.allTextContents(), expanded);
  }
  await page.close();
});

test("the four reference sections keep navigation and display-only controls distinct", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  assert.deepEqual(await page.locator("main > section h1, main > section h2").allTextContents(),
    ["Everything is fine.", "事故现场", "连锁反应", "关于本系统"]);
  for (const id of ["incidents", "chains", "about"]) {
    const nav = page.locator("#" + id + " nav");
    assert.equal(await nav.locator("[aria-current]").getAttribute("href"), "#" + id);
    assert.ok(await nav.locator(".search").isDisabled());
  }
  assert.equal(await page.locator(".filter-strip button:disabled").count(), 7);
  assert.equal(await page.locator(".filter-strip button:enabled").count(), 0);
  const botanical = page.locator(".about-columns img");
  await botanical.scrollIntoViewIfNeeded();
  assert.ok(await botanical.evaluate(async img => {
    await img.decode();
    return img.naturalWidth > 0;
  }));
  await page.close();
});

test("the film can be resumed after reduced-motion startup, muted and paused", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(entry);
  const film = page.locator("video");
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted, v.loop]), [true, true, true]);
  await page.getByRole("button", { name: "播放影片" }).click();
  await page.waitForFunction(() => document.querySelector("video").currentTime > 0);
  await page.getByRole("button", { name: "开启声音" }).click();
  assert.equal(await film.evaluate(v => v.muted), false);
  await page.getByRole("button", { name: "暂停影片" }).click();
  assert.equal(await film.evaluate(v => v.paused), true);
  await page.close();
});

test("layouts fit the viewport and keep the full 16:9 film", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      const film = document.querySelector("video").getBoundingClientRect();
      return [document.documentElement.scrollWidth, film.width / film.height];
    });
    assert.ok(layout[0] <= width, `horizontal overflow at ${width}px`);
    assert.ok(Math.abs(layout[1] - 16 / 9) < .001, `film aspect ratio at ${width}px`);
  }
  await page.close();
});
