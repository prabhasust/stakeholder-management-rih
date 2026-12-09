// F-027 T014 (T-KEY-02; FR-046, SYN-KEY-04): no product module opens the reports answer key. Static part: no source under
// the product folders names the key file or its folder. The run-time trace while the started reports mock answers
// calls waits for T021 (the mock) and is added there.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PRODUCT_FOLDERS = ["apps", "services", "connectors", "mocks", "packages"];
const FORBIDDEN = ["reports-answer-key", "answer-key/"];

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    if (name === "node_modules" || name === "dist") return [];
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|mjs|json)$/.test(name) ? [path] : [];
  });
}

describe("T-KEY-02 no product source names the reports answer key", () => {
  it.each(PRODUCT_FOLDERS)("%s has sources to check, and none names the key", (folder) => {
    const files = sourceFiles(folder);
    expect(files.length, `${folder} must hold files, or this test checks nothing`).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const word of FORBIDDEN) expect(text.includes(word), `${file} names ${word}`).toBe(false);
    }
  });

  it("would notice a file that names the key", () => {
    expect("import key from '../../data/synthetic/answer-key/reports-answer-key.json'".includes(FORBIDDEN[0])).toBe(true);
  });
});
