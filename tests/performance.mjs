import assert from "node:assert/strict";
import { frameHistory } from "../city/metro/performance.js";

const history = frameHistory();
history.record(431.2, 0);
history.record(444, 888);
for (let i = 0; i < 300; i++) history.record(450 + i * 20, i < 280 ? 16 : 83);
assert.deepEqual(history.report(), {
  firstRenderMs: 431, frames: 300, medianMs: 16, p95Ms: 83, over50ms: 20,
});
history.clear();
assert.equal(history.report().frames, 0);
assert.equal(history.report().firstRenderMs, 431);
console.log("Verified bounded frame history, percentiles, clearing and startup timing.");
