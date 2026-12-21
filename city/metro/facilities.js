import * as T from "../three.js";

export const rooftop = (id) => id === "ab-kya" || id === "evilduck";

export const facilities = {
  evilduck: {
    name: "Electronics workshop",
    status: "Evil Duck · simulation",
    build: board,
    stops: [
      [
        "Chip",
        "CiferTech designed the original board and firmware. The ESP32-S3 sits between the dashboard and the indicators.",
      ],
      [
        "RGB",
        "The lights show a sample status pattern. In my fork, you can configure their colors from the web dashboard.",
      ],
      [
        "Heat",
        "The dashboard warns in words as well as color. The firmware can slow the device as it warms up.",
      ],
    ],
  },
  aegis: {
    name: "Server showroom",
    status: "Aegis · concept",
    build: server,
    stops: [
      [
        "DNS",
        "A household device would send name lookups to the mini PC. The proposed filter could block ad domains there.",
      ],
      [
        "Files",
        "The same machine would host personal files. How owners would recover them after a drive failure is still open.",
      ],
      [
        "Away",
        "Remote access would connect a device outside the home to the server. The appliance is still a proposal.",
      ],
    ],
  },
  wellcheck: {
    name: "Care centre",
    status: "WellCheck · prototype",
    build: clinic,
    stops: [
      [
        "Pair",
        "A PIN links an older adult and a caregiver across households. I worked on the Firestore backend for this flow.",
      ],
      [
        "Daily",
        "A daily prompt gives someone a chance to check in. If they miss it, the linked caregiver can receive an alert.",
      ],
      [
        "SOS",
        "An SOS is a direct request for help. The person can raise it without waiting for a missed check-in.",
      ],
    ],
  },
  "ab-kya": {
    name: "Unfinished street",
    status: "Ab Kya? · story study",
    build: street,
    stops: [
      [
        "Together",
        "A group of friends makes a choice. Start in the middle of the street, where everyone shares the view.",
      ],
      [
        "Apart",
        "Move to one side. A friend who seemed close is now across the road. What changes when they tell the story?",
      ],
      [
        "Later",
        "Look back from the other side. The consequences arrive much later. The changing palette is a sketch for that shift.",
      ],
    ],
  },
};

export function facilityControls(wall, id, update) {
  const { status, stops } = facilities[id];
  const section = document.createElement("section");
  section.className = "facility";
  const label = document.createElement("strong");
  label.textContent = status;
  const controls = document.createElement("div");
  const note = document.createElement("p");
  note.setAttribute("aria-live", "polite");
  let current = 0;
  function draw() {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === current)));
    note.textContent = stops[current][1];
    update(current);
  }
  const buttons = stops.map(([name], i) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => {
      current = i;
      draw();
    };
    controls.append(button);
    return button;
  });
  section.append(label, controls, note);
  wall.replaceChildren(section);
  wall.scrollTop = 0;
  return {
    draw,
    step(dir) {
      current = (current + dir + stops.length) % stops.length;
      draw();
    },
  };
}

const dark = "#0b1926",
  steel = "#315064",
  white = "#d9fff6",
  mint = "#6df7cb",
  gold = "#ffb365",
  red = "#ff5957";

// Coordinates in the display frame. Positive Z points out toward the visitor.
function board(box, step) {
  box(0, 0, 0, 99, 35, 2, "#11443e");
  for (const side of [-1, 1]) {
    for (let i = -10; i <= 10; i++) {
      box(i * 4.3, side * 15, 1.5, 2, 2, 1, gold);
      box(i * 4.3, side * 15, 2.1, 1, 1, 0.3, dark);
    }
    for (let i = 0; i < 5; i++) {
      box(-23 + side * 11, i * 4 - 8, 2, 4, 1.6, 1, white);
      box(1, i * 4 - 8, 1.4, 24, 0.45, 0.5, gold);
    }
  }
  box(-23, 0, 2, 20, 23, 2, step === 0 ? gold : steel);
  box(-23, 0, 3.5, 18, 21, 1.5, dark);
  for (let i = 0; i < 4; i++) box(-29 + i * 4, 5, 4.4, 2, 6, 0.4, steel);
  for (let i = 0; i < 3; i++) {
    box(4, i * 9 - 9, 2, 6, 6, 2, white);
    box(4, i * 9 - 9, 3.5, 4, 4, 1, step === 1 ? [mint, "#68c3ff", red][i] : steel);
  }
  box(29, 0, 2, 32, 22, 2, dark);
  for (let i = 0; i < 7; i++) box(17 + i * 4, -4, 3.5, 3, 5, 1, step === 2 ? red : i < 3 ? mint : steel);
  box(24, 5, 3.5, 17, 1.2, 1, white);
  box(40, 5, 3.5, 3, 3, 1, step === 2 ? red : mint);
}

function server(box, step) {
  for (const side of [-1, 1]) {
    box(side * 44, 0, 0, 16, 37, 4, steel);
    for (let i = -3; i <= 3; i++) {
      box(side * 44, i * 5, 3, 14, 4, 3, dark);
      box(side * 48, i * 5, 5, 1, 1, 1, mint);
    }
    const color = step === (side < 0 ? 0 : 2) ? mint : steel;
    box(side * 24, 0, 1, 26, 1, 1, color);
    box(side * 25, 0, 2, 12, 10, 2, color);
    box(side * 25, 0, 3.2, 10, 8, 1, dark);
    box(side * 25, -6, 2, 15, 1, 2, color);
  }
  box(0, 0, 1, 24, 23, 5, "#9488d9");
  box(0, 0, 4, 22, 21, 2, dark);
  for (let i = -1; i <= 1; i++) {
    box(0, i * 6, 6, 18, 4, 2, step === 1 ? mint : steel);
    box(-7, i * 6, 7.3, 1, 1, 1, white);
  }
}

function clinic(box, step) {
  const color = [mint, gold, red][step];
  for (const side of [-1, 1]) {
    box(side * 35, -6, 0, 29, 20, 5, "#2c4f63");
    for (let i = 0; i < 5; i++) box(side * 35, 5 + i * 2, 1, 31 - i * 6, 2, 6, "#de8375");
    for (let i = -1; i <= 1; i++) box(side * 35 + i * 9, -5, 3, 5, 8, 2, i === 0 ? gold : dark);
    for (let i = 0; i < 4; i++) box(side * (14 + i * 2), -5, 4, 1, 1, 1, color);
  }
  box(0, 0, 1, 26, 33, 7, "#84a6b6");
  box(0, 5, 5, 24, 19, 2, dark);
  box(0, 5, 7, 14, 5, 2, color);
  box(0, 5, 7, 5, 14, 2, color);
  for (const x of [-4, 4]) box(x, -11, 5, 7, 11, 2, dark);
  if (step) for (let i = 0; i < step + 1; i++) box(35, 15 + i * 3, 1, 8 + i * 5, 1, 2, color);
}

function street(box, step) {
  const light = [gold, "#91bcff", "#ed819e"][step];
  box(0, -15, 0, 100, 1, 38, steel);
  for (let z = -15; z < 20; z += 6) box(0, -14.3, z, 0.5, 0.5, 3, white);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (21 + i * 9),
        z = 12 - i * 9,
        h = [21, 32, 26, 36][i];
      box(x, h / 2 - 15, z, 13, h, 8, i % 2 ? steel : "#24354a");
      for (let j = 0; j < 3; j++) box(x + (j - 1) * 4, h - 20, z + 4.2, 2, 4, 0.5, light);
      box(x, h - 15, z, 15, 1, 10, light);
      for (const dx of [-5, 5]) box(x + dx, h - 12, z, 0.5, 7, 0.5, steel);
    }
    box(side * 8, -10, 7 + side * 4, 3, 9, 3, side === 1 ? light : white);
    box(side * 8, -3.5, 7 + side * 4, 3, 3, 3, side === 1 ? light : white);
  }
}

export function facility(parent, id, ink, { framework, plane, sign }, targets) {
  const { name, build } = facilities[id];
  const root = new T.Group(),
    display = new T.Group();
  parent.add(root);
  root.position.set(0, rooftop(id) ? 558 : -130, 9);
  root.add(display);
  const { box, finish } = framework(root, ink);
  if (rooftop(id)) box(0, -68, -18, 110, 15, 48);
  box(0, 0, -4, 130, 118, 4);
  box(0, -61, 12, 151, 4, 39);
  for (const side of [-1, 1]) {
    box(side * 67, 0, 9, 5, 122, 27);
    for (let i = -5; i <= 5; i++) box(side * 67, i * 10, 23, 6, 2, 2);
    if (id === "wellcheck") {
      box(side * 78, 30, 2, 15, 5, 5);
      box(side * 78, 30, 2, 5, 15, 5);
    }
    if (id === "aegis") for (let i = 0; i < 6; i++) box(side * 79, i * 14 - 42, 1, 17, 12, 14);
    if (id === "evilduck") for (let i = 0; i < 5; i++) box(side * (73 + i * 3), 0, i * 3, 1, 95 - i * 5, 1);
    if (id === "ab-kya") for (let i = 0; i < 3; i++) box(side * (75 + i * 6), -25, 0, 2, 90 + i * 13, 2);
  }
  finish();
  const label = plane(display, sign(name, ink, 0.5), 100, 9, 0, 28, 0);
  const face = plane(root, sign(name + "  ↗", ink, 0.5), 100, 9, 0, -24, 1);
  const model = new T.Group();
  display.add(model);
  if (id === "ab-kya") {
    model.scale.setScalar(0.69);
    model.position.set(0, -2, 29);
    model.rotation.x = 0.23;
  } else model.position.z = 3;
  // The landscape display slides forward to clear the side columns.
  const extension = new T.Mesh(new T.PlaneGeometry(226, 94), new T.MeshBasicMaterial({ color: dark }));
  extension.position.z = 31;
  extension.visible = false;
  root.add(extension);
  let mesh;
  function draw(step) {
    const parts = [];
    build(
      (x, y, z, w, h, d, color) =>
        parts.push([new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), color]),
      step,
    );
    if (!mesh) {
      mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 128);
      model.add(mesh);
      pickable(mesh);
    }
    mesh.count = parts.length;
    parts.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (id === "ab-kya") model.rotation.y = [0, -0.42, 0.42][step];
  }
  function pickable(part) {
    part.userData.id = id + "/visit";
    targets.push(part);
  }
  pickable(face);
  pickable(label);
  display.position.y = 18;
  function view(camera) {
    const compact = innerHeight < 540 && camera.aspect > 1.35;
    const height = compact ? 135 : 160;
    const scale = Math.min(compact ? 0.9 : 1, (camera.aspect * height) / (compact ? 240 : 128));
    const offset = compact ? 56 * scale : 0;
    display.scale.setScalar(scale);
    const lift = compact ? 32 : 0;
    extension.visible = compact;
    display.position.set(-offset, compact ? -5 : scale < 1 ? 20 : 19, lift);
    face.position.set(offset, compact ? 0 : -24, lift + 1);
    const distance = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const pixels = innerHeight / height;
    face.userData.panel = {
      depth: distance - 1,
      width: compact ? Math.min(innerWidth * 0.45, 101 * pixels) : Math.min(innerWidth * 0.92, 120 * pixels),
      height: compact ? innerHeight - 125 : Math.min(48 * pixels, 215),
    };
    return {
      eye: root.localToWorld(new T.Vector3(0, 0, distance + lift)),
      look: root.localToWorld(new T.Vector3()),
    };
  }
  function fold() {
    extension.visible = false;
    display.scale.setScalar(1);
    display.position.set(0, 18, 0);
    face.position.set(0, -24, 1);
  }
  return { root, face, label, view, draw, fold };
}
