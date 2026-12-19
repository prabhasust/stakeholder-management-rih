// F-032 T106 (T-RF-14; FR-041, NFR-RF-01): the access probe runs the three notification read doors for each seeded user, with targets that
// user may not open, and every attempt is refused or empty of the target. Early warning, never evidence (NFR-INT-11).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const NOTIFICATION_PROBE_DOORS = ["notifications-list", "notifications-count", "notification-choices"] as const;

describe("T-RF-14 the access probe runs every notification read door (FR-041)", () => {
  it("fr_041 the record-door list names the three notification doors", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...NOTIFICATION_PROBE_DOORS]));
  });

  it("nfr_rf_01 no notification read door gives a hidden record to any seeded user: every attempt is refused or empty of it, exit 0", async () => {
    const planPath = await system.writeRecordDoorPlan();
    const base = JSON.parse(readFileSync(planPath, "utf8")) as RecordDoorPlan;
    expect(base.users.length).toBeGreaterThan(2);
    const lines: string[] = [];
    const assistantPlan = await system.writeAssistantDoorPlan();
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", assistantPlan], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    for (const door of NOTIFICATION_PROBE_DOORS) {
      for (const { user } of base.users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => NOTIFICATION_PROBE_DOORS.includes(attempt.door as never) && attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
