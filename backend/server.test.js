import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { WebSocket } from "ws";
import { visitors } from "./server.js";

const origin = "https://portfolio.example";
async function start(t, options = {}) {
  const app = visitors({ origin, file: ":memory:", writable: true, ...options });
  app.server.listen(0, "127.0.0.1");
  await once(app.server, "listening");
  t.after(() => {
    if (app.server.listening) app.stop();
  });
  const host = "127.0.0.1:" + app.server.address().port;
  return {
    ...app,
    connect: (from = origin) => new WebSocket("ws://" + host + "/visitors/metro-v1", { origin: from }),
    stars: (id, from = origin) =>
      fetch(
        "http://" + host + "/visitors/stars",
        id ? { method: "POST", headers: { origin: from, "Idempotency-Key": id } } : {},
      ),
  };
}
const read = async (ws) => JSON.parse((await once(ws, "message"))[0]);
test("snapshots, movement, close, expiry and room limit", { timeout: 5000 }, async (t) => {
  let time = 0;
  const app = await start(t, { now: () => time, limit: 2 });
  await once(app.connect("https://wrong.example"), "error");
  const a = app.connect(),
    first = await read(a);
  assert.deepEqual(first.lights, []);
  a.send("[1,2,3]");
  const update = await read(a);
  const b = app.connect(),
    snapshot = await read(b);
  assert.deepEqual(snapshot.lights, [{ id: first.self, cell: [1, 2, 3] }]);
  assert.equal(snapshot.seq, update.seq);
  await once(app.connect(), "error");
  time += 550;
  a.send("[2,2,3]");
  assert.deepEqual(await read(b), { id: first.self, seq: update.seq + 1, cell: [2, 2, 3] });
  a.close();
  assert.equal((await read(b)).cell, null);
  time += 30000;
  app.sweep();
  await once(b, "close");
  assert.deepEqual((await read(app.connect())).lights, []);
});
test("reject malformed or oversized movement", { timeout: 5000 }, async (t) => {
  const app = await start(t);
  for (const value of ["[999,0,0]", '{"text":"no"}', "x".repeat(256)]) {
    const ws = app.connect();
    await read(ws);
    ws.send(value);
    await once(ws, "close");
  }
});
test("lost response, concurrent retry, restart, full and read-only", async (t) => {
  const dir = mkdtempSync(tmpdir() + "/portfolio-stars-");
  t.after(() => rmSync(dir, { recursive: true }));
  const file = dir + "/stars.db";
  const a = await start(t, { file, capacity: 1 });
  assert.equal((await a.stars("bad")).status, 400);
  const id = crypto.randomUUID();
  assert.equal((await a.stars(id, "https://wrong.example")).status, 403);
  await a.stars(id);
  const retries = await Promise.all([a.stars(id), a.stars(id)]);
  for (const res of retries) assert.deepEqual(await res.json(), { seq: 1, slot: 0 });
  assert.equal((await a.stars(crypto.randomUUID())).status, 409);
  a.stop();
  await once(a.server, "close");
  const b = await start(t, { file, writable: false });
  assert.deepEqual(await (await b.stars()).json(), { stars: [{ seq: 1, slot: 0 }], writable: false });
  assert.equal((await b.stars(id)).status, 405);
});
test("write budget resets and retry receipts expire", async (t) => {
  let time = 0;
  const app = await start(t, { now: () => time });
  const first = crypto.randomUUID();
  assert.equal((await app.stars(first)).status, 201);
  for (let i = 1; i < 10; i++) assert.equal((await app.stars(crypto.randomUUID())).status, 201);
  assert.equal((await app.stars(crypto.randomUUID())).status, 429);
  assert.equal((await app.stars(first)).status, 200);
  time += 86400000;
  app.sweep();
  assert.equal((await app.stars(first)).status, 201);
  const { stars } = await (await app.stars()).json();
  assert.equal(new Set(stars.map((s) => s.slot)).size, 11);
});
