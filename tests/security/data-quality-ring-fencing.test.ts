// F-031 T108 (TS-36; FR-024, NFR-RF-01, NFR-RF-04; CR-F031-09). Written before T109: the ring-fencing pack lists the four surfaces F-031 built (the
// Data quality page, record flags, the profile digest choice, the digest page), and the access probe asks the six read doors behind them.
// The notice surface is BLOCKED by DEC-F031-01 (option A) and is left out. A recertify or assign attempt on a record the user may not open
// changes nothing, and is refused with the one 404: that is proved where the write doors are tested (data-quality-recertify.test.ts T045,
// data-quality-assign-steward.test.ts T058), because the probe asks and never writes (door-registry.ts). Early warning, never evidence (NFR-INT-11).
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import * as surfaces from "./ring-fencing-surfaces";

const DATA_QUALITY_SURFACES = (surfaces as unknown as { DATA_QUALITY_SURFACES?: readonly surfaces.RingFencingSurface[] }).DATA_QUALITY_SURFACES ?? [];
const EXPECTED_IDS = ["data-quality-page", "record-flags", "profile-digest-choice", "digest-page"];
const PROBE_DOORS = ["dq-summary", "dq-list", "dq-record", "dq-steward-candidates", "dq-digest", "dq-digest-choice"] as const;

describe("TS-36 the four F-031 surfaces are in the ring-fencing pack", () => {
  it("nfr_rf_01 one row for each unblocked surface, built by F-031, with a role rule and a test that exists", () => {
    expect(DATA_QUALITY_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_IDS);
    for (const surface of DATA_QUALITY_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-031");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
      expect(existsSync(surface.checkedBy), surface.checkedBy).toBe(true);
    }
  });

  it("nfr_rf_01 the notice surface is not listed (DEC-F031-01) and no id is used twice across the lists", () => {
    expect(DATA_QUALITY_SURFACES.map((surface) => surface.id)).not.toContain("digest-notice");
    const every = Object.values(surfaces).filter(Array.isArray).flat().map((surface) => (surface as { id: string }).id);
    expect(new Set(every).size).toBe(every.length);
  });

  it("nfr_rf_04 the probe asks each of the six read doors, once each", () => {
    for (const door of PROBE_DOORS) expect(RECORD_DOORS.filter((listed) => listed === door), door).toHaveLength(1);
  });
});

describe("TS-36 the Retail-side probe gets nothing through any F-031 read door", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("nfr_rf_04 every attempt through the six doors is refused or empty of the target, for every seeded user, exit 0", async () => {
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
    for (const door of PROBE_DOORS) {
      for (const { user } of base.users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.door.startsWith("dq-") && attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
