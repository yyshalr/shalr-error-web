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

test("gallery links preview on hover and focus, then open the detail in one tap or Enter", async () => {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1621, height: 883 },
      isMobile: touch, hasTouch: touch, reducedMotion: "reduce",
    });
    await page.goto(entry + "#incidents");
    const gallery = page.locator("#incident-list");
    const links = gallery.getByRole("link");
    assert.equal(await links.count(), 5);
    const first = links.first();
    if (!touch) {
      await links.nth(1).hover();
      const panels = gallery.locator("article");
      assert.ok((await panels.nth(1).boundingBox()).width > (await panels.first().boundingBox()).width);
      await first.focus();
      assert.equal(await gallery.locator(".is-open h3").getAttribute("id"), await first.getAttribute("aria-labelledby"));
      await page.keyboard.press("ArrowLeft");
      assert.ok(await links.last().evaluate(el => el === document.activeElement));
      await page.keyboard.press("ArrowRight");
      assert.ok(await first.evaluate(el => el === document.activeElement));
    }
    const titleId = await first.getAttribute("aria-labelledby");
    const title = await page.locator("#" + titleId).textContent();
    await first.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => scrollY);
    if (touch) await first.tap();
    else await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "事故详情" });
    await dialog.frameLocator("iframe").getByRole("heading", { level: 1, name: title }).waitFor();
    if (touch) await dialog.getByRole("button", { name: "关闭详情" }).tap();
    else await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(page.url(), entry + "#incidents");
    assert.equal(await page.evaluate(() => scrollY), scrollBefore);
    assert.ok(await first.evaluate(el => el === document.activeElement));
    await page.close();
  }
});

test("the gallery caps each category at five, keeps its order and links to the full archive", async () => {
  for (const count of [0, 1, 9]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.addInitScript(count => {
      document.addEventListener("readystatechange", () => {
        if (document.readyState !== "interactive") return;
        const gallery = document.querySelector("#incident-list");
        const sample = gallery.firstElementChild;
        const records = Array.from({ length: count }, (_, i) => {
          const panel = sample.cloneNode(true);
          panel.dataset.category = i < 2 ? "其他" : "小Linux";
          panel.querySelector("h3").id = "fixture-" + i;
          panel.querySelector("a").setAttribute("aria-labelledby", "fixture-" + i);
          return panel;
        });
        gallery.replaceChildren(...records);
      });
    }, count);
    await page.goto(entry);
    const panels = page.locator("#incident-list article");
    const ids = () => panels.locator("h3").evaluateAll(titles => titles.map(title => title.id));
    const initial = await ids();
    assert.equal(initial.length, Math.min(5, count));
    await page.getByRole("button", { name: "其他", exact: true }).click();
    assert.equal(await panels.count(), Math.min(2, count));
    await page.getByRole("button", { name: "小Linux", exact: true }).click();
    assert.equal(await panels.count(), Math.max(0, Math.min(5, count - 2)));
    assert.ok(await panels.evaluateAll(items => items.every(item => item.dataset.category === "小Linux")));
    await page.getByRole("button", { name: "全部", exact: true }).click();
    assert.deepEqual(await ids(), initial);
    if (count === 1) {
      assert.ok((await panels.first().boundingBox()).width > (await page.locator("#incident-list").boundingBox()).width * .9);
    }
    await page.getByRole("link", { name: "点击查看更多" }).click();
    await page.waitForURL(new URL("browse/index.html", entry).href);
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
  assert.equal(await page.locator(".filter-strip button:disabled").count(), 6);
  assert.equal(await page.locator(".filter-strip button:enabled").count(), 0);
  const gallery = page.locator("#incident-list");
  assert.equal(await gallery.locator("article:visible").count(), Math.min(5, await gallery.locator("article").count()));
  await gallery.evaluate(list => {
    while (list.childElementCount < 7) list.append(list.firstElementChild.cloneNode(true));
  });
  assert.equal(await gallery.locator("article:visible").count(), 5);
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
  const link = page.locator("#incident-list .record-link").first();
  const detailURL = await link.evaluate(el => el.href);
  await link.click();
  await page.waitForURL(detailURL);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.close();
});

test("homepage category controls filter the gallery with liquid motion", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState === "interactive") {
        window.catalogCategories = Array.from(document.querySelectorAll("#incident-list article"), item => item.dataset.category);
      }
    });
  });
  await page.goto(entry + "#incidents");
  const strip = page.getByRole("group", { name: "事故分类与更多记录" });
  const categories = strip.locator(":scope > button[aria-pressed]");
  const names = ["全部", "小Linux", "Live2D", "网站/前端", "硬件拆解", "其他"];
  assert.deepEqual(await categories.allTextContents(), names);
  const panels = page.locator("#incident-list article");
  const order = await panels.evaluateAll(items => items.map(item => item.dataset.category));
  const catalog = await page.evaluate(() => window.catalogCategories);
  for (const name of names.slice(1)) {
    const button = strip.getByRole("button", { name, exact: true });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    const count = Math.min(5, catalog.filter(category => category === name).length);
    assert.deepEqual(await panels.evaluateAll(items => items.map(item => item.dataset.category)), Array(count).fill(name));
    assert.equal(await strip.getByRole("link", { name: "点击查看更多" }).getAttribute("href"), "browse/index.html");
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
