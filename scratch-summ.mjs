import { readFileSync } from "node:fs";
const r = JSON.parse(readFileSync(process.argv[2] ?? "/tmp/r.json", "utf8"));
console.log(`tests: total ${r.numTotalTests}, passed ${r.numPassedTests}, failed ${r.numFailedTests}, pending ${r.numPendingTests}`);
for (const f of r.testResults) {
  const bad = f.assertionResults.filter((a) => a.status === "failed");
  if (bad.length === 0 && f.status !== "failed") continue;
  console.log(`FILE ${f.name.replace(process.cwd() + "/", "")} (${bad.length} failed)`);
  if (bad.length === 0) console.log("  suite error: " + String(f.message).slice(0, 300));
  for (const a of bad.slice(0, 6)) console.log(`  - ${a.fullName.slice(0, 150)}\n      ${String(a.failureMessages[0] ?? "").split("\n")[0].slice(0, 250)}`);
}
