const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { readdirSync } = require("node:fs");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const home = process.env.HOME_PAGE_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const categories = ["小Linux", "Live2D", "网站/前端", "硬件拆解", "其他"];
const recordCount = readdirSync(resolve(__dirname, "../Material/incidents")).filter(name => name.endsWith(".json")).length;
let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] }); });
after(async () => { await browser?.close(); });

test("page entry glitches individual visible elements once and respects reduced motion", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const svg = document.querySelector("#entry-glitch")?.ownerSVGElement;
      if (svg) {
        svg.pauseAnimations();
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  const cases = [
    [home, [".brand", ".status-copy h1", ".film", ".sound"]],
    [new URL("browse/index.html", home).href, ["#records article h2", "#records article .media",
      "#records article strong", "#records article .post-avatar", "#records article time", ".line-sidebar a", ".categories button"]],
    [new URL("#incidents", home).href, ["#incidents-title", ".gallery-panel > img", ".gallery-panel.is-open h3"]],
  ];
  for (const [url, targets] of cases) {
    await page.goto(url);
    await page.locator("#entry-glitch").waitFor({ state: "attached" });
    for (const selector of targets) {
      const filter = await page.locator(selector).first().evaluate(el => getComputedStyle(el).filter);
      assert.match(filter, /entry-glitch/, selector);
    }
    assert.equal(await page.locator(".is-assembling .is-assembling").count(), 0);
    const scales = await page.locator("#entry-glitch").evaluate(filter => {
      const svg = filter.ownerSVGElement;
      const movement = filter.querySelector('feDisplacementMap animate[attributeName="scale"]');
      const samples = [0, .25, .5, .75].map(progress => {
        svg.setCurrentTime(movement.getStartTime() + movement.getSimpleDuration() * progress);
        return movement.parentNode.scale.animVal;
      });
      svg.unpauseAnimations();
      return samples;
    });
    assert.ok(new Set(scales).size > 1, "displacement must change during entry");
    await page.waitForFunction(() => !document.querySelector("#entry-glitch, .is-assembling"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    assert.equal(await page.locator("#entry-glitch, .is-assembling").count(), 0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(await page.locator("#entry-glitch").count(), 0);
  }
  await page.close();
});

test("browse links to the original homepage and filters its feed at phone width", async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, reducedMotion: "reduce" });
  await page.goto(home);
  const homeFilters = await page.locator("#incidents .filter-strip > button[aria-pressed]").allTextContents();
  assert.deepEqual(homeFilters, ["全部", ...categories]);
  assert.equal(await page.locator("#incidents").getByRole("link", { name: "浏览", exact: true }).count(), 0);
  await page.locator(".hero").getByRole("link", { name: "事故档案", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "主导航" });
  assert.deepEqual(await nav.getByRole("link").allTextContents(), ["主页", "浏览"]);
  assert.equal(await nav.getByRole("link", { name: "浏览" }).getAttribute("aria-current"), "page");
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));

  const shown = page.getByRole("article");
  const titles = await shown.getByRole("heading").allTextContents();
  assert.equal(titles.length, recordCount);
  const tags = await shown.evaluateAll(items => items.map(item => item.dataset.category));
  const countFor = category => category === "全部" ? tags.length : tags.filter(tag => tag === category).length;
  const railTitles = page.locator(".line-title");
  assert.deepEqual(await railTitles.allTextContents(), titles);
  const clipped = await railTitles.evaluateAll(labels => labels.map(label => {
    const style = getComputedStyle(label);
    return style.whiteSpace === "nowrap" && style.textOverflow === "ellipsis" &&
      style.overflowX === "hidden" && label.scrollWidth > label.clientWidth;
  }));
  assert.ok(clipped.some(Boolean));
  const buttons = page.getByRole("group", { name: "筛选事故记录" }).getByRole("button");
  assert.deepEqual(await buttons.allTextContents(), homeFilters.map(name => name + countFor(name)));
  assert.equal(await page.getByRole("button", { name: "全部", pressed: true }).count(), 1);
  for (const category of [...categories, "全部"]) {
    const expected = countFor(category);
    await page.getByRole("button", { name: category, exact: true }).click();
    assert.equal(await page.getByRole("button", { pressed: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: category, pressed: true }).count(), 1);
    assert.equal(await shown.count(), expected);
    assert.deepEqual(await page.locator(".line-title:visible").allTextContents(), await shown.getByRole("heading").allTextContents());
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
  assert.equal(await page.getByRole("article").getByRole("heading").count(), recordCount);
  assert.equal(await page.getByRole("button").count(), 0);
  await page.close();
});

test("a hover pill follows category buttons on both pages without filtering", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  for (const url of [new URL("#incidents", home).href, new URL("browse/index.html", home).href]) {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const filters = page.locator("[data-category-motion]");
    const active = filters.getByRole("button", { name: "全部", pressed: true });
    const shown = page.getByRole("article");
    const titles = await shown.getByRole("heading").allTextContents();
    for (const name of ["小Linux", "网站/前端"]) {
      const button = filters.getByRole("button", { name, exact: true });
      await button.hover();
      const bounds = await button.evaluate(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
      await page.waitForFunction(([x, y, w, h]) => {
        const pill = getComputedStyle(document.querySelector("[data-category-motion]"), "::before");
        const { m41, m42 } = new DOMMatrix(pill.transform);
        return pill.opacity === "1" && m41 === x && m42 === y && parseFloat(pill.width) === w &&
          parseFloat(pill.height) === h && parseFloat(pill.borderRadius) >= h / 2;
      }, bounds);
      assert.equal(await active.count(), 1);
      assert.deepEqual(await shown.getByRole("heading").allTextContents(), titles);
    }
    const waitHidden = () => page.waitForFunction(() =>
      getComputedStyle(document.querySelector("[data-category-motion]"), "::before").opacity === "0");
    await active.hover();
    await waitHidden();
    await filters.getByRole("button", { name: "小Linux", exact: true }).hover();
    await page.waitForSelector("[data-category-motion][data-hover]");
    await page.mouse.move(0, 0);
    await waitHidden();
  }
  await page.close();
});

test("filter changes take effect during liquid motion and honor reduced motion", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.goto(new URL("browse/index.html", home).href);
  const filters = page.getByRole("group", { name: "筛选事故记录" });
  const shown = page.getByRole("article");
  const effects = page.locator(".is-flowing, .goo-mask, .goo-ink");
  await filters.getByRole("button", { name: "小Linux", exact: true }).click();
  assert.equal(await shown.first().getAttribute("data-category"), "小Linux");
  await page.locator(".is-flowing").getByRole("button", { name: "其他", exact: true }).click();
  assert.equal(await shown.first().getAttribute("data-category"), "其他");
  assert.equal(await filters.getByRole("button", { pressed: true }).count(), 1);
  assert.equal(await filters.getByRole("button", { name: "其他", pressed: true }).count(), 1);
  await effects.first().waitFor({ state: "detached" });
  assert.equal(await effects.count(), 0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const populated = await shown.evaluateAll(() =>
    [...new Set([...document.querySelectorAll("#records article")].map(el => el.dataset.category))]);
  const reducedTarget = populated.find(name => name !== "其他") || populated[0];
  await filters.getByRole("button", { name: reducedTarget, exact: true }).press("Enter");
  assert.equal(await shown.first().getAttribute("data-category"), reducedTarget);
  assert.equal(await effects.count(), 0);
  await page.close();
});

test("posts and sidebar entries fold around their centers and pull the next row up", async () => {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.goto(new URL("browse/index.html", home).href);
  await page.evaluate(() => document.fonts.ready);
  const measure = () => page.evaluate(() => ["#records", ".line-sidebar"].map(selector => {
    const row = document.querySelector(selector + " .fold-row");
    const clip = row.getBoundingClientRect();
    const item = row.querySelector("article, a");
    const content = item.getBoundingClientRect();
    return {
      height: clip.height, contentHeight: content.height,
      topCrop: clip.top - content.top, bottomCrop: content.bottom - clip.bottom,
      nextTop: row.nextElementSibling.getBoundingClientRect().top,
      clips: ["clip", "hidden"].includes(getComputedStyle(row).overflowY),
      visible: getComputedStyle(item).visibility === "visible",
    };
  }));
  const initial = await measure();
  const filters = page.getByRole("group", { name: "筛选事故记录" });
  const firstCategory = await page.getByRole("article").first().getAttribute("data-category");
  const secondCategory = categories.find(category => category !== firstCategory);
  await filters.getByRole("button", { name: secondCategory, exact: true }).evaluate(button => {
    button.click();
    for (const motion of document.getAnimations()) {
      if (motion.transitionProperty !== "grid-template-rows") continue;
      motion.pause();
      motion.currentTime = motion.effect.getTiming().duration / 2;
    }
  });
  const midway = await measure();
  for (const [i, row] of midway.entries()) {
    assert.ok(row.clips && row.visible && row.topCrop > 0 && Math.abs(row.topCrop - row.bottomCrop) < 1);
    assert.equal(row.contentHeight, initial[i].contentHeight);
    const released = initial[i].height - row.height;
    assert.ok(row.height > 0 && released > 0);
    assert.ok(Math.abs(initial[i].nextTop - row.nextTop - released) < 1);
  }
  await filters.getByRole("button", { name: "全部", exact: true }).click();
  await page.waitForFunction(() => !document.getAnimations().some(m => m.transitionProperty === "grid-template-rows"));
  assert.deepEqual(await measure(), initial);
  await page.close();
});

test("posts and images retain the unfiltered width in every category", async () => {
  const page = await browser.newPage({ viewport: { width: 1597, height: 862 } });
  await page.goto(new URL("browse/index.html", home).href);
  await page.addStyleTag({ content: "::-webkit-scrollbar { width: 15px; }" });
  const dimensions = () => page.getByRole("article").first().evaluate(post =>
    [post.getBoundingClientRect().width, post.querySelector(".media").getBoundingClientRect().width]);
  const all = await dimensions();
  for (const name of [...categories, "全部"]) {
    await page.getByRole("button", { name, exact: true }).click();
    if (await page.getByRole("article").count() > 0) {
      assert.deepEqual(await dimensions(), all, name);
    }
  }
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
  const initial = await labels.evaluateAll(items => items.slice(1, 3).map(item => item.getBoundingClientRect().x));
  assert.equal(initial.length, 2);
  await links.nth(1).hover();
  await page.waitForFunction(positions => [...document.querySelectorAll(".line-label")].slice(1, 3)
    .every((item, i) => item.getBoundingClientRect().x > positions[i] + 1), initial);
  await page.mouse.move(feed.x + 10, 0);
  await page.waitForFunction(positions => [...document.querySelectorAll(".line-label")].slice(1, 3)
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

test("sidebar navigation scrolls through the feed and redirects to the last selected post", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, reducedMotion: "no-preference" });
  await page.goto(new URL("browse/index.html", home).href);
  await page.evaluate(() => document.fonts.ready);
  const { farEnd, target } = await page.evaluate(() => {
    const links = document.querySelectorAll(".line-sidebar a");
    const nearer = links[1];
    const farthest = links[links.length - 1];
    const header = document.querySelector(".masthead").getBoundingClientRect().bottom;
    const top = link => scrollY + document.querySelector(link.hash).getBoundingClientRect().top - header;
    const nearY = top(nearer);
    const farEnd = Math.min(top(farthest), document.documentElement.scrollHeight - innerHeight);
    function redirect() {
      if (scrollY <= nearY + 1) return;
      removeEventListener("scroll", redirect);
      window.redirectedAt = scrollY;
      nearer.click();
    }
    addEventListener("scroll", redirect);
    farthest.click();
    return { farEnd, target: nearer.hash };
  });
  const redirectedAt = await (await page.waitForFunction(() => window.redirectedAt)).jsonValue();
  assert.ok(redirectedAt < farEnd - 1, "the first click must pass through an intermediate position");
  await page.waitForFunction(hash => {
    const post = document.querySelector(hash).getBoundingClientRect();
    const header = document.querySelector(".masthead").getBoundingClientRect();
    return location.hash === hash && Math.abs(post.top - header.bottom) <= 1 &&
      document.querySelector('.line-sidebar [aria-current="location"]')?.hash === hash;
  }, target);
  await page.close();
});

test("the current sidebar link follows the nearest visible post as the page scrolls", async () => {
  const page = await browser.newPage({ viewport: { width: 1597, height: 862 }, reducedMotion: "reduce" });
  await page.goto(new URL("browse/index.html", home).href);
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.getByRole("article").evaluateAll(posts => posts.map(post => "#" + post.id));
  const current = page.locator('.line-sidebar [aria-current="location"]');
  async function expectCurrent(id) {
    await page.locator(`.line-sidebar [href="${id}"][aria-current="location"]`).waitFor();
    assert.equal(await current.count(), 1);
  }
  await expectCurrent(ids[0]);
  await page.locator(".line-sidebar a").nth(1).click();
  await expectCurrent(ids[1]);
  const midpoint = await page.getByRole("article").evaluateAll(posts =>
    scrollY + (posts[1].getBoundingClientRect().top + posts[2].getBoundingClientRect().top) / 2 -
    document.querySelector(".masthead").getBoundingClientRect().bottom);
  for (const [offset, id] of [[-4, ids[1]], [4, ids[2]], [-4, ids[1]]]) {
    await page.evaluate(y => scrollTo(0, y), midpoint + offset);
    await expectCurrent(id);
    assert.equal(new URL(page.url()).hash, ids[1]);
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expectCurrent(ids.at(-1));
  const populatedCategory = await page.getByRole("article").last().getAttribute("data-category");
  await page.getByRole("button", { name: populatedCategory, exact: true }).click();
  const last = await page.getByRole("article").last().getAttribute("id");
  await expectCurrent("#" + last);
  await page.close();
});
