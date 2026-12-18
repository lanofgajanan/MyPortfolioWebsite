// Capture actual city views and typeset each case study's share image.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4180";
const to = (name) => fileURLToPath(new URL("../city/metro/" + name, import.meta.url));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#loading[hidden]", { state: "attached", timeout: 35000 });
  await page.addStyleTag({ content: "main>*:not(#city){display:none!important}" });
  const entries = [
    ["cyberspace", "welcome"],
    ["evilduck", "district/projects"],
    ["wellcheck", "district/writing"],
    ["aegis", "district/github"],
    ["ab-kya", "district/games-in-progress"],
    [null, "district/archive"],
  ];
  for (const [id, hash] of entries) {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.waitForTimeout(1200);
    if (!id) {
      await page.screenshot({ path: to("boundary.jpg"), quality: 88 });
      continue;
    }
    const file = "/city/metro/projects/" + id + "/";
    await page.evaluate(async (path) => {
      const html = await (await fetch(path)).text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const layout = document.createElement("div");
      layout.id = "preview";
      layout.style =
        "position:absolute;inset:0;padding:72px;background:linear-gradient(90deg,#021017fa 0%,#021017ca 35%,transparent 95%);font:500 28px system-ui;color:#96ffed";
      layout.textContent = "Gajanan Lohar";
      const title = doc.querySelector("h1");
      title.style = "margin:118px 0 16px;font-size:116px;color:white";
      const sub = doc.querySelector("h2");
      sub.style = "font:400 34px system-ui;color:#d0e8ee";
      layout.append(title, sub);
      document.body.append(layout);
    }, file);
    await page.screenshot({ path: to("projects/" + id + "/preview.jpg"), quality: 88 });
    await page.evaluate(() => document.querySelector("#preview").remove());
  }
} finally {
  await browser.close();
}
