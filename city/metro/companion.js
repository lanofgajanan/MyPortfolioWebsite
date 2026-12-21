import * as T from "../three.js";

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
    previousIndex,
    entered = -Infinity,
    wasMoving = false,
    phase = "",
    awake = false;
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
  // Blend in the camera's frame. World-space lag can put Scout behind the
  // lens during a fast turn, even when two adjacent frames look nearly alike.
  let active = true, flight = 0, riding = 0, hoverScale = 0, settling = false;
  function step(t, dt, index, mode, ride, moving, reduced) {
    shell.visible = active && !["satellite", "inspect", "wall", "exhibition"].includes(mode);
    if (!shell.visible) {
      awake = curious = settling = false;
      entered = -Infinity;
      return;
    }
    const now = performance.now();
    if (!awake || index !== previousIndex || moving || wasMoving) lastInput = now;
    if (moving || !awake) entered = -Infinity;
    else if (wasMoving || index !== previousIndex) entered = t;
    previousIndex = index;
    wasMoving = moving;
    const idle = (now - lastInput) / 1000;
    // A slow city frame should not consume most of the launch or landing.
    const delta = Math.min(dt, 0.08);
    const snap = reduced || !awake;
    const blend = (value, target, duration) => snap ? target :
      value + T.MathUtils.clamp(target - value, -delta / duration, delta / duration);
    flight = blend(flight, Number(moving), 0.55);
    riding = blend(riding, Number(mode === "ride"), 0.75);
    hoverScale = blend(hoverScale, Number(curious), 0.16);
    settling = flight !== Number(moving) || riding !== Number(mode === "ride") || hoverScale !== Number(curious);
    awake = true;
    const cruise = T.MathUtils.smoothstep(flight, 0, 1);
    const onboard = T.MathUtils.smoothstep(riding, 0, 1);
    const { lerp } = T.MathUtils;
    const investigate = mode === "ride" && ["shaft", "courier", "cargo"].includes(ride);
    const safe = ride === "rebuild" && mode === "ride";
    const returning = t - entered < 2.3;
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
    // Keep the apparent size and screen anchor independent of camera zoom.
    const confined = mode === "ride" && ["shaft", "arcade", "atrium"].includes(ride);
    const distance = lerp(2.5, confined ? 1.25 : safe ? 3.5 : 2.5, onboard);
    const height = distance * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) / camera.zoom;
    const portrait = camera.aspect < 1;
    const u = lerp(lerp(portrait ? 0.57 : 0.55, 0.17, cruise), -0.69, onboard);
    const v = lerp(portrait ? 0.23 : -0.17, -0.52, onboard);
    const bob = reduced ? 0 : 1 - 0.65 * cruise;
    shell.position
      .set(
        (u + bob * 0.047 * Math.sin(t * 0.74)) * height * camera.aspect,
        (v + bob * 0.063 * Math.cos(t * 0.9)) * height,
        -distance,
      )
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    shell.quaternion.copy(camera.quaternion);
    const size = height * 0.085 * (portrait ? 0.79 : 1);
    shell.scale.setScalar(size * (1 + 0.28 * hoverScale));
    const nod = returning && !reduced ? Math.sin((t - entered) * Math.PI * 1.7) * 0.24 * (1 - cruise) : 0;
    core.rotation.set(doze ? 0.91 : nod - pointer.y * 0.24, investigate ? -0.9 : pointer.x * 0.4, 0);
    const energy = doze ? 0.24 : curious ? 1.3 : 0.93;
    bright.color.setHex(safe ? 0xff6452 : curious ? 0xfaffff : 0xffaa58).multiplyScalar(energy);
    lens.scale.y = doze ? 0.18 : 1;
    wings.forEach((o, i) => {
      o.position.y = doze ? 0.32 : lerp(reduced ? 0.49 : 0.49 + 0.047 * Math.sin(t * 2 + i), 0.65, cruise);
      o.rotation.x = doze ? 0.8 : lerp(reduced ? 0 : 0.22 * Math.sin(i + t * 1.7), -1.12, cruise);
    });
  }
  return {
    step,
    get settling() {
      return settling;
    },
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
