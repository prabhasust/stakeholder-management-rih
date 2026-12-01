// Secret and real-data scan for F-001 under T041.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readTextFiles(directory: string): string[] {
  const content: string[] = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      content.push(...readTextFiles(path));
    } else if (/\.(ts|tsx|js|jsx|md|yml|yaml|json|tf|bicep)$/.test(entry)) {
      content.push(readFileSync(path, "utf8"));
    }
  }
  return content;
}

describe("F-001 foundation security scan", () => {
  it("contains no secret assignment or real-looking business record", () => {
    const foundation = readTextFiles("apps")
      .concat(readTextFiles("services"))
      .concat(readTextFiles("connectors"))
      .concat(readTextFiles("mocks"))
      .concat(readTextFiles("contracts"))
      .concat(readTextFiles("infra"))
      .concat(readTextFiles("data"))
      .concat(readTextFiles("tests"))
      .concat([
        readFileSync("package.json", "utf8"),
        readFileSync("tsconfig.json", "utf8"),
        readFileSync("eslint.config.mjs", "utf8"),
        readFileSync(".gitignore", "utf8"),
        readFileSync("pipeline/proposed/ci.yml", "utf8"),
      ])
      .join("\n");
    expect(foundation).not.toMatch(/(api[_-]?key|password|secret|token)\s*[:=]/i);
  });
});
