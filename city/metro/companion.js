import * as T from "three";

// The scout aims its lens independently of the outer shell. Its position
// trails the camera during flight and settles into a clear corner on arrival.
export function companion(scene, camera, canvas, visit) {
  const shell = new T.Group(),
    core = new T.Group(),
    wings = [];
  shell.name = "Scout";
  scene.add(shell);
  shell.add(core);
  const line = new T.LineBasicMaterial({ color: 0x9affee });
  const face = new T.MeshBasicMaterial({ color: 0x0a303b, side: T.DoubleSide });
  const bright = new T.MeshBasicMaterial({ color: 0xffb267 });
  const orb = new T.OctahedronGeometry(0.33);
  const body = new T.Mesh(orb, face);
  body.add(new T.LineSegments(new T.EdgesGeometry(orb), line));
  core.add(body);
  const lens = new T.Mesh(new T.IcosahedronGeometry(0.13, 1), bright);
  lens.position.z = 0.26;
  core.add(lens);
  const iris = new T.Mesh(new T.RingGeometry(0.172, 0.184, 20), line);
  iris.position.z = 0.26;
  core.add(iris);
  for (let i = 0; i < 4; i++) {
    const arm = new T.Group();
    arm.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new T.Mesh(new T.ConeGeometry(0.14, 0.58, 4), face);
    fin.add(new T.LineSegments(new T.EdgesGeometry(fin.geometry), line));
    const tip = new T.Mesh(new T.OctahedronGeometry(0.053), bright);
    tip.position.y = 0.24;
    fin.add(tip);
    arm.add(fin);
    shell.add(arm);
    wings.push(fin);
  }
  const pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let lastInput = performance.now(),
    curious = false,
    previousIndex = 0,
    entered = 0,
    phase = "",
    awake = true;
  function hover(e) {
    const pos = canvas.getBoundingClientRect();
    pointer.set((2 * (e.clientX - pos.left)) / pos.width - 1, 1 - (2 * (e.clientY - pos.top)) / pos.height);
    lastInput = performance.now();
    ray.setFromCamera(pointer, camera);
    curious = shell.visible && ray.intersectObject(shell, true).length > 0;
    canvas.style.cursor = curious ? "pointer" : "";
  }
  canvas.addEventListener("pointermove", hover);
  // Resolve Scout before the exhibit picker, including when a tower is behind it.
  let start;
  canvas.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
  canvas.addEventListener("click", (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 9) return;
    hover(e);
    if (!curious) return;
    e.stopImmediatePropagation();
    visit();
  }, true);
  const pos = new T.Vector3(),
    focus = new T.Vector3(),
    rest = new T.Vector3();
  let active = true;
  function step(t, dt, index, mode, ride, moving, reduced) {
    const idle = (performance.now() - lastInput) / 1000;
    if (index !== previousIndex) {
      entered = t;
      previousIndex = index;
      lastInput = performance.now();
    }
    const investigate = mode === "ride" && ["shaft", "courier", "cargo"].includes(ride);
    const close = investigate || camera.position.y < 190;
    const safe = ride === "rebuild" && mode === "ride";
    const returning = t - entered < 2.3 && entered > 0;
    phase = safe
      ? "Observe"
      : moving
        ? "Scout"
        : returning
          ? "Return"
          : curious
            ? "Listen"
            : idle > 38
              ? "Standby"
              : investigate
                ? "Inspect"
                : mode === "fly"
                  ? "Follow"
                  : "Guide";
    const doze = phase === "Standby";
    shell.visible = active && !["satellite", "inspect", "wall", "exhibition"].includes(mode);
    if (!shell.visible) return;
    const distance = close ? 2.5 : moving ? 10 : 5;
    const height = distance * Math.tan((camera.fov * Math.PI) / 360);
    const nod = returning && !reduced ? Math.sin((t - entered) * Math.PI * 1.7) * 0.24 : 0;
    const u = moving ? 0.17 : mode === "ride" ? -0.69 : camera.aspect < 1 ? 0.57 : 0.55;
    const v = mode === "ride" ? -0.52 : camera.aspect < 1 ? 0.23 : -0.17;
    pos
      .set(
        (u + (!reduced ? 0.047 * Math.sin(t * 0.74) : 0)) * height * camera.aspect,
        (v + (reduced ? 0 : 0.063 * Math.cos(t * 0.9))) * height,
        -distance,
      )
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    const lag = pos.distanceTo(shell.position);
    if (lag > distance * 0.48 || reduced || !awake) shell.position.copy(pos);
    else shell.position.lerp(pos, 1 - Math.exp(-dt * 7));
    awake = true;
    shell.quaternion.copy(camera.quaternion);
    const size = height * 0.085 * (camera.aspect < 1 ? 0.79 : 1);
    shell.scale.setScalar(size * (curious ? 1.28 : 1));
    core.rotation.set(doze ? 0.91 : nod - pointer.y * 0.24, investigate ? -0.9 : pointer.x * 0.4, 0);
    const energy = doze ? 0.24 : curious ? 1.3 : 0.93;
    bright.color.setHex(safe ? 0xff6452 : curious ? 0xfaffff : 0xffaa58).multiplyScalar(energy);
    lens.scale.y = doze ? 0.18 : 1;
    wings.forEach((o, i) => {
      o.position.y = doze ? 0.32 : moving ? 0.65 : reduced ? 0.49 : 0.49 + 0.047 * Math.sin(t * 2 + i);
      o.rotation.x = moving ? -1.12 : doze ? 0.8 : reduced ? 0 : 0.22 * Math.sin(i + t * 1.7);
    });
  }
  return {
    step,
    get state() {
      return phase;
    },
    toggle() {
      active = !active;
      awake = false;
      return active;
    },
  };
}
