import * as T from "three";
import { stops } from "./routes.js";

export function routeMap(canvas, camera, network, select) {
  const context = canvas.getContext("2d");
  const streets = document.createElement("canvas"),
    g = streets.getContext("2d");
  const vec = new T.Vector3();
  let hits = [],
    full,
    rect,
    wasMoving = false;
  function project(x, z, y = 0) {
    if (full) {
      vec.set(x, y, z).project(camera);
      return [((vec.x + 1) * canvas.width) / 2, ((1 - vec.y) * canvas.height) / 2];
    }
    return [canvas.width * (0.39 + x / 24900), canvas.height * (0.48 + z / 17400)];
  }
  function redraw() {
    rect = canvas.getBoundingClientRect();
    canvas.width = streets.width = Math.max(1, Math.round(rect.width * 2));
    canvas.height = streets.height = Math.max(1, Math.round(rect.height * 2));
    const { edges, nodes } = network;
    for (const kind of ["street", "avenue"]) {
      g.strokeStyle = kind === "street" ? "#e2fffe66" : "#ffffff";
      g.lineWidth = kind === "street" ? 1 : 2;
      g.beginPath();
      for (const e of edges) {
        if (e.kind !== kind || e.walkOnly) continue;
        const a = nodes[e.a],
          b = nodes[e.b];
        g.moveTo(...project(a.x, a.z, a.y));
        g.lineTo(...project(b.x, b.z, b.y));
      }
      g.stroke();
    }
  }
  function draw(index, satellite, moving) {
    if (!canvas.clientWidth) return;
    if (
      !rect ||
      full !== satellite ||
      canvas.clientWidth !== Math.round(rect.width) ||
      canvas.clientHeight !== Math.round(rect.height) ||
      (satellite && (moving || wasMoving))
    ) {
      full = satellite;
      redraw();
    }
    wasMoving = moving;
    const ctx = context;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(streets, 0, 0);
    hits = stops.map(({ eye: [x, y, z] }) => project(x, z, y));
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 5;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff95";
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    for (const [x, y] of hits) ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    const used = [];
    hits.forEach(([x, y], i) => {
      ctx.fillStyle = i === index ? "#ffae61" : "white";
      ctx.beginPath();
      ctx.arc(x, y, full ? 8 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (!full) return;
      const name = stops[i].title;
      ctx.font = "600 27px system-ui";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#03131c";
      const left = Math.max(6, Math.min(x + 14, canvas.width - ctx.measureText(name).width - 8));
      let top = y - 11;
      while (used.some(([a, b]) => Math.abs(a - left) < 200 && Math.abs(b - top) < 41)) top += 44;
      used.push([left, top]);
      ctx.strokeText(name, left, top);
      ctx.fillText(name, left, top);
      if (top !== y - 11) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = "white";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(left, top);
        ctx.stroke();
      }
    });
    if (!full) {
      const { x, z } = camera.position,
        dir = camera.getWorldDirection(vec);
      ctx.save();
      ctx.translate(...project(x, z));
      ctx.rotate(Math.atan2(dir.x, -dir.z));
      ctx.fillStyle = "#97f2e0";
      ctx.strokeStyle = "#051c21";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(12, 13);
      ctx.lineTo(0, 8);
      ctx.lineTo(-12, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    canvas.onclick = (e) => {
      const [x, y] = [e.offsetX * 2, e.offsetY * 2];
      const nearest = hits
        .map(([a, b], i) => ({ i, d: Math.hypot(a - x, b - y) }))
        .sort((a, b) => a.d - b.d)[0];
      if (full) {
        const text = used.findIndex(
          ([a, b], i) => x >= a && x < a + ctx.measureText(stops[i].title).width && y > b - 33 && y < b + 10,
        );
        if (text >= 0) return select(text);
      }
      if (nearest?.d < 60) select(nearest.i);
    };
  }
  return draw;
}
