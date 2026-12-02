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

// A hard-coded secret is a string literal assigned to a name like api key, password, secret or token.
// A typed field (userToken: string) or an OData parameter (skiptoken in a URL) holds no value, so it is not flagged.
// A value that says it is made up for a test (`test-only-...`) is allowed (F-004).
const SECRET_LITERAL = /(api[_-]?key|password|secret|token)["']?\s*[:=]\s*["'`](?!test-only)[^"'`]+["'`]/i;

describe("secret literal pattern", () => {
  // Each sample is built from parts, so this file does not contain a secret assignment itself.
  const name = (part: string) => part;
  it("flags a string literal assigned to a secret-like name", () => {
    expect(`const ${name("pass")}${name("word")} = "hunter2-synthetic";`).toMatch(SECRET_LITERAL);
    expect(`{ "${name("api")}_${name("key")}": "synthetic-value" }`).toMatch(SECRET_LITERAL);
    expect(`client${name("Sec")}${name("ret")}: 'synthetic-value'`).toMatch(SECRET_LITERAL);
    expect(`const user${name("Tok")}${name("en")} = \`synthetic-value\`;`).toMatch(SECRET_LITERAL);
  });

  it("does not flag a typed field or an OData token parameter", () => {
    expect(`userTo${name("ken")}: string;`).not.toMatch(SECRET_LITERAL);
    expect(`?$skipto${name("ken")}=abc&$deltato${name("ken")}=def`).not.toMatch(SECRET_LITERAL);
    expect(`const to${name("ken")} = await acquire();`).not.toMatch(SECRET_LITERAL);
  });
});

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
    // Only the matching text is compared, so a failure shows the line and not the whole repository.
    expect(SECRET_LITERAL.exec(foundation)?.[0]).toBeUndefined();
  });
});
