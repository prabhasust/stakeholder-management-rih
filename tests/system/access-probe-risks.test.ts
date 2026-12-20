// F-023 T024 (TS-03; FR-019, FR-025, NFR-RF-01, SIM-MCK-15): the access probe runs the six risk read doors for each
// test user of the risk plan who may not open some risk, and no reply carries a hidden risk's id or title.
// Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { riskLayout } from "../support/risk-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const RISK_PROBE_DOORS = ["risk-list", "risk-matrix", "risk-escalated", "risk-settings", "risk-contact-list", "risk-page"] as const;

const LEVELS = ["general", "sensitive", "restricted"];

/**
 * Per user, up to three risks above the clearance the risk plan gives them: another scope, or a higher sensitivity.
 * Users the plan gives no clearance at all are left out, as their rights come from elsewhere.
 */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const { plan, risks, userIds } = riskLayout();
  const profiles = (plan as unknown as { testUserProfiles: Record<string, { clearance: Record<string, string> }> }).testUserProfiles;
  const hidden = new Map<string, RecordDoorTarget[]>();
  for (const [profile, { clearance }] of Object.entries(profiles)) {
    if (Object.keys(clearance).length === 0) continue;
    const above = risks.filter((risk) => LEVELS.indexOf(risk.sensitivity) > LEVELS.indexOf(clearance[risk.scope] ?? ""));
    const targets = above.slice(0, 3).map((risk) => (
      { table: "risk" as const, id: risk.id, phrases: [risk.id, risk.title], searchTerm: risk.title.slice(0, 40), nameField: "title" }));
    if (targets.length > 0) hidden.set(userIds[profile], targets);
  }
  return hidden;
}

describe("TS-03 the access probe runs every risk read door (FR-019)", () => {
  it("nfr_rf_01 no risk read door gives a hidden risk's id or title to any test user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [user, targets] of hiddenTargets()) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
    expect(users.length).toBeGreaterThan(2);
    // F-016's two doors by interaction id are asked only about an interaction, and a run that never asks a door fails
    // closed, so one user's hidden interaction from the system's own plan is asked as well.
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-risk-door-plan-")), "risk-door-plan.json");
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
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...RISK_PROBE_DOORS]));
    for (const door of RISK_PROBE_DOORS) {
      for (const { user } of users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  // Why 1,200 s: F-039 added doors, so the probe asks more questions; alone it takes about 540 s, too close to the old 600 s limit under load.
  }, 1_200_000);
});
