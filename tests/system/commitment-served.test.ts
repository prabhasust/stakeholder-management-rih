// F-021 T078 (TS-02; FR-035, NFR-INT-09): the commitment feature is served when the system is started.
// - Each of the contract's 15 operations answers through `startSystem()`: never 501 `not_built`, nor 503 with no fault set.
// - The doors built are exactly the contract's operations, and the contract's paths are all under `/api/v1/commitments`.
// - A route the contract does not declare under that prefix is not served.
// - The five pages (`/my-commitments`, `/board`, `/<id>`, `/new` and `/removed`) are served by the started web app.
// - No served door returns a reminder: the reminders are the background service's, asked for through the reminder reader.
// - The started background service runs the reminder check through job control, and the run's record holds counts only.
// The per-door status rules are the inventory's (`commitment-door-inventory.test.ts`); this file adds what the inventory does not.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUILT_COMMITMENT_DOORS } from "../../services/bff/src/api/commitment-door-registry";
import { COMMITMENT_REMINDERS_CHECK_JOB_ID } from "../../services/background/src/jobs/commitment-reminders-check";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { callBackend } from "../helpers/record-doors";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { COMMITMENT_CONTRACT, COMMITMENT_DOORS_NOT_BUILT, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const declared = () => operationsOf(loadContractFile(COMMITMENT_CONTRACT));

describe("TS-02 the commitment doors are served (FR-035)", () => {
  it("fr_035 the doors built are exactly the contract's 15 operations, and none is on the not-built list", () => {
    const names = declared().map(({ operation }) => String(operation.operationId)).sort();
    expect(names).toHaveLength(15);
    expect(Object.keys(BUILT_COMMITMENT_DOORS).sort()).toEqual(names);
    expect(COMMITMENT_DOORS_NOT_BUILT).toEqual([]);
  });

  it("fr_035 every path of the contract is under /api/v1/commitments", () => {
    for (const { path } of declared()) expect(path.startsWith("/api/v1/commitments"), path).toBe(true);
  });

  it("fr_035 each read door answers for the lead with 200, never 501 or 503", async () => {
    const token = await system.tokenFor(users().lead);
    const id = laidCommitment("COM-DUE-P8").id;
    for (const [name, reply] of [
      ["listCommitments", await commitmentDoors.list(system, token, {})],
      ["getCommitment", await commitmentDoors.get(system, token, id)],
      ["getMyCommitmentsSummary", await commitmentDoors.summary(system, token)],
    ] as const) {
      expect(reply.status, `${name}: ${reply.text}`).toBe(200);
    }
  });

  it("fr_035 a route the contract does not declare is not served", async () => {
    const token = await system.tokenFor(users().lead);
    for (const [method, path] of [["GET", "/api/v1/commitments/export"], ["POST", "/api/v1/commitments/reminders"], ["GET", "/api/v1/commitments/mine/reminders"]] as const) {
      const reply = await callBackend(system, token, method, path, { headers: { "idempotency-key": randomUUID() } });
      expect([400, 404, 405], `${method} ${path} ${reply.status}`).toContain(reply.status);
    }
  });

  it("nfr_int_09 the list, board, commitment, new and removed pages are served by the started web app", async () => {
    for (const path of ["/my-commitments", "/my-commitments/board", `/my-commitments/${laidCommitment("COM-DUE-P8").id}`, "/my-commitments/new", "/my-commitments/removed"]) {
      const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}${path}`, { method: "GET", headers: {} });
      expect(reply.status, path).toBe(200);
      expect(reply.text, path).toContain('<div id="root">');
    }
  });
});

describe("TS-02 reminders are the background service's (FR-035, FR-016)", () => {
  it("fr_016 no served door returns a reminder", async () => {
    const token = await system.tokenFor(users().lead);
    const replies = [
      await commitmentDoors.summary(system, token),
      await commitmentDoors.list(system, token, {}),
      await commitmentDoors.get(system, token, laidCommitment("COM-DUE-P8").id),
    ];
    for (const reply of replies) expect(reply.text.toLowerCase(), reply.text.slice(0, 80)).not.toContain("reminder");
  });

  it("fr_016 the started background service runs the reminder check through job control, and the run's record holds counts only", async () => {
    const job = system.background.service.runner.getJob(COMMITMENT_REMINDERS_CHECK_JOB_ID);
    expect(job, "the background service has the job").toBeDefined();
    const entry = await (await system.background.service.runner.start(job!, { startedBy: "manual" })).done;
    expect([entry.outcome, entry.itemsDone]).toEqual(["succeeded", 1]);
    for (const commitment of [laidCommitment("COM-DUE-P8"), laidCommitment("COM-CANARY")]) expect(JSON.stringify(entry)).not.toContain(commitment.title);
  });

  // The runbook's step "run the reminder check now" (runbook.md, T095): an administrator asks job control through the backend, and the
  // check is listed and starts; any other user is refused.
  it("fr_016 an administrator lists the reminder check in job control and starts it now; a lead may not", async () => {
    const jobs = (token: string) => callBackend(system, token, "GET", "/api/job-control/v1/jobs");
    const admin = await system.tokenFor(users().admin);
    const listed = await jobs(admin);
    expect(listed.status, listed.text).toBe(200);
    expect(listed.text).toContain(COMMITMENT_REMINDERS_CHECK_JOB_ID);
    const started = await callBackend(system, admin, "POST", `/api/job-control/v1/jobs/${COMMITMENT_REMINDERS_CHECK_JOB_ID}/runs`, { headers: { "idempotency-key": randomUUID() } });
    expect([200, 201, 202], started.text).toContain(started.status);
    const refused = await callBackend(system, await system.tokenFor(users().lead), "POST", `/api/job-control/v1/jobs/${COMMITMENT_REMINDERS_CHECK_JOB_ID}/runs`, { headers: { "idempotency-key": randomUUID() } });
    expect([401, 403], refused.text).toContain(refused.status);
  });
});
