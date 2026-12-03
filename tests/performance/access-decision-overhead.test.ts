// T101 (NFR-PERF-02, NFR-PERF-03; P-ACC-01): how much time the access settings read and the decision add to one
// request, over 200 simulated requests. There is no approved budget for this (page and search budgets are F-013's and
// F-036's), so the numbers are printed and written to a report labelled early warning, and never judged pass or fail.
// The store is an in-memory stand-in holding the seeded settings rows, so the time measured is the hub's own work
// (parse, check, accessOf, decideAction), not a network call.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { accessOf, decideAction } from "../../packages/access-model";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { seededSettingsStore, seededUsersWithGroups } from "../support/seeded-access-settings";

const REQUESTS = 200;
const REPORT_PATH = ".sim-output/performance/p-acc-01.json";

const percentile = (sorted: number[], fraction: number): number => sorted[Math.min(sorted.length - 1, Math.ceil(fraction * sorted.length) - 1)];

describe("P-ACC-01 time added by the settings read and the decision (early warning)", () => {
  it("measures 200 requests and writes the report, with no pass or fail threshold", async () => {
    const store = seededSettingsStore();
    const users = seededUsersWithGroups();
    const reader = createAccessSettingsReader();
    const durations: number[] = [];

    for (let request = 0; request < REQUESTS; request += 1) {
      const user = users[request % users.length];
      const started = performance.now();
      const read = await reader.read(store);
      // The seeded rows are complete, so every request times a real decision, not the fail-closed short cut.
      if (read.kind !== "complete") throw new Error(`the seeded settings should be complete, got ${read.kind}`);
      const access = accessOf(user.groupIds, read, user.hubUserId);
      decideAction(access, "view", { table: "srih_interactions", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false });
      durations.push(performance.now() - started);
    }

    const sorted = [...durations].sort((first, second) => first - second);
    const report = {
      test: "P-ACC-01",
      label: "early warning: simulated, in-memory store; no approved budget, not judged",
      requests: REQUESTS,
      medianMilliseconds: Number(percentile(sorted, 0.5).toFixed(3)),
      p95Milliseconds: Number(percentile(sorted, 0.95).toFixed(3)),
    };
    mkdirSync(".sim-output/performance", { recursive: true });
    writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
    console.info(`P-ACC-01 (early warning, simulated): median ${report.medianMilliseconds} ms, p95 ${report.p95Milliseconds} ms over ${REQUESTS} requests`);

    // What is checked is that the report was written with every measurement, never how fast it was.
    expect(durations).toHaveLength(REQUESTS);
    expect(JSON.parse(readFileSync(REPORT_PATH, "utf8"))).toMatchObject({ test: "P-ACC-01", requests: REQUESTS });
  });
});
