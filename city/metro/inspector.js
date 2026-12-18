import * as T from "three";
import { stops } from "./routes.js";
import { flightCurve } from "./flight.js";

const $ = (id) => document.getElementById(id);
const views = {
  center: ["Garden district", [0, 270, 0], 3900, 0.68, 1.23],
  cut: ["Fracture", [10480, -200, -1230], 2500, 0.98, 1.36],
  market: ["Second Street", [-3954, 205, -615], 1580, -1.24, 1.12],
  basin: ["City overview", [0, 255, 0], 24600, 0.09, 0.42],
};
function guides(scene) {
  const vertices = stops.map((stop) => new T.Vector3(...stop.eye));
  const lines = vertices.flatMap((point, i) =>
    flightCurve(point, vertices[(i + 1) % vertices.length]).curve.getPoints(60),
  );
  function add(object) {
    object.visible = false;
    object.renderOrder = 20;
    scene.add(object);
    return object;
  }
  const route = add(
    new T.Line(
      new T.BufferGeometry().setFromPoints(lines),
      new T.LineDashedMaterial({
        color: 0x97f2e0,
        dashSize: 95,
        gapSize: 34,
        depthTest: false,
        transparent: true,
        opacity: 0.88,
      }),
    ),
  );
  route.computeLineDistances();
  const markers = add(
    new T.Points(
      new T.BufferGeometry().setFromPoints(vertices),
      new T.PointsMaterial({
        size: 9,
        color: 0xffac66,
        depthTest: false,
        transparent: true,
        sizeAttenuation: false,
      }),
    ),
  );
  return { route, markers };
}

export function createInspector({ scene, world, camera, city, reduced, exit, isPaused, pause, grid, stats }) {
  const { terrain, underground, buildings, buildingEdges, roads, roadEdges, traffic } = world.layers;
  const { route, markers } = guides(scene);
  const layers = [
    ["Terrain", [terrain], -440],
    ["Underworld", [underground], -820],
    ["Buildings", [...buildings, buildingEdges], 415],
    ["Roads and rail", [roads, roadEdges], 0],
    ["Traffic", [traffic], 830],
    ["Tour path", [route], 0, false],
    ["Waypoints", [markers], 0, false],
  ];
  const select = $("inspect-stop"),
    amount = $("separation"),
    panel = $("tools");
  const center = new T.Vector3(),
    angle = new T.Spherical();
  let spread = 0,
    target = 0,
    active = false,
    restoreMotion = false,
    previousStats;
  const controls = layers.map(([name, objects, offset, initial = true]) => {
    const label = document.createElement("label"),
      input = document.createElement("input");
    input.type = "checkbox";
    input.checked = initial;
    label.append(input, name);
    $("layers").append(label);
    const apply = () => {
      for (const object of objects) object.visible = input.checked;
      if (name === "Buildings" && grid()) grid().visible = input.checked;
    };
    input.onchange = apply;
    return { input, apply, initial, offset, objects };
  });
  for (const [key, [name]] of Object.entries(views)) select.add(new Option(name, key));
  function view() {
    const [, point, distance, heading, tilt] = views[select.value];
    angle.set(distance / Math.min(1, camera.aspect), tilt, heading);
    center.fromArray(point);
  }
  function place() {
    camera.position.setFromSpherical(angle).add(center);
    camera.lookAt(center);
  }
  select.onchange = view;
  function separate(value) {
    target = value;
    amount.value = value;
    $("amount").value = value + "%";
    $("explode").textContent = value ? "Reassemble" : "Separate";
  }
  function updateOffsets(value) {
    spread = value;
    for (const { objects, offset } of controls)
      for (const obj of objects) obj.position.y = (offset * value) / 100;
    if (grid()) grid().position.y = 491 + 4.15 * value;
  }
  function reset() {
    for (const { input, initial, apply } of controls) {
      input.checked = initial;
      apply();
    }
    separate(0);
    updateOffsets(0);
  }
  function toggleHud() {
    stats.hidden = !stats.hidden;
    $("hud").setAttribute("aria-pressed", String(!stats.hidden));
  }
  const commands = {
    help: () => Object.keys(commands).join(" · "),
    hud: () => {
      toggleHud();
      return stats.hidden ? "Stats off" : "Stats on";
    },
    pause: () => {
      pause(true);
      return "Simulation paused";
    },
    play: () => {
      pause(false);
      return "Simulation running";
    },
    split: () => {
      separate(100);
      return "Separating city layers";
    },
    reset: () => {
      reset();
      view();
      return "Restored view and layers";
    },
    seed: () => String(city.seed),
    pose: () =>
      camera.position
        .toArray()
        .map((x) => x.toFixed(1))
        .join(" / "),
    stream: () => world.stream.pending + " of " + world.stream.total + " tiles pending",
  };
  $("terminal").onsubmit = (e) => {
    e.preventDefault();
    const field = $("command"),
      key = field.value.trim().toLowerCase();
    $("result").value = Object.hasOwn(commands, key) ? commands[key]() : "Unknown command. Type help.";
    field.value = "";
  };
  $("explode").onclick = () => separate(target ? 0 : 100);
  $("reset-layers").onclick = reset;
  $("motion").onclick = () => pause(!isPaused());
  $("hud").onclick = toggleHud;
  $("dismiss-tools").onclick = exit;
  amount.oninput = () => {
    separate(Number(amount.value));
    updateOffsets(target);
  };
  $("city").addEventListener(
    "wheel",
    (e) => {
      if (active) {
        e.preventDefault();
        angle.radius = T.MathUtils.clamp(angle.radius * Math.exp(0.001 * e.deltaY), 300, 79000);
      }
    },
    { passive: false },
  );
  return {
    open() {
      active = true;
      previousStats = stats.hidden;
      restoreMotion = isPaused();
      panel.hidden = false;
      $("hud").setAttribute("aria-pressed", String(!stats.hidden));
      view();
      place();
      select.focus();
    },
    close() {
      if (!active) return;
      reset();
      active = false;
      panel.hidden = true;
      stats.hidden = previousStats;
      pause(restoreMotion);
    },
    rotate(x, y) {
      angle.theta -= x * 0.005;
      angle.phi = T.MathUtils.clamp(angle.phi - y * 0.005, 0.05, 1.56);
    },
    step(dt) {
      place();
      if (target !== spread) {
        const d = target - spread;
        updateOffsets(reduced.matches || Math.abs(d) < 0.1 ? target : spread + d * (1 - Math.exp(-dt * 5)));
      }
      if (grid()) {
        grid().visible = controls[2].input.checked;
        grid().position.y = 491 + 4.15 * spread;
      }
      const label = isPaused() ? "Play" : "Pause";
      if ($("motion").textContent !== label) $("motion").textContent = label;
    },
  };
}
