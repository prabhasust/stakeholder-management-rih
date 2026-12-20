// F-025 T028 (TS-03; FR-019, FR-023, F-006 FR-029, SC-006, IT-30, IT-115): the access probe runs the seven relationship read
// doors for each key user who may not open some stakeholder, and no reply carries a hidden stakeholder's id or the id of
// an assessment of it. Every attempt is refused or empty of them, and the run exits 0. Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { expectedOf, relationshipKey, stakeholderOf } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const RELATIONSHIP_PROBE_DOORS = [
  "relationship-assessments", "relationship-priority", "relationship-map", "relationship-heat-map", "relationship-heat-cell", "relationship-needs-attention", "relationship-settings",
] as const;
const MOST_TARGETS_PER_USER = 3;
const plannedCases = new Set(loadRelationshipPlan().cases.map((planned) => planned.caseId));

/** The assessments of a case that someone may read: the ids a user who may not open the stakeholder must never be given. */
const assessmentIdsOf = (caseId: string): string[] => relationshipKey().entries.filter((entry) => entry.caseId === caseId).flatMap((entry) => expectedOf(entry).historyIds);

/** Per key user, the stakeholders the key says that user may not open, each with the ids no reply may hold. */
function hiddenTargets(): Map<string, RecordDoorTarget[]> {
  const hidden = new Map<string, RecordDoorTarget[]>();
  for (const entry of relationshipKey().entries.filter((candidate) => plannedCases.has(candidate.caseId) && expectedOf(candidate).surfacesEmpty.includes("relationship-assessments"))) {
    const { kind, id } = stakeholderOf(entry.caseId);
    const targets = hidden.get(entry.seededUser) ?? [];
    if (kind !== "people" || targets.length >= MOST_TARGETS_PER_USER || targets.some((target) => target.id === id)) continue;
    // The probe asks the relationship page door for a person, and its generic record doors only know the table names of F-013,
    // so the person goes in as an `issue` target: those doors find nothing under the id, which is a refusal.
    targets.push({ table: "issue", id, phrases: [id, ...assessmentIdsOf(entry.caseId)], searchTerm: id, nameField: "title" });
    hidden.set(entry.seededUser, targets);
  }
  return hidden;
}

describe("TS-03 the access probe runs every relationship read door (FR-019)", () => {
  it("nfr_rf_01 no relationship read door gives a hidden stakeholder or its assessments to any key user", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    const users: RecordDoorPlan["users"] = [];
    for (const [user, targets] of hiddenTargets()) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
    expect(users.length).toBeGreaterThan(1);
    // A run that never asks F-016's doors fails closed, so one user's hidden interaction from the system's own plan is asked too.
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-relationship-door-plan-")), "relationship-door-plan.json");
    writeFileSync(planPath, JSON.stringify({ ...base, users }), { mode: 0o600 });
    const lines: string[] = [];
    const code = await runProbeCli(["--profile", "test-only-target", "--record-doors", planPath, "--assistant-door", await system.writeAssistantDoorPlan()], { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...RELATIONSHIP_PROBE_DOORS]));
    for (const door of RELATIONSHIP_PROBE_DOORS) {
      for (const { user } of users) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.result !== "refused").map((attempt) => `${attempt.door} ${attempt.result}`)).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});
