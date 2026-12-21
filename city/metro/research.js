import * as T from "../three.js";

// The instrument covers an 18 × 12 km window of the existing corridor.
// Work in world metres until the final transform onto the table.
const inside = ({ x, z }) => Math.abs(x) <= 9000 && Math.abs(z + 800) <= 6000;
const scale = 0.007;
const stages = [
  [
    "Relief",
    "Road nodes and building bases give us ground heights. The grid fills gaps between samples. Heights are stretched 3×.",
  ],
  [
    "Streets",
    "Each segment joins two junctions. Follow the avenues between the tight bends of the hills and the valley grid.",
  ],
  [
    "Plots",
    "Plots line the streets. The generator checks slope, shoreline and clearance before it accepts a footprint.",
  ],
  [
    "Rail",
    "The amber line traces the passenger track. Five stops connect West Steps to North Station. The line is lifted for clarity.",
  ],
  [
    "Districts",
    "Mint marks West Steps, blue marks the north and violet shows other growth. The copper tower marks this lab.",
  ],
  [
    "Rendering",
    "Turn up the wire strength to trace each roof and corner. This corridor sample shows heights at 3×.",
  ],
];

function segments(points, color) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  return new T.LineSegments(g, new T.LineBasicMaterial({ color }));
}

// Bin measured ground samples, then smooth across empty cells. Avoid sampling
// the engine again or treating road decks over water as terrain.
function relief(nodes, buildings) {
  const bins = new Map();
  function add(x, z, h) {
    if (!Number.isFinite(h)) return;
    const k = Math.round(x / 300) + 100 * Math.round((z + 800) / 300);
    const cell = bins.get(k) ?? { total: 0, count: 0 };
    cell.total += h;
    cell.count++;
    bins.set(k, cell);
  }
  for (const p of nodes) if (inside(p)) add(p.x, p.z, p.ground);
  for (const p of buildings) add(p.x, p.z, p.foot);
  const lines = [],
    grid = [];
  for (let j = -20; j <= 20; j++)
    for (let i = -30; i <= 30; i++) {
      let sum = 0,
        weight = 0;
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const bin = bins.get(i + a + 100 * (j + b));
          if (!bin) continue;
          const w = 1 / (1 + a * a + b * b);
          sum += (bin.total / bin.count) * w;
          weight += w;
        }
      const point = [i * 300, sum / (weight + 0.15), j * 300 - 800];
      if (i > -30) lines.push(...grid.at(-1), ...point);
      if (j > -20) lines.push(...grid.at(-61), ...point);
      grid.push(point);
    }
  return segments(lines, 0x256676);
}

export function miniature({ network, growth, line }) {
  const model = new T.Group();
  model.scale.set(scale, scale * 3, scale);
  model.position.set(0, -62, 106 + 800 * scale);
  const sample = [];
  // Keep the close-up around West Steps legible even with a large layout.
  for (const p of growth.buildings) {
    if (Math.hypot(p.x + 6730, p.z - 2660) < 850 && sample.length < 1200) sample.push(p);
  }
  const core = new Set(sample);
  const stride = Math.max(1, Math.ceil(growth.buildings.length / 5200));
  for (let i = 0; i < growth.buildings.length; i += stride) {
    const p = growth.buildings[i];
    if (inside(p) && !core.has(p) && sample.length < 5200) sample.push(p);
  }
  const ground = relief(network.nodes, sample);
  const streets = [],
    plots = [];
  function road(a, b) {
    if (inside(a) && inside(b)) streets.push(a.x, a.y + 10, a.z, b.x, b.y + 10, b.z);
  }
  for (const edge of network.edges) road(network.nodes[edge.a], network.nodes[edge.b]);
  for (const lane of growth.lanes) road(lane.a, lane.b);
  for (const p of network.parcels) {
    if (!inside(p)) continue;
    p.corners.forEach((a, i) => {
      const b = p.corners[(i + 1) % 4];
      plots.push(a.x, a.y + 14, a.z, b.x, b.y + 14, b.z);
    });
  }
  const roads = segments(streets, 0xa8eeff);
  const rail = new T.Group();
  const path = new T.CatmullRomCurve3(
    line.points
      .filter((_, i) => i % 12 === 0 || i === line.points.length - 1)
      .map((p) => new T.Vector3(p.x, p.y + 130, p.z)),
  );
  const gold = new T.MeshBasicMaterial({ color: 0xffac43 });
  rail.add(new T.Mesh(new T.TubeGeometry(path, 320, 25, 6), gold));
  for (const p of line.stations) {
    const pin = new T.Mesh(new T.CylinderGeometry(112, 112, 55, 16), gold);
    pin.position.set(p.x, p.y + 130, p.z);
    rail.add(pin);
  }
  const wire = { value: 0.8 };
  const material = new T.ShaderMaterial({
    uniforms: { wire },
    vertexShader: `
      varying vec2 tex;
      varying vec3 ink;
      void main(){
        tex=uv;
        ink=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float wire;
      varying vec2 tex;
      varying vec3 ink;
      void main(){
        vec2 d=min(tex,1.-tex)/max(fwidth(tex),vec2(.0001));
        float edge=1.-smoothstep(.15,1.1,min(d.x,d.y));
        gl_FragColor=vec4(ink*(.14+.18*tex.y+wire*edge),1.);
        #include <colorspace_fragment>
      }`,
  });
  const blocks = new T.InstancedMesh(new T.BoxGeometry(), material, sample.length);
  const matrix = new T.Matrix4(),
    sizes = new T.Vector3(),
    color = new T.Color();
  sample.forEach((p, i) => {
    const h = p.y + p.h - p.foot;
    matrix
      .makeRotationY(-p.angle)
      .scale(sizes.set(p.w, h, p.d))
      .setPosition(p.x, p.foot + h / 2, p.z);
    blocks.setMatrixAt(i, matrix);
    blocks.setColorAt(i, color.set(p.kind === "west" ? 0x68ffd6 : p.kind === "north" ? 0x59baff : 0xc6a3ff));
    // The sampled growth includes lots beyond the original street network.
    const outline = [];
    for (const [x, z] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      outline.push(new T.Vector3(x, -0.5, z).applyMatrix4(matrix));
    }
    outline.forEach((a, k) => {
      const b = outline[(k + 1) % 4];
      plots.push(a.x, a.y + 8, a.z, b.x, b.y + 8, b.z);
    });
  });
  const lots = segments(plots, 0xffbb83);
  // One authored locator, built from boxes, never another city or table.
  const locator = new T.Group();
  const copper = new T.MeshBasicMaterial({ color: 0xff995a });
  for (const [y, z, w, h, d] of [
    [250, 0, 135, 500, 75],
    [500, 90, 192, 35, 205],
    [600, 0, 145, 32, 86],
    [700, 0, 145, 32, 86],
    [800, 0, 145, 32, 86],
    [900, 0, 145, 32, 86],
  ]) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), copper);
    part.position.set(0, y, z);
    locator.add(part);
  }
  locator.position.set(3650, 0, -2950);
  locator.rotation.y = 2.2;
  const layers = [ground, roads, lots, rail, blocks];
  model.add(...layers, locator);
  function update(stage, split, strength) {
    layers.forEach((layer, i) => {
      layer.visible = i <= stage;
      layer.position.y = split ? [0, 230, 420, 940, 620][i] : 0;
    });
    locator.visible = stage >= 4;
    locator.position.y = blocks.position.y;
    roads.material.color.set(stage >= 4 ? 0x458ca5 : 0xa8eeff);
    lots.material.color.set(stage >= 4 ? 0x9b7352 : 0xffbb83);
    wire.value = stage === 5 ? strength / 100 : 0;
  }
  update(5, false, 80);
  return { model, update };
}

export const labKey = "cyberspace/lab";

// The survey deck occupies the open side of the tower. Keep the centre clear
// above the instrument so the lift to all five reading positions stays open.
export function surveyDeck(root, { framework, plane, sign, surface }, targets, data) {
  const { box, finish } = framework(root, "#62d5d3");
  box(0, -82, 100, 202, 6, 214);
  box(0, -70, 106, 142, 10, 100);
  box(0, -65, 106, 136, 2, 94);
  for (const side of [-1, 1]) {
    box(side * 82, -304, 89, 13, 454, 34);
    box(side * 90, -54, 102, 18, 3, 213);
    box(side * 81, -47, 102, 0.65, 0.65, 211);
    box(side * 68, -62, 106, 1, 3, 95);
    for (let z = 4; z <= 206; z += 10) {
      box(side * 81, -50, z, 0.5, 7, 0.5);
      box(side * 73, -77, z, 16, 3, 2);
    }
    for (let z = 12; z <= 196; z += 46) {
      box(side * 96, -21, z, 9, 116, 10);
      box(side * 91, -17, z, 3, 98, 5);
      box(side * 89, 34, z, 21, 4, 12);
      box(side * 82, 29, z, 5, 7, 8);
      for (let i = 0; i < 6; i++) box(side * 88, 13 - i * 4, z, 5, 1, 8);
    }
    for (let i = 0; i < 8; i++) box(side * (71 - i * 2), -77 + i * 2, 175, 2, 2, 20);
    box(side * 64, -65, 195, 17, 28, 8);
    box(side * 72, -54, 203, 3, 50, 3);
  }
  finish();
  const ticks = [];
  for (let i = 0; i <= 120; i++) {
    const x = (i - 60) * 1.1;
    for (const side of [-1, 1]) {
      const z = 106 + side * 46;
      ticks.push(x, -63.9, z, x, -63.9, z - side * (i % 10 ? 1 : 3));
    }
  }
  for (const side of [-1, 1])
    for (let z = 12; z <= 196; z += 46) {
      ticks.push(side * 89, -46, z, side * 89, -12, z);
      for (let i = 0; i < 6; i++)
        ticks.push(side * 78, 31.8, z - 4 + i * 1.5, side * 87, 31.8, z - 4 + i * 1.5);
    }
  // Paired survey arcs stand outside the gantries. Their open centres
  // preserve the approaches from both sides and the vertical flight lane.
  for (const side of [-1, 1]) {
    const point = (angle, r, x = 104) => [side * x, -47 + r * Math.sin(angle), 104 + r * Math.cos(angle)];
    for (let n = 0; n < 96; n++) {
      const a = (n * Math.PI) / 96,
        b = ((n + 1) * Math.PI) / 96;
      for (const r of [96, 103]) ticks.push(...point(a, r), ...point(b, r));
      ticks.push(...point(a, 96), ...point(a, n % 8 ? 98 : 103));
      if (n % 8 === 0) ticks.push(...point(a, 96), ...point(a, 96, 92));
    }
  }
  root.add(segments(ticks, 0xffb052));
  for (const side of [-1, 1]) {
    const plate = plane(root, sign("CS   /   01", "#ffbd77"), 38, 6, side * 96, -6, 201.1);
    plate.rotation.z = (side * Math.PI) / 2;
    plate.userData.id = labKey;
    targets.push(plate);
  }
  const entrance = plane(root, sign("Cyberspace  /  Research", "#ffbf79"), 114, 10, 0, -65, 200);
  const header = plane(root, sign("Megacity   /   18 × 12 km", "#86efd7"), 86, 7, 0, -51, 49);
  header.rotation.x = -0.55;
  const table = plane(
    root,
    surface(1024, 640, (c, w, h) => {
      c.fillStyle = "#04121d";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#123446";
      for (let i = 0; i <= 18; i++) c.strokeRect((i * w) / 18, 0, w / 18, h);
      for (let i = 0; i <= 12; i++) c.strokeRect(0, (i * h) / 12, w, h / 12);
    }),
    132,
    87,
    0,
    -63.8,
    106,
  );
  table.rotation.x = -Math.PI / 2;
  const face = plane(root, sign("Explore Megacity", "#ffbd77"), 88, 9, 0, -55, 160);
  face.rotation.x = -0.65;
  for (const obj of [entrance, header, table, face]) {
    obj.userData.id = labKey;
    targets.unshift(obj);
  }
  let replica;
  function prepare() {
    if (replica) return;
    replica = miniature(data());
    root.add(replica.model);
  }
  let close = false;
  function view(camera) {
    prepare();
    const f = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const short = innerHeight <= 520;
    const distance = close
      ? Math.max(26, 30 / camera.aspect) / f
      : Math.max(short ? 205 : 137, 165 / camera.aspect) / f;
    const angle = close ? 0.52 : 0.78;
    const eye = close ? new T.Vector3(-47, -54, 130) : new T.Vector3(0, -56, 106);
    eye.y += Math.sin(angle) * distance;
    eye.z += Math.cos(angle) * distance;
    const pitch = angle + (short ? 0.17 : 0.14);
    const look = eye.clone().add(new T.Vector3(0, -Math.sin(pitch), Math.cos(pitch) * -1));
    // Hinge the console towards the viewing position. Project its real plane
    // with the same mapping as the article walls.
    const depth = distance * 0.56;
    const px = (f * depth) / innerHeight;
    const height = Math.min(innerHeight * 0.32, short ? 102 : innerWidth < 650 ? 222 : 140);
    const width = Math.min(innerWidth * 0.94, 900);
    const down = (innerHeight * 0.5 - Math.max(53, innerHeight * 0.113) - height / 2) * px;
    face.position
      .copy(eye)
      .add(
        new T.Vector3(
          0,
          -depth * Math.sin(pitch) - down * Math.cos(pitch),
          -depth * Math.cos(pitch) + down * Math.sin(pitch),
        ),
      );
    face.rotation.x = -pitch;
    face.scale.set((width * px) / 88, (height * px) / 9, 1);
    face.userData.panel = { width, height, depth };
    return { eye: root.localToWorld(eye), look: root.localToWorld(look) };
  }
  function fold() {
    close = false;
    face.position.set(0, -55, 160);
    face.rotation.x = -0.65;
    face.scale.setScalar(1);
  }
  return {
    face,
    label: header,
    root,
    prepare,
    view,
    fold,
    zoom: () => {
      close = !close;
    },
    distance: (near) => {
      if (replica) replica.model.visible = near;
    },
    update: (...args) => replica?.update(...args),
  };
}

export function researchControls(wall, update, tools) {
  wall.innerHTML = `<article class="instrument">
    <div aria-live="polite"><strong></strong><p></p></div>
    <div class="switches">
      <label>Wire <input type="range" min="0" max="100" value="80"></label>
      <button type="button" aria-pressed="false">Separate</button>
      <button type="button" class="experiment"></button>
      <button type="button" aria-pressed="false">West Steps</button>
    </div>
  </article>`;
  const input = wall.querySelector("input"),
    [split, experiment, zoom] = wall.querySelectorAll("button");
  let stage = 5,
    spread = false;
  function draw() {
    update(stage, spread, input.valueAsNumber);
  }
  function step(dir) {
    stage = (stage + dir + stages.length) % stages.length;
    const [title, copy] = stages[stage];
    wall.querySelector("strong").textContent = "0" + (stage + 1) + " / " + title;
    wall.querySelector("p").textContent = copy;
    input.parentElement.hidden = stage !== 5;
    split.hidden = !stage;
    experiment.textContent = stage === 5 ? "Shader lab" : "Inspector";
    experiment.onclick = stage === 5 ? tools.shader : tools.inspect;
    wall.scrollTop = 0;
    draw();
    return stage;
  }
  split.onclick = () => {
    spread = !spread;
    split.setAttribute("aria-pressed", String(spread));
    split.textContent = spread ? "Reassemble" : "Separate";
    draw();
  };
  zoom.onclick = () => {
    const close = zoom.getAttribute("aria-pressed") === "false";
    zoom.setAttribute("aria-pressed", String(close));
    zoom.textContent = close ? "Full table" : "West Steps";
    tools.zoom();
  };
  input.oninput = draw;
  step(0);
  return { step, draw };
}
