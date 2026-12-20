// F-022 T061, T062 (T-FENCE-01; FR-007, SC-001, NFR-RF-01, SIM-MCK-15): the access probe runs the eight issue and library read doors for each test
// user of the message library plan who may not open some issue or position, and no reply carries a hidden record's id or title.
// Early warning, never evidence (NFR-INT-11). NOT RUN while seed GEN-034 has no review record (a started system stops there); the same doors are
// swept in process by tests/security/f022-ring-fence.test.ts.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { messageLayout } from "../support/issue-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const PROBE_DOORS = ["issue-list", "issue-search", "issue-page", "issue-prefill", "library", "library-search", "position-page", "eligible-approvers"] as const;
const LEVELS = ["general", "sensitive", "restricted"];

/** Per user, up to three issues and three positions above the clearance the plan gives them: another scope, or a higher level. */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const { plan, issues, positions, userIds } = messageLayout();
  const hidden = new Map<string, RecordDoorTarget[]>();
  for (const [profile, { clearance }] of Object.entries(plan.testUserProfiles)) {
    if (Object.keys(clearance).length === 0) continue;
    const above = <T extends { scope: string; sensitivity: string }>(rows: T[]) => rows.filter((one) => LEVELS.indexOf(one.sensitivity) > LEVELS.indexOf(clearance[one.scope] ?? "")).slice(0, 3);
    const targets: RecordDoorTarget[] = [
      ...above(issues).map((one) => ({ table: "issue", id: one.id, phrases: [one.id, one.title], searchTerm: one.title.slice(0, 40), nameField: "title" })),
      ...above(positions).map((one) => ({ table: "position", id: one.id, phrases: [one.id, one.title], searchTerm: one.title.slice(0, 40), nameField: "title" })),
    ];
    if (targets.length > 0) hidden.set(userIds[profile], targets);
  }
  return hidden;
}

describe("T-FENCE-01 the access probe runs every issue and library read door (FR-007)", () => {
  it("nfr_rf_01 no issue or library read door gives a hidden issue's or position's id or title to any test user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [user, targets] of hiddenTargets()) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
    expect(users.length).toBeGreaterThan(2);
    // A run that never asks a door fails closed, so the system's own hidden interaction is asked of one user as well (the prefill door is asked with it).
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-f022-door-plan-")), "f022-door-plan.json");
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
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...PROBE_DOORS]));
    for (const door of PROBE_DOORS) {
      for (const { user } of users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
