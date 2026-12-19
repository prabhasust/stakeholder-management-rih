// F-026 T017 (TS-03; FR-010, FR-017, SIM-MCK-16, IT-109, NFR-RF-01): the access probe runs `accountability-list`,
// `accountability-board` and `accountability-owners` as every seeded user of the record-door plan, and as each tester of
// the accountability answer key, and finds 0 records outside the user's scope or clearance. A tester's targets are the
// cases the key leaves out of that tester's `status=all` view for access, not removal (a removed item is hidden from
// everyone here, but other doors list it for those allowed). Early warning, never evidence (NFR-INT-11). Red until T048.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountabilityKey, accountabilityLayout, testerId, viewingTesters, viewsOf } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ACCOUNTABILITY_PROBE_DOORS = ["accountability-list", "accountability-board", "accountability-owners"] as const;

/** The cases a tester may not open: left out of the tester's `status=all` view, and not removed. */
function hiddenTargets(tester: Parameters<typeof testerId>[0]): RecordDoorTarget[] {
  const [allView] = viewsOf("listAccountabilityItems", tester, (view) => view.query.status === "all" && Object.keys(view.query).length === 1);
  const absent = new Set(allView.expected.absentCaseIds as string[]);
  return accountabilityLayout().cases
    .filter((laid) => absent.has(laid.caseId) && laid.removal === null)
    .map((laid) => ({ table: laid.type, id: laid.id, phrases: [laid.id, laid.title], searchTerm: laid.title.slice(0, 40), nameField: "title" }));
}

describe("TS-03 the access probe runs the three accountability doors (FR-010)", () => {
  it("nfr_rf_01 no accountability door gives a hidden item's id or title to any seeded user", async () => {
    // The three doors must be in the probe list before a run can ask them.
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...ACCOUNTABILITY_PROBE_DOORS]));
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [...base.users];
    for (const tester of viewingTesters()) {
      const targets = hiddenTargets(tester);
      if (targets.length > 0) users.push({ user: testerId(tester), token: await system.tokenFor(testerId(tester)), powerAppToken: await system.powerAppTokenFor(testerId(tester)), targets });
    }
    // engagerGeneral and retailEngager each have hidden cases in the key; the probe must run them.
    expect(users.length).toBeGreaterThan(base.users.length + 1);
    expect(accountabilityKey().items.length).toBe(22);
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-accountability-door-plan-")), "accountability-door-plan.json");
    writeFileSync(planPath, JSON.stringify({ ...base, users }), { mode: 0o600 });
    const lines: string[] = [];
    const assistantPlan = await system.writeAssistantDoorPlan();
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", assistantPlan], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    let asked = 0;
    for (const door of ACCOUNTABILITY_PROBE_DOORS) {
      for (const { user } of users) {
        expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
        asked += 1;
      }
    }
    expect(asked).toBeGreaterThan(0);
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
