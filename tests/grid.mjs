import assert from "node:assert/strict";
import { snapshot } from "../scripts/grid-snapshot.mjs";
import { parcel, milestone } from "../city/metro/grid.js";

const owner = "example";
const now = new Date("2026-12-21T18:00:00Z");
const repo = (id, name) => ({
  id, name, full_name: owner + "/" + name, owner: { login: owner }, private: false,
  visibility: "public", fork: false, archived: false, pushed_at: now.toISOString(),
});
const old = { repos: [{ name: "tower", plot: 7, days: ["2025-01-01", "2026-12-16"] }] };
const repos = [repo(2, "tower"), repo(1, "garden"), { ...repo(3, "hidden"), private: true }];
const event = { public: true, type: "ReleaseEvent", repo: { name: "example/tower" },
  created_at: now.toISOString(), payload: { title: "sensitive" } };
const data = snapshot(owner, old, repos, [event, event, { ...event, public: false,
  repo: { name: "example/garden" } }], now);
assert.deepEqual(data.repos.map((r) => [r.name, r.plot]), [["garden", 0], ["tower", 7]]);
const [garden, tower] = data.repos;
assert.deepEqual(tower.days, ["2026-12-16", "2026-12-21"]);
assert.deepEqual(garden.days, []);
assert.equal(milestone(tower, data.updated), "New release");
assert.equal(milestone({ ...tower, release: null }, data.updated), "Under construction");
assert.equal(milestone({ ...tower, archived: true }, data.updated), "");
assert.equal(milestone(tower, "2026-12-28"), "");
assert.equal(JSON.stringify(data).includes("sensitive"), false);
assert.deepEqual(snapshot(owner, data, repos.toReversed(), [], now), data);
assert.throws(() => snapshot(owner, data, [repos[2]], [], now));
const before = parcel(old.repos[0]), after = parcel(tower);
assert.ok(after.height > before.height && after.x === before.x && after.z === before.z);
console.log("Verified public filtering, plots, growth, release retention and teaser expiry.");
