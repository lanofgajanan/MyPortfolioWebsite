import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4180";
const folder = process.env.SHOT_DIR;
if (folder) await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const page = await browser.newPage({
  deviceScaleFactor: 0.75,
  viewport: { width: 1080, height: 720 },
  hasTouch: true,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(25000);
const errors = [];
page.on("crash", () => console.error("Page crashed"));
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("503")) errors.push(m.text().slice(0, 180));
});
const find = (s) => page.locator(s);
const click = (s) => find(s).click();
const shot = async (name) => {
  if (folder) await page.screenshot({ path: join(folder, "portfolio-" + name + ".png") });
};
const mode = (name) => find('body[data-mode="' + name + '"]').waitFor();
const choose = async (button, title) => {
  await click(button);
  await find("#choices button").filter({ hasText: title }).click();
};
const hash = async (value) => page.evaluate((v) => (location.hash = v), value);
try {
  await page.route("https://**", (route) => route.fulfill({ body: "", contentType: "text/css" }));
  await page.goto(base + "/#project/cyberspace/lab", { waitUntil: "domcontentloaded" });
  await find("#loading[hidden]").waitFor({ state: "attached", timeout: 60000 });
  await find(".instrument").waitFor();
  assert.ok(await find("#fly").isEnabled());
  await click("#destination");
  await click(".instrument .experiment");
  await mode("inspect");
  await click("#dismiss-tools");
  await find(".instrument").waitFor();
  await click("#home");
  await find("#loading[hidden]").waitFor({ state: "attached", timeout: 60000 });
  await find("#city").waitFor();
  await shot("home");
  await choose("#console", "Shader lab");
  await find(".lab canvas").waitFor();
  await find(".lab input").first().press("End");
  assert.equal(await find(".lab output").first().innerText(), "100%");
  await shot("lab");
  await click(".lab button[type=reset]");
  await click("#reader .close");
  await choose("#console", "City inspector");
  await mode("inspect");
  assert.equal(await find("#layers input").count(), 7);
  await find("#command").fill("profile");
  await page.keyboard.press("Enter");
  await find("#result").filter({ hasText: "First render" }).waitFor();
  assert.equal(await find("#inspect-stop option").count(), 20);
  await find("#inspect-stop").selectOption("yard");
  const download = page.waitForEvent("download");
  await click("#save-view");
  const report = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.equal(report.view, "yard");
  assert.deepEqual(report.eye.map(Math.round), [2186, 145, 3760]);
  assert.ok(report.firstRenderMs > 0 && report.draws > 0);
  await find("#inspect-stop").selectOption("center");
  await click("#explode");
  await find("#layers input").nth(5).check();
  await find("#layers input").nth(6).check();
  await find("#layers input").nth(2).uncheck();
  await find("#layers input").nth(2).check();
  await click("#hud");
  await page.waitForFunction(() => document.querySelector("#stats").textContent.includes("fps"));
  await find("#command").fill("stream");
  await page.keyboard.press("Enter");
  assert.match(await find("#result").innerText(), /^\d+ of \d+ tiles pending/);
  assert.equal(await find("#separation").inputValue(), "100");
  await shot("inspector");
  await find("#inspect-stop").selectOption("market");
  await click("#motion");
  await find("#command").focus();
  await page.keyboard.press("Escape");
  await mode("tour");
  assert.equal(await find("#separation").inputValue(), "0");
  assert.equal(await find("#pause").getAttribute("aria-label"), "Resume motion");
  assert.ok(await find("#stats").isHidden());
  console.log("Inspector restores motion, HUD and layers.");
  await click("#railToggle");
  await click("#stops button:nth-child(2)");
  await page.keyboard.press("ArrowDown");
  await page.waitForURL("**/#district/projects");
  await click("#open");
  await mode("exhibition");
  await shot("cylinder");
  await click("#destination");
  await page.waitForURL("**/#project/cyberspace");
  await click(".lab-entry");
  await page.waitForURL("**/#project/cyberspace/lab");
  const panel = find("#wall .instrument");
  await panel.waitFor();
  await panel.locator("input").press("Home");
  assert.equal(await panel.locator("input").inputValue(), "0");
  await panel.getByText("Separate", { exact: true }).click();
  await panel.getByText("Reassemble").click();
  await panel.getByText("West Steps").click();
  await panel.getByText("Full table").click();
  await panel.getByText("Shader lab").click();
  await find(".lab canvas").waitFor();
  await click("#reader .close");
  await click("#destination");
  for (const name of ["Relief", "Streets", "Plots", "Rail", "Districts", "Rendering"]) {
    await panel.locator("strong").filter({ hasText: name }).waitFor();
    if (name !== "Rendering") await page.keyboard.press("ArrowRight");
  }
  await click("#fly");
  await mode("fly");
  await page.mouse.click(540, 290);
  await panel.waitFor();
  assert.equal(await panel.locator("input").inputValue(), "80");
  await page.setViewportSize({ width: 320, height: 700 });
  await panel.getByText("West Steps").tap();
  await panel.getByText("Full table").tap();
  await find("#destination").tap();
  await panel.getByText("01 / Relief").waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await find("#prior").tap();
  await panel.getByText("06 / Rendering").waitFor();
  await find("#depart").tap();
  await page.waitForURL("**/#project/cyberspace");
  await page.setViewportSize({ width: 1080, height: 720 });
  for (let i = 2; i <= 5; i++) {
    await click("#advance");
    await page.waitForURL("**/#project/cyberspace/" + i);
    await find("#wall article").waitFor();
  }
  await click("#depart");
  await mode("exhibition");
  console.log("Research table, picking, touch, layers and five floors passed.");
  await page.keyboard.press("ArrowRight");
  await click("#destination");
  await find("#wall article").waitFor();
  assert.equal(await find("dialog[open]").count(), 0);
  await page.waitForURL("**/#project/evilduck");
  for (const [id, width, height] of [
    ["evilduck", 1080, 720],
    ["wellcheck", 844, 390],
    ["aegis", 390, 844],
    ["ab-kya", 320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await hash("#project/" + id);
    await click('.lab-entry[href="#project/' + id + '/visit"]');
    const buttons = find(".facility button");
    await buttons.first().waitFor();
    await page.keyboard.press("ArrowRight");
    assert.equal(await buttons.nth(1).getAttribute("aria-pressed"), "true");
    await buttons.last().tap();
    assert.equal(await buttons.last().getAttribute("aria-pressed"), "true");
    await shot(id + "-visit");
    await click("#destination");
    assert.equal(await buttons.first().getAttribute("aria-pressed"), "true");
    if (id === "evilduck") {
      await click("#fly");
      await mode("fly");
      await page.mouse.click(540, 275);
      await buttons.first().waitFor();
    }
    await click("#depart");
    await page.waitForURL("**/#project/" + id);
    await find("#wall article").waitFor();
  }
  console.log("Four facilities, station controls, free flight and returns passed.");
  await page.setViewportSize({ width: 1080, height: 720 });
  await hash("#project/evilduck");
  await find('.lab-entry[href="#project/evilduck/visit"]').waitFor();
  await click("#advance");
  await page.waitForURL("**/#project/evilduck/2");
  await find("#wall").getByText("A clearer device dashboard").waitFor();
  await click("#depart");
  await click("#depart");
  await click("#satellite");
  await mode("satellite");
  console.log("Satellite view");
  await shot("map");
  await click("#return");
  await click("#fly");
  await mode("fly");
  await page.keyboard.press("Escape");
  await mode("tour");
  for (const id of ["delivery", "road", "ramp", "arcade"]) {
    await hash("#ride/" + id);
    await mode("ride");
    await shot(id);
    await click("#return");
    await mode("tour");
  }
  await choose("#rides", "Follow container 6");
  await find(".cargo-panel input").waitFor();
  assert.ok(await find("#pause").isHidden());
  await find(".cargo-panel select").selectOption({ index: 2 });
  const start = Number(await find(".cargo-panel input").inputValue());
  const toggle = find(".cargo-panel button").nth(1);
  if ((await toggle.textContent()) === "Play") await toggle.click();
  await page.waitForFunction((t) => Number(document.querySelector(".cargo-panel input").value) > t, start);
  await click('.cargo-panel button[aria-label="Change playback speed"]');
  await shot("cargo");
  await click("#return");
  assert.equal(await find(".cargo-panel").count(), 0);
  console.log("Keyboard, gallery, satellite, flight and guided playback passed.");
  await click("button.gfx-trigger");
  await click("[data-light=Night]");
  await click("label:has(input[value=Economy])");
  await page.keyboard.press("Escape");
  assert.match(await find("button.gfx-trigger").textContent(), /Economy/i);
  await hash("#project/evilduck");
  await find(".bench .parts button").last().click();
  assert.equal(await find(".bench .parts button").last().getAttribute("aria-pressed"), "true");
  await shot("board");
  await click("#depart");
  await click("#depart");
  await page.waitForURL("**/#district/projects");
  await click("#freelance");
  await find("a[download]").waitFor();
  assert.ok((await page.request.get(base + (await find("a[download]").getAttribute("href")))).ok());
  await page.goBack();
  await page.waitForURL("**/#district/projects");
  for (const [slug, title] of [
    ["about-me/about", "How I got started"],
    ["about-me/education", "Education"],
    ["about-me/build", "What I’m building"],
    ["writing/writing", "Gajanan’s Lab Notes"],
    ["contact/email", "Contact"],
    ["records/credential", "Google Gen AI Academy"],
  ]) {
    await hash("#" + slug);
    const heading = find("#wall article h2").filter({ hasText: title });
    await heading.waitFor();
    await shot(slug.split("/")[1]);
    await click("#fly");
    await mode("fly");
    await page.mouse.click(540, 340);
    await heading.waitFor();
    assert.equal(new URL(page.url()).hash, "#" + slug);
  }
  const lift = find('#wall a[href="#ride/shaft/records"]');
  await click("#wall .journeys summary");
  await click('#wall a[href="#ride/cargo/records"]');
  await find(".cargo-panel input").waitFor();
  await click("#return");
  await lift.waitFor();
  await lift.click();
  await mode("ride");
  await click("#return");
  await lift.waitFor();
  await page.goBack();
  await mode("ride");
  await page.keyboard.press("Escape");
  await lift.waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await hash("#about-me/education");
  await find('#wall a[href="#about-me/build"]').tap();
  await find('#wall a[href="#project/wellcheck"]').waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await find('#wall a[href="#project/wellcheck"]').tap();
  await page.waitForURL("**/#project/wellcheck");
  await page.setViewportSize({ width: 1080, height: 720 });
  console.log("Hillside, writing, contact, Records, picking, touch and lift history passed.");
  await hash("#about-me/build");
  await click('a[href="#ride/passenger/exhibition"]');
  await mode("ride");
  await click("#return");
  await mode("exhibition");
  await hash("#github/github");
  await find("#wall .repos").waitFor();
  if (await find("#wall details").count()) {
    await find("#wall summary").filter({ hasText: "This week" }).click();
    await find("#wall details a").first().click();
  } else await find("#wall .repos li a").first().click();
  await find(".repository").waitFor();
  await page.route("**/city/content/build.html", (r) => r.fulfill({ status: 503 }));
  await hash("#about-me/build");
  await find("#wall").getByText("This entry is unavailable.", { exact: false }).waitFor();
  await click("#prior");
  await find("#wall article").waitFor();
  await click("#prior");
  await find("#wall").getByText("A second life for my laptop").waitFor();
  await shot("homelab");
  await click("#destination");
  await find("#wall .network").waitFor();
  await click("#advance");
  await find("#wall a[href='#project/aegis']").click();
  await page.waitForURL("**/#project/aegis");
  await find("#wall article").waitFor();
  await click("#depart");
  await click("#depart");
  console.log("Settings, board, contact, history, homelab floors and content recovery passed.");
  await page.setViewportSize({ width: 390, height: 844 });
  await find("#home").tap();
  await shot("mobile");
  await find("#satellite").tap();
  await mode("satellite");
  await shot("map-phone");
  // The archive is the easternmost point on the 390 x 844 map.
  await find("#map").tap({ position: { x: 366, y: 477 } });
  await page.waitForURL("**/#district/archive");
  await find("#home").tap();
  await find("#fly").tap();
  await find("#pad button").first().tap();
  await find("#return").tap();
  await choose("#console", "City inspector");
  await find("#explode").tap();
  await shot("inspect-phone");
  await find("#inspect-stop").selectOption("cleaning");
  await find("#launch-view").tap();
  await mode("fly");
  await find("#return").tap();
  await find("#projects").tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await find("#advance").tap();
  await shot("landscape");
  await find("#destination").tap();
  await find("#wall article").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await hash("#github/github");
  await find('.repos a[href="#repo/Cyberspace"]').tap();
  await find(".repository h2").filter({ hasText: "Cyberspace" }).waitFor();
  await find("#advance").tap();
  await page.waitForFunction(
    () => location.hash.startsWith("#repo/") && location.hash !== "#repo/Cyberspace",
  );
  await click("#depart");
  await find(".repos").waitFor();
  await hash("#about-me/homelab/2");
  await find("#wall .network").waitFor();
  await shot("phone-wall");
  const box = await find("#wall").boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390 && box.y > 44 && box.y + box.height < 800);
  await find("#depart").tap();
  await mode("tour");
  assert.deepEqual(errors, []);
  console.log("Phone controls and landscape gallery passed.");
  await page.setViewportSize({ width: 1080, height: 720 });
  await page.goto(base + "/city/metro/projects/evilduck/");
  await find(".bench .parts button").first().click();
  await page.goto(base + "/404.html");
  await find('main a[href="/"]').waitFor();
  await page.evaluate(() => window.pageCopyReady);
  await page.unroute("**/city/content/build.html");
  await page.goto(base + "/city/legacy.html");
  await page.waitForFunction(
    () =>
      document.querySelector("#greeting").dataset.label ||
      document.querySelector("#greeting").textContent.trim().length > 0,
  );
  assert.deepEqual(errors, []);
  console.log("Standalone workbench, 404 and Legacy City passed.");
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : context.call(this, type, ...args);
    };
  });
  await page.goto(base + "/#project/cyberspace", { waitUntil: "domcontentloaded" });
  await find("#wall article").waitFor();
  await page.waitForFunction(() => document.querySelector("#loading").textContent.includes("3D unavailable"));
  await hash("#ride/passenger/exhibition");
  await mode("exhibition");
  await hash("#ride/shaft/records");
  await find("#wall h2").filter({ hasText: "Google Gen AI Academy" }).waitFor();
  assert.equal(await lift.count(), 0);
  assert.equal(await find("#wall .journeys").count(), 0);
  await hash("#writing/writing");
  await find('#wall a[href="https://blog.lanofgajanan.pp.ua"]').waitFor();
  await hash("#repo/Cyberspace");
  await find(".repository a[href='https://github.com/lanofgajanan/Cyberspace']").waitFor();
  await hash("#project/cyberspace/lab");
  await find("#wall article").waitFor();
  assert.equal(await find(".instrument").count(), 0);
  await hash("#project/aegis/visit");
  await find("#wall article h2").filter({ hasText: "Aegis" }).waitFor();
  assert.equal(await find(".facility, .lab-entry").count(), 0);
  await click("#depart");
  await click("#depart");
  await click("#freelance");
  await find("a[download]").waitFor();
  console.log("Project and résumé accessible without WebGL.");
} catch (error) {
  console.error(errors, page.url());
  console.error(error.message);
  await shot("failure").catch(() => {});
  throw error;
} finally {
  await browser.close();
}
