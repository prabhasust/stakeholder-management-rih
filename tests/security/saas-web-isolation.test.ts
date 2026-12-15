// F-041 T034: T-WEB-01, nothing of the SaaS integration reaches the browser (FR-018, NFR-ARC-11, SIM-DIR-03; IT-44).
// A regression guard: one case plants a forbidden name under apps/web to show the scan would find it.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

const WEB_ROOT = "apps/web";
const NOT_SOURCE = ["node_modules", "dist", "build", "coverage", "test-results"];
const SOURCE_FILE = /\.(ts|tsx|js|mjs|cjs|json|html|css)$/;
/** The connector, the domain, the mock, the entry point, the mock's port and the two secret names. */
const FORBIDDEN_IN_SOURCE = [
  "connectors/saas-product", "packages/saas-domain", "mocks/saas-product", "/webhooks/saas", "3448", "saas-service-key", "saas-webhook-secret",
];
// A four-digit port can turn up by chance in minified code, so the bundle is searched for the names only.
const FORBIDDEN_IN_BUNDLE = ["saas-service-key", "saas-webhook-secret", "/webhooks/saas"];

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return NOT_SOURCE.includes(entry.name) ? [] : sourceFiles(join(folder, entry.name));
    return SOURCE_FILE.test(entry.name) ? [join(folder, entry.name)] : [];
  });
}

const findings = (files: Array<{ path: string; text: string }>, forbidden: readonly string[]): string[] =>
  files.flatMap((file) => forbidden.filter((name) => file.text.includes(name)).map((name) => `${file.path}: ${name}`));

const webSource = () => sourceFiles(WEB_ROOT).map((path) => ({ path, text: readFileSync(path, "utf8") }));

let built: Array<{ path: string; text: string }>;
beforeAll(async () => {
  built = readBuiltFiles(await buildWebApp());
}, 120_000);

describe("T-WEB-01 the web app and the SaaS integration", () => {
  it("names nothing of it in its source", () => {
    const files = webSource();

    expect(files.length).toBeGreaterThan(20);
    expect(findings(files, FORBIDDEN_IN_SOURCE)).toEqual([]);
  });

  it("holds none of it in the built bundle", () => {
    expect(built.some((file) => file.path.endsWith(".js"))).toBe(true);
    expect(findings(built, FORBIDDEN_IN_BUNDLE)).toEqual([]);
  });

  it("would be caught: a planted entry point address is found", () => {
    const planted = join(WEB_ROOT, "zz-planted-for-saas-isolation.json");
    writeFileSync(planted, JSON.stringify({ planted: "/webhooks/saas" }));
    try {
      expect(findings(webSource(), FORBIDDEN_IN_SOURCE)).toEqual([`${planted}: /webhooks/saas`]);
    } finally {
      rmSync(planted, { force: true });
    }
  });
});
