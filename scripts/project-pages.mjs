import { mkdir, readFile, writeFile } from "node:fs/promises";
const projects = {
  cyberspace: [
    "A city you can fly through",
    "Three.js · GLSL · Procedural geometry",
    "The first layout made each district easy to find, but a flight across the city felt repetitive. Square blocks gave every neighborhood the same outline. I wanted a visitor to recognize a street by the way the roads, slopes and buildings met.",
    "The street graph follows a basin with two rivers and a ridge. Plots turn toward their frontages. A second level of shops grows along selected slopes, and a train timetable drives articulated cars between five stations. The camera can follow the same tracked container across a change of transport.",
    "Generating every frontage at startup delayed the first view. The renderer uploads the skyline first and schedules the next street batches by distance and direction of travel. A background worker can prepare a cold layout. GPU upload and scene assembly still cost time, especially on phones.",
    "The portfolio runs the city locally in the browser. Open Rides to follow the north tower lift or watch the freight handoff. The separate city editor includes recording and playback.",
  ],
  evilduck: [
    "A clearer device dashboard",
    "ESP32-S3 · C++ · Web interface",
    "I wanted to understand what a small device was doing without watching a serial console. I started with CiferTech’s EvilDuck S3 project and concentrated on feedback in the browser and on the board.",
    "I reworked the dashboard, added configurable RGB status indicators and exposed thermal warnings. Automatic throttling can slow the system as it warms up. The hardware and underlying firmware originated with CiferTech.",
    "An indicator needs to be understandable on its own. The interface also gives a written warning so a change in light color is not the only clue. The model below lets you try different patterns without a connected board.",
    "This is a firmware fork. The workbench illustrates component roles and light behavior. It receives no sensor readings and sends no instructions to hardware.",
  ],
  wellcheck: [
    "Checking in across households",
    "Firebase Firestore · Expo · React Native",
    "An older adult and a caregiver need an easy way to stay in touch between visits. Our three-person team had twelve hours to make the basic check-in flow work.",
    "I handled the backend and architecture. We used Firestore with an Expo and React Native app. A PIN links the two participants, so a daily prompt can connect an individual check-in with the right caregiver.",
    "We kept daily check-ins, an SOS action and photo reminders together. The important distinction was between an explicit request for help and a missed check-in. A missed prompt can notify the linked caregiver.",
    "WellCheck is a hackathon prototype under development. The public repository documents the work so far.",
  ],
  aegis: [
    "A personal server concept",
    "Private infrastructure · Concept and pitch",
    "Running a homelab on an old HP Pavilion taught me how much work goes into maintaining even a handful of services. Aegis asks whether a small, preconfigured machine could make the first setup simpler.",
    "My concept brings private DNS, network filtering, file storage and remote access into a single home server. The pitch explores a custom Linux distribution and a compact PC.",
    "A turnkey design needs a clear maintenance plan. Hardware selection, updates and recovery remain design questions. The concept page describes the intended experience.",
    "Aegis is at the concept and pitch stage. No working appliance is offered.",
  ],
  "ab-kya": [
    "A changing point of view",
    "Narrative design · Story draft",
    "Ab Kya? follows friends in modern India. Decisions made together have consequences that surface long after the group has moved on.",
    "I am developing the story around changing perspectives. A scene can read differently when the person telling it changes.",
    "The design question is how to make those changes legible without announcing each transition. A shift in the color of the world is one idea in the draft.",
    "The project is in the writing stage. Gameplay, levels and visual assets are still ahead.",
  ],
};
for (const [id, [title, tech, why, work, challenge, state]] of Object.entries(projects)) {
  const source = await readFile(new URL("../city/content/" + id + ".html", import.meta.url), "utf8");
  const name = source.match(/<h2>(.+?)<\/h2>/)[1];
  const links = source.match(/<nav>[\s\S]*?<\/nav>/)?.[0] ?? "";
  const folder = new URL("../city/metro/projects/" + id + "/", import.meta.url);
  await mkdir(folder, { recursive: true });
  const url = `https://gajanan.dev/city/metro/projects/${id}/`;
  const image = `${url}preview.jpg`;
  await writeFile(
    new URL("index.html", folder),
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} · Gajanan Lohar</title><meta name="description" content="${why}">
<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:type" content="article">
<meta property="og:title" content="${name} · ${title}"><meta property="og:description" content="${why}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">
<link rel="stylesheet" href="../../metro.css"><link rel="stylesheet" href="../article.css">
</head><body>
<article>
<a class="return" href="/#district/projects">← Return to Megacity</a>
<h1>${name}</h1><p class="subtitle">${tech}</p>
<h2>${title}</h2><p>${why}</p>
${id === "cyberspace" ? '<img src="../../skyline.jpg" alt="Three towers face one another across the garden of Megacity">' : ""}
<h2>My part</h2><p>${work}</p>
<h2>Design decisions</h2><p>${challenge}</p>
${id === "evilduck" ? '<div id="board"></div><script type="module">import {mountBoard} from "../../workbench.js";try{mountBoard(document.querySelector("#board"))}catch{document.querySelector("#board").textContent="Interactive preview needs WebGL."}</script>' : ""}
<h2>Current state</h2><p>${state}</p>${links}
<a class="action" href="/#project/${id}">Open in the city</a>
</article></body></html>`,
  );
}
