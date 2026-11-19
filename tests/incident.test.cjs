const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const home = process.env.HOME_PAGE_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const browse = new URL("browse/index.html", home).href;
let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome" }); });
after(async () => { await browser?.close(); });

test("returning to a mouse-opened post leaves no ring; tabbing back shows keyboard focus", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(browse);
  const link = page.locator("#fracture .record-link");
  const dialog = page.getByRole("dialog");
  const outline = () => link.evaluate(el => getComputedStyle(el).outlineStyle);
  for (const closeWithEscape of [false, true]) {
    await link.click();
    await dialog.waitFor();
    if (closeWithEscape) await page.keyboard.press("Escape");
    else await dialog.getByRole("button", { name: "关闭详情" }).click();
    await page.waitForFunction(() => !document.querySelector("dialog iframe"));
    assert.ok(await link.evaluate(el => el === document.activeElement));
    assert.equal(await outline(), "none");
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  assert.ok(await link.evaluate(el => el === document.activeElement));
  assert.equal(await outline(), "solid");
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog iframe"));
  assert.equal(await outline(), "solid");
  await page.close();
});

test("opening a filtered record shows its image followed by its timeline, then returns focus", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(browse);
  await page.getByRole("button", { name: "小Linux", exact: true }).click();
  const link = page.locator("#k17 .record-link");
  await link.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "事故详情" });
  const detail = dialog.frameLocator("iframe");
  await detail.getByRole("heading", { level: 1, name: "K17 卡在了半空" }).waitFor();
  const image = detail.locator(".incident-image");
  assert.ok(await image.evaluate(async el => { await el.decode(); return el.naturalWidth > 0; }));
  const chain = detail.locator(".chain-reaction");
  assert.equal(await chain.locator("li").count(), 5);
  assert.equal(await chain.locator('[aria-current="step"] .chain-label').textContent(), "00:02");
  assert.ok((await image.boundingBox()).y + (await image.boundingBox()).height <= (await chain.boundingBox()).y);
  await chain.getByText("回到巡检航线").click();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(page.url(), browse);
  assert.ok(await link.evaluate(el => el === document.activeElement));
  assert.ok(await page.getByRole("button", { name: "小Linux", pressed: true }).isVisible());
  await page.close();
});

test("narrow screens can read successive records and dismiss the sheet", async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await page.goto(browse);
  for (const [id, events] of [["standby", 5], ["forest", 2]]) {
    const link = page.locator("#" + id + " .record-link");
    const title = await link.textContent();
    await link.tap();
    const dialog = page.getByRole("dialog");
    const detail = dialog.frameLocator("iframe");
    await detail.getByRole("heading", { name: title, level: 1 }).waitFor();
    assert.equal(await detail.locator(".chain-reaction li").count(), events);
    assert.ok(await detail.locator("html").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.ok(await dialog.evaluate(el => el.getBoundingClientRect().right <= innerWidth));
    await dialog.getByRole("button", { name: "关闭详情" }).tap();
    await dialog.waitFor({ state: "hidden" });
  }
  await page.close();
});

test("record links also open their complete static detail without JavaScript", async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(browse);
  await page.locator("#restore .record-link").click();
  await page.getByRole("heading", { name: "回车之后，碎片归位" }).waitFor();
  assert.equal(await page.locator('.chain-reaction [aria-current="step"] .chain-label').textContent(), "00:17");
  await page.close();
});
