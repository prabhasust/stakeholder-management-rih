// Throwaway: lists every generated / answer-key / seed file that differs from the base once the pack version is made the same.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { it } from "vitest";

const walk = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
  const path = join(folder, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});

it("compares files", () => {
  const out: string[] = [];
  for (const root of ["data/synthetic/answer-key", "data/synthetic/generated", "data/synthetic/seeds", "data/synthetic/inputs", "data/synthetic/directory"]) {
    for (const file of walk(root)) {
      let base: string;
      try { base = execFileSync("git", ["show", `21d488b3:${file}`], { maxBuffer: 1e9 }).toString(); } catch { out.push(`NEW ${file}`); continue; }
      const cur = readFileSync(file, "utf8");
      const same = (text: string) => text.replaceAll("2.30.0", "2.31.0").replaceAll("GEN-009-R23", "GEN-009-R24");
      if (same(base) !== same(cur)) out.push(`DIFF ${file}`);
    }
  }
  console.log(out.join("\n"));
});
