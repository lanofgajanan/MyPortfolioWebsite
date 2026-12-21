import { frameHistory } from "./performance.js";
import { facilities, facilityControls, rooftop } from "./facilities.js";
import { labKey, researchControls } from "./research.js";
import { createInspector } from "./inspector.js";
import { conversation } from "./conversation.js";
import { companion } from "./companion.js";
import { measuredTitle } from "./titles.js";
import { repositoryGrid, repositoryWall, repoKey } from "./grid.js";
const gridData = fetch("/city/metro/grid.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
let visitors,
  scout,
  grid,
  inspector,
  exhibits,
  instrument,
  disposeBoard,
  failed = false,
  selected = 0;
import * as T from "three";
import { exhibitions, address, titleFor } from "./exhibits.js";
import { megacityCity, prepareLayout, buildMegacityScene, graphicsMenu } from "./engine/index.js";
import { showcase } from "./showcase.js";
import { flight } from "./flight.js";
import { routeMap } from "./map.js";
import { stops, rides, projects, floors, link, decode, navigation } from "./routes.js";

const $ = (id) => document.getElementById(id);
const canvas = $("city"),
  reader = $("reader"),
  menu = $("menu"),
  intro = $("intro"),
  caption = $("caption");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
const camera = new T.PerspectiveCamera(56, innerWidth / innerHeight, 0.15, 160000);
const scene = new T.Scene(),
  flightPath = flight(camera, reduced);
const reel = showcase(camera, flightPath);
let renderer,
  city,
  world,
  graphics,
  drawMap,
  follow,
  mode = "tour",
  index = 0,
  paused = reduced.matches;
const historyStats = frameHistory();
const measureHome = measuredTitle(document.querySelector("h1"));
const measureStop = measuredTitle(caption.querySelector("h2"));
const measured = new Set();
let route,
  initialized = false,
  noticeTimer,
  idle,
  loadId = 0;
const blocked = () => !!document.querySelector("dialog[open],:popover-open");
function notice(message) {
  $("notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 3100);
}
// Paused tours need a fresh frame after a camera or graphics change,
// but an idle camera should not keep redrawing the whole city.
let dirty = true;
function invalidate() {
  dirty = true;
}
for (const type of ["click", "input", "resize", "visibilitychange", "pageshow"])
  addEventListener(type, invalidate, true);
canvas.addEventListener("pointermove", invalidate);
function wake() {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  if ((mode === "fly" || mode === "ride") && !paused)
    idle = setTimeout(() => document.body.classList.add("idle"), 5500);
}
for (const type of ["pointermove", "pointerdown", "keydown", "focusin"]) addEventListener(type, wake);
function setMode(next) {
  if (reel.active) {
    reel.stop(world);
    // The authored district flights launch from the exact Gateway pose.
    if (next === "tour") flightPath.to(0, 0);
  }
  invalidate();
  document.body.classList.remove("in-flight");
  if (isExhibit()) {
    instrument = null;
    exhibits?.leave();
    if (!["wall", "exhibition"].includes(next)) exhibits?.reset();
    ++loadId;
    disposeBoard?.();
    disposeBoard = null;
    $("wall").hidden = true;
    $("wall").replaceChildren();
  }
  if (mode === "inspect") inspector.close();
  if (mode === "ride") {
    world?.endTrace();
    follow = null;
  }
  mode = next;
  $("return").textContent = mode === "ride" && route.returnTo ? route.returnLabel : "Return to tour";
  document.body.dataset.mode = mode;
  $("exhibit-nav").hidden = !isExhibit();
  $("exhibit-nav").setAttribute("aria-label", isExhibit() ? "Explore exhibits" : "Tour flight");
  $("travel").hidden = mode === "tour" || mode === "inspect" || isExhibit();
  $("skip").hidden = true;
  $("pause").hidden = mode === "inspect";
  $("hint").textContent =
    mode === "fly"
      ? "Drag to look · WASD to fly · Q/E for height · Shift to boost"
      : mode === "satellite"
        ? "Choose a destination"
        : "";
  $("pad").hidden = mode !== "fly" || !matchMedia("(pointer:coarse)").matches;
  intro.hidden = mode !== "tour" || index !== 0;
  caption.hidden = mode !== "tour" || index === 0;
  $("fly").textContent = mode === "fly" ? "Tour" : "Fly";
  updateTravelControls();
  wake();
}
function updateTravelControls() {
  $("rides").disabled = !world;
  $("fly").disabled = !world;
  $("satellite").disabled = !world;
}
function push(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  show(decode(hash));
}
function goTo(i) {
  push(link(i));
}
function floorId(id, floor) {
  return floor ? id + "/" + (floor + 1) : id;
}
function selectedRepo() {
  return route.repo && grid?.repos.find((r) => r.name === route.repo);
}
function exhibitKey() {
  if (route.facility) return route.project + "/visit";
  const repo = selectedRepo();
  return repo ? repoKey(repo) : route.research ? labKey : floorId(route.project || route.page, route.floor);
}
function isExhibit() {
  return mode === "wall" || mode === "exhibition";
}
function exit() {
  if (mode === "ride" && route.returnTo) return push(route.returnTo);
  if (isExhibit()) return depart();
  if (mode === "inspect" && route.research) return show(route);
  if ($("rail").classList.contains("expanded")) return collapse();
  if (mode !== "tour") goTo(index);
  else if (index) goTo(0);
}
function collapse() {
  $("rail").classList.remove("expanded");
  $("railToggle").setAttribute("aria-expanded", "false");
}
function showTourControls() {
  const filming = flightPath.filming;
  document.body.classList.toggle("in-flight", filming);
  $("exhibit-nav").hidden = !filming;
  $("skip").hidden = !filming;
  if (!filming && !measured.has(index)) {
    measured.add(index);
    if (index) measureStop();
    else measureHome();
  }
}
function show(next) {
  $("scout").close();
  const prior = index;
  route = next;
  if (reader.open) reader.close();
  if (menu.open) menu.close();

  if (next.returnTo && failed) return show(decode(next.returnTo));
  if (!next.ride || next.returnTo) index = next.index;
  const stop = stops[index];
  collapse();
  const exhibit = next.project || next.page;
  const continuing = isExhibit();
  setMode(exhibit ? "wall" : next.exhibition ? "exhibition" : "tour");
  Array.from($("stops").children).forEach((b, i) => b.setAttribute("aria-current", String(index === i)));
  caption.querySelector("h2").textContent = stop.title;
  $("stop-name").textContent = String(index).padStart(2, "0") + " / " + stop.place;
  caption.querySelector("p").textContent = stop.copy ?? "";
  $("open").textContent =
    stop.id === "github" ? "Directory" : index === 2 ? "Projects" : index === 7 ? "Enter exhibit" : "Open";
  $("next").textContent = index === stops.length - 1 ? "Home ↑" : "Next stop ↓";
  if (isExhibit()) {
    if (next.project) selected = projects.indexOf(next.project);
    if (next.exhibition) rotate(0, true);
    else {
      updateExhibitNav();
      if (next.research && !failed) {
        instrument = researchControls($("wall"), (...args) => exhibits?.reconstruct(...args), {
          shader: openLab,
          inspect: inspectCity,
          zoom: () => {
            exhibits.zoom();
            $("skip").hidden = !flightPath.moving;
          },
        });
      } else if (next.facility && !failed) {
        instrument = facilityControls($("wall"), exhibit, (step) => {
          exhibits?.displayStop(exhibit, step);
          invalidate();
        });
      } else read(exhibit, route.floor);
    }
    if (exhibits) {
      exhibits.enter(exhibitKey(), initialized ? (continuing ? 1.45 : 1.75) : 0);
      instrument?.draw();
      $("skip").hidden = !flightPath.moving;
    } else if (failed) flatView();
  } else if (next.ride) {
    if (world) {
      setMode("ride");
      follow = world.follow({ follow: next.ride });
      $("pause").hidden = world.guidedPlayback;
      if (!world.guidedPlayback)
        notice(rides.find(([id]) => id === next.ride)[1]);
      flightPath.follow(follow());
    }
  } else {
    if (initialized && world) flightPath.visit(index, Math.abs(index - prior) === 1);
    else flightPath.to(index, 0);
    showTourControls();
  }
  initialized = true;
}
function go(d) {
  goTo((index + d + stops.length) % stops.length);
}
function choices(title, items) {
  $("choices").replaceChildren();
  const heading = document.createElement("h2");
  heading.id = "menu-title";
  heading.textContent = title;
  $("choices").append(heading);
  for (const [name, label, action] of items) {
    const button = document.createElement("button"),
      note = document.createElement("small");
    note.textContent = label;
    button.append(name, note);
    if (action) button.onclick = () => {
      menu.close();
      action();
    };
    $("choices").append(button);
  }
  menu.showModal();
}
async function fragment(id, floor = 0) {
  try {
    const study = floor > 0 && projects.includes(id);
    const url = study ? "/city/metro/projects/" + id + "/" : "/city/content/" + id + ".html";
    const res = await fetch(url, { signal: AbortSignal.timeout(6500) });
    if (!res.ok) throw Error();
    const t = document.createElement("template");
    t.innerHTML = await res.text();
    if (!t.content.querySelector("article h2")) throw Error();
    if (study) {
      const heading = t.content.querySelectorAll("article h2")[floor - 1];
      const article = document.createElement("article");
      const paragraph = heading.nextElementSibling;
      if (paragraph?.tagName !== "P") throw Error();
      article.append(heading, paragraph);
      return article;
    }
    const article = t.content.querySelectorAll("article")[floor];
    if (!article) throw Error();
    return article;
  } catch {
    const p = document.createElement("p");
    p.textContent = "This entry is unavailable. You can keep exploring the city.";
    return p;
  }
}
async function read(id, floor) {
  const token = ++loadId;
  const body = $("wall");
  body.textContent = "Opening…";
  const content = id === "github" ? document.createDocumentFragment() : await fragment(id, floor);
  if (token !== loadId || mode !== "wall") return;
  body.replaceChildren(content);
  exhibits?.print(floorId(id, floor), body.querySelector("article"));
  const extra = document.createElement("section");
  body.append(extra);
  if (id === "homelab" && floor === 1 && body.querySelector("article")) {
    extra.innerHTML =
      '<div class="network"><span>Devices</span><i></i><span>WireGuard</span><i></i><span>DNS filter</span></div>';
  }
  if (id === "about") {
    const a = document.createElement("a");
    a.href = address("homelab");
    a.textContent = "Visit my homelab";
    body.querySelector("article")?.append(a);
  }
  if (projects.includes(id) && !floor && !failed) {
    const link = document.createElement("a");
    link.href = address(id === "cyberspace" ? labKey : id + "/visit");
    link.className = "lab-entry";
    link.textContent = id === "cyberspace"
      ? "Enter research facility ↓"
      : "Enter " + facilities[id].name.toLowerCase() + (rooftop(id) ? " ↑" : " ↓");
    const title = body.querySelector(".subtitle");
    if (title) title.after(link);
    else body.prepend(link);
  }
  if (id === "aegis")
    extra.insertAdjacentHTML("beforebegin", '<a href="#about-me/homelab">Where Aegis started</a>');
  if (!floor) await enrich(extra, [id]);
  else if (route.project && floor === floors(id) - 1) {
    const original = await fragment(id);
    if (token !== loadId) return;
    const links = original.querySelector("nav");
    if (links) extra.append(links);
    const a = document.createElement("a");
    a.href = "/city/metro/projects/" + id + "/";
    a.textContent = "Full case study";
    extra.append(a);
  }
  if (token !== loadId) return;
  body.scrollTop = 0;
  invalidate();
}
async function enrich(extra, ids) {
  const id = ids[0];
  if (projects.includes(id)) {
    extra.innerHTML = '<nav><a href="/city/metro/projects/' + id + '/">Read on one page</a></nav>';
    if (id === "evilduck") {
      try {
        const { mountBoard } = await import("./workbench.js");
        if (extra.isConnected && mode === "wall") {
          disposeBoard = mountBoard(extra);
        }
      } catch {
        extra.insertAdjacentHTML(
          "beforeend",
          "<p>The 3D workbench needs WebGL. The project notes are still available.</p>",
        );
      }
    }
  }
  if (ids.includes("about"))
    extra.innerHTML = `<h3>Skills in use</h3><nav><a href="/city/metro/projects/cyberspace/">Three.js &amp; shaders</a><a href="/city/metro/projects/wellcheck/">Firebase &amp; React Native</a><a href="/city/metro/projects/evilduck/">Embedded interfaces</a></nav>`;

  if (id === "build" && !failed)
    extra.innerHTML = '<a class="lab-entry" href="#ride/passenger/exhibition">Ride the monorail before the exhibition →</a>';
  if (ids.includes("email"))
    extra.innerHTML =
      '<nav><a href="/city/metro/resume.html">Read résumé</a><a href="/city/metro/gajanan-lohar.pdf" download>Download PDF</a></nav>';
  if (ids.includes("credential"))
    extra.innerHTML = `${failed ? "" : '<a class="lab-entry" href="#ride/shaft/records">Ride the Fracture lift ↓</a>'}
 <h3>How Megacity grew</h3>
 <a href="#github/github">Public repository updates</a>
 <ol>${[
   ["2026-12-17", "93539ca", "The garden disk and the first five stations"],
   ["2026-12-17", "f9c0a7c", "The southern freight route"],
   ["2026-12-17", "922934a", "Low Quay’s road through a building"],
   ["2026-12-17", "ce99869", "Neighborhoods along the riverbanks"],
   ["2026-12-17", "cb14b6d", "Second Street shops and cargo handoffs"],
   ["2026-12-17", "c02c552", "Streaming, night shifts and the workshop shuttle"],
   ["2026-12-18", "9d19f3d", "Building out the city"],
 ]
   .map(
     ([date, sha, label]) =>
       '<li><time>' + date +
       '</time> · <a href="https://github.com/lanofgajanan/Cyberspace/commit/' + sha + '">' + label + "</a></li>",
   )
   .join("")}</ol>
 ${failed ? "" : `<details class="journeys"><summary>From the workshop to the receiving yard</summary>
 <p>Watch the carrier stop at two signals on its workshop run. Follow container 6 to the ninth floor, then see an hour of construction at the same site. The crane runs on its own clock.</p>
 <nav><a href="#ride/delivery/records">Workshop run</a><a href="#ride/cargo/records">Follow container 6</a><a href="#ride/rebuild/records">Hourly rebuild</a></nav></details>`}
 <details><summary>Why the street bends</summary><p>Roads choose a grade before the houses claim a frontage. That puts the uphill door of a shop on a different street from its downstairs neighbor. Second Street connects those upper doors with footbridges.</p></details>
 <details><summary>Below the garden</summary><p>One resident refused to sell. Their block still rises through the eastern opening. Farther down, the valley has its own sky. Someone painted a moon and constellations on the underside of the garden.</p></details>
 <details><summary>Beyond the last landing</summary><p>The maintenance crew kept the upper ledges lit. Their lift still stops at an older street 902 metres below the rivers. Its cables continue into the dark. At the perimeter, something occasionally moves behind the red lines.</p></details>
 <a href="/city/legacy.html">Visit Legacy City</a>`;
  if (id === "github") {
    const name = route.repo;
    repositoryWall(extra, await gridData, name);
  }
}
function openStop() {
  if (!index) return go(1);
  if (index === 2) return push("#exhibition");
  if (index === 7) return location.assign("/city/legacy.html");
  push("#" + stops[index].id + "/" + stops[index].pages[0]);
}
function flatView() {
  if (route.repo) updateExhibitNav();
  if (route.research || route.facility) {
    route = decode(address(route.project));
    instrument = null;
    updateExhibitNav();
    read(route.project, 0);
  }
  $("wall").querySelectorAll(".lab-entry, .journeys").forEach((node) => node.remove());
  if (mode === "exhibition") {
    $("wall").innerHTML =
      "<h2>Projects</h2><nav>" +
      projects.map((id) => '<a href="' + address(id) + '">' + titleFor(id) + "</a>").join("") +
      "</nav>";
  }
  $("wall").hidden = false;
}
function updateExhibitNav() {
  if (selectedRepo() || (failed && route.repo)) {
    $("depart").textContent = "Directory";
    $("destination").textContent = grid ? "Next tower" : "All repos";
    $("advance").hidden = $("prior").hidden = !grid;
    return;
  }
  if (route.research || route.facility) {
    $("depart").textContent = "Project";
    $("destination").textContent = route.facility ? "Next stop" : "Rebuild city";
    $("advance").hidden = $("prior").hidden = false;
    return;
  }
  const atHub = mode === "exhibition";
  const id = route.project || route.page;
  const pages = stops[index].pages;
  const more = route.floor + 1 < floors(id);
  $("depart").textContent = route.project ? "Exhibition" : "Tour";
  $("destination").textContent = atHub
    ? "Visit " + titleFor(projects[selected])
    : more
      ? route.floor + 1 + " / " + floors(id) + " · Next floor ↑"
      : route.project
        ? "All projects"
        : pages.indexOf(id) < pages.length - 1
          ? "Next · " + titleFor(pages[pages.indexOf(id) + 1])
          : "Next stop";
  $("prior").hidden = $("advance").hidden = !atHub && !route.project && pages.length === 1;
}
function rotate(dir, instant = false) {
  selected = (selected + dir + projects.length) % projects.length;
  exhibits?.turn(selected, instant);
  updateExhibitNav();
  invalidate();
}
function advance(dir) {
  const repo = selectedRepo();
  if (repo) {
    const items = grid.repos;
    return push(address(repoKey(items[(items.indexOf(repo) + dir + items.length) % items.length])));
  }
  if (failed && route.repo) return depart();
  if (route.facility && instrument) return instrument.step(dir);
  if (instrument) {
    $("destination").textContent = instrument.step(dir) === 5 ? "Rebuild city" : "Next layer";
    invalidate();
    return;
  }
  if (mode === "exhibition") return rotate(dir);
  const id = route.project || route.page;
  const next = route.floor + dir;
  if (next >= 0 && next < floors(id)) return push(address(floorId(id, next)));
  if (route.project) return push("#exhibition");
  const pages = stops[index].pages;
  const item = pages[pages.indexOf(route.page) + dir];
  if (!item) return go(dir);
  push("#" + stops[index].id + "/" + item);
}
function depart() {
  if (route.repo) return push(address("github"));
  if (route.research || route.facility) return push(address(route.project));
  if (route.project) return push("#exhibition");
  goTo(index);
}
function visit() {
  if (mode === "exhibition") return push(address(projects[selected]));

  advance(1);
}
$("prior").onclick = () => advance(-1);
$("advance").onclick = () => advance(1);
$("depart").onclick = depart;
$("destination").onclick = visit;
$("skip").onclick = () => {
  flightPath.skip();
  invalidate();
};
addEventListener("keydown", (e) => {
  if (
    !isExhibit() ||
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    blocked() ||
    e.target.closest("input,select,textarea")
  )
    return;
  const k = e.key.toLowerCase();
  if (["arrowright", "d", "arrowleft", "a"].includes(k)) advance(["arrowright", "d"].includes(k) ? 1 : -1);
  else if (k === "enter" && !e.target.closest("a,button")) visit();
  else return;
  e.preventDefault();
});
let swipe,
  turned = -Infinity;
canvas.addEventListener("pointerdown", (e) => {
  swipe = e.clientX;
});
canvas.addEventListener("pointerup", (e) => {
  if (isExhibit() && Math.abs(e.clientX - swipe) > 40) {
    advance(Math.sign(swipe - e.clientX));
    turned = performance.now();
  }
});
canvas.addEventListener(
  "wheel",
  (e) => {
    if (isExhibit() && Math.abs(e.deltaY) > 6 && performance.now() - turned > 550) {
      advance(Math.sign(e.deltaY));
      turned = performance.now();
    }
  },
  { passive: true },
);
canvas.addEventListener("click", (e) => {
  if (
    ["tour", "fly", "exhibition"].includes(mode) &&
    Math.abs(e.clientX - swipe) < 9 &&
    performance.now() - turned > 250 &&
    !flightPath.moving
  )
    exhibits?.pick(e);
});
for (const dialog of [menu, reader]) {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
}
$("railToggle").onclick = () => {
  const expanded = $("rail").classList.toggle("expanded");
  $("railToggle").setAttribute("aria-expanded", String(expanded));
};
for (const [i, s] of stops.entries()) {
  const b = document.createElement("button"),
    text = document.createElement("span");
  text.textContent = s.title;
  b.title = s.title;
  b.setAttribute("aria-label", s.title);
  b.append(text);
  b.onclick = () => goTo(i);
  $("stops").append(b);
}
$("home").onclick = (e) => {
  e.preventDefault();
  goTo(0);
};
// React Bits Magnet, scoped to the arrow so the click target stays still.
const enter = $("enter");
const enterArrow = enter.querySelector("span");
function resetArrow() {
  enterArrow.style.translate = "";
}
enter.addEventListener("pointermove", (event) => {
  if (paused || reduced.matches || event.pointerType !== "mouse") return;
  const x = (event.offsetX / enter.clientWidth - 0.5) * 8;
  const y = (event.offsetY / enter.clientHeight - 0.5) * 6;
  enterArrow.style.translate = `${x}px ${y}px`;
});
enter.addEventListener("pointerleave", resetArrow);
reduced.addEventListener("change", resetArrow);
enter.onclick = () => goTo(1);
$("projects").onclick = () => {
  push("#exhibition");
};
$("open").onclick = openStop;
$("next").onclick = () => go(1);
$("freelance").onclick = () => {
  push("#contact/email");
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText("lanofgajanan@gmail.com");
    notice("Email address copied");
  } catch {
    const r = document.createRange();
    r.selectNodeContents(document.querySelector(".address a"));
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    notice("Email selected. Use Copy.");
  }
};
$("rides").onclick = () =>
  choices(
    "Ride the city",
    rides.map(([id, title, note]) => [title, note, () => push("#ride/" + id)]),
  );
$("fly").onclick = () => {
  if (mode === "fly") return exit();
  setMode("fly");
  flightPath.begin();
  canvas.focus();
};
$("satellite").onclick = () => {
  setMode("satellite");
  flightPath.to(index, 1.7, true);
};
$("return").onclick = exit;
function pause(value) {
  invalidate();
  paused = value;
  if (paused) resetArrow();
  $("pause").textContent = paused ? "▷" : "Ⅱ";
  const label = paused ? "Resume motion" : "Pause motion";
  $("pause").title = label;
  $("pause").setAttribute("aria-label", label);
  wake();
}
$("pause").onclick = () => pause(!paused);
pause(paused);
async function openLab() {
  const token = ++loadId;
  const body = $("article");

  body.innerHTML = "<h2>Shader lab</h2><p>Change the skyline here without changing the city.</p>";
  reader.showModal();
  try {
    const { shaderLab } = await import("./lab.js");
    if (token === loadId && reader.open) reader.addEventListener("close", shaderLab(body), { once: true });
  } catch {
    body.insertAdjacentHTML("beforeend", "<p>The shader preview needs WebGL.</p>");
  }
}
function inspectCity() {
  if (!world) return notice("The inspector needs the 3D city.");
  if (mode === "inspect") return;
  inspector ??= createInspector({
    scene,
    world,
    camera,
    city,
    reduced,
    exit,
    isPaused: () => paused,
    pause,
    grid: () => grid?.root,
    stats: $("stats"),
    historyStats,
    diagnostics: () => ({
      ...historyStats.report(),
      viewport: [innerWidth, innerHeight],
      pixelRatio: renderer.getPixelRatio(),
      ...renderer.info.memory,
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      pendingTiles: world.stream.pending,
      seed: city.seed,
      route: location.hash || "#district/welcome",
      paused,
      elapsed,
    }),
  });
  setMode("inspect");
  flightPath.begin();
  inspector.open();
}
$("console").onclick = () =>
  choices("City controls", [
    ["City inspector", "Layers & routes", inspectCity],
    ["Shader lab", "Live preview", openLab],
    [
      "Open districts",
      "Tour stops",
      () => {
        if (mode !== "tour") goTo(index);
        $("railToggle").click();
      },
    ],
    [
      "Companion",
      "Show or hide",
      () => {
        if (scout) notice(scout.toggle() ? "Scout online" : "Scout resting");
      },
    ],
    ["Visitors", "Live lights & stars", async () => {
      try {
        const module = await import("./visitors.js");
        visitors ??= module.visitors({ scene, camera, reduced, invalidate, choices, notice });
        visitors.open();
      } catch {
        notice("Visitor controls unavailable");
      }
    }],
    ["Legacy City", "Original tour", () => location.assign("/city/legacy.html")],
    ["Developer HUD", "Performance", () => ($("stats").hidden = !$("stats").hidden)],
  ]);
const input = navigation({
  go,
  open: openStop,
  mode: () => mode,
  move: (x, y) => (mode === "inspect" ? inspector.rotate(x, y) : flightPath.rotate(x, y)),
  show,
  escape: exit,
  blocked,
});
const talk = conversation({
  context: () => ({
    ...route, index, mode,
    title: route.project || route.page ? titleFor(route.project || route.page) : null,
    ride: mode === "ride" ? route.ride : null,
  }),
  address, titleFor, push,
  canFly: () => !!world,
  fly: () => { if (mode !== "fly") $("fly").click(); },
});
$("ask-scout").onclick = talk;
input.restore();

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer?.setSize(innerWidth, innerHeight, false);
  graphics?.resize();
  if (isExhibit()) exhibits?.resize();
  if (mode === "tour" || mode === "satellite") flightPath.to(index, 0, mode === "satellite");
  if (mode === "tour") showTourControls();
}
addEventListener("resize", resize);
const controls = {
  isFlying: () => mode === "fly",
  getCamera: () => camera,
  getRadius: () =>
    mode === "satellite" ? camera.position.y : mode === "inspect" ? camera.position.length() : 0,
  lockFollowPose: (pose) => {
    // During a crossing, streaming and fog must follow the travelling camera.
    if (!reel.active) flightPath.follow(pose);
  },
  isFollowing: (fn) => follow === fn || reel.track === fn,
  applyPreset: () => route.returnTo ? push(route.returnTo) : goTo(index),
};
let previous = 0,
  sampled = 0,
  frames = 0,
  fps = 0,
  elapsed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const idleView =
    paused &&
    !dirty &&
    !scout?.settling &&
    !flightPath.moving &&
    world.stream.pending === 0 &&
    (mode === "tour" ||
      mode === "satellite" ||
      mode === "wall" ||
      (mode === "exhibition" && reduced.matches)) &&
    $("stats").hidden;
  if (idleView || document.hidden || document.querySelector("dialog:modal")) {
    previous = 0;
    sampled = now;
    frames = 0;
    return;
  }
  dirty = false;
  const interval = previous ? now - previous : 0;
  const dt = previous ? Math.min(0.35, (now - previous) / 1000) : 0;
  previous = now;
  if (mode === "fly") flightPath.fly(input.keys, dt);
  if (!paused) graphics.updateLight();
  elapsed += paused ? 0 : dt;
  const home = mode === "tour" && index === 0 && !flightPath.moving && !reduced.matches;
  if (reel.active && !home) {
    reel.stop(world);
    flightPath.to(0, 0);
  }
  if (home && (!paused || reel.active)) reel.advance(world, paused ? 0 : dt);
  world.update(paused ? 0 : dt, dt);
  if (reel.active) reel.compose();
  else if (mode === "ride" && follow) flightPath.follow(follow());
  else if (mode !== "inspect") flightPath.step(dt);
  if (mode === "tour" && !flightPath.moving && !$("skip").hidden) showTourControls();
  grid?.tick(elapsed, camera, mode === "tour" && index === 6 && !flightPath.moving, reduced.matches);
  if (mode === "inspect") inspector.step(dt);
  scout?.step(elapsed, dt, index, mode, route.ride, flightPath.moving, reduced.matches);
  exhibits.frame(dt, mode);
  visitors?.frame(dt);
  renderer.render(scene, camera);
  historyStats.record(performance.now(), interval);
  if (isExhibit()) {
    $("skip").hidden = !flightPath.moving;
    if (mode === "wall" && !flightPath.moving) exhibits.project();
  }
  if (canvas.style.visibility) canvas.style.visibility = "";
  drawMap(index, mode === "satellite", flightPath.moving);
  if (!frames) sampled = now;
  if (++frames > 1 && now - sampled > 510) {
    fps = Math.round((1000 * (frames - 1)) / (now - sampled));
    graphics.sample(fps);
    frames = 0;
    if (!$("stats").hidden)
      $("stats").textContent = [
        (mode === "inspect" ? $("inspect-stop").selectedOptions[0].text : stops[index].place) +
          " / " +
          (mode === "ride" ? route.ride : mode),
        navigator.onLine ? "Online" : "Offline",
        "Seed " + city.seed,
        "XYZ " + camera.position.toArray().map(Math.round).join(" "),
        fps + " fps · " + Math.round(1000 / Math.max(1, fps)) + " ms",
        renderer.info.render.calls +
          " draws · " +
          Math.round(renderer.info.render.triangles / 1000) +
          "k tris",
        world.stream.pending + " street tiles left",
        elapsed.toFixed(1) + " s",
      ].join("\n");
  }
}
async function start() {
  canvas.style.visibility = "hidden";
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  resize();
  graphics = graphicsMenu($("graphics"), renderer, {
    onChange: (level, lidar) => {
      invalidate();
      world?.quality(level, lidar);
      world?.setEconomy(level === 0);
    },
  });
  const layout = await prepareLayout(megacityCity.seedNumber);
  city = megacityCity.generate(true, layout);
  $("loading").textContent = "Opening the garden district…";
  await new Promise(requestAnimationFrame);
  world = buildMegacityScene(scene, city, controls);
  drawMap = routeMap($("map"), camera, city.network, goTo);
  scout = companion(scene, camera, canvas, talk);
  exhibits = exhibitions(
    scene,
    camera,
    flightPath,
    reduced,
    (id) => {
      if (mode === "exhibition" && projects.includes(id) && projects[selected] !== id) {
        selected = projects.indexOf(id);
        rotate(0);
      } else push(address(id));
    },
    fragment,
    () => ({ network: city.network, growth: city.corridor.growth, line: city.corridor.line }),
  );
  gridData.then((data) => {
    if (data) {
      grid = repositoryGrid(scene, data, exhibits);
      if (mode === "wall" && selectedRepo()) {
        updateExhibitNav();
        exhibits.enter(exhibitKey(), 0);
      }
      invalidate();
    }
  });
  graphics.activate(true);
  if (isExhibit()) {
    updateTravelControls();
    exhibits.enter(exhibitKey(), 0);
    exhibits.turn(selected, true);
    if (instrument) instrument.draw();
    else
      exhibits.print(floorId(route.project || route.page, route.floor), $("wall").querySelector("article"));
  } else if (route.ride) show(route);
  else setMode("tour");
  $("loading").hidden = true;
  requestAnimationFrame(frame);
}
start().catch((error) => {
  console.error(error);
  failed = true;
  document.body.classList.add("flat");
  if (route.returnTo) show(route);
  else if (isExhibit()) flatView();
  $("loading").textContent = "3D unavailable · Projects and contact still work";
  canvas.hidden = true;
  $("navigator").hidden = true;
  $("graphics").hidden = true;
  for (const id of ["rides", "fly", "pause", "console"]) $(id).hidden = true;
});
