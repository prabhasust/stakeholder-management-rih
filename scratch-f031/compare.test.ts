// Throwaway: compares every seed file of the base with the current one, item by item. Deleted before the round ends.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { it } from "vitest";

type Rec = { itemId: string; mockSeedForm: Record<string, unknown> };
it("compares seeds", () => {
  const out: Record<string, unknown> = {};
  for (const file of readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"))) {
    let base: { records: Rec[] };
    try { base = JSON.parse(execFileSync("git", ["show", `21d488b3:data/synthetic/seeds/${file}`], { maxBuffer: 1e9 }).toString()); } catch { continue; }
    const cur = JSON.parse(readFileSync(`data/synthetic/seeds/${file}`, "utf8")) as { records: Rec[] };
    if (!base.records || !cur.records) { if (JSON.stringify(base) !== JSON.stringify(cur)) out[file] = "whole file differs"; continue; }
    const baseById = new Map(base.records.map((r) => [r.itemId, r]));
    let changed = 0, added = 0;
    const columns = new Map<string, number>();
    for (const r of cur.records) {
      const b = baseById.get(r.itemId);
      if (!b) { added++; continue; }
      if (JSON.stringify(b) === JSON.stringify(r)) continue;
      changed++;
      for (const k of new Set([...Object.keys(r.mockSeedForm ?? {}), ...Object.keys(b.mockSeedForm ?? {})])) {
        if (JSON.stringify(b.mockSeedForm?.[k]) !== JSON.stringify(r.mockSeedForm?.[k])) columns.set(k, (columns.get(k) ?? 0) + 1);
      }
    }
    const removed = base.records.filter((r) => !cur.records.some((c) => c.itemId === r.itemId)).length;
    if (changed || added || removed) out[file] = { base: base.records.length, cur: cur.records.length, changed, added, removed, columns: Object.fromEntries(columns) };
  }
  console.log(JSON.stringify(out, null, 1));
});
