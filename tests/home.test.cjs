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
    await page.locator('nav a[href="#about"]').click();
    await button.click();
    assert.deepEqual(await items.allTextContents(), preview);
    await button.click();
    assert.deepEqual(await items.allTextContents(), expanded);
  }
  await page.close();
});

test("the shared navigation sticks after the cover and follows clicks and scrolling", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  const nav = page.getByRole("navigation");
  assert.equal(await nav.count(), 1);
  assert.ok((await nav.boundingBox()).y >= page.viewportSize().height - 1);
  await page.locator(".archive-link").click();
  for (const id of ["incidents", "about", "chains"]) {
    if (id === "about") await nav.locator('a[href="#about"]').click();
    if (id === "chains") await page.locator("#chains").evaluate(section => section.scrollIntoView());
    await page.waitForFunction(id =>
      document.querySelector('nav a[aria-current="location"]')?.hash === "#" + id, id);
    assert.ok(Math.abs((await nav.boundingBox()).y) <= 1);
    assert.ok((await page.locator("#" + id + " h2").boundingBox()).y >= (await nav.boundingBox()).height - 1);
  }
  assert.equal(await page.locator("footer").count(), 0);
  assert.ok(await nav.locator(".search").isDisabled());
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

test("the localized cover autoplays muted with a single sound toggle and honors reduced motion", async () => {
  const page = await browser.newPage({ viewport: { width: 1460, height: 788 } });
  await page.goto(entry);
  const hero = page.locator(".hero");
  assert.deepEqual(await hero.locator(".status-label, .cover-kicker, h1, .status-note").allTextContents(),
    ["所有系统运行正常", "官方系统状态", "一切正常。", "所有已知问题均已解决。"]);
  const sizes = await hero.locator(".cover-kicker, h1, .status-note").evaluateAll(elements =>
    elements.map(el => parseFloat(getComputedStyle(el).fontSize) * el.getBoundingClientRect().height / el.offsetHeight));
  [15, 61.44, 24].forEach((original, index) => assert.ok(Math.abs(sizes[index] - original * .75) < 1));
  assert.match(await hero.locator(".archive-link").innerText(), /事故档案/);
  assert.equal(await hero.getByRole("button").count(), 1);
  assert.doesNotMatch(await hero.innerText(), /V1|\d\d:\d\d/);
  const film = page.locator("video");
  await page.waitForFunction(() => document.querySelector("video").currentTime > 0);
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted, v.loop, v.controls]), [false, true, true, false]);
  await page.getByRole("button", { name: "开启声音" }).click();
  assert.equal(await film.evaluate(v => v.muted), false);
  await page.getByRole("button", { name: "静音" }).click();
  assert.equal(await film.evaluate(v => v.muted), true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted]), [true, true]);
  await page.close();
});

test("each section is one viewport tall and the film covers every edge", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  for (const [width, height] of [[320, 640], [390, 844], [1460, 788], [1621, 883]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      const film = document.querySelector("video");
      const rect = film.getBoundingClientRect();
      return {
        width: document.documentElement.scrollWidth,
        heights: Array.from(document.querySelectorAll("main > section"), section => section.getBoundingClientRect().height),
        video: [rect.x, rect.y, rect.width, rect.height],
        fit: getComputedStyle(film).objectFit,
      };
    });
    assert.equal(layout.width, width);
    assert.deepEqual(layout.heights, [height, height, height, height]);
    assert.deepEqual(layout.video, [0, 0, width, height]);
    assert.equal(layout.fit, "cover");
  }
  await page.close();
});
