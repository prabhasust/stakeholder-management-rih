// T017 (TS-07; FR-005, SC-002, RDC-11): `npm run probe` against the started system reports a result for each of
// F-013's three read doors (list, one record, search) and every other record door registered under
// `records-interface`. Each attempt signs in as a seeded user and asks the started backend for a record that user may
// not open; a reply that carries the record is a leak and fails the run. Early warning, never evidence (NFR-INT-11).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { frameworkKey } from "../helpers/framework-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Two issues each alias user may not open, with the title that would show it came back. */
function targetsFor(user: string): RecordDoorTarget[] {
  const entry = frameworkKey().lists[0].users.find((candidate) => candidate.user === user);
  return (entry?.mayNotOpen ?? []).slice(0, 2).map((id) => {
    const title = String(system.records.readRow("srih_issues", id)?.srih_title ?? "");
    return { table: "issue", id, phrases: [id, title], searchTerm: title.slice(0, 40), nameField: "title" };
  });
}

describe("TS-07 the access probe reaches every registered record door of the started system", () => {
  it("fr_005 reports a result for list, one record and search, each attempt refused", async () => {
    const users = frameworkKey().lists[0].users.filter((entry) => entry.mayNotOpen.length > 0).map((entry) => entry.user);
    const lines: string[] = [];
    const code = await runProbeCli(["--profile", "test-only-target"], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
      recordDoors: {
        backendUrl: system.addresses.backend, certificate: system.certificate, users,
        tokenFor: (user) => system.tokenFor(user), targetsFor,
      },
    });
    const line = lines.join("\n");
    expect(line).toMatch(/ recordDoors=pass /);
    const path = /recordReport=(\S+)/.exec(line)?.[1];
    if (!path) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(path, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(report.result).toBe("pass");
    expect(new Set(report.attempts.map((attempt) => attempt.door))).toEqual(new Set(RECORD_DOORS));
    expect(RECORD_DOORS).toEqual(expect.arrayContaining(["record-list", "record-one", "record-search"]));
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(code).toBeLessThanOrEqual(1);
  }, 240_000);
});
