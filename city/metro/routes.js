export const stops = [
  { id: "welcome", title: "Home", place: "Gateway", eye: [670, 1040, 2390], look: [-775, 520, 265] },
  {
    id: "about-me",
    title: "About me",
    place: "Origin",
    copy: "How I went from running Minecraft servers to hosting this site. Visit my homelab along the way.",
    pages: ["about", "homelab", "education", "build"],
    eye: [-4810, 740, 700],
    look: [-3970, 275, -670],
  },
  {
    id: "projects",
    title: "Projects",
    place: "Foundry",
    copy: "Explore a procedural city, an ESP32 dashboard and the work behind them.",
    eye: [1120, 506, 4990],
    look: [1800, 140, 3590],
  },
  {
    id: "games-in-progress",
    title: "Ab Kya?",
    place: "Arcade",
    copy: "A story in progress about a group of friends in modern India.",
    pages: ["ab-kya"],
    eye: [-4013, 200, -608],
    look: [-3923, 193, -625],
  },
  {
    id: "writing",
    title: "Lab notes",
    place: "Archive",
    copy: "Field notes on electronics and experiments, with occasional creative writing.",
    pages: ["writing"],
    eye: [-5140, 610, 5790],
    look: [-4450, 140, 4740],
  },
  {
    id: "records",
    title: "Records",
    place: "Vault",
    copy: "Ride the Fracture lift, see my training and explore the history of Megacity.",
    pages: ["credential"],
    eye: [10494, -389, -1160],
    look: [10370, -443, -1254],
  },
  {
    id: "github",
    pages: ["github"],
    title: "GitHub",
    place: "Grid",
    copy: "Pick a tower or open the directory to explore my public repositories.",
    eye: [6700, 733, -4460],
    look: [6450, 585, -4870],
  },
  {
    id: "archive",
    title: "Legacy City",
    place: "Exhibit",
    copy: "Fly the original portfolio and see where Megacity began.",
    eye: [13601, 1180, 4394],
    look: [14603, 979, 4100],
  },
  {
    id: "contact",
    title: "Contact",
    place: "Relay",
    copy: "Open for freelance web development. Tell me what you want to build.",
    pages: ["email"],
    eye: [0, 1154, -409],
    look: [0, 230, 0],
  },
];
export const projects = ["cyberspace", "evilduck", "aegis", "wellcheck", "ab-kya"];
export const rides = [
  ["atrium", "North tower", "Garden to roof"],
  ["shaft", "Fracture lift", "Six landings"],
  ["cargo", "Follow container 6", "Factory to rooftop"],
  ["rebuild", "Rebuild", "One hour in 90 seconds"],
  ["courier", "Roof courier", "Above Second Street"],
  ["delivery", "Workshop delivery", "Five junctions"],
  ["road", "Low Quay", "Through lanes"],
  ["ramp", "Upper expressway", "Ramp connection"],
  ["arcade", "Through the arcade", "Road through a building"],
  ["coach", "Cross-city coach", "25 km by road"],
  ["passenger", "Monorail", "Line 01"],
  ["freight", "Southern Freight", "Train chase"],
  ["ferry", "River ferry", "Ferry Reach"],
  ["patrol", "Drone patrol", "North tower"],
];
export const floors = (id) => (projects.includes(id) ? 5 : id === "homelab" ? 3 : 1);
function floorFor(id, raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= floors(id) ? n - 1 : 0;
}
export function decode(hash) {
  const [kind, value, chapter, subchapter] = hash.replace(/^#/, "").split("/");
  if (kind === "repo" && /^[a-zA-Z0-9_.-]+$/.test(value ?? ""))
    return { index: 6, page: "github", floor: 0, repo: value };
  if (kind === "exhibition") return { index: 2, exhibition: true };
  if (kind === "project" && value === "cyberspace" && chapter === "lab")
    return { index: 2, project: value, floor: 0, research: true };
  if (kind === "project" && projects.includes(value) && value !== "cyberspace" && chapter === "visit")
    return { index: 2, project: value, floor: 0, facility: true };
  if (kind === "project" && projects.includes(value))
    return { index: 2, project: value, floor: floorFor(value, chapter) };
  if (kind === "ride" && rides.some(([id]) => id === value)) {
    if (value === "passenger" && chapter === "exhibition")
      return { index: 2, ride: value, returnTo: "#exhibition", returnLabel: "Continue to exhibition" };
    if (chapter === "records" && ["shaft", "cargo", "delivery", "rebuild"].includes(value))
      return { index: 5, ride: value, returnTo: "#records/credential", returnLabel: "Back to Records" };
    return { index: 0, ride: value };
  }
  const index = stops.findIndex((s) => s.id === (kind === "district" ? value : kind));
  const part = kind === "district" ? chapter : value;
  const page = stops[index]?.pages?.includes(part) ? part : null;
  return {
    index: Math.max(0, index),
    page,
    floor: floorFor(page, kind === "district" ? subchapter : chapter),
  };
}
export const link = (index) => (index ? "#district/" + stops[index].id : "#welcome");

export function navigation({ go, open, mode, move, show, escape, blocked }) {
  const restore = () => show(decode(location.hash));
  addEventListener("hashchange", restore);
  const keys = new Set();
  addEventListener("blur", () => keys.clear());
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || blocked()) return;
    const k = e.key.toLowerCase();
    if (k === "escape") return escape();
    if (e.target.matches("input,textarea,select,[contenteditable]")) return;
    if (mode() === "fly") {
      keys.add(k);
      if (k.startsWith("arrow")) e.preventDefault();
      return;
    }
    if (mode() !== "tour" || e.repeat) return;
    if (["arrowdown", "pagedown", "s"].includes(k)) go(1);
    else if (["arrowup", "pageup", "w"].includes(k)) go(-1);
    else if (k === "enter" && !e.target.closest("button,a")) open();
    else return;
    e.preventDefault();
  });
  const canvas = document.querySelector("#city");
  let last = -1000,
    drag;
  addEventListener(
    "wheel",
    (e) => {
      if (
        blocked() ||
        mode() !== "tour" ||
        e.target.closest("#rail.expanded,#tools") ||
        Math.abs(e.deltaY) < 4 ||
        performance.now() - last < 650
      )
        return;
      last = performance.now();
      go(Math.sign(e.deltaY));
    },
    { passive: true },
  );
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!drag || !["fly", "inspect"].includes(mode())) return;
    move(e.clientX - drag.x, e.clientY - drag.y);
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointerup = (e) => {
    if (drag && mode() === "tour" && Math.abs(e.clientY - drag.y) > 36) go(Math.sign(drag.y - e.clientY));
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  for (const button of document.querySelectorAll("[data-key]")) {
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      keys.add(button.dataset.key);
    };
    button.onlostpointercapture = () => keys.delete(button.dataset.key);
  }
  return { keys, restore };
}
