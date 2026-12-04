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

test("details expand from the selected card and contract back to it", async () => {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference",
    });
    await page.addInitScript(() => {
      const start = document.startViewTransition.bind(document);
      window.morphs = [];
      document.startViewTransition = (...args) => {
        const transition = start(...args);
        window.morphs.push(transition.ready.then(() => {
          const group = document.getAnimations().find(a =>
            a.effect.pseudoElement === "::view-transition-group(incident-surface)");
          return group.effect.getKeyframes().map(frame => {
            const { e: x, f: y } = new DOMMatrix(frame.transform);
            return { x, y, width: parseFloat(frame.width), height: parseFloat(frame.height) };
          });
        }));
        window.morphFinished = transition.finished;
        return transition;
      };
    });
    await page.goto(mobile ? home + "#incidents" : browse);
    const card = page.locator(mobile ? ".gallery-panel.is-open" : "#records article").first();
    const link = card.locator(".record-link");
    const dialog = page.getByRole("dialog");
    await link.scrollIntoViewIfNeeded();
    const origin = await card.boundingBox();
    if (mobile) await link.tap();
    else await link.click();
    await dialog.waitFor();
    const expanded = await dialog.boundingBox();
    await page.evaluate(() => window.morphFinished);
    await dialog.getByRole("button", { name: "关闭详情" }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.evaluate(() => window.morphFinished);
    const transitions = await page.evaluate(() => Promise.all(window.morphs));
    assert.equal(transitions.length, 2);
    for (const [index, expected] of [[0, [origin, expanded]], [1, [expanded, origin]]]) {
      const frames = transitions[index];
      for (const [frame, box] of [[frames[0], expected[0]], [frames.at(-1), expected[1]]]) {
        for (const key of ["x", "y", "width", "height"]) {
          assert.ok(Math.abs(frame[key] - box[key]) <= 1, `${key}: ${frame[key]} vs ${box[key]}`);
        }
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await link.click();
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => window.morphs.length), 2);
    await page.close();
  }
});

test("closing during expansion leaves the next post usable", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.goto(browse);
  const links = page.locator("#records article .record-link");
  await links.first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  const second = links.nth(1);
  const secondTitle = await second.textContent();
  await second.click();
  await dialog.frameLocator("iframe").getByRole("heading", { name: secondTitle }).waitFor();
  assert.equal(await dialog.locator("iframe").count(), 1);
  await page.close();
});

test("returning to a mouse-opened post leaves no ring; tabbing back shows keyboard focus", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(browse);
  const link = page.locator("#records article .record-link").first();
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
  const link = page.getByRole("article").first().locator(".record-link");
  const title = await link.textContent();
  await link.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "事故详情" });
  const detail = dialog.frameLocator("iframe");
  await detail.getByRole("heading", { level: 1, name: title }).waitFor();
  const image = detail.locator(".incident-image");
  assert.ok(await image.evaluate(async el => { await el.decode(); return el.naturalWidth > 0; }));
  const chain = detail.locator(".chain-reaction");
  assert.ok(await chain.locator("li").count() > 0);
  assert.ok((await image.boundingBox()).y + (await image.boundingBox()).height <= (await chain.boundingBox()).y);
  await chain.locator("li").first().click();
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
  for (const index of [0, 1]) {
    const link = page.locator("#records article .record-link").nth(index);
    const title = await link.textContent();
    await link.tap();
    const dialog = page.getByRole("dialog");
    const detail = dialog.frameLocator("iframe");
    await detail.getByRole("heading", { name: title, level: 1 }).waitFor();
    assert.ok(await detail.locator(".chain-reaction li").count() > 0);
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
  const first = page.locator("#records article .record-link").first();
  const title = await first.textContent();
  await first.click();
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
  assert.ok(await page.locator(".chain-reaction li").count() > 0);
  await page.close();
});
