import { readFileSync } from "node:fs";
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8"));
for (const es of process.argv.slice(2)) {
  const rows = seed.records.filter((r) => r.mockSeedForm["@srih.entitySet"] === es);
  const r = rows[0];
  console.log("==", es, rows.length);
  console.log(JSON.stringify({ itemId: r.itemId, scope: r.scope, sensitivity: r.sensitivity, dataClass: r.dataClass, dateOffset: r.dateOffset, resp: r.responsiblePersonId, f: r.mockSeedForm }).slice(0, 1600));
}
