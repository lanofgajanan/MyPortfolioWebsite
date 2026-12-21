import { createServer } from "node:http";
import { randomInt, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { WebSocketServer } from "ws";

const day = 86400000;
export function visitors({
  origin,
  file,
  writable = false,
  capacity = 256,
  limit = 64,
  now = Date.now,
  fallback,
}) {
  if (!origin || new URL(origin).origin !== origin || !file) throw Error("Set PUBLIC_ORIGIN and STAR_DB");
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS stars(seq INTEGER PRIMARY KEY, slot INTEGER UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, expires INTEGER NOT NULL);
  `);
  const list = db.prepare("SELECT seq, slot FROM stars ORDER BY seq");
  const lookup = db.prepare("SELECT stars.* FROM stars JOIN receipts USING(seq) WHERE id=? AND expires>?");
  const prune = db.prepare("DELETE FROM receipts WHERE expires<=?");
  const writes = [];
  function place(id) {
    const time = now();
    prune.run(time);
    const saved = lookup.get(id, time);
    if (saved) return [200, saved];
    const used = new Set(list.all().map((row) => row.slot));
    if (used.size >= capacity) return [409];
    while (writes.length && writes[0] <= time - 60000) writes.shift();
    if (writes.length >= 10) return [429];
    const free = Array.from({ length: capacity }, (_, i) => i).filter((i) => !used.has(i));
    const slot = free[randomInt(free.length)];
    const seq = db.prepare("INSERT INTO stars(slot) VALUES(?)").run(slot).lastInsertRowid;
    db.prepare("INSERT INTO receipts VALUES(?,?,?)").run(id, seq, time + day);
    writes.push(time);
    return [201, { seq, slot }];
  }

  const server = createServer({ maxHeaderSize: 8192, requestTimeout: 10000 }, (req, res) => {
    if (fallback && !req.url.startsWith("/visitors/")) return fallback(req, res);
    const send = (status, value) => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(value ?? {}));
    };
    if (req.url !== "/visitors/stars") return send(404);
    if (req.headers.origin && req.headers.origin !== origin) return send(403);
    if (req.headers["transfer-encoding"] || Number(req.headers["content-length"] ?? 0) !== 0)
      return send(413);
    try {
      if (req.method === "GET") {
        const stars = list.all();
        return send(200, { stars, writable: writable && stars.length < capacity });
      }
      if (req.method !== "POST" || !writable) return send(405);
      if (req.headers.origin !== origin) return send(403);
      const id = req.headers["idempotency-key"];
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return send(400);
      db.exec("BEGIN IMMEDIATE");
      const result = place(id);
      db.exec("COMMIT");
      send(...result);
    } catch {
      if (db.isTransaction) db.exec("ROLLBACK");
      send(503);
    }
  });
  server.maxConnections = 128;
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 128, perMessageDeflate: false });
  const peers = new Map();
  let seq = 0;
  function broadcast(change) {
    const data = JSON.stringify({ ...change, seq: ++seq });
    for (const socket of peers.keys()) {
      if (socket.bufferedAmount > 32768) socket.terminate();
      else socket.send(data);
    }
  }
  server.on("upgrade", (req, socket, head) => {
    if (req.url !== "/visitors/metro-v1" || req.headers.origin !== origin || peers.size >= limit)
      return socket.destroy();
    sockets.handleUpgrade(req, socket, head, (ws) => {
      const peer = { id: randomUUID(), last: now(), moved: -Infinity, cell: null };
      peers.set(ws, peer);
      ws.send(
        JSON.stringify({
          self: peer.id,
          seq,
          lights: [...peers.values()].filter((p) => p.cell).map(({ id, cell }) => ({ id, cell })),
        }),
      );
      ws.on("error", () => ws.terminate());
      ws.on("close", () => {
        peers.delete(ws);
        if (peer.cell) broadcast({ id: peer.id, cell: null });
      });
      ws.on("message", (data, binary) => {
        if (binary || (now() - peer.last < 400 && peer.cell)) return ws.terminate();
        let cell;
        try {
          cell = JSON.parse(data);
        } catch {
          return ws.terminate();
        }
        if (cell === null && peer.cell) {
          peer.last = now();
          return;
        }
        if (
          !Array.isArray(cell) ||
          cell.length !== 3 ||
          !cell.every((n) => Number.isInteger(n) && Math.abs(n) <= 512)
        )
          return ws.terminate();
        peer.last = now();
        if (peer.last - peer.moved < 500) return;
        peer.moved = peer.last;
        peer.cell = cell;
        broadcast({ id: peer.id, cell });
      });
    });
  });
  let lastPrune = -Infinity;
  function sweep() {
    for (const [ws, peer] of peers) if (now() - peer.last >= 30000) ws.terminate();
    if (now() - lastPrune < 60000) return;
    lastPrune = now();
    try {
      prune.run(now());
    } catch {
      console.error("Receipt cleanup failed");
    }
  }
  sweep();
  const timer = setInterval(sweep, 1000).unref();
  server.on("close", () => {
    clearInterval(timer);
    db.close();
  });
  return {
    server,
    sweep,
    stop() {
      for (const ws of peers.keys()) ws.terminate();
      server.close();
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { PUBLIC_ORIGIN: origin, STAR_DB: file, STAR_WRITES, PORT } = process.env;
  visitors({ origin, file, writable: STAR_WRITES === "1" }).server.listen(Number(PORT || 4191), "127.0.0.1");
}
