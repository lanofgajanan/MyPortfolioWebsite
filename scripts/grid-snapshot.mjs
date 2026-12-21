export function snapshot(owner, previous, repos, events, now) {
  if (!repos.length || !Array.isArray(events)) throw Error("Empty public data");
  const old = new Map(previous.repos.map((r) => [r.name, r]));
  const taken = new Set(previous.repos.map((r) => r.plot));
  function slot() {
    let i = 0;
    while (taken.has(i)) i++;
    taken.add(i);
    return i;
  }
  const today = now.toISOString().slice(0, 10);
  const cutoff = new Date(now - 90 * 86400000).toISOString().slice(0, 10);
  const grid = [];
  for (const repo of repos
    .filter((r) => r.private === false && r.visibility === "public" && r.owner.login === owner)
    .sort((a, b) => a.id - b.id)) {
    const { name, language, fork, archived } = repo;
    const days = new Set((old.get(name)?.days || []).filter((d) => d >= cutoff && d <= today));
    let published = old.get(name)?.release ?? null;
    for (const event of events) {
      if (event.public !== true || event.repo.name !== repo.full_name) continue;
      const date = event.created_at.slice(0, 10);
      if (date > today) continue;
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
  return { updated: today, repos: grid.sort((a, b) => a.plot - b.plot) };
}
