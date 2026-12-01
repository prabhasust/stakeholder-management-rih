// Secret and real-data scan for F-001 under T041.
import { spawnSync } from "node:child_process";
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

// F-004, T127 (FR-013, NFR-SEC-A06, NFR-ARC-11; threat T-18, T-25): the new folders hold no secret, key or credential
// value, and nothing under .local/ (the local certificate and key) is tracked.
describe("F-004 secret scan", () => {
  const folders = ["apps", "services", "connectors/entra-directory", "mocks/identity", "tests"];
  const scanned = () => folders.flatMap((folder) => readTextFiles(folder));

  it("holds no private key block and no signed token", () => {
    for (const text of scanned()) {
      expect(/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)).toBe(false);
      expect(/eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/.test(text)).toBe(false);
    }
  });

  it("holds no credential value for the connector, except values that say they are made up for a test (`test-only-...`)", () => {
    const real = /client_secret["']?\s*[:=]\s*["'](?!test-only)[A-Za-z0-9+/_-]{24,}["']/i;
    for (const text of scanned()) expect(real.test(text)).toBe(false);
  });

  it("tracks no file under .local/", () => {
    const run = spawnSync("git", ["ls-files", ".local"], { encoding: "utf8" });
    expect(run.stdout.trim()).toBe("");
  });
});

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
    // F-004 narrowed this from any assignment to a name like `token` or `secret` to one given a text value. The old
    // form also flagged every variable called `token` in the new sign-in code; what it exists to find is a value
    // written into the code (a key in quotes), and that is still found.
    // Only the matching text is compared, so a failure shows the line and not the whole repository.
    expect(/(api[_-]?key|password|secret|token)\s*[:=]\s*["'`](?!test-only)[^"'`\s]{6,}["'`]/i.exec(foundation)?.[0]).toBeUndefined();
  });
});
