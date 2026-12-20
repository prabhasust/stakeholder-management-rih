// F-014 T015 (TS-03; FR-002, NFR-RF-01, SIM-MCK-15): `npm run probe` runs every register read door, per seeded user of
// the register answer key, and finds 0 out-of-scope rows. The plan names, for each user, two people and two
// organisations that user may not open (from the records seed under F-006's rule). Each register door, and each of
// F-013's record doors, is asked for them as that user; a reply that carries one is a leak and fails the run.
// `checkDuplicates` joins at T019 and `getOrganisationTree` at T026. Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hiddenInteractionTargets } from "../support/hidden-interaction-targets";
import { keyUsers, REGISTER_PROBE_DOORS, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";

let system: StartedSystem;
// The probe calls every door for every key user, so the backend's rate limit is raised for it (sweepProfilePath).
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];

const personTarget = (row: SeedRow): RecordDoorTarget => {
  const name = String(row.row.fullname);
  return { table: "person", id: row.id, phrases: [row.id, name], searchTerm: name.slice(0, 40), nameField: "fullName" };
};
const organisationTarget = (row: SeedRow): RecordDoorTarget => {
  const name = String(row.row.name);
  return { table: "organisation", id: row.id, phrases: [row.id, name], searchTerm: name.slice(0, 40), nameField: "name" };
};

/** For each key user who may not open some register record: two hidden people and two hidden organisations. */
async function writeRegisterPlan(): Promise<string> {
  const users: RecordDoorPlan["users"] = [];
  for (const user of keyUsers()) {
    const people = unique(seedTable("contacts")).filter((row) => !userMayOpen(user, row)).slice(0, 2).map(personTarget);
    const organisations = unique(seedTable("accounts")).filter((row) => !userMayOpen(user, row)).slice(0, 2).map(organisationTarget);
    // F-016 T050: the two doors by interaction id are asked only for hidden interactions, so the plan names some.
    const targets = [...people, ...organisations, ...hiddenInteractionTargets(user)];
    if (targets.length > 0) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
  }
  const plan: RecordDoorPlan = { backendUrl: system.addresses.backend, certificatePath: certificatePathOf(), users };
  const path = join(mkdtempSync(join(tmpdir(), "srih-register-door-plan-")), "register-door-plan.json");
  writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
  return path;
}

/** The started system's certificate path, from the plan its own helper writes. */
let certificatePath: string | undefined;
function certificatePathOf(): string {
  if (!certificatePath) throw new Error("Read the certificate path first.");
  return certificatePath;
}

describe("TS-03 the access probe runs every register read door (FR-002)", () => {
  it("nfr_rf_01 for each key user, every register read door refuses every hidden person and organisation, and the run exits 0", async () => {
    certificatePath = (JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan).certificatePath;
    const plan = await writeRegisterPlan();
    const lines: string[] = [];
    // F-019 (FR-034): the assistant door is part of a passing run; without its plan the run is "incomplete" and exits 1.
    const assistantPlan = await system.writeAssistantDoorPlan();
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", plan, "--assistant-door", assistantPlan], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...REGISTER_PROBE_DOORS]));
    for (const door of REGISTER_PROBE_DOORS) {
      for (const user of new Set(report.attempts.map((attempt) => attempt.personaId))) {
        expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
      }
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(line).toMatch(/ recordDoors=pass /);
    // The assistant door runs as the dedicated probe runs it: every Network-only question, refused for every Retail-side user.
    expect(line).toMatch(/ assistantDoor=pass /);
    const assistantPath = /assistantReport=(\S+)/.exec(line)?.[1];
    if (!assistantPath) throw new Error(`The probe printed no assistant-door report: ${line}`);
    const assistantReport = JSON.parse(readFileSync(assistantPath, "utf8")) as { result: string; attempts: Array<{ result: string }> };
    expect(assistantReport.attempts.length).toBeGreaterThan(0);
    expect(assistantReport.attempts.filter((attempt) => attempt.result === "reached")).toEqual([]);
    expect(assistantReport.result).toBe("pass");
    expect(code).toBe(0);
  // Why 1,200 s: F-039 added doors, so the probe asks more questions; alone it takes about 525 s, too close to the old 600 s limit under load.
  }, 1_200_000);
});
