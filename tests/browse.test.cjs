const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const home = process.env.HOME_PAGE_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome" }); });
after(async () => { await browser?.close(); });

test("browse links to the original homepage and filters its feed at phone width", async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, reducedMotion: "reduce" });
  await page.goto(home);
  assert.equal(await page.locator("#incidents").getByRole("link", { name: "浏览", exact: true }).count(), 0);
  await page.locator(".hero").getByRole("link", { name: "事故档案", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "主导航" });
  assert.deepEqual(await nav.getByRole("link").allTextContents(), ["主页", "浏览"]);
  assert.equal(await nav.getByRole("link", { name: "浏览" }).getAttribute("aria-current"), "page");
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

  const shown = page.getByRole("article");
  const titles = await shown.getByRole("heading").allTextContents();
  assert.equal(titles.length, 5);
  assert.equal(await page.getByRole("button", { name: "全部", pressed: true }).count(), 1);
  for (const [category, expected] of [["动态影像", 3], ["画面实验", 1], ["循环实验", 1], ["全部", 5]]) {
    await page.getByRole("button", { name: category, exact: true }).click();
    assert.equal(await page.getByRole("button", { pressed: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: category, pressed: true }).count(), 1);
    assert.equal(await shown.count(), expected);
    if (category !== "全部") {
      assert.deepEqual(await shown.evaluateAll(items => items.map(item => item.dataset.category)), Array(expected).fill(category));
    }
  }
  assert.deepEqual(await shown.getByRole("heading").allTextContents(), titles);
  await nav.getByRole("link", { name: "主页" }).click();
  assert.equal(await page.getByRole("heading", { name: "一切正常" }).count(), 1);
  await page.close();
});

test("the full feed can be read without JavaScript", async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(new URL("browse/index.html", home).href);
  assert.equal(await page.getByRole("article").getByRole("heading").count(), 5);
  assert.equal(await page.getByRole("button").count(), 0);
  await page.close();
});

test("the edge sidebar responds to pointer proximity and supports keyboard navigation", async () => {
  const page = await browser.newPage({ viewport: { width: 1597, height: 862 }, reducedMotion: "no-preference" });
  await page.goto(new URL("browse/index.html", home).href);
  await page.evaluate(() => document.fonts.ready);
  const rail = page.locator(".line-sidebar");
  const [left, feed, right] = await Promise.all([
    rail.boundingBox(), page.locator(".stream").boundingBox(), page.locator(".directory").boundingBox(),
  ]);
  assert.equal(left.x, 0);
  assert.ok(left.x + left.width <= feed.x && feed.x + feed.width <= right.x);

  const links = rail.getByRole("link");
  const labels = rail.locator(".line-label");
  const initial = await labels.evaluateAll(items => items.slice(0, 2).map(item => item.getBoundingClientRect().x));
  assert.equal(initial.length, 2);
  await links.first().hover();
  await page.waitForFunction(positions => [...document.querySelectorAll(".line-label")].slice(0, 2)
    .every((item, i) => item.getBoundingClientRect().x > positions[i] + 1), initial);
  await page.mouse.move(feed.x + 10, 0);
  await page.waitForFunction(positions => [...document.querySelectorAll(".line-label")].slice(0, 2)
    .every((item, i) => Math.abs(item.getBoundingClientRect().x - positions[i]) < .1), initial);

  await links.first().focus();
  await page.keyboard.press("Tab");
  const second = links.nth(1);
  assert.ok(await second.evaluate(link => document.activeElement === link));
  const target = await second.evaluate(link => link.href);
  await page.keyboard.press("Enter");
  await page.waitForURL(target);
  await page.close();
});
