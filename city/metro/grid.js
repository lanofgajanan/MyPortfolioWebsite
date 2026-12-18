import * as T from "three";

const ink = {
  JavaScript: 0xffbb73,
  HTML: 0xff8a63,
  Python: 0x87bde7,
  "C++": 0xc1a6fb,
  TypeScript: 0x619ef3,
  Astro: 0xff947e,
};
export function parcel({ plot, days, release, fork, archived }) {
  const row = Math.floor(plot / 5);
  const x = ((plot % 5) - 2) * 86 + 22 * Math.sin(row * 2);
  const z = (1 - row) * 87 + Math.sin(plot * 2.2) * 14;
  const count = new Set(days).size;
  return {
    x,
    z,
    height: (fork ? 54 : 80) + Math.min(158, Math.round(Math.sqrt(count) * 43)) + (release ? 28 : 0),
    active: !archived && count > 0,
  };
}
function sign(text, color = "#94fff0") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.font = "bold 42px monospace";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#031722";
  ctx.fillRect(0, 0, 512, 80);
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 39, 480);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const label = new T.Sprite(new T.SpriteMaterial({ map }));
  label.scale.set(92, 14, 1);
  return label;
}
// Each vertex carries a character of the actual parcel calculation. A
// clipped point sprite follows the vertex from the code stream to an edge.
function compileTower(tower, h) {
  const text = parcel.toString();
  const sheet = document.createElement("canvas");
  sheet.width = 1024;
  sheet.height = 32;
  const ctx = sheet.getContext("2d");
  ctx.font = "bold 26px monospace";
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  const xyz = [],
    uv = [],
    scroll = [];
  for (let i = 0; i < 32; i++) ctx.fillText(text.replace(/\s/g, "")[i], 16 + i * 32, 25);
  for (let i = 0; i < 960; i++) {
    const u = (i % 160) / 160,
      v = Math.floor(i / 160);
    const corner = Math.floor(u * 4),
      k = (u * 4) % 1;
    const a = [
      [-23, -23],
      [23, -23],
      [23, 23],
      [-23, 23],
    ];
    const start = a[corner],
      end = a[(corner + 1) % 4];
    if (v < 4) xyz.push(start[0], k * h, start[1]);
    else
      xyz.push(
        start[0] + (end[0] - start[0]) * k,
        v === 4 ? h : h * 0.45,
        start[1] + (end[1] - start[1]) * k,
      );
    uv.push(i % 32, ((i * 43) % 127) / 127);
    scroll.push(((i % 36) - 18) * 3.1, (i % 47) * 3.9, Math.sin(i * 1.3) * 6);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geom.setAttribute("source", new T.Float32BufferAttribute(scroll, 3));
  geom.setAttribute("letter", new T.Float32BufferAttribute(uv, 2));
  const mix = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { mixIn: mix, glyphs: { value: new T.CanvasTexture(sheet) } },
    vertexShader: `uniform float mixIn;attribute vec3 source;attribute vec2 letter;varying float glyph;
 void main(){
 float f=smoothstep(.35*letter.y,.48+.35*letter.y,mixIn);
 vec3 p=mix(source,position,f);p.y+=sin(f*3.14159)*23.;
 glyph=letter.x;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=mix(10.,2.,f);}`,
    fragmentShader: `uniform sampler2D glyphs;uniform float mixIn;varying float glyph;
 void main(){
 float a=texture2D(glyphs,vec2((glyph+gl_PointCoord.x)/32.,1.-gl_PointCoord.y)).a;
 gl_FragColor=vec4(.51,1.,.92,mix(a,.95,smoothstep(.38,.76,mixIn)));}
 `,
  });
  const points = new T.Points(geom, mat);
  tower.add(points);
  return (t) => {
    mix.value = t;
    points.visible = t < 1;
  };
}
export function repositoryGrid(scene, data) {
  const root = new T.Group();
  scene.add(root);
  root.position.set(6550, 491, -4870);
  const unit = new T.BoxGeometry(),
    frame = new T.EdgesGeometry(unit),
    signals = [],
    towers = [];
  function block(parent, x, y, z, w, h, d, hex) {
    const obj = new T.Mesh(
      unit,
      new T.MeshBasicMaterial({
        color: 0x0b1b29,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    obj.position.set(x, y + h / 2, z);
    obj.scale.set(w, h, d);
    const edge = new T.LineSegments(frame, new T.LineBasicMaterial({ color: hex }));
    obj.add(edge);
    parent.add(obj);
    return obj;
  }
  const rows = Math.ceil(data.repos.reduce((a, r) => Math.max(a, r.plot + 1), 0) / 5);
  for (let i = 0; i < rows; i++) {
    const z = (1 - i) * 87;
    block(root, 0, -9, z, 486, 9, 83, 0x6facc2);
    for (const x of [-183, 183]) block(root, x, -285, z, 22, 276, 21, 0x426880);
  }
  let code, start;
  for (const repo of data.repos) {
    const { x, z, height: h, active } = parcel(repo);
    const color = repo.archived ? 0x566272 : (ink[repo.language] ?? 0x83e5d7);
    const site = new T.Group();
    root.add(site);
    site.position.set(x, 0, z);
    const shell = new T.Group();
    site.add(shell);
    block(shell, 0, 0, 0, 46, h, 46, color);
    block(shell, 0, h, 0, repo.fork ? 18 : 32, 10, 32, color);
    const bars = [];
    for (let j = 9; j < h; j += 10) bars.push(-21, j, 23.2, 21, j, 23.2, 23.2, j, 21, 23.2, j, -21);
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(bars, 3));
    shell.add(new T.LineSegments(geom, new T.LineBasicMaterial({ color })));
    const name = sign(repo.name);
    name.position.set(0, h + 24, 0);
    site.add(name);
    if (active) signals.push(block(shell, 0, h + 10, 0, 3, 12, 3, color));
    const special = repo.name === "Cyberspace";
    if (special) code = compileTower(site, h);
    towers.push({ shell, name, special });
  }
  function tick(time, camera, here, reduced) {
    root.visible = camera.position.distanceToSquared(root.position) < 6000 ** 2;
    if (here && start === undefined) start = time;
    if (!root.visible) return;
    const u = !reduced && here ? Math.min(1, (time - start) / 4) : 1;
    code?.(u);
    signals.forEach((o, i) =>
      o.material.color
        .setHex(i % 2 ? 0xffac66 : 0x81ffee)
        .multiplyScalar(0.61 + 0.38 * Math.cos(time * 2 + i)),
    );
    for (const { shell, name, special } of towers) {
      const phase = special ? T.MathUtils.smoothstep(u, 0.65, 1) : 1;
      shell.scale.y = Math.max(0.001, phase);
      name.visible = phase > 0.97 && camera.position.distanceToSquared(root.position) < 950 ** 2;
    }
  }
  return { tick, root };
}
