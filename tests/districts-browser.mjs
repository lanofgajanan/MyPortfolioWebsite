import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { link, stops } from "../city/metro/routes.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4180";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const page = await browser.newPage({ hasTouch: true, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.route("https://**", (route) => route.fulfill({ body: "", contentType: "text/css" }));
  const tap = (selector) => page.locator(selector).tap();
  async function arrival(index) {
    await page.waitForURL(base + "/" + link(index));
    await page.locator('body[data-mode="tour"]').waitFor();
    if (!index) return page.locator("#enter").waitFor();
    await page.locator("#stop-name").filter({ hasText: stops[index].place }).waitFor();
  }
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + "/" + link(0), { waitUntil: "domcontentloaded" });
    await page.locator("#loading[hidden]").waitFor({ state: "attached", timeout: 60000 });
    for (const i of stops.keys()) {
      await arrival(i);
      await tap("#fly");
      await page.locator('body[data-mode="fly"]').waitFor();
      await tap('#pad [data-key="w"]');
      if (i % 2) await page.keyboard.press("Escape");
      else await tap("#return");
      await arrival(i);
      await tap(i ? "#next" : "#enter");
    }
    await arrival(0);
    await page.goBack();
    await arrival(stops.length - 1);
    await page.goForward();
    await arrival(0);
    console.log(stops.length, "districts passed at", width, "×", height);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
