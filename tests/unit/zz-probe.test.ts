import { it } from "vitest";
import { readFileSync } from "node:fs";

it("probe", () => {
  const report = JSON.parse(readFileSync("zz-unit.json", "utf8")) as { numPassedTests: number; numFailedTests: number; testResults: Array<{ name: string; assertionResults: Array<{ status: string; fullName: string; failureMessages: string[] }> }> };
  const lines: string[] = [`passed ${report.numPassedTests} failed ${report.numFailedTests}`];
  for (const file of report.testResults) {
    const failed = file.assertionResults.filter((result) => result.status === "failed");
    if (failed.length === 0) continue;
    lines.push(`${file.name.replace(/.*worktrees\/F-022\//, "")} (${failed.length})`);
    for (const result of failed.slice(0, 2)) lines.push(`   - ${result.fullName.slice(0, 110)} :: ${result.failureMessages[0]?.split("\n")[0].slice(0, 160)}`);
  }
  throw new Error(lines.join("\n"));
});
