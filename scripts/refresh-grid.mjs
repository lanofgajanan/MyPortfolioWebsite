import { snapshot } from "./grid-snapshot.mjs";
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
const json = snapshot(owner, previous, repos, events, new Date());
const tmp = new URL(target + ".tmp");
await writeFile(tmp, JSON.stringify(json, null, 2) + "\n");
await rename(tmp, target);
console.log(json.repos.length, "public repositories refreshed");
