import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { facades, address } from "../city/metro/exhibits.js";
import { floors } from "../city/metro/routes.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4180";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const page = await browser.newPage({ hasTouch: true, reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://**", (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : original.call(this, type, ...args);
    };
  });
  const grid = await (await page.request.get(base + "/city/metro/grid.json")).json();
  const routes = Object.keys(facades).flatMap((id) =>
    Array.from({ length: floors(id) }, (_, i) => address(i ? id + "/" + (i + 1) : id)),
  );
  for (const repo of grid.repos) routes.push(address("github/" + repo.name));
  await page.goto(base);
  await page.locator("body.flat").waitFor();
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    for (const hash of routes) {
      // Wait for the previous wall to unmount before testing the next one.
      await page.evaluate((hash) => new Promise((resolve) => {
        addEventListener("hashchange", () => resolve(), { once: true });
        location.hash = hash;
      }), hash);
      const wall = page.locator("#wall");
      const heading = wall.locator("h2").first();
      await heading.waitFor();
      assert.ok((await heading.innerText()).trim(), hash);
      if (hash.startsWith("#repo/")) assert.equal(await heading.innerText(), hash.slice(6));
      assert.doesNotMatch(await wall.innerText(), /entry is unavailable/i, hash);
      assert.ok(await wall.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), hash + " overflow at " + width);
    }
    console.log(routes.length, "fallback routes passed at", width, "×", height);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
