import fs from "node:fs";
const s = JSON.parse(fs.readFileSync("data/synthetic/seeds/sys-006.json", "utf8"));
const by = {};
for (const r of s.records) { const e = r.mockSeedForm["@srih.entitySet"] ?? "?"; by[e] = (by[e] ?? 0) + 1; }
console.log(s.packVersion, Object.keys(s), by);
const ints = s.records.filter((r) => r.mockSeedForm["@srih.entitySet"] === "srih_interactions");
const st = {};
for (const r of ints) { const k = r.mockSeedForm.srih_status; st[k] = (st[k] ?? 0) + 1; }
console.log(st);
console.log(ints.filter((r) => r.mockSeedForm.srih_status === "draft").map((r) => r.itemId).join(","));
const ids = new Set(ints.map((r) => r.itemId));
console.log(ids.size, ints.length);
console.log(JSON.stringify(ints.find((r) => r.itemId === "INT-001")));
console.log(JSON.stringify(ints.find((r) => r.itemId.startsWith("PACK-INT-003"))));
