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
import { riskKey, riskLayout } from "../support/risk-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const RISK_PROBE_DOORS = ["risk-list", "risk-matrix", "risk-escalated", "risk-settings", "risk-contacts", "risk-page"] as const;

/** Per user, up to three risks the answer key says they may not open. */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const hidden = new Map<string, RecordDoorTarget[]>();
  for (const entry of riskKey().entries) {
    const page = entry.page as unknown as { riskId?: string; found?: boolean };
    if (page?.riskId === undefined || page.found !== false) continue;
    const risk = riskLayout().risks.find((candidate) => candidate.id === page.riskId)!;
    const targets = hidden.get(entry.seededUser) ?? [];
    if (targets.length < 3 && !targets.some((target) => target.id === risk.id)) targets.push({ table: "risk", id: risk.id, phrases: [risk.id, risk.title], searchTerm: risk.title.slice(0, 40), nameField: "title" });
    hidden.set(entry.seededUser, targets);
  }
  return hidden;
}

describe("TS-03 the access probe runs every risk read door (FR-019)", () => {
  it("nfr_rf_01 no risk read door gives a hidden risk's id or title to any test user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [user, targets] of hiddenTargets()) users.push({ user, token: await system.tokenFor(user), targets });
    expect(users.length).toBeGreaterThan(2);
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
  }, 600_000);
});
