// F-042 T031 (T-DIR-01; FR-019, FR-020, NFR-INT-06, NFR-SEC-D01, SIM-DIR-03): nothing of the three wider backends reaches the browser.
// The web app holds no address or port of the warehouse, the reference database or the reporting tool, or of their mocks, and calls
// the backend-for-frontend only. A regression guard: one case plants a forbidden name under apps/web to show the scan would find it.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WEB_ROOT = "apps/web";
const NOT_SOURCE = ["node_modules", "dist", "build", "coverage", "test-results"];
const SOURCE_FILE = /\.(ts|tsx|js|mjs|cjs|json|html|css)$/;
/** The connectors, the mocks, the three ports and the three environment settings of the addresses. */
const FORBIDDEN = [
  "connectors/data-warehouse", "connectors/reference-database", "connectors/reporting-tool", "mocks/data-warehouse", "mocks/reference-database", "mocks/reporting-tool",
  "127.0.0.1:3455", "127.0.0.1:3456", "127.0.0.1:3457", "localhost:3455", "localhost:3456", "localhost:3457",
  "CON24_ADDRESS", "CON25_ADDRESS", "CON26_ADDRESS", "urn:srih:mock:warehouse", "urn:srih:mock:database", "urn:srih:mock:reporting",
];

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return NOT_SOURCE.includes(entry.name) ? [] : sourceFiles(join(folder, entry.name));
    return SOURCE_FILE.test(entry.name) ? [join(folder, entry.name)] : [];
  });
}
const webSource = () => sourceFiles(WEB_ROOT).map((path) => ({ path, text: readFileSync(path, "utf8") }));
const findings = (files: Array<{ path: string; text: string }>): string[] =>
  files.flatMap((file) => FORBIDDEN.filter((name) => file.text.includes(name)).map((name) => `${file.path}: ${name}`));

describe("T-DIR-01 the web app and the three wider backends", () => {
  it("names no address, port, audience or folder of them in its source", () => {
    const files = webSource();
    expect(files.length).toBeGreaterThan(20);
    expect(findings(files)).toEqual([]);
  });

  it("would be caught: a planted address of the warehouse mock is found", () => {
    const planted = join(WEB_ROOT, "zz-planted-for-wider-isolation.json");
    writeFileSync(planted, JSON.stringify({ planted: "https://127.0.0.1:3455" }));
    try {
      expect(findings(webSource())).toEqual([`${planted}: 127.0.0.1:3455`]);
    } finally {
      rmSync(planted, { force: true });
    }
  });
});
