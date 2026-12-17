// Throwaway: deep-compares answer keys with the base, ignoring pack version and sha256 strings.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { it } from "vitest";

const HASH = /^[0-9a-f]{64}$/;
function diff(base: unknown, cur: unknown, path: string, out: string[]): void {
  if (out.length > 6) return;
  if (typeof base === "string" && typeof cur === "string") { if (base !== cur && !(HASH.test(base) && HASH.test(cur))) out.push(`${path}: ${base.slice(0, 60)} => ${cur.slice(0, 60)}`); return; }
  if (Array.isArray(base) && Array.isArray(cur)) {
    if (base.length !== cur.length) out.push(`${path}: length ${base.length} => ${cur.length}`);
    for (let i = 0; i < Math.min(base.length, cur.length); i += 1) diff(base[i], cur[i], `${path}[${i}]`, out);
    return;
  }
  if (base && cur && typeof base === "object" && typeof cur === "object") {
    for (const key of new Set([...Object.keys(base), ...Object.keys(cur)])) diff((base as Record<string, unknown>)[key], (cur as Record<string, unknown>)[key], `${path}.${key}`, out);
    return;
  }
  if (base !== cur) out.push(`${path}: ${JSON.stringify(base)?.slice(0, 60)} => ${JSON.stringify(cur)?.slice(0, 60)}`);
}

it("lines", () => {
  const files = ["data/synthetic/answer-key/answer-key.json", "data/synthetic/answer-key/accountability-answer-key.json", "data/synthetic/answer-key/reports-answer-key.json", "data/synthetic/answer-key/register-answer-key.json", "data/synthetic/answer-key/access-answer-key.json", "data/synthetic/answer-key/access-change-answer-key.json", "data/synthetic/answer-key/writing-audit.json", "data/synthetic/answer-key/framework-answer-key.json", "data/synthetic/answer-key/admin-answer-key.json", "data/synthetic/generated/families-answer-key.json", "data/synthetic/generated/pre-migration-sys-006.json", "data/synthetic/seeds/sys-008.json"];
  for (const file of files) {
    const base = JSON.parse(execFileSync("git", ["show", `21d488b3:${file}`], { maxBuffer: 1e9 }).toString().replaceAll("2.30.0", "2.31.0"));
    const cur = JSON.parse(readFileSync(file, "utf8"));
    const out: string[] = [];
    diff(base, cur, "", out);
    console.log(file, "\n ", out.join("\n  "));
  }
});
