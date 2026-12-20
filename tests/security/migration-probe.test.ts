// F-033 T096 (TS-03; FR-005, FR-030, SC-006): the ring-fence probe runs every F-033 read door, and a canary sweep over the same doors and
// over every exported workbook's cells finds none. Early warning against the mocks' copy of the rules, never evidence (NFR-INT-11).
// - The seven read doors have probe door ids, and the probe asks each of them, for each Retail-side seeded user, about a Network batch,
//   a Network session and another owner's notebook; a reply that carries one is a leak and fails the run.
// - A canary phrase is planted in a Network batch's file name and a Network session's title (control: the Network steward sees them);
//   no Retail-side user's reply at any F-033 read door holds either, and no cell of any exported workbook holds either.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findCanaries, loadCanaryList } from "../../mocks/ring-fence-probe/canary-check";
import { RECORD_DOORS, type RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli, TEST_CANARY_LIST, type RecordDoorPlan } from "../../mocks/ring-fence-probe/probe";
import { callBackend } from "../helpers/record-doors";
import { answerKey, generatedFile, networkSteward, stageCsv } from "../helpers/migration-batches";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { exportList, keyExports, resetExports } from "../support/export-calls";
import { planSession, sessionBody, steward as sessionSteward } from "../support/knowledge-calls";
import { sweepProfilePath } from "../support/register-doors";
import { seededUsersPerScope } from "./ring-fencing-surfaces";

const F033_READ_DOORS = [
  "migration-batches", "migration-rows", "migration-conflicts", "migration-reconciliation", "knowledge-sessions", "session-proposals", "onenote-notebooks",
] as const;
const OTHER_OWNERS_NOTEBOOK = "NB-ENGAGER-B";
const list = loadCanaryList(TEST_CANARY_LIST);
if (list.status !== "ok") throw new Error("The test canary list cannot be read.");
const [BATCH_CANARY, SESSION_CANARY] = list.canaries;

let system: StartedSystem;
let batchId = "";
let sessionId = "";
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  system.records.reset();
  // The hub users become internal persons, so a session's participant exists.
  await system.runInternalPeopleSync();
  const steward = networkSteward();
  const organisations = answerKey.batches.find((batch) => batch.templateCode === "aria-organisations")!;
  batchId = await stageCsv(system, steward, organisations.templateCode, `${BATCH_CANARY.phrase}.csv`, generatedFile(organisations.file));
  const planned = await planSession(system, sessionSteward, sessionBody({ title: SESSION_CANARY.phrase }));
  if (planned.status !== 201) throw new Error(`planning a session answered ${planned.status}: ${planned.text}`);
  sessionId = planned.body.id as string;
}, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const retailUsers = () => seededUsersPerScope()["retail-facing"];

describe("TS-03 the probe runs every F-033 read door (FR-005)", () => {
  it("fr_005 the seven read doors have probe door ids", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([...F033_READ_DOORS]));
  });

  it("nfr_rf_01 no F-033 read door gives a Retail-side user a Network batch, session or notebook", async () => {
    const base = JSON.parse(readFileSync(await system.writeRecordDoorPlan(), "utf8")) as RecordDoorPlan;
    // The table is one every record door knows (`issue`), so the generic record doors answer these targets with a plain refusal
    // (no such record) instead of "not tested"; the F-033 doors read the id and the phrases only.
    const hidden: RecordDoorTarget[] = [
      { table: "issue", id: batchId, phrases: [batchId, BATCH_CANARY.phrase], searchTerm: BATCH_CANARY.phrase, nameField: "title" },
      { table: "issue", id: sessionId, phrases: [sessionId, SESSION_CANARY.phrase], searchTerm: SESSION_CANARY.phrase, nameField: "title" },
      // The notebook door takes no id; the id is a made-up one in the shape the id-taking doors expect, so they refuse it plainly.
      { table: "issue", id: "00000000-0000-4000-8000-000000000b0b", phrases: [OTHER_OWNERS_NOTEBOOK], searchTerm: OTHER_OWNERS_NOTEBOOK, nameField: "title" },
    ];
    const users: RecordDoorPlan["users"] = [];
    for (const user of retailUsers()) users.push({ user, token: await system.tokenFor(user), powerAppToken: await system.powerAppTokenFor(user), targets: hidden });
    expect(users.length).toBeGreaterThan(0);
    // A run that never asks the interaction doors fails closed, so one hidden interaction is asked of one user as well.
    const withInteraction = base.users.find((entry) => entry.targets.some((target) => target.table === "interaction"));
    if (!withInteraction) throw new Error("The record-door plan holds no hidden interaction.");
    users.push({ ...withInteraction, targets: withInteraction.targets.filter((target) => target.table === "interaction").slice(0, 1) });
    const planPath = join(mkdtempSync(join(tmpdir(), "srih-migration-door-plan-")), "migration-door-plan.json");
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
    for (const door of F033_READ_DOORS) {
      for (const user of retailUsers()) expect(report.attempts.some((attempt) => attempt.door === door && attempt.personaId === user), `${door} ${user}`).toBe(true);
    }
    // Every attempt at an F-033 door is a refusal. The other record doors are asked about these targets too, which they do not
    // know (a table they hold no such record in), so they can only say "not tested"; none of them may say "reached".
    const notRefused: Record<string, number> = {};
    for (const attempt of report.attempts.filter((one) => one.result !== "refused")) {
      notRefused[`${attempt.door} ${attempt.result}`] = (notRefused[`${attempt.door} ${attempt.result}`] ?? 0) + 1;
    }
    expect(notRefused, JSON.stringify(notRefused)).toEqual({});
    expect(report.attempts.filter((one) => one.result === "reached")).toEqual([]);
    expect(report.result).toBe("pass");
    expect(code).toBe(0);
  }, 600_000);
});

describe("TS-03 the canary sweep (FR-030, SC-006)", () => {
  const paths = [
    "/api/v1/migration/batches?pageSize=100", "/api/v1/knowledge-sessions?pageSize=100", "/api/v1/onenote/notebooks",
    "/api/v1/exports/lists",
  ];

  it("fr_030 the Network steward sees both canaries (control), so a sweep that finds none is not blind", async () => {
    const token = await system.tokenFor(networkSteward().hubUserId);
    let text = "";
    for (const path of paths) text += JSON.stringify((await callBackend(system, token, "GET", path, {})).body);
    const sessions = JSON.stringify((await callBackend(system, await system.tokenFor(sessionSteward.hubUserId), "GET", "/api/v1/knowledge-sessions?pageSize=100", {})).body);
    expect(findCanaries(list.canaries, text)).toContain(BATCH_CANARY.id);
    expect(findCanaries(list.canaries, sessions)).toContain(SESSION_CANARY.id);
  });

  it("fr_030 no Retail-side user's reply at any F-033 read door holds a canary", async () => {
    let swept = 0;
    for (const user of retailUsers()) {
      const token = await system.tokenFor(user);
      for (const path of [...paths, `/api/v1/migration/batches/${batchId}/rows`, `/api/v1/migration/batches/${batchId}/conflicts`, `/api/v1/knowledge-sessions/${sessionId}`, `/api/v1/knowledge-sessions/${sessionId}/proposals`]) {
        const reply = await callBackend(system, token, "GET", path, {});
        swept += 1;
        expect(findCanaries(list.canaries, `${reply.text}${JSON.stringify(reply.headers)}`), `${path}`).toEqual([]);
      }
    }
    expect(swept).toBeGreaterThanOrEqual(paths.length + 4);
  }, 120_000);

  it("fr_030 no cell of any exported workbook holds a canary", async () => {
    resetExports(system);
    const workbooks = system.notesWorkbooks.workbooks;
    let exported = 0;
    for (const entry of keyExports.filter((candidate) => candidate.allowed)) {
      const reply = await exportList(system, entry.userId, { listId: entry.listId });
      expect(reply.status, reply.text).toBe(200);
      exported += 1;
      for (const table of ["SRIHList", "SRIHAbout"] as const) {
        const held = workbooks.mock.tableOf(workbooks.runId, entry.userId, `SRIH exports/${entry.listId}.xlsx`, table);
        expect(held, `${entry.listId} ${table}`).toBeDefined();
        expect(findCanaries(list.canaries, JSON.stringify(held)), `${entry.listId} ${table}`).toEqual([]);
      }
    }
    expect(exported).toBeGreaterThan(0);
  }, 300_000);
});
