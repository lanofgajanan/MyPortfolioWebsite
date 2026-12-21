import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4192";
assert.equal(new URL(base).hostname, "127.0.0.1", "Use an isolated loopback preview for test stars");
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const open = async (page) => {
  await page.locator("#console").click();
  await page.locator("#choices button").filter({ hasText: "Visitors" }).click();
};
const button = (page, text) => page.locator("#choices button").filter({ hasText: text });
async function launch() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  page.on("pageerror", (err) => errors.push(err.message));
  const traffic = [];
  page.on("websocket", (ws) => traffic.push(ws.url()));
  page.on("request", (req) => {
    if (req.url().includes("/visitors/")) traffic.push(req.url());
  });
  await page.route("https://**", (route) => route.fulfill({ body: "", contentType: "text/css" }));
  await page.goto(base);
  await page.locator("#loading[hidden]").waitFor({ state: "attached", timeout: 90000 });
  await open(page);
  await button(page, "Join live lights").waitFor();
  assert.deepEqual(traffic, []);
  return page;
}
try {
  const a = await launch();
  await button(a, "Join live lights").tap();
  await open(a);
  await button(a, "No other visitors").waitFor();
  const b = await launch();
  await button(b, "Join live lights").tap();
  await button(a, "1 in the city").waitFor();
  await open(b);
  await button(b, "1 in the city").waitFor();
  await b.evaluate(() => dispatchEvent(new Event("offline")));
  await button(a, "No other visitors").waitFor();
  await b.evaluate(() => dispatchEvent(new Event("online")));
  await button(a, "1 in the city").waitFor();
  await button(b, "Turn off lights").tap();
  await button(a, "No other visitors").waitFor();
  console.log("Consent, two live visitors and opt-out passed.");
  await button(a, "Constellation").tap();
  const count = async (page) => {
    const label = page.locator("#choices p").filter({ hasText: "of 256" });
    await label.waitFor();
    return parseInt(await label.innerText());
  };
  const before = await count(a);
  await a.route(
    "**/visitors/stars",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await button(a, "Leave a star").tap();
  await button(a, "Retry star").tap();
  await a.getByText("Your star is in the constellation").waitFor();
  await open(b);
  await button(b, "Constellation").tap();
  assert.equal(await count(b), before + 1);
  await b.route("**/visitors/stars", (route) => route.fulfill({ status: 404 }));
  await button(b, "Refresh").tap();
  await b.getByText("Constellation unavailable").waitFor();
  await b.locator("#menu .close").tap();
  await b.locator("#enter").tap();
  await b.waitForURL("**/#district/about-me");
  assert.deepEqual(errors, []);
  console.log("Shared stars, unavailable endpoint and guided travel passed.");
} finally {
  await browser.close();
}
