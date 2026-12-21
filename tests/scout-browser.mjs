import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1080, height: 720 }, hasTouch: true });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const base = process.env.PREVIEW_URL || "http://localhost:4180";
const chat = page.locator("#scout");
const ask = async (q) => {
  await chat.locator("input").fill(q);
  await chat.locator("input").press("Enter");
};
try {
  await page.route("https://**", (route) => route.fulfill({ body: "", contentType: "text/css" }));
  await page.addInitScript(() => {
    window.lines = [];
    Object.defineProperty(window, "speechSynthesis", { value: {
      speak(line) { window.lines.push(line.text); line.onstart(); },
      cancel() { window.lines.push("stop"); },
    } });
  });
  await page.goto(base);
  await page.waitForFunction(() => !document.querySelector("#fly").disabled);
  // Reduced motion keeps the guide's lens at a stable projected position.
  await page.mouse.click(837, 421);
  await chat.waitFor({ timeout: 6000 });
  await ask("What is WellCheck?");
  assert.match(await chat.innerText(), /hackathon/);
  assert.deepEqual(await page.evaluate(() => window.lines), []);
  await page.click("#voice");
  await ask("Tell me more");
  assert.match(await page.evaluate(() => window.lines.at(-1)), /Firestore/);
  await page.keyboard.press("Escape");
  await chat.waitFor({ state: "hidden" });
  await page.waitForFunction(() => window.lines.at(-1) === "stop");
  await page.click("#fly");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.tap("#ask-scout");
  await ask("How can I contact Gajanan?");
  await chat.getByText("Contact ↗").tap();
  await page.waitForURL("**/#contact/email");
  await page.locator("#wall article").waitFor();
  await page.tap("#ask-scout");
  assert.match(await chat.innerText(), /lanofgajanan@gmail.com/);
  assert.ok(await chat.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await page.keyboard.press("Escape");
  await page.tap("#home");
  await page.tap("#ask-scout");
  assert.match(await chat.innerText(), /Welcome back/);
  assert.deepEqual(errors, []);
  console.log("Verified Scout picking, follow-ups, simulated speech, free flight and phone navigation.");
} finally {
  await browser.close();
}
