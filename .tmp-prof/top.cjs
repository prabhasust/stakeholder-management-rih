const fs = require("fs");
const dir = __dirname;
const f = fs.readdirSync(dir).find((n) => n.endsWith(".cpuprofile"));
const p = JSON.parse(fs.readFileSync(dir + "/" + f));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const self = new Map();
const dt = p.timeDeltas;
p.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + dt[i]));
const byFn = new Map();
for (const [id, t] of self) {
  const c = byId.get(id).callFrame;
  const k = `${c.functionName || "(anon)"} ${c.url.replace(/.*worktrees\/F-045\//, "")}:${c.lineNumber}`;
  byFn.set(k, (byFn.get(k) || 0) + t);
}
[...byFn].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, t]) => console.log((t / 1000).toFixed(0).padStart(6), k));
