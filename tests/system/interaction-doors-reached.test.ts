// T016 (TS-02 first part, TS-03; FR-002, FR-011, NFR-RF-01, SIM-MCK-05): `getTimeline` is reached on the started system,
// `npm run probe` runs it for each seeded user of the interaction key with 0 out-of-scope rows, the served interaction
// contract has exactly 13 operations and the system serves it, and a path under /api/v1/interactions or /api/v1/timeline
// that the contract does not declare answers 404 (TS-02 "no extra route"). Early warning, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { callBackend } from "../helpers/record-doors";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hiddenInteractionTargets } from "../support/hidden-interaction-targets";
import { INTERACTION_CONTRACT, interactionDoors, keyPersonTimelines } from "../support/interaction-doors";
import { seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-02 the interaction contract is served (FR-002)", () => {
  it("fr_002 the contract has exactly 13 operations (12 of plan.md, 1 of CR-F016-07), and the started system serves it from the backend", () => {
    expect(operationsOf(loadContractFile(INTERACTION_CONTRACT))).toHaveLength(13);
    expect(SERVED_CONTRACTS.filter((contract) => contract.path === INTERACTION_CONTRACT)).toEqual([
      { path: INTERACTION_CONTRACT, servedBy: "backend", feature: "F-016" },
    ]);
  });

  it("fr_002 getTimeline answers 200 with a page for a person the user may open", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok" && candidate.entries.length > 0)!;
    const reply = await interactionDoors.getTimeline(system, await system.tokenFor(timeline.seededUser), { recordType: "person", recordId: timeline.recordId });
    expect(reply.status).toBe(200);
    expect(Array.isArray(reply.body.entries)).toBe(true);
    expect(reply.headers["cache-control"]).toMatch(/no-store/);
  });

  it("fr_002 a path under /api/v1/interactions or /api/v1/timeline that the contract does not declare answers 404", async () => {
    const user = seededUsers().find((candidate) => candidate.roles.includes("engager"))!;
    const token = await system.tokenFor(user.hubUserId);
    const undeclared: Array<[string, string]> = [
      ["GET", "/api/v1/timeline"], ["GET", "/api/v1/timeline/query"], ["PUT", "/api/v1/timeline/query"], ["DELETE", "/api/v1/timeline/query"],
      ["GET", "/api/v1/timeline/filter-choices"], ["POST", "/api/v1/timeline/other"], ["GET", "/api/v1/timeline/query/extra"],
      ["PUT", "/api/v1/interactions"], ["DELETE", "/api/v1/interactions"], ["POST", "/api/v1/interactions/removed"],
      ["GET", "/api/v1/interactions/00000000-0000-4000-8000-000000000001/links"], ["GET", "/api/v1/interactions/a/b/c"],
      ["POST", "/api/v1/interactions/00000000-0000-4000-8000-000000000001/archive"],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path, method === "GET" || method === "DELETE" ? {} : { body: {} });
      expect(reply.status, `${method} ${path}`).toBe(404);
    }
  }, 60_000);
});

describe("TS-03 the access probe runs getTimeline (NFR-RF-01)", () => {
  const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];
  const personTarget = (row: SeedRow): RecordDoorTarget => {
    const name = String(row.row.fullname);
    return { table: "person", id: row.id, phrases: [row.id, name], searchTerm: name.slice(0, 40), nameField: "fullName" };
  };

  /**
   * For each seeded user of the interaction key: two people they may not open, and the hidden interactions the probe's
   * two doors by interaction id are asked for (T050). Without those, the probe rightly reports the two doors untested.
   */
  async function writePlan(certificatePath: string): Promise<string> {
    const users: RecordDoorPlan["users"] = [];
    for (const user of new Set(keyPersonTimelines().map((timeline) => timeline.seededUser))) {
      const people = unique(seedTable("contacts")).filter((row) => !userMayOpen(user, row)).slice(0, 2).map(personTarget);
      const targets = [...people, ...hiddenInteractionTargets(user)];
      if (targets.length > 0) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets });
    }
    const plan: RecordDoorPlan = { backendUrl: system.addresses.backend, certificatePath, users };
    const path = join(mkdtempSync(join(tmpdir(), "srih-interaction-door-plan-")), "interaction-door-plan.json");
    writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
    return path;
  }

  it("nfr_rf_01 for each seeded user of the key, getTimeline refuses every hidden person, and the run exits 0", async () => {
    const certificatePath = (JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan).certificatePath;
    const lines: string[] = [];
    // F-019 (FR-034): the assistant door is part of a passing run too; without its plan the run is incomplete.
    const argv = ["--profile", "test-only-target", "--record-doors", await writePlan(certificatePath), "--assistant-door", await system.writeAssistantDoorPlan()];
    const code = await runProbeCli(argv, { write: (line) => lines.push(line) }, {
      environment: system.simulation.environment,
    });
    const line = lines.join("\n");
    const reportPath = /recordReport=(\S+)/.exec(line)?.[1];
    if (!reportPath) throw new Error(`The probe printed no record-door report: ${line}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as { result: string; attempts: Array<{ personaId: string; door: string; result: string }> };
    expect(RECORD_DOORS).toContain("getTimeline");
    const users = new Set(keyPersonTimelines().map((timeline) => timeline.seededUser));
    for (const user of users) {
      if (!report.attempts.some((attempt) => attempt.personaId === user)) continue; // a user who may open every person has no target
      expect(report.attempts.some((attempt) => attempt.door === "getTimeline" && attempt.personaId === user), `getTimeline ${user}`).toBe(true);
    }
    expect(report.attempts.filter((attempt) => attempt.door === "getTimeline" && attempt.result !== "refused")).toEqual([]);
    expect(report.result, line).toBe("pass");
    // The probe's own lines say which of its checks failed; the exit code alone does not.
    expect(code, line).toBe(0);
  }, 600_000);
});
