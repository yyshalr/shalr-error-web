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

test("the incident preview folds only when records do not fit, preserving their order", async () => {
  const desktop = { width: 1621, height: 883 };
  const short = { width: desktop.width, height: 530 };
  const page = await browser.newPage({ viewport: desktop });
  await page.goto(entry);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".archive-link").click();
  assert.equal(new URL(page.url()).hash, "#incidents");
  const button = page.locator(".incidents .more");
  const items = page.locator("#" + await button.getAttribute("aria-controls")).locator(":scope > *:visible");
  assert.ok(await button.isHidden());
  const all = await items.allTextContents();
  assert.equal(all.length, 4);
  const section = await page.locator("#incidents").boundingBox();
  const last = await items.last().boundingBox();
  assert.ok(last.y + last.height <= section.y + section.height + 1);

  await page.setViewportSize(short);
  await button.waitFor({ state: "visible" });
  const preview = await items.allTextContents();
  assert.ok(preview.length > 0 && preview.length < all.length);
  assert.deepEqual(preview, all.slice(0, preview.length));
  await button.click();
  assert.deepEqual(await items.allTextContents(), all);
  await page.locator("#about h2").scrollIntoViewIfNeeded();
  await button.click();
  assert.deepEqual(await items.allTextContents(), preview);

  await page.setViewportSize({ width: 1460, height: 788 });
  await button.waitFor({ state: "hidden" });
  assert.deepEqual(await items.allTextContents(), all);
  await page.close();
});

test("the homepage contains just the cover, incident list and about section", async () => {
  const page = await browser.newPage();
  await page.goto(entry);
  assert.deepEqual(await page.locator("main > section").evaluateAll(sections =>
    sections.map(section => section.getAttribute("aria-labelledby"))), ["status-title", "incidents-title", "about-title"]);
  assert.equal(await page.locator('nav, [role="navigation"], #chains, a[href="#chains"]').count(), 0);
  assert.equal(await page.locator("footer").count(), 0);
  assert.equal(await page.locator(".filter-strip button:disabled").count(), 7);
  assert.equal(await page.locator(".filter-strip button:enabled").count(), 0);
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
  await page.getByRole("button", { name: "开启声音" }).click();
  assert.equal(await film.evaluate(v => v.muted), false);
  await page.getByRole("button", { name: "静音" }).click();
  assert.equal(await film.evaluate(v => v.muted), true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  assert.deepEqual(await film.evaluate(v => [v.paused, v.muted]), [true, true]);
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
    if (width >= 1000) {
      assert.equal(layout.margins.length, 2);
      for (const [left, right] of layout.margins) {
        assert.ok(Math.abs(left - .1) <= .01 && Math.abs(right - .1) <= .01,
          `expected about 10% on both sides at ${width}px, got ${left} and ${right}`);
      }
    }
  }
  await page.close();
});
