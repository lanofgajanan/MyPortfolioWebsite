import * as T from "three";

export function visitors({ scene, camera, reduced, invalidate, choices, notice }) {
  let enabled = false,
    socket,
    retry,
    tick,
    delay = 1000,
    status,
    joined = false;
  const peers = new Map();
  const lights = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0x84ffeb, fog: false }),
    64,
  );
  lights.count = 0;
  lights.frustumCulled = false;
  scene.add(lights);
  const matrix = new T.Matrix4();
  function frame(dt) {
    if (!peers.size) return;
    let i = 0;
    for (const { position, target } of peers.values()) {
      if (reduced.matches || position.distanceToSquared(target) < 0.1) position.copy(target);
      else {
        position.lerp(target, 1 - Math.exp(-10 * dt));
        invalidate();
      }
      const radius = Math.max(1, camera.position.distanceTo(position) * 0.006);
      lights.setMatrixAt(i++, matrix.makeScale(radius, radius, radius).setPosition(position));
    }
    lights.instanceMatrix.needsUpdate = true;
  }
  function update() {
    lights.count = peers.size;
    if (status)
      status.textContent = !enabled
        ? "Off"
        : !joined
          ? "Connecting…"
          : peers.size
            ? peers.size + " in the city"
            : "No other visitors";
    invalidate();
  }
  function disconnect() {
    clearTimeout(retry);
    clearInterval(tick);
    const old = socket;
    joined = false;
    socket = null;
    old?.close();
    peers.clear();
    update();
  }
  function connect() {
    disconnect();
    if (!enabled || document.hidden || !navigator.onLine) return;
    const ws = (socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/visitors/metro-v1",
    ));
    let self,
      seq,
      last,
      sent = 0;
    function send() {
      if (ws.readyState !== WebSocket.OPEN || ws.bufferedAmount) return;
      const cell = JSON.stringify(
        camera.position.toArray().map((n) => Math.max(-512, Math.min(512, Math.round(n / 64)))),
      );
      if (cell === last && performance.now() - sent < 10000) return;
      ws.send(cell === last ? "null" : cell);
      sent = performance.now();
      last = cell;
    }
    function apply({ id, cell }) {
      if (id === self) return;
      if (!cell) return peers.delete(id);
      const target = new T.Vector3(...cell).multiplyScalar(64);
      target.y += 48;
      peers.set(id, { position: peers.get(id)?.position ?? target.clone(), target });
    }
    ws.onmessage = (event) => {
      if (ws !== socket) return;
      const data = JSON.parse(event.data);
      if (data.self && !self) {
        self = data.self;
        joined = true;
        delay = 1000;
        data.lights.forEach(apply);
        send();
        tick = setInterval(send, 550);
      } else if (data.seq === seq + 1) apply(data);
      else return ws.close();
      seq = data.seq;
      update();
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      disconnect();
      if (delay === 1000) notice("Visitor lights unavailable · retrying");
      retry = setTimeout(connect, Math.min(30000, delay * (1 + Math.random() * 0.3)));
      delay = Math.min(30000, delay * 2);
    };
  }
  addEventListener("offline", disconnect);
  for (const type of ["online", "pageshow"]) addEventListener(type, connect);
  addEventListener("pagehide", disconnect);
  document.addEventListener("visibilitychange", connect);

  let stars = [],
    writable = false,
    pending = false,
    receipt,
    sky,
    chart,
    message,
    place;
  function draw() {
    const ctx = chart.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, chart.width, chart.height);
    const points = [];
    for (const { slot } of stars) {
      const angle = slot * 2.39996,
        r = Math.sqrt((slot + 1) / 257);
      const x = r * Math.cos(angle),
        y = r * Math.sin(angle);
      points.push(x * 22000, 36000 - y * 11000, -70000);
      ctx.fillStyle = slot % 3 ? "#bfffea" : "#ffe2a5";
      ctx.beginPath();
      ctx.arc(400 + 360 * x, 160 + 140 * y, 2 + (slot % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    if (!sky) {
      sky = new T.Points(
        new T.BufferGeometry(),
        new T.PointsMaterial({
          size: 2,
          sizeAttenuation: false,
          fog: false,
          color: 0xcffff2,
          depthWrite: false,
        }),
      );
      scene.add(sky);
    }
    sky.geometry.dispose();
    sky.geometry = new T.BufferGeometry();
    sky.geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    invalidate();
  }
  async function refresh() {
    const response = await fetch("/visitors/stars", { cache: "no-store", signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (!Array.isArray(data.stars) || data.stars.length > 256) throw Error();
    stars = data.stars;
    writable = data.writable;
    draw();
    message.textContent = stars.length + " of 256 stars" + (writable ? "" : " · read only");
  }
  async function request(write = false) {
    if (pending || !navigator.onLine) {
      if (!navigator.onLine) message.textContent = "Offline · no changes sent";
      return;
    }
    pending = true;
    place.disabled = true;
    message.textContent = write ? "Placing star…" : "Looking for stars…";
    try {
      if (!write) return await refresh();
      receipt ??= crypto.randomUUID();
      const response = await fetch("/visitors/stars", {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
        headers: { "Idempotency-Key": receipt },
      });
      if (!response.ok) {
        if (response.status === 409 || response.status === 405) writable = false;
        if (response.status >= 400 && response.status < 500) receipt = null;
        if (response.status === 409) return await refresh();
        if (response.status === 429) {
          message.textContent = "Too many stars at once · try again in a minute";
          return;
        }
        throw Error();
      }
      const data = await response.json();
      receipt = null;
      if (data.seq === stars.length + 1) {
        stars.push(data);
        writable = stars.length < 256;
        draw();
      } else if (data.seq > stars.length) {
        await refresh();
      }
      message.textContent = "Your star is in the constellation";
    } catch {
      message.textContent = receipt ? "Unconfirmed · retry the same star" : "Constellation unavailable";
    } finally {
      pending = false;
      place.disabled = !writable && !receipt;
      place.firstChild.textContent = receipt ? "Retry star" : "Leave a star";
    }
  }
  function constellation() {
    choices("Visitor constellation", [
      ["Leave a star", "Permanent · no text"],
      ["Refresh", "Check for new stars"],
    ]);
    const root = document.getElementById("choices");
    const buttons = root.querySelectorAll("button");
    place = buttons[0];
    place.onclick = () => request(true);
    buttons[1].onclick = () => request();
    chart = document.createElement("canvas");
    chart.width = 800;
    chart.height = 320;
    chart.style.width = "100%";
    message = document.createElement("p");
    message.setAttribute("role", "status");
    place.before(chart, message);
    draw();
    place.disabled = true;
    if (pending) message.textContent = "Waiting for confirmation…";
    request();
  }
  addEventListener("online", () => {
    if (chart?.closest("dialog[open]")) request();
  });
  function open() {
    choices("Visitors", [
      [
        enabled ? "Turn off lights" : "Join live lights",
        "",
        () => {
          enabled = !enabled;
          connect();
          notice(enabled ? "Sharing approximate location in the city" : "Visitor lights off");
        },
      ],
      ["Constellation", "View shared stars", constellation],
    ]);
    const root = document.getElementById("choices");
    status = root.querySelector("small");
    const note = document.createElement("p");
    note.textContent =
      "Live lights share your approximate position in this virtual city while the tab is visible. Positions expire within 30 seconds of losing contact. Stars are separate.";
    root.querySelector("button").before(note);
    update();
  }
  return { open, frame };
}
