import * as T from "../three.js";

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
const projectLinks = new Map([
  ["Cyberspace", "cyberspace"],
  ["EvilDuck", "evilduck"],
  ["AegisOS", "aegis"],
]);
const profile = "https://github.com/lanofgajanan/";
export const repoKey = (repo) => "github/" + repo.name;
const number = (repo) => String(repo.plot + 1).padStart(2, "0");
const tone = (repo) => (repo.archived ? 0x8293a7 : (ink[repo.language] ?? 0x83e5d7));
const accent = (repo) => "#" + tone(repo).toString(16).padStart(6, "0");

// A closed interval from the refresh cutoff through the snapshot date is 91 cells.
function activity(ctx, repo, updated, x, y, size) {
  const days = new Set(repo.days);
  const end = Date.parse(updated);
  for (let i = 0; i < 91; i++) {
    const date = new Date(end - (90 - i) * 86400000).toISOString().slice(0, 10);
    ctx.fillStyle = days.has(date) ? accent(repo) : "#17333e";
    ctx.fillRect(x + Math.floor(i / 7) * size, y + (i % 7) * size, size - 3, size - 3);
  }
}
function link(title, href) {
  const a = document.createElement("a");
  a.textContent = title;
  a.href = href;
  return a;
}
function summary(repo) {
  const n = new Set(repo.days).size;
  return [
    repo.language,
    repo.fork ? "Fork" : "",
    repo.archived ? "Archived" : "",
    n + " active " + (n === 1 ? "day" : "days"),
  ]
    .filter(Boolean)
    .join(" · ");
}
// A teaser describes the tower, never a claim about an unreleased product.
export function milestone(repo, updated) {
  if (repo.archived || repo.fork) return "";
  const recent = (day) => day && day <= updated && Date.parse(updated) - Date.parse(day) < 7 * 86400000;
  if (recent(repo.release)) return "New release";
  if (recent(repo.pushed) && repo.days.some(recent)) return "Under construction";
  return "";
}

export function repositoryWall(host, data, name) {
  const repo = data?.repos.find((r) => r.name === name);
  const heading = document.createElement("h2");
  if (!repo) {
    heading.textContent = "Public repositories";
    const note = document.createElement("p");
    note.textContent = data?.repos.length
      ? "Choose a tower to visit. Height reflects activity in a partial public snapshot from " +
        data.updated +
        "."
      : "The activity snapshot is unavailable.";
    host.append(heading, note, link("GitHub profile ↗", profile));
    const highlights = (data?.repos ?? []).filter((r) => milestone(r, data.updated));
    if (highlights.length) {
      const news = document.createElement("details");
      const title = document.createElement("summary");
      title.textContent = "This week in the Grid · " + data.updated;
      news.append(title);
      for (const r of highlights) {
        const row = document.createElement("p");
        row.append(link(r.name, "#repo/" + r.name), " · " + milestone(r, data.updated));
        news.append(row);
      }
      host.append(news);
    }
    const list = document.createElement("ul");
    list.className = "repos";
    for (const r of data?.repos ?? []) {
      const item = document.createElement("li"),
        id = document.createElement("span"),
        detail = document.createElement("small");
      id.textContent = number(r);
      id.style.color = accent(r);
      detail.textContent = summary(r);
      const source = link("↗", profile + encodeURIComponent(r.name));
      source.setAttribute("aria-label", "Open " + r.name + " on GitHub");
      item.append(id, link(r.name, "#repo/" + r.name), detail, source);
      list.append(item);
    }
    host.append(list);
    return;
  }
  const article = document.createElement("article");
  article.className = "repository";
  article.style.setProperty("--repo", accent(repo));
  const label = document.createElement("small"),
    info = document.createElement("p"),
    dates = document.createElement("p");
  label.textContent = "PLOT " + number(repo) + "  /  " + summary(repo);
  heading.textContent = repo.name;
  const history = document.createElement("canvas");
  history.width = 260;
  history.height = 140;
  activity(history.getContext("2d"), repo, data.updated, 0, 0, 20);
  history.setAttribute("aria-hidden", "true");
  info.textContent =
    "Public activity · 90 days ending " + data.updated + ". GitHub returns a partial history.";
  dates.textContent = [repo.pushed && "Last push " + repo.pushed, repo.release && "Release " + repo.release]
    .filter(Boolean)
    .join(" · ");
  const stats = document.createElement("div"),
    text = document.createElement("div"),
    links = document.createElement("nav");
  text.append(info, dates);
  stats.append(history, text);
  links.append(link("View on GitHub ↗", profile + encodeURIComponent(repo.name)));
  if (repo.release) links.append(link("Releases ↗", profile + encodeURIComponent(repo.name) + "/releases"));
  const news = milestone(repo, data.updated);
  if (news) label.textContent += " · " + news;
  const project = projectLinks.get(repo.name);
  if (project) links.append(link("Visit project →", "#project/" + project));
  article.append(label, heading, stats, links);
  host.append(article);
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
export function repositoryGrid(scene, data, exhibits) {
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
    const color = tone(repo);
    const site = new T.Group();
    root.add(site);
    site.position.set(x, 0, z);
    const shell = new T.Group();
    site.add(shell);
    const body = block(shell, 0, 0, 0, 46, h, 46, color);
    const cap = block(shell, 0, h, 0, repo.fork ? 18 : 32, 10, 32, color);
    const bars = [];
    for (let j = 9; j < h; j += 10) {
      if (j > h - 24 && j < h - 7) bars.push(-21, j, 23.2, -12, j, 23.2, 12, j, 23.2, 21, j, 23.2);
      else bars.push(-21, j, 23.2, 21, j, 23.2);
      bars.push(23.2, j, 21, 23.2, j, -21);
    }
    const geom = new T.BufferGeometry();
    shell.add(new T.LineSegments(geom, new T.LineBasicMaterial({ color })));
    const mount = new T.Group();
    mount.position.set(0, h - 16, 23.6);
    mount.scale.setScalar(0.14);
    site.add(mount);
    const key = repoKey(repo);
    const beacon = active ? new T.Sprite(new T.SpriteMaterial()) : null;
    const label = exhibits.repository(
      mount,
      key,
      repo.name,
      accent(repo),
      (c) => {
        c.fillStyle = "#06141e";
        c.fillRect(0, 0, 768, 480);
        c.fillStyle = accent(repo);
        c.font = "bold 35px monospace";
        c.fillText("PLOT  " + number(repo) + "   /   " + (repo.language ?? "GitHub"), 44, 68, 680);
        c.fillStyle = "#ecfbfa";
        c.font = "bold 70px sans-serif";
        c.fillText(repo.name, 42, 172, 684);
        activity(c, repo, data.updated, 44, 212, 21);
        c.font = "32px sans-serif";
        c.fillStyle = accent(repo);
        c.fillText(summary(repo), 351, 260, 386);
        c.fillText(milestone(repo, data.updated) || data.updated, 351, 321, 386);
        c.fillText("Explore  ↗", 44, 435);
      },
      [body, cap, beacon].filter(Boolean),
    );
    // Reuse the sign for active rooftops on approach.
    if (beacon) {
      beacon.material.map = label.material.map;
      beacon.position.set(0, h + 32, 0);
      beacon.scale.set(96, 12, 1);
      site.add(beacon);
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) bars.push(side * (10 + j), h - 23, 23.4, side * (10 + j), h - 9, 23.4);
    }
    for (const y of [h - 24, h - 7]) bars.push(-12, y, 23.4, 12, y, 23.4);
    geom.setAttribute("position", new T.Float32BufferAttribute(bars, 3));
    if (active) signals.push(block(shell, 0, h + 10, 0, 3, 12, 3, color));
    const special = repo.name === "Cyberspace";
    if (special) code = compileTower(site, h);
    towers.push({ shell, mount, special, beacon });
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
    const distance = camera.position.distanceToSquared(root.position);
    for (const { shell, mount, special, beacon } of towers) {
      const phase = special ? T.MathUtils.smoothstep(u, 0.65, 1) : 1;
      shell.scale.y = Math.max(0.001, phase);
      mount.visible = phase > 0.97 && distance < 1200 ** 2;
      if (beacon) beacon.visible = mount.visible && (here || distance > 350 ** 2);
    }
  }
  return { tick, root, repos: data.repos };
}
