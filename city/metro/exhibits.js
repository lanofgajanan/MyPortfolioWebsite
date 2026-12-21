import { facilities, facility } from "./facilities.js";
import { surveyDeck, labKey } from "./research.js";
import * as T from "../three.js";
import { projects, stops, floors } from "./routes.js";

const mint = "#86efd7",
  ice = "#93d9ff",
  amber = "#ffb36a";
const hall = [1750, 452, 3620, -0.45];
// Locations use metres and face the approach along local +Z.
export const facades = {
  about: ["Origins", mint, -4166, 426, -357, -0.24],
  homelab: ["Homelab", amber, -3911, 470, -256, -0.54],
  education: ["Education", ice, -3684, 524, -129, -0.75],
  build: ["Workshop", mint, -3521, 490, 85, -1.0],
  cyberspace: ["Cyberspace", mint, 3650, 551, -2950, 2.2],
  evilduck: ["Evil Duck", amber, 5070, 419, 6900, -2.62],
  aegis: ["Aegis", "#b7b0ff", 5790, 548, -5420, 1.86],
  wellcheck: ["WellCheck", "#ff9c95", -1510, 490, 4070, 0.62],
  "ab-kya": ["Ab Kya?", "#e4b0ff", -4280, 389, -1010, 1.12],
  writing: ["Lab Notes", ice, -4650, 447, 4860, -0.65],
  credential: ["Records", amber, 10170, 269, -1970, 1.36],
  github: ["GitHub", mint, 6220, 587, -4780, 1.17],
  email: ["Contact", ice, -1670, 590, -2180, 2.6],
};
export const titleFor = (id) => facades[id][0];
export function address(key) {
  const [id, floor] = key.split("/");
  if (id === "github" && floor) return "#repo/" + floor;
  if (floor) return address(id) + "/" + floor;
  if (projects.includes(id)) return "#project/" + id;
  return "#" + stops.find((s) => s.pages?.includes(id)).id + "/" + id;
}

const descriptions = [
  "Procedural world",
  "Electronics",
  "Private infrastructure",
  "Family care",
  "Story in progress",
];
function surface(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
// A different drawing is etched into each shell segment.
function illustration(ctx, id, ink) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const line = (x, y) => ctx.lineTo(x, y);
  const move = (x, y) => ctx.moveTo(x, y);
  if (id === "cyberspace") {
    for (let i = -6; i <= 6; i++) {
      const x = i * 26,
        y = 68 + 12 * Math.abs(i),
        h = 68 + 125 * Math.pow(Math.cos(2.1 * i), 2) + (i === 0 ? 85 : 0);
      ctx.rect(x - 10, y - h, 20, h);
      for (let j = 10; j < h; j += 13) {
        move(x - 9, y - j);
        line(x + 9, y - j);
      }
      move(x - 10, y - h);
      line(x, y - h - 10);
      line(x + 10, y - h);
    }
  } else if (id === "evilduck") {
    for (let i = -4; i <= 4; i++)
      for (const s of [-1, 1]) {
        move(s * 84, i * 17);
        line(s * 110, i * 17);
        line(s * (163 - Math.abs(i) * 5), i * 31);
        ctx.rect(s * (163 - Math.abs(i) * 5) - 4, i * 31 - 4, 8, 8);
      }
    ctx.rect(-84, -84, 168, 168);
    ctx.rect(-69, -69, 138, 138);
    move(-45, 0);
    line(-5, 0);
    line(-5, -38);
    line(22, -38);
    line(22, -21);
    line(43, -12);
    line(21, -4);
    line(21, 26);
    line(-28, 26);
    line(-45, 0);
  } else if (id === "aegis") {
    for (let j = 0; j < 5; j++) {
      const r = 154 - j * 26;
      move(0, -r);
      line(r * 0.85, -r * 0.63);
      ctx.bezierCurveTo(r * 0.85, 0, r * 0.7, r * 0.6, 0, r);
      ctx.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.85, 0, -r * 0.85, -r * 0.63);
      line(0, -r);
    }
  } else if (id === "wellcheck") {
    for (let j = 0; j < 5; j++) {
      const r = 1 - j * 0.08;
      move(0, 142 * r);
      ctx.bezierCurveTo(-290 * r, -80 * r, -62 * r, -201 * r, 0, -65 * r);
      ctx.bezierCurveTo(62 * r, -201 * r, 290 * r, -80 * r, 0, 142 * r);
    }
    move(-190, 0);
    line(-34, 0);
    line(-17, -39);
    line(0, 38);
    line(16, 0);
    line(190, 0);
  } else {
    for (let j = 0; j < 7; j++) {
      ctx.rect(-145 + j * 15, -135 + j * 15, 290 - 30 * j, 283 - j * 30);
    }
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 60;
      move(x - 20, 76);
      line(x - 20, 25);
      line(x, 12);
      line(x + 20, 25);
      line(x + 20, 76);
      move(x + 14, -10);
      ctx.arc(x, -10, 14, 0, Math.PI * 2);
    }
  }
  ctx.stroke();
}
function billboard(id, i) {
  const [title, ink] = facades[id];
  return surface(1536, 640, (c, w, h) => {
    c.fillStyle = "#06141e";
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink + "36";
    for (let x = 0; x < w; x += 23) for (let y = 0; y < h; y += 23) c.fillRect(x, y, 2, 2);
    c.save();
    c.translate(1060, 312);
    illustration(c, id, ink);
    c.restore();
    c.fillStyle = ink;
    c.font = "32px monospace";
    c.fillText("0" + (i + 1) + "  /  05", 275, 156);
    c.fillStyle = "#efffff";
    c.font = "bold 108px sans-serif";
    c.fillText(title, 268, 330, 575);
    c.fillStyle = ink;
    c.font = "36px sans-serif";
    c.fillText(descriptions[i], 277, 410, 540);
    for (let j = 0; j < 66; j++) c.fillRect(255 + j * 16, 509, 3, j % 5 ? 9 : 23);
  });
}
function sign(title, ink, scale = 1) {
  const w = 1536,
    h = 136;
  return surface(w * scale, h * scale, (c) => {
    c.scale(scale, scale);
    c.fillStyle = "#06121b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    c.font = "bold 116px sans-serif";
    c.textAlign = "center";
    c.fillText(title.toUpperCase(), w / 2, h - 26, w * 0.91);
    for (let i = 0; i < 5; i++) {
      c.fillRect(15 + i * 13, 28, 6, 78);
      c.fillRect(w - 21 - i * 13, 28, 6, 78);
    }
  });
}
function plane(root, texture, w, h, x, y, z) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}
// Batch all the steelwork on one structure into two draw calls.
function framework(root, ink) {
  const cube = new T.BoxGeometry(),
    edges = new T.EdgesGeometry(cube);
  const parts = [];
  const lights = new Set();
  function light(...args) {
    lights.add(parts.length);
    box(...args);
  }
  function box(x, y, z, w, h, d, yaw = 0) {
    const m = new T.Matrix4().makeScale(w, h, d);
    if (yaw) m.premultiply(new T.Matrix4().makeRotationY(yaw));
    parts.push(m.setPosition(x, y, z));
  }
  function finish() {
    const mesh = new T.InstancedMesh(
      cube,
      new T.MeshBasicMaterial({
        color: lights.size ? 0xffffff : 0x081a24,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
      parts.length,
    );
    const points = [],
      p = new T.Vector3();
    const steel = new T.Color(0x081a24), strip = new T.Color(ink);
    parts.forEach((m, i) => {
      if (lights.size) mesh.setColorAt(i, lights.has(i) ? strip : steel);
      mesh.setMatrixAt(i, m);
      for (let j = 0; j < edges.attributes.position.count; j++) {
        p.fromBufferAttribute(edges.attributes.position, j).applyMatrix4(m);
        points.push(p.x, p.y, p.z);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    root.add(
      mesh,
      new T.LineSegments(g, new T.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.52 })),
    );
    edges.dispose();
  }
  return { box, light, finish };
}
function laptop(root) {
  const unit = new T.Group();
  root.add(unit);
  unit.position.set(-96, -39, 14);
  unit.rotation.y = 0.45;
  unit.scale.setScalar(0.85);
  const { box, finish } = framework(unit, amber);
  box(0, 1, 0, 44, 1.6, 28);
  box(0, 16, -13, 44, 30, 1.5);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) box((i - 5) * 3.5, 2, 3 * j - 10, 2.9, 0.4, 2.3);
  box(0, 2, 8, 14, 0.3, 7);
  finish();
  const screen = surface(640, 410, (ctx, w, h) => {
    ctx.fillStyle = "#030d12";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = mint;
    ctx.font = "bold 46px monospace";
    ctx.fillText("Ubuntu", 38, 68);
    ctx.font = "30px monospace";
    ["CasaOS / Docker", "Storage", "Streaming", "Minecraft", "DNS"].forEach((s, i) => {
      ctx.fillText(s, 40, 137 + i * 55);
      ctx.fillRect(550, 118 + i * 55, 33, 10);
    });
  });
  plane(unit, screen, 41, 26, 0, 16, -12.2);
}
// Local +Z faces the visitor. Keep new rooflines behind the reading plane.
function landmark(id, box) {
  if (id === "about") {
    // A stepped run of hillside houses above the entrance.
    for (let i = -2; i <= 2; i++) {
      const x = i * 27, y = 82 - 9 * Math.abs(i);
      box(x, (y + 40) / 2, -26, 25, y - 40, 38);
      box(x, y, -26, 27, 2, 42);
      box(x + 7, y + 4, -33, 4, 8, 4);
      for (let j = -1; j <= 1; j++) box(x + j * 7, y - 6, -6, 4, 6, 2);
    }
  } else if (id === "education") {
    for (const side of [-1, 1]) {
      box(side * 49, 75, -36, 38, 70, 62);
      for (let y = 62; y <= 110; y += 12) box(side * 49, y, -36, 42, 2, 68);
    }
    box(0, 86, -31, 60, 10, 16);
    box(0, 92, -31, 64, 2, 20);
  } else if (id === "build") {
    for (let i = 0; i < 3; i++) {
      const x = 42 * (i - 1), height = 50 + i * 22;
      box(x, 40 + height / 2, -36, 39, height, 60);
      for (let j = -2; j <= 2; j++) box(x + j * 7, 40 + height / 2, -5, 1, height, 2);
    }
  } else if (id === "writing") {
    // Two tiers of book spines under an overhanging reading terrace.
    for (const y of [56, 86]) {
      box(0, y, -31, 152, 3, 63);
      for (let i = 0; i < 17; i++) {
        const h = 16 + ((i * 7 + y) % 12);
        box(i * 8 - 64, y + 1.5 + h / 2, -31, 6, h, 46);
      }
    }
    box(0, 116, -31, 162, 4, 72);
  } else if (id === "credential") {
    for (const side of [-1, 1]) {
      box(side * 25, 100, -26, 5, 120, 34);
      box(side * 10, 116, -17, 1, 86, 1);
    }
    box(0, 160, -26, 58, 5, 38);
    box(0, 88, -21, 38, 30, 26);
  } else if (id === "email") {
    box(0, 125, -27, 7, 170, 7);
    for (let i = 0; i < 3; i++) {
      const y = 84 + i * 36, span = 52 - 12 * i;
      box(0, y, -27, span * 2, 3, 8);
      for (const side of [-1, 1]) box(side * span, y + 6, -27, 4, 21, 5);
    }
  } else {
    for (let j = 0; j < 5; j++) box(42 - j * 7, 53 + j * 1.1, -16, 2, 12 + j * 3, 2);
  }
}
const origin = stops.find((stop) => stop.id === "about-me");
const hillside = origin.pages;
const overlook = new T.Vector3(...origin.eye);
const wing = { about: -1, homelab: 1, education: 1, build: -1, writing: -1, credential: 1, email: -1 };
const edge = (id) => id === "homelab" ? 119 : 81;

// Express the next landing in this tower's frame, so the stair follows both
// terraces when a building moves or turns. The deck surface is at y = -40.
export function crossing(id) {
  const i = hillside.indexOf(id);
  const next = hillside[i + 1];
  if (i < 0 || !next) return;
  const [, , x, y, z, yaw] = facades[id];
  const [, , nx, ny, nz, turn] = facades[next];
  const start = new T.Vector3(edge(id), -40, 29);
  const end = new T.Vector3(-edge(next), -40, 29)
    .applyAxisAngle(up, turn)
    .add(new T.Vector3(nx - x, ny - y, nz - z))
    .applyAxisAngle(up, -yaw);
  return { start, end };
}
const up = new T.Vector3(0, 1, 0);
function terrace(id, box, light) {
  const width = edge(id);
  box(0, -42, 29, width * 2, 4, 21);
  box(0, -34, 39, width * 2, 0.6, 0.6);
  light(0, -41, 39.6, width * 2, 0.42, 0.4);
  for (let x = -width; x <= width; x += 12) box(x, -37, 39, 0.5, 6, 0.5);
  const span = crossing(id);
  if (!span) return;
  const { start, end } = span;
  const delta = end.clone().sub(start);
  const yaw = -Math.atan2(delta.z, delta.x);
  const run = Math.hypot(delta.x, delta.z);
  const count = Math.ceil(Math.max(Math.abs(delta.y) / 2, run / 5));
  const tread = run / count;
  for (let i = 0; i < count; i++) {
    const { x, y, z } = start.clone().lerp(end, (i + 0.5) / count);
    box(x, y - 2, z, tread + 0.2, 4, 15, yaw);
    for (const side of [-7, 7]) {
      const px = x + side * Math.sin(yaw), pz = z + side * Math.cos(yaw);
      box(px, y + 2, pz, tread + 0.2, 5, 0.6, yaw);
      light(px, y + 4.6, pz, tread, 0.32, 0.7, yaw);
    }
  }
}

// One deep service bay on the outer edge of each information wall. Recess
// the fins away from the text and leave the opposite side open to the city.
function serviceBay(id, box, light) {
  const side = wing[id];
  const height = id === "credential" ? 164 : id === "email" ? 118 : 83;
  box(side * 79, height / 2 - 72, -15, 12, height + 62, 51);
  for (let i = 0; i < 5; i++) {
    const x = side * (77 + 3 * i);
    box(x, -8 + i * 3, 12 - i * 3, 1.2, 102 + i * 4, 11);
  }
  light(side * 76, 0, 18, 0.9, 81, 1);
  for (let i = 0; i < 7; i++) {
    const y = 32 - 10 * i;
    box(side * 72, y, 13, 7, 6, 6);
    light(side * 72, y, 16.2, 4, i === 0 ? 2 : 0.55, 0.6);
  }
  // Cantilevered shade and a continuous recessed strip under the lintel.
  for (let j = 0; j < 3; j++) box(side * (8 + 5 * j), 55 + j * 3, -3 - j * 4, 148 - j * 14, 2, 34);
  light(0, 40, 4.2, 122, 0.36, 0.45);
}
function tower(root, id) {
  const [name, ink] = facades[id],
    { box, light, finish } = framework(root, ink);
  box(0, -294, -39, 116, 620, 71);
  box(0, 0, -22, 134, 86, 43);
  for (let k = 1; k < floors(id); k++) {
    const y = k * 110;
    box(0, y - 10, -32, 128, 111, 63);
    box(0, y + 46, -8, 114, 13, 15);
    box(0, y - 42, 6, 154, 4, 24);
    box(0, y - 35, 18, 146, 0.6, 0.6);
    for (let j = -9; j <= 9; j++) box(j * 8, y - 38, 18, 0.35, 5, 0.35);
    for (const side of [-1, 1]) {
      box(side * 70, y, -20, 10, 110, 55);
      box(side * 64, y, 1, 1, 81, 3);
      for (let j = -5; j <= 5; j++) box(side * 70, y + j * 9, 8, 11, 1, 2);
    }
  }
  for (let k = 0; k < 35; k++) box(0, -54 - k * 14, -2, 109, 1.6, 5);
  for (const side of [-1, 1]) {
    const x = side * 71;
    box(x, -225, -20, 8, 570, 56);
    box(x * 1.08, -235, -12, 2, 557, 6);
    for (let i = -6; i <= 6; i++) box(x, i * 8, 9, 9, 1, 2);
    for (let i = 0; i < 4; i++) box(side * (65 - i * 1.1), 0, 1, 0.45, 77, 2);
  }
  for (const y of [-40, 40]) box(0, y, 1, 133, 2, 6);
  box(0, 46, -8, 114, 13, 15);
  box(0, 54, -9, 117, 1, 16);
  box(0, -42, 6, id === "homelab" ? 238 : 163, 4, 25);
  landmark(id, box);
  if (wing[id]) serviceBay(id, box, light);
  if (hillside.includes(id)) terrace(id, box, light);
  else {
    for (let i = -10; i <= 10; i++) box(i * 7, -37, 18, 0.38, 6, 0.38);
    box(0, -34, 18, 145, 0.45, 0.45);
  }
  if (id === "homelab") {
    box(-96, -235, -16, 31, 380, 34);
    laptop(root);
  }
  finish();
  const header = plane(root, sign(name, ink), 110, 10, 0, 46, 0.01);
  const face = plane(
    root,
    surface(1024, 640, (c, w, h) => {
      c.fillStyle = "#06141e";
      c.fillRect(0, 0, w, h);
      c.fillStyle = ink;
      c.font = "bold 125px sans-serif";
      c.fillText(name, 75, 270, 874);
      c.font = "45px monospace";
      c.fillText("Explore  ↗", 80, 410);
      if (projects.includes(id)) {
        c.save();
        c.translate(800, 458);
        c.scale(0.65, 0.65);
        illustration(c, id, ink);
        c.restore();
      }
    }),
    122,
    78,
    0,
    0,
    0.04,
  );
  face.userData.id = header.userData.id = id;
  return [face, header];
}
function cylinder(root) {
  const rotary = new T.Group();
  root.add(rotary);
  const { box, finish } = framework(root, mint);
  const radius = 168,
    arc = (2 * Math.PI) / projects.length;
  const faces = projects.map((id, i) => {
    const geometry = new T.CylinderGeometry(
      radius,
      radius,
      84,
      60,
      1,
      true,
      i * arc - arc * 0.485,
      arc * 0.97,
    );
    const face = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: billboard(id, i) }));
    face.material.map.minFilter = T.LinearFilter;
    face.userData.id = id;
    rotary.add(face);
    return face;
  });
  for (const y of [-82, -69, -52, -45, 45, 52, 66]) {
    const disk = new T.Mesh(
      new T.CylinderGeometry(172, 172, 4, 112),
      new T.MeshBasicMaterial({ color: 0x0b222c }),
    );
    disk.position.y = y;
    root.add(disk);
    const rim = new T.Mesh(
      new T.TorusGeometry(172, 0.65, 6, 128),
      new T.MeshBasicMaterial({ color: Math.abs(y) === 45 ? mint : 0x51959f }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y + 2;
    root.add(rim);
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      x = Math.sin(a) * 160,
      z = Math.cos(a) * 160;
    box(x, 58, z, 3, 13, 3);
    box(x, -60, z, 3, 17, 3);
    if (i % 6 === 0) box(x * 0.73, -300, z * 0.73, 22, 440, 22);
  }
  box(0, -206, 0, 108, 590, 108);
  for (let k = 0; k < 14; k++) box(0, 75 + k * 2, 0, 141 - 5 * k, 2, 141 - 5 * k);
  finish();
  return { faces, rotary, arc };
}

export function wallView(root, id, camera, h) {
  const toWorld = (g, x, y, z) => g.localToWorld(new T.Vector3(x, y, z));
  const f = 2 * Math.tan((camera.fov * Math.PI) / 360);
  const room = id ? (camera.aspect < 1 ? 0.68 : Math.min(0.555, Math.max(0.4, 1 - 169 / h))) : 0.7;
  const repo = root.userData.repository;
  const side = wing[id?.split("/")[0]] || 0;
  const distance = repo ? 140 / f : id
    ? Math.max(side ? 112 : 0, 78 / room / f)
    : 168 + Math.max(215 / room, 257 / camera.aspect) / f;
  const offset =
    id === "homelab" ? -T.MathUtils.clamp((camera.aspect * distance * f - 152) * 0.48, 0, 31) : 0;
  const wide = T.MathUtils.smoothstep(camera.aspect, 1, 1.6);
  const framing = offset + (id === "homelab" ? 0 : side * wide * 9);
  const look = toWorld(root, framing, 0, 0);
  const angle = side ? side * (0.025 + 0.11 * wide) : 0.042;
  const eye = toWorld(root, id ? framing + distance * angle : 0,
    id ? 1 + side * wide * 5 : distance * 0.075, distance);
  return { eye, look, factor: Math.min(1, (camera.aspect * distance * f) / 120) };
}

export function exhibitions(scene, camera, flight, reduced, choose, loadCopy, surveyData) {
  const group = new T.Group();
  scene.add(group);
  function anchor([x, y, z, angle]) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    group.add(g);
    return g;
  }
  const hub = anchor(hall),
    ring = cylinder(hub),
    entries = new Map(),
    targets = [...ring.faces];
  for (const [id, [, , ...coords]] of Object.entries(facades)) {
    const root = anchor(coords),
      [face, label] = tower(root, id);
    entries.set(id, { root, face, label });
    targets.push(face, label);
    const topic =
      id === "homelab" ? ["", "Networking", "Oracle Cloud"] : ["", "Origins", "My part", "Design", "Status"];
    for (let i = 1; i < floors(id); i++) {
      const deck = new T.Group();
      root.add(deck);
      deck.position.y = i * 110;
      const key = id + "/" + (i + 1);
      const label = plane(
        deck,
        sign(facades[id][0] + "  /  0" + (i + 1), facades[id][1]),
        110,
        10,
        0,
        46,
        0.01,
      );
      const panel = plane(
        deck,
        surface(640, 400, (ctx, w, h) => {
          ctx.fillStyle = "#06141e";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = facades[id][1];
          ctx.font = "bold 68px sans-serif";
          ctx.fillText(topic[i], 34, 190, 566);
          ctx.font = "26px monospace";
          ctx.fillText("Explore  ↗", 42, 262);
        }),
        122,
        78,
        0,
        0,
        0.04,
      );
      panel.userData.id = label.userData.id = key;
      entries.set(key, { root: deck, face: panel, label });
      targets.push(panel, label);
    }
  }
  const deck = surveyDeck(
    entries.get("cyberspace").root,
    { framework, plane, sign, surface },
    targets,
    surveyData,
  );
  entries.set(labKey, deck);
  const galleries = Object.keys(facilities).map((id) => {
    const gallery = facility(entries.get(id).root, id, facades[id][1], { framework, plane, sign }, targets);
    entries.set(id + "/visit", gallery);
    return gallery;
  });
  const wall = document.getElementById("wall"),
    ray = new T.Raycaster();
  let active = null,
    goal = 0,
    lastRoot;
  function repository(root, key, title, ink, paint, parts) {
    const face = plane(
      root,
      surface(384, 240, (c) => {
        c.scale(0.5, 0.5);
        paint(c);
      }),
      122,
      78,
      0,
      0,
      0,
    );
    const label = plane(root, sign(title, ink, 0.5), 116, 10, 0, 46, 0);
    for (const part of [face, label, ...parts]) {
      part.userData.id = key;
      targets.push(part);
    }
    root.userData.repository = true;
    entries.set(key, { root, face, label, ink });
    printed.add(key);
    return label;
  }
  function aim(id, seconds) {
    const root = id ? entries.get(id).root : hub;
    const local =
      !!lastRoot &&
      root.getWorldPosition(new T.Vector3()).distanceTo(lastRoot.getWorldPosition(new T.Vector3())) < 800;
    const exhibit = entries.get(id);
    if (exhibit?.view) {
      const { eye, look } = exhibit.view(camera);
      flight.approach(eye, look, seconds, false, local || camera.position.distanceTo(eye) < 450);
      lastRoot = root;
      return;
    }
    const repo = root.userData.repository;
    const { eye, look, factor } = wallView(root, id, camera, innerHeight);
    if (id) {
      entries.get(id).label.scale.set(factor, Math.max(0.56, factor), 1);
    }
    const roofHop = repo || lastRoot?.userData.repository;
    // Stay below the skyline on the dive from the district overlook.
    const arriving = id === "about" && camera.position.distanceTo(overlook) < 10;
    flight.approach(eye, look, arriving ? seconds * 1.35 : seconds, false, local || arriving,
      roofHop && camera.position.distanceTo(eye) < 1100);
    lastRoot = root;
  }
  function turn(i, instant = false) {
    const delta = T.MathUtils.euclideanModulo(-i * ring.arc - goal + Math.PI, Math.PI * 2) - Math.PI;
    goal += delta;
    if (instant || reduced.matches) ring.rotary.rotation.y = goal;
  }
  function leave() {
    if (active) {
      entries.get(active).face.visible = true;
      entries.get(active).label.scale.setScalar(1);
    }
    entries.get(active)?.fold?.();
    active = null;
    wall.hidden = true;
  }
  function enter(id, seconds) {
    leave();
    active = id;
    if (id) wall.style.setProperty("--ink", entries.get(id).ink ?? facades[id.split("/")[0]][1]);
    aim(id, seconds);
  }
  // CSS and the mesh share a coordinate frame. Keep type at native resolution
  // even on a low-resolution WebGL preset, and fit the viewport on narrow phones.
  const viewport = new T.Matrix4(),
    mapping = new T.Matrix4();
  function project() {
    const { face, root } = entries.get(active);
    const w = innerWidth,
      h = innerHeight;
    const panel = face.userData.panel;
    const depth =
      panel ? panel.depth : camera.position.distanceTo(face.getWorldPosition(new T.Vector3()));
    const pixels = (root.scale.x * h) / (2 * Math.tan((camera.fov * Math.PI) / 360) * depth);
    const width = panel ? panel.width : Math.min(w * 0.9, 119 * pixels),
      height = panel ? panel.height : 75 * pixels;
    if (wall.hidden || Math.abs(wall.clientWidth - width) > 1 || Math.abs(wall.clientHeight - height) > 1) {
      wall.style.width = width + "px";
      wall.style.height = height + "px";
    }
    viewport.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    mapping.set(
      1 / pixels / face.scale.x,
      0,
      0,
      -width / (2 * pixels * face.scale.x),
      0,
      -1 / pixels / face.scale.y,
      0,
      height / (2 * pixels * face.scale.y),
      0,
      0,
      1,
      0.1,
      0,
      0,
      0,
      1,
    );
    viewport
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(face.matrixWorld)
      .multiply(mapping);
    wall.style.transform = "matrix3d(" + viewport.elements.join(",") + ")";
    wall.hidden = false;
  }
  // Print nearby signs one at a time on approach. A flight through several
  // districts should never fetch every story on the first frame.
  const point = new T.Vector3(),
    printed = new Set();
  let printing = false;
  async function prepareSign() {
    if (printing) return;
    for (const [key, { face, view }] of entries) {
      if (view || printed.has(key) || key === "github") continue;
      face.getWorldPosition(point);
      if (point.distanceToSquared(camera.position) > 850 ** 2) continue;
      point.project(camera);
      if (point.z < 0 || point.z > 1 || Math.abs(point.x) > 1.3 || Math.abs(point.y) > 1.3) continue;
      const [id, level = 1] = key.split("/");
      printed.add(key);
      printing = true;
      try {
        print(key, await loadCopy(id, level - 1));
      } finally {
        printing = false;
      }
      return;
    }
  }
  function frame(dt, mode) {
    for (const gallery of galleries) {
      gallery.root.getWorldPosition(point);
      gallery.root.visible = camera.position.distanceToSquared(point) < 1500 ** 2;
      if (gallery.root.visible && !gallery.ready) {
        gallery.draw(0);
        gallery.ready = true;
      }
    }
    deck.root.getWorldPosition(point);
    const near = camera.position.distanceToSquared(point) < 1000 ** 2;
    if (near && (mode === "fly" || mode === "wall")) deck.prepare();
    deck.distance(near);
    if (mode === "fly") prepareSign();
    const reading = mode === "wall" && active && !flight.moving;
    if (active) entries.get(active).face.visible = active !== labKey && !reading;
    if (!reading) wall.hidden = true;
    group.visible = mode !== "inspect";
    const diff = goal - ring.rotary.rotation.y;
    if (Math.abs(diff) > 0.0001) ring.rotary.rotation.y += diff * (1 - Math.exp(-dt * 8));
    else ring.rotary.rotation.y = goal;
  }
  // Free flight uses the same copy on the physical mesh. The focused reader
  // replaces the print with selectable HTML and live links at the same location.
  function print(key, article) {
    const entry = entries.get(key);
    const heading = article?.querySelector("h2");
    if (!entry || !heading || key === "github") return;
    const text = [...article.querySelectorAll("p:not(.subtitle)")].map((p) => p.textContent).join(" ");
    if (!text) return;
    printed.add(key);
    const map = entry.face.material.map,
      c = map.image.getContext("2d");
    c.save();
    c.scale(c.canvas.width / 1024, c.canvas.height / 640);
    c.fillStyle = "#06141e";
    c.fillRect(0, 0, 1024, 640);
    c.fillStyle = facades[key.split("/")[0]][1];
    c.font = "bold 62px sans-serif";
    c.fillText(heading.textContent, 55, 104, 915);
    c.fillStyle = "#d3e6ed";
    c.font = "29px sans-serif";
    let line = "",
      y = 181;
    for (const word of text.split(/\s+/)) {
      if (c.measureText(line + word).width > 912) {
        c.fillText(line, 56, y);
        y += 41;
        line = "";
      }
      if (y > 527) break;
      line += word + " ";
    }
    c.fillText(line, 56, y);
    c.fillStyle = facades[key.split("/")[0]][1];
    c.font = "26px monospace";
    c.fillText("Explore  ↗", 55, 590);
    c.restore();
    map.needsUpdate = true;
  }
  function pick(e) {
    const mouse = new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(targets, false).find(({ object }) => {
      for (let node = object; node; node = node.parent) if (!node.visible) return false;
      return true;
    });
    if (hit && hit.distance < 1800) choose(hit.object.userData.id);
  }
  return {
    zoom: () => {
      deck.zoom();
      aim(labKey, 0.94);
    },
    displayStop(id, step) {
      const gallery = entries.get(id + "/visit");
      gallery.draw(step);
      gallery.ready = true;
    },
    reconstruct: deck.update,
    repository,
    enter,
    leave,
    turn,
    pick,
    frame,
    project,
    print,
    resize: () => aim(active, 0),
    reset: () => {
      lastRoot = null;
    },
  };
}
