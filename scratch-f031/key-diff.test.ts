// Throwaway: the paths where the register answer key differs from the test's base commit.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { it } from "vitest";

const diff = (a: unknown, b: unknown, path: string, out: string[]) => {
  if (out.length > 25) return;
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${path} length ${a.length} -> ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i += 1) diff(a[i], b[i], `${path}[${i}]`, out);
  } else if (a && b && typeof a === "object" && typeof b === "object") {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) diff((a as never)[key], (b as never)[key], `${path}.${key}`, out);
  } else out.push(`${path}: ${JSON.stringify(a)?.slice(0, 80)} -> ${JSON.stringify(b)?.slice(0, 80)}`);
};

it("diffs", () => {
  const out: string[] = [];
  const base = JSON.parse(execFileSync("git", ["show", "21d488b3:data/synthetic/answer-key/register-answer-key.json"], { maxBuffer: 1e9 }).toString());
  const now = JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8"));
  diff(base, now, "", out);
  console.log(out.join("\n"));
});
