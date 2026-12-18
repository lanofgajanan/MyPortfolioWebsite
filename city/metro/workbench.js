import * as T from "../three.js";

// A stand-alone visual model. The controls adjust only this local scene.
export function mountBoard(host) {
  const panel = document.createElement("section");
  panel.className = "bench";
  panel.innerHTML = `<h3>Device workbench</h3><p>Drag to turn the model. Pick a component to inspect it.</p>
 <canvas tabindex="0" aria-label="Illustrated ESP32 board. Use arrow keys to turn."></canvas>
 <div class="parts"></div><p class="part-note" aria-live="polite"></p>
 <label>Simulated LED <select><option>Steady</option><option>Pulse</option><option>Spectrum</option><option>Off</option></select></label>
 <label>Brightness <input type="range" min="0" max="100" value="68"></label>
 <label>Color <input type="color" value="#ff9633"></label>
 <small>Illustrative layout. All controls stay in this tab.</small>`;
  host.append(panel);
  const canvas = panel.querySelector("canvas"),
    note = panel.querySelector(".part-note"),
    parts = [];
  const scene = new T.Scene(),
    board = new T.Group(),
    camera = new T.PerspectiveCamera(31, 1, 0.1, 80);
  scene.add(board);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  scene.add(new T.HemisphereLight(0xc4f7ff, 0x655941, 2.1));
  const light = new T.DirectionalLight(0xffffff, 3);
  light.position.set(-3, 5, 2);
  scene.add(light);
  board.rotation.set(-0.47, -0.28, 0.17);
  function box(x, y, z, w, h, d, color) {
    const part = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color, metalness: 0.22, roughness: 0.44 }),
    );
    part.position.set(x, y, z);
    board.add(part);
    return part;
  }
  const pcb = box(0, 0, 0, 6.5, 2.58, 0.13, 0x105449);
  for (const s of [-1, 1])
    for (let i = 0; i < 20; i++) {
      const x = -3 + i * 0.316;
      box(x, s * 1.14, 0.06, 0.19, 0.19, 0.08, 0xe2ae60);
      box(x, s * 1.14, 0.105, 0.095, 0.095, 0.015, 0x153039);
      box(x, 0, -0.077, 0.017, 1.86, 0.03, 0x337960);
    }
  for (let i = 0; i < 11; i++) {
    box(-0.25 + i * 0.19, -0.72, 0.15, 0.09, 0.32, 0.16, i % 3 ? 0x25262a : 0xffd587);
    box(-0.25 + i * 0.19, -0.55, 0.16, 0.1, 0.08, 0.14, 0xb6c4c1);
  }
  const usb = box(-3.34, 0, 0.29, 1.32, 1.39, 0.5, 0xb1c1cc);
  box(-4, 0, 0.29, 0.05, 1.14, 0.34, 0x0b171c);
  box(-4.04, 0, 0.26, 0.06, 0.95, 0.08, 0x667782);
  const soc = box(-1.35, 0, 0.23, 1.82, 1.74, 0.35, 0x28313e);
  for (let j = -3; j <= 3; j++)
    for (const s of [-1, 1]) box(-1.35 + j * 0.21, s * 0.89, 0.21, 0.09, 0.17, 0.13, 0xc3b68d);
  const sd = box(2.28, 0, 0.22, 1.65, 1.9, 0.31, 0x99a8b4);
  box(3.12, 0, 0.22, 0.08, 1.53, 0.21, 0x172434);
  for (let j = -2; j <= 2; j++) box(2.28, j * 0.29, 0.38, 0.93, 0.06, 0.045, 0x677281);
  const led = box(0.63, 0.46, 0.23, 0.59, 0.59, 0.31, 0xffffff);
  const lamp = new T.PointLight(0xffaa66, 1, 3);
  lamp.position.set(0.63, 0.46, 0.62);
  board.add(lamp);
  const highlight = new T.BoxHelper(pcb, 0x96ffed);
  scene.add(highlight);
  let selected = 0,
    drag,
    frame,
    disposed = false;
  const definitions = [
    [
      pcb,
      "Board",
      "The board carries power and signals between the parts. This model simplifies the layout.",
    ],
    [soc, "ESP32-S3", "The microcontroller runs the firmware and hosts the dashboard."],
    [usb, "USB", "The connector supplies power and a USB data link."],
    [sd, "Storage", "A microSD slot provides removable storage."],
    [
      led,
      "RGB LED",
      "The addressable indicator shows device status. Try changing its pattern or brightness.",
    ],
  ];
  function select(i) {
    selected = i;
    note.textContent = definitions[i][2];
    parts.forEach((b, k) => b.setAttribute("aria-pressed", String(i === k)));
  }
  definitions.forEach(([, name], i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => select(i);
    parts.push(b);
    panel.querySelector(".parts").append(b);
  });
  select(0);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, dist: 0 };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    board.rotation.y += dx * 0.012;
    board.rotation.x += dy * 0.012;
    drag.dist += Math.hypot(dx, dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (drag?.dist < 6) {
      const ray = new T.Raycaster();
      ray.setFromCamera(
        { x: (e.offsetX / canvas.clientWidth) * 2 - 1, y: 1 - (e.offsetY / canvas.clientHeight) * 2 },
        camera,
      );
      const hit = ray.intersectObjects(
        definitions.map((d) => d[0]),
        false,
      )[0];
      if (hit) select(definitions.findIndex((d) => d[0] === hit.object));
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    board.rotation.y += e.key === "ArrowLeft" ? -0.2 : e.key === "ArrowRight" ? 0.2 : 0;
    board.rotation.x += e.key === "ArrowDown" ? 0.2 : e.key === "ArrowUp" ? -0.2 : 0;
  };
  const [power, picker] = panel.querySelectorAll("input"),
    mode = panel.querySelector("select");
  let lastW = 0,
    lastH = 0;
  function render(t) {
    if (disposed) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!canvas.isConnected) return dispose();
    if (!w || !h) {
      frame = requestAnimationFrame(render);
      return;
    }
    if (w !== lastW || h !== lastH) {
      lastW = w;
      lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = Math.max(12, 16 / camera.aspect);
      camera.updateProjectionMatrix();
    }
    const color =
      mode.value === "Spectrum" ? new T.Color().setHSL((t / 5900) % 1, 0.85, 0.6) : new T.Color(picker.value);
    const strength =
      (power.value / 100) *
      (mode.value === "Off" ? 0 : mode.value === "Pulse" ? 0.56 + 0.44 * Math.sin(t / 360) : 1);
    led.material.color.set(0x454749);
    led.material.emissive.copy(color).multiplyScalar(strength * 2);
    lamp.color.copy(color);
    lamp.intensity = strength * 4;
    highlight.setFromObject(definitions[selected][0]);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
  }
  frame = requestAnimationFrame(render);
  return dispose;
}
