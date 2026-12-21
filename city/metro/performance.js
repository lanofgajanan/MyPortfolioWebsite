// Keep only the last 300 rendered frame intervals. Read percentiles on demand.
export function frameHistory() {
  const samples = new Float32Array(300);
  let count = 0, first;
  return {
    record(now, interval) {
      first ??= now;
      if (interval > 0) samples[count++ % samples.length] = interval;
    },
    clear() { count = 0; },
    report() {
      const times = samples.slice(0, count).sort();
      const percentile = (p) => Math.round(times[Math.ceil(times.length * p) - 1]);
      return {
        firstRenderMs: Math.round(first ?? 0),
        frames: times.length,
        medianMs: times.length ? percentile(0.5) : null,
        p95Ms: times.length ? percentile(0.95) : null,
        over50ms: times.filter((ms) => ms > 50).length,
      };
    },
  };
}
