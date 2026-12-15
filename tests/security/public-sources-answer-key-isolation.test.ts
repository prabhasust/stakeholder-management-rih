// T067 (FR-026, SYN-KEY-04; T-KEY-03, US5-5): the answer key is for tests only. dependency-cruiser, run with the rule held in
// this feature's own fixture (`.dependency-cruiser.cjs` is not edited), finds no import of the answer key from `mocks/`,
// `connectors/`, `services/` or `apps/`, over a non-zero count of modules, and it reports an import that is planted.
// The check passes when written: the mocks and connectors are already built and import no key. The planted case is the
// proof that the rule can fail. Synthetic data only.
import type { IFlattenedRuleSet } from "dependency-cruiser";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RULE_FILE = "tests/fixtures/public-sources/answer-key-rule.cjs";
const RULE_NAME = "answer-key-is-never-imported-by-product-or-mock-code";
const PRODUCT_AND_MOCK_FOLDERS = ["mocks", "connectors", "services", "apps"];

interface Violation {
  from: string;
  to: string;
  rule: { name: string };
}
interface CruiseSummary {
  totalCruised: number;
  violations: Violation[];
}

async function ruleSet(): Promise<IFlattenedRuleSet> {
  const loaded = await import(/* @vite-ignore */ join(process.cwd(), RULE_FILE));
  return loaded.default ?? loaded;
}

async function cruiseWithTheRule(folders: string[], options: { baseDir?: string; repository: boolean }): Promise<CruiseSummary> {
  const { cruise } = await import("dependency-cruiser");
  const { output } = await cruise(folders, {
    validate: true,
    ruleSet: await ruleSet(),
    tsPreCompilationDeps: true,
    exclude: { path: "node_modules" },
    ...(options.baseDir ? { baseDir: options.baseDir } : {}),
    ...(options.repository ? { tsConfig: { fileName: "tsconfig.json" } } : {}),
  });
  return (output as { summary: CruiseSummary }).summary;
}

describe("T-KEY-03 nothing that is a mock, a connector, a service or the web app imports the answer key (FR-026)", () => {
  it("fr_026 the rule is in the fixture and names the four folders", async () => {
    const rule = ((await ruleSet()).forbidden ?? []).find((candidate) => candidate.name === RULE_NAME);

    expect(rule?.severity).toBe("error");
    for (const folder of PRODUCT_AND_MOCK_FOLDERS) expect(JSON.stringify(rule?.from)).toContain(folder);
  });

  it("fr_026 over the repository's own code the rule finds no import of the key, and the module count is not zero", async () => {
    const summary = await cruiseWithTheRule(PRODUCT_AND_MOCK_FOLDERS, { repository: true });

    // A tool that reads no files would also report nothing wrong, so the count is part of the check.
    expect(summary.totalCruised).toBeGreaterThan(100);
    expect(summary.violations.filter((violation) => violation.rule.name === RULE_NAME)
      .map((violation) => `${violation.from} -> ${violation.to}`)).toEqual([]);
  }, 180_000);

  it("fr_026 an import of the key planted in a mock is reported by the same rule", async () => {
    const folder = mkdtempSync(join(tmpdir(), "f037-key-rule-"));
    try {
      mkdirSync(join(folder, "mocks"), { recursive: true });
      mkdirSync(join(folder, "data", "synthetic"), { recursive: true });
      writeFileSync(join(folder, "data", "synthetic", "public-sources-answer-key.ts"), "export const key = [];\n");
      writeFileSync(join(folder, "mocks", "planted.ts"), 'import { key } from "../data/synthetic/public-sources-answer-key";\nexport const used = key;\n');

      const summary = await cruiseWithTheRule(["mocks"], { baseDir: folder, repository: false });

      expect(summary.totalCruised).toBeGreaterThan(0);
      expect(summary.violations.map((violation) => [violation.rule.name, violation.from, violation.to])).toEqual([
        [RULE_NAME, "mocks/planted.ts", "data/synthetic/public-sources-answer-key.ts"],
      ]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
