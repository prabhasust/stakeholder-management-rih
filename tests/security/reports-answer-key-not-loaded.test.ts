// F-027 T014 (T-KEY-02; FR-046, SYN-KEY-04): no product module opens the reports answer key. Static part: no source under
// the product folders names the key file or its folder. Run-time part: the files read while the reports mock starts and
// answers its three operations do not include the key.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { callReports, queryRows, REFRESHES_PATH, REPORT_PATH, startReportsMockAlone } from "../helpers/reports-mock-harness";

/** Every file path read through `node:fs` readFileSync in this test file. */
const opened = vi.hoisted((): string[] => []);
vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const readAndRecord = (...args: Parameters<typeof real.readFileSync>) => {
    opened.push(String(args[0]));
    return real.readFileSync(...args);
  };
  return { ...real, default: { ...real, readFileSync: readAndRecord }, readFileSync: readAndRecord };
});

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

  it("the mock reads no answer key while it starts and answers", async () => {
    opened.length = 0;
    const mock = await startReportsMockAlone();
    try {
      const viewer = FIXED_VIEWERS["V4-EXEC-RES"];
      expect((await callReports(mock, "GET", REPORT_PATH, { viewer })).status).toBe(200);
      expect((await queryRows(mock, "Interactions", { viewer })).status).toBe(200);
      expect((await callReports(mock, "GET", REFRESHES_PATH, { viewer })).status).toBe(200);
    } finally {
      await mock.close();
    }
    // The positive control: the trace does see the mock's reads, so an empty trace cannot pass.
    expect(opened.some((path) => path.endsWith("sys-008.json"))).toBe(true);
    expect(opened.filter((path) => FORBIDDEN.some((word) => path.includes(word)))).toEqual([]);
  });

  it("would notice a file that names the key", () => {
    expect("import key from '../../data/synthetic/answer-key/reports-answer-key.json'".includes(FORBIDDEN[0])).toBe(true);
  });
});
