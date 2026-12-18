import * as T from "three";

// A small independent scene lets visitors experiment without recompiling
// materials in the streamed city or touching the graphics preset.
const parameters = [
  ["wire", "Wireframe", 74, "Strength of the lines around each tower."],
  ["haze", "Haze", 51, "Fade distant towers into the void."],
  ["distortion", "Distortion", 12, "Shift narrow bands of the image sideways."],
  ["glow", "Glow", 36, "Spread light from the brightest edges."],
  ["tint", "Color offset", 18, "Shift the line color from cyan to amber."],
];
export function shaderLab(host) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Live preview of the tower shaders");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(6, 5, 12);
  camera.lookAt(0, 2, 0);
  const uniforms = Object.fromEntries(parameters.map(([key, , value]) => [key, { value: value / 100 }]));
  uniforms.time = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
 varying vec2 tex;
 varying float depth;
 uniform float time,distortion;
 void main(){
   vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
   tex=uv;
   depth=-p.z;
   float band=sin(7.9*p.y+time);
   p.x+=distortion*(.07*sin(4.*p.y+time)+.3*smoothstep(.92,1.,band));
   gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec2 tex;
 varying float depth;
 uniform float wire,haze,glow,tint;
 void main(){
   vec2 d=min(tex,1.-tex)/max(fwidth(tex),vec2(.0001));
   float edge=min(d.x,d.y);
   float row=abs(fract(tex.y*16.)-.5);
   float light=.06+wire*(1.-smoothstep(.5,2.,edge))
      +glow*exp(-.25*edge)+.16*(1.-smoothstep(.06,.24,row));
   vec3 color=mix(vec3(.32,.89,1.),vec3(1.,.42,.13),tint);
   gl_FragColor=vec4(color*light*exp(-haze*max(0.,depth-11.)*.17),1.);
 }`,
  });
  const geometry = new T.BoxGeometry(1, 1, 1, 1, 96, 1);
  const towers = new T.InstancedMesh(geometry, material, 91);
  const matrix = new T.Matrix4();
  for (let i = 0; i < towers.count; i++) {
    const x = (i % 13) - 6,
      z = Math.floor(i / 13) - 4;
    const h = 0.6 + (z > 0 ? 1 : 4.6) * (0.5 + 0.5 * Math.sin(i * 371.6));
    towers.setMatrixAt(i, matrix.makeScale(1, h, 1).setPosition(x * 1.46, h / 2, z * 1.78));
  }
  scene.add(towers);
  const panel = document.createElement("section");
  panel.className = "lab";
  const form = document.createElement("form");
  const motion = matchMedia("(prefers-reduced-motion:reduce)");
  let frame,
    playing = !motion.matches,
    last = 0;
  function draw() {
    renderer.render(scene, camera);
  }
  function animate(now) {
    if (!playing) return;
    uniforms.time.value += Math.min(0.05, (now - last) * 0.001);
    last = now;
    draw();
    frame = requestAnimationFrame(animate);
  }
  const play = document.createElement("button");
  play.type = "button";
  function setPlaying(value) {
    playing = value;
    play.textContent = playing ? "Pause" : "Play";
    cancelAnimationFrame(frame);
    if (playing) frame = requestAnimationFrame(animate);
  }
  play.onclick = () => setPlaying(!playing);
  for (const [key, name, initial, copy] of parameters) {
    const label = document.createElement("label");
    label.innerHTML =
      name +
      '<output></output><input type="range" min="0" max="100" value="' +
      initial +
      '"><small>' +
      copy +
      "</small>";
    const input = label.querySelector("input");
    input.oninput = () => {
      uniforms[key].value = input.valueAsNumber / 100;
      label.querySelector("output").value = input.value + "%";
      if (!playing) draw();
    };
    label.querySelector("output").value = initial + "%";
    form.append(label);
  }
  const reset = document.createElement("button");
  reset.type = "reset";
  reset.textContent = "Reset";
  form.onreset = () =>
    queueMicrotask(() => form.querySelectorAll("input").forEach((input) => input.oninput()));
  form.append(play, reset);
  panel.append(canvas, form);
  host.append(panel);
  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  });
  observer.observe(canvas);
  setPlaying(playing);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    towers.dispose();
    material.dispose();
    geometry.dispose();
    renderer.dispose();
  };
}
