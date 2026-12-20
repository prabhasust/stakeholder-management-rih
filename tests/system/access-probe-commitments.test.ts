// F-021 T059 (TS-03; FR-017, FR-027, NFR-RF-01, SIM-MCK-15): the access probe runs the commitment read doors for each test
// user of the commitment plan who may not open some commitment, and no reply carries a hidden commitment's id or title.
// Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentLayout } from "../support/commitment-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const COMMITMENT_PROBE_DOORS = ["commitment-list", "commitment-board", "commitment-one", "commitment-summary", "commitment-removed"] as const;
const LEVELS = ["general", "sensitive", "restricted"];

/**
 * Per user, up to three commitments above the clearance the commitment plan gives them: another scope, or a higher
 * sensitivity. Users the plan gives no clearance at all are left out, as their rights come from elsewhere.
 */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const { plan, commitments, userIds } = commitmentLayout();
  const profiles = (plan as unknown as { testUserProfiles: Record<string, { clearance: Record<string, string> }> }).testUserProfiles;
  const hidden = new Map<string, RecordDoorTarget[]>();
  for (const [profile, { clearance }] of Object.entries(profiles)) {
    if (Object.keys(clearance).length === 0) continue;
    const above = commitments.filter((one) => one.removal === null && LEVELS.indexOf(one.sensitivity) > LEVELS.indexOf(clearance[one.scope] ?? ""));
    const targets = above.slice(0, 3).map((one) => (
      { table: "commitment" as const, id: one.id, phrases: [one.id, one.title], searchTerm: one.title.slice(0, 40), nameField: "title" }));
    if (targets.length > 0) hidden.set(userIds[profile], targets);
  }
  return hidden;
}

describe("TS-03 the access probe runs every commitment read door (FR-027)", () => {
  it("nfr_rf_01 no commitment read door gives a hidden commitment's id or title to any test user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [user, targets] of hiddenTargets()) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
    expect(users.length).toBeGreaterThan(2);
    // A run that never asks a door fails closed, so the system's own hidden interaction is asked of one user as well
    // (the interaction doors of F-016 are asked only about an interaction).
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-commitment-door-plan-")), "commitment-door-plan.json");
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
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...COMMITMENT_PROBE_DOORS]));
    for (const door of COMMITMENT_PROBE_DOORS) {
      for (const { user } of users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
