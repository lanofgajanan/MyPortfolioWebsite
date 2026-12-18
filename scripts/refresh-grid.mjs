// Only unauthenticated public endpoints, even inside CI. Never publish event payloads.
import { readFile, writeFile, rename } from "node:fs/promises";
const owner = "lanofgajanan";
const target = new URL("../city/metro/grid.json", import.meta.url);
const previous = await readFile(target, "utf8").then(JSON.parse, (e) => {
  if (e.code !== "ENOENT") throw e;
  return { repos: [] };
});
async function get(path) {
  const response = await fetch("https://api.github.com/users/" + owner + path, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Megacity-public-grid" },
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw new Error("Public GitHub refresh failed (" + response.status + ")");
  return response.json();
}
const [repos, events] = await Promise.all([
  get("/repos?type=owner&per_page=100"),
  get("/events/public?per_page=100"),
]);
if (!repos.length || !Array.isArray(events)) throw Error("Empty public data");
const old = new Map(previous.repos.map((r) => [r.name, r]));
const taken = new Set(previous.repos.map((r) => r.plot));
function slot() {
  let i = 0;
  while (taken.has(i)) i++;
  taken.add(i);
  return i;
}
const now = new Date();
const cutoff = new Date(now - 90 * 86400000).toISOString().slice(0, 10);
const grid = [];
for (const repo of repos
  .filter((r) => r.private === false && r.visibility === "public" && r.owner.login === owner)
  .sort((a, b) => a.id - b.id)) {
  const { name, language, fork, archived } = repo;
  const days = new Set((old.get(name)?.days || []).filter((d) => d >= cutoff));
  let published = old.get(name)?.release ?? null;
  for (const event of events) {
    if (!event.public || event.repo.name !== repo.full_name) continue;
    const date = event.created_at.slice(0, 10);
    if (date >= cutoff) days.add(date);
    if (event.type === "ReleaseEvent" && (!published || date > published)) published = date;
  }
  grid.push({
    name,
    plot: old.get(name)?.plot ?? slot(),
    language,
    fork,
    archived,
    pushed: repo.pushed_at?.slice(0, 10),
    days: [...days].sort(),
    release: published,
  });
}
if (!grid.length) throw Error("Refusing to replace the last snapshot with no public repositories");
const json = { updated: now.toISOString().slice(0, 10), repos: grid.sort((a, b) => a.plot - b.plot) };
const tmp = new URL(target + ".tmp");
await writeFile(tmp, JSON.stringify(json, null, 2) + "\n");
await rename(tmp, target);
console.log(grid.length, "public repositories refreshed");
