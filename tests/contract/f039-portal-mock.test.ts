// F-039 T023 (T-MCK-02 to T-MCK-06, T-CTR-02, T-SEED-03; FR-019 to FR-025, NFR-INT-09, PRT-01 to PRT-05): the portal site
// mock refuses every token but CON-21's own, lets the service read and list only, copies the contract, and fails in the
// five agreed ways.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PORTAL_AUDIENCE } from "../../mocks/power-pages/tokens";
import {
  LIST_SUBMISSIONS, PORTAL_CONTRACT, SUBMISSIONS_PATH, SUBMISSION_ORDER, SUBMISSION_SELECT, callDynamics, contractProblems,
  createStandaloneIdentity, readEveryPage, realLookingToken, seedsFolderWithEdit, startPortalMockAlone, type RunningPortalMock,
} from "../helpers/f039-mock-harness";

interface SeedRecord {
  itemId: string;
  responsiblePersonId: string;
  sensitivity?: string;
  realInterfaceForm: Record<string, unknown> & { createdonOffsetMinutes: number; srih_consultationsubmissionid: string };
  mockSeedForm: Record<string, unknown>;
}

const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-019.json", "utf8")) as { records: SeedRecord[] }).records;
const submissions = seedRecords.filter((record) => record.mockSeedForm.faultFixtureId === undefined);
const NOW = new Date("2026-12-18T00:00:00.000Z");
const OTHER_ID = "00000000-0000-4000-8000-000000000000";
const createdonOf = (record: SeedRecord) => new Date(NOW.getTime() + record.realInterfaceForm.createdonOffsetMinutes * 60_000).toISOString();
const oldestFirst = [...submissions].sort((left, right) =>
  createdonOf(left).localeCompare(createdonOf(right)) || left.realInterfaceForm.srih_consultationsubmissionid.localeCompare(right.realInterfaceForm.srih_consultationsubmissionid));

let running: RunningPortalMock;
beforeAll(async () => { running = await startPortalMockAlone({ slowDelayMilliseconds: 50, retryAfterSeconds: 1, simulationNow: NOW }); });
afterAll(async () => { await running.close(); });
beforeEach(() => { running.manager.setFault(running.runId, "none"); });

const asReader = () => ({ token: running.readerToken() });
const list = (path = LIST_SUBMISSIONS, prefer?: string) => callDynamics(running, path, { ...asReader(), prefer });

describe("T-MCK-02 PRT-01 only CON-21's own application token is accepted", () => {
  it.each([
    ["no token", () => ({})],
    ["a token signed by other keys", () => ({ token: running.identity.foreignToken("srih-sim-portal-reader") })],
    ["a real-looking token", () => ({ token: realLookingToken() })],
    ["a user token", () => ({ token: running.identity.userToken("0e5a1000-0000-5000-8000-c1f688450c64") })],
    ["a user token for the portal audience", () => ({ token: running.identity.userToken("0e5a1000-0000-5000-8000-c1f688450c64", PORTAL_AUDIENCE) })],
    ["another client's application token", () => ({ token: running.identity.appToken("srih-sim-messaging", PORTAL_AUDIENCE) })],
    ["the reader's token for another audience", () => ({ token: running.identity.appToken("srih-sim-portal-reader") })],
  ])("%s gives 401 in the OData error format and no record", async (_name, options) => {
    const reply = await callDynamics(running, LIST_SUBMISSIONS, options());
    expect(reply.status).toBe(401);
    expect(contractProblems(PORTAL_CONTRACT, "ODataError", reply.json)).toEqual([]);
    expect(reply.json.value).toBeUndefined();
  });
});

describe("T-MCK-03 and T-CTR-02 the service reads the submissions, oldest first, and every reply fits the contract", () => {
  it("has 30 submissions to test with", () => {
    expect(submissions).toHaveLength(30);
  });

  it("lists all of them over the pages, ordered by createdon then id, with createdon re-based to the run's start", async () => {
    const rows = await readEveryPage(running, LIST_SUBMISSIONS, { ...asReader(), prefer: "odata.maxpagesize=7" });
    expect(rows.map((row) => row.srih_consultationsubmissionid)).toEqual(oldestFirst.map((record) => record.realInterfaceForm.srih_consultationsubmissionid));
    expect(rows.map((row) => row.createdon)).toEqual(oldestFirst.map(createdonOf));
  });

  it("gives the seed's columns and values, and not the offset", async () => {
    const first = oldestFirst[0];
    const reply = await callDynamics(running, `${SUBMISSIONS_PATH}(${first.realInterfaceForm.srih_consultationsubmissionid})?$select=${SUBMISSION_SELECT}`, asReader());
    expect(reply.status).toBe(200);
    const { "@odata.etag": _etag, ...columns } = reply.json;
    const { createdonOffsetMinutes: _offset, ...seeded } = first.realInterfaceForm;
    expect(columns).toEqual({ ...seeded, createdon: createdonOf(first) });
  });

  it("gives only the submissions created at or after the filter's time", async () => {
    const cut = createdonOf(oldestFirst[20]);
    const rows = await readEveryPage(running, `${LIST_SUBMISSIONS}&$filter=createdon ge ${cut}`, asReader());
    expect(rows.map((row) => row.srih_consultationsubmissionid)).toEqual(oldestFirst.filter((record) => createdonOf(record) >= cut).map((record) => record.realInterfaceForm.srih_consultationsubmissionid));
  });

  it("fits the contract: a page, one submission, and the next link on its own address", async () => {
    const page = await list(LIST_SUBMISSIONS, "odata.maxpagesize=2");
    expect(page.status).toBe(200);
    expect(contractProblems(PORTAL_CONTRACT, "SubmissionPage", page.json)).toEqual([]);
    expect(String(page.json["@odata.nextLink"]).startsWith(`${running.url}${SUBMISSIONS_PATH}?`)).toBe(true);
    const one = await callDynamics(running, `${SUBMISSIONS_PATH}(${oldestFirst[1].realInterfaceForm.srih_consultationsubmissionid})?$select=${SUBMISSION_SELECT}`, asReader());
    expect(contractProblems(PORTAL_CONTRACT, "Submission", one.json)).toEqual([]);
  });

  it.each([
    ["a $select that is not the mapped columns", () => list(`${SUBMISSIONS_PATH}?$select=srih_consultationsubmissionid&$orderby=${SUBMISSION_ORDER}`), 400],
    ["no $orderby", () => list(`${SUBMISSIONS_PATH}?$select=${SUBMISSION_SELECT}`), 400],
    ["a $filter that is not createdon ge", () => list(`${LIST_SUBMISSIONS}&$filter=srih_submittername eq 'x'`), 400],
    ["a createdon that is not a date", () => list(`${LIST_SUBMISSIONS}&$filter=createdon ge yesterday`), 400],
    ["a page size over 100", () => list(LIST_SUBMISSIONS, "odata.maxpagesize=101"), 400],
    ["a call with no request id", () => callDynamics(running, LIST_SUBMISSIONS, { ...asReader(), requestId: null }), 400],
    ["a submission that is missing", () => callDynamics(running, `${SUBMISSIONS_PATH}(${OTHER_ID})?$select=${SUBMISSION_SELECT}`, asReader()), 404],
    ["another entity set (PRT-02)", () => callDynamics(running, "/api/data/v9.2/contacts?$select=fullname", asReader()), 404],
    ["a POST (PRT-02)", () => callDynamics(running, LIST_SUBMISSIONS, asReader(), "POST"), 405],
    ["a PATCH (PRT-02)", () => callDynamics(running, `${SUBMISSIONS_PATH}(${OTHER_ID})`, asReader(), "PATCH"), 405],
    ["a PUT (PRT-02)", () => callDynamics(running, `${SUBMISSIONS_PATH}(${OTHER_ID})`, asReader(), "PUT"), 405],
    ["a DELETE (PRT-02)", () => callDynamics(running, `${SUBMISSIONS_PATH}(${OTHER_ID})`, asReader(), "DELETE"), 405],
  ])("%s is %i in the OData error format", async (_name, call, status) => {
    const reply = await call();
    expect(reply.status).toBe(status);
    expect(contractProblems(PORTAL_CONTRACT, "ODataError", reply.json)).toEqual([]);
  });
});

describe("edge case (P7) a submission with no readable sensitivity is treated as the most restrictive level", () => {
  const target = submissions[0];
  const targetId = target.realInterfaceForm.srih_consultationsubmissionid;
  const readTarget = (copy: RunningPortalMock) => callDynamics(copy, `${SUBMISSIONS_PATH}(${targetId})?$select=${SUBMISSION_SELECT}`, { token: copy.readerToken() });

  it("gives the service client the same 404 as for a hidden item", async () => {
    const folder = seedsFolderWithEdit((seed) => { delete seed.records.find((record) => record.itemId === target.itemId)!.sensitivity; }, "sys-019.json");
    const copy = await startPortalMockAlone({ seedsFolder: folder });
    try {
      const reply = await readTarget(copy);
      const missing = await callDynamics(copy, `${SUBMISSIONS_PATH}(${OTHER_ID})?$select=${SUBMISSION_SELECT}`, { token: copy.readerToken() });
      expect(reply.status).toBe(404);
      expect(reply.text).toBe(missing.text);
      const listed = await readEveryPage(copy, LIST_SUBMISSIONS, { token: copy.readerToken() });
      expect(listed.map((row) => row.srih_consultationsubmissionid)).not.toContain(targetId);
      expect(listed).toHaveLength(submissions.length - 1);
    } finally {
      await copy.close();
    }
  });

  it("gives it to the service client when the seed names SERVICE-CON-21 as its responsible person", async () => {
    const folder = seedsFolderWithEdit((seed) => {
      const record = seed.records.find((candidate) => candidate.itemId === target.itemId)!;
      delete record.sensitivity;
      record.responsiblePersonId = "SERVICE-CON-21";
    }, "sys-019.json");
    const copy = await startPortalMockAlone({ seedsFolder: folder });
    try {
      expect((await readTarget(copy)).status).toBe(200);
    } finally {
      await copy.close();
    }
  });
});

describe("T-MCK-04 the five fault modes", () => {
  it("down gives 503 with an OData error", async () => {
    running.manager.setFault(running.runId, "down");
    const reply = await list();
    expect(reply.status).toBe(503);
    expect(contractProblems(PORTAL_CONTRACT, "ODataError", reply.json)).toEqual([]);
  });

  it("throttled gives 429 with Retry-After", async () => {
    running.manager.setFault(running.runId, "throttled");
    const reply = await list();
    expect(reply.status).toBe(429);
    expect(Number(reply.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("slow answers correctly after the wait", async () => {
    running.manager.setFault(running.runId, "slow");
    const startedAt = Date.now();
    const reply = await list();
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(50);
    expect(reply.status).toBe(200);
  });

  it("bad data is a 200 whose body is not valid JSON", async () => {
    running.manager.setFault(running.runId, "bad_data");
    const reply = await list();
    expect(reply.status).toBe(200);
    expect(() => JSON.parse(reply.text)).toThrow();
  });

  it("duplicate shows one submission on two pages (PRT-04)", async () => {
    running.manager.setFault(running.runId, "duplicate");
    const rows = await readEveryPage(running, LIST_SUBMISSIONS, { ...asReader(), prefer: "odata.maxpagesize=4" });
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(String(row.srih_consultationsubmissionid), (counts.get(String(row.srih_consultationsubmissionid)) ?? 0) + 1);
    expect([...counts.values()].filter((count) => count === 2)).toHaveLength(1);
    expect(rows).toHaveLength(submissions.length + 1);
  });
});

describe("T-MCK-05 and T-MCK-06 request log, status page, reset and description (PRT-05)", () => {
  it("keeps each call's method, path, query and request id, no token and no reply", async () => {
    running.mock.resetRun(running.runId);
    const token = running.readerToken();
    const requestId = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77";
    await callDynamics(running, LIST_SUBMISSIONS, { token, requestId });
    await callDynamics(running, LIST_SUBMISSIONS, {}, "POST");
    const calls = running.mock.receivedCalls(running.runId);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ method: "GET", path: SUBMISSIONS_PATH, requestId, status: 200 });
    expect(calls[1]).toMatchObject({ method: "POST", status: 401 });
    const kept = JSON.stringify(calls);
    expect(kept).not.toContain(token);
    expect(kept).not.toContain(String(submissions[0].realInterfaceForm.srih_submissiontext));
    expect(running.mock.statusView(running.runId)).toMatchObject({ faultMode: "none", submissionCount: 30, callsReceived: 2, refusedCalls: 1 });
  });

  it("goes back to the seed with an empty log on reset", async () => {
    await list();
    running.manager.setFault(running.runId, "down");
    expect(running.mock.resetRun(running.runId)).toBe(true);
    expect(running.mock.receivedCalls(running.runId)).toEqual([]);
    expect(running.mock.statusView(running.runId).faultMode).toBe("none");
  });

  it("describes its version, the interface it copies, its rules and what it leaves out", () => {
    const description = running.mock.describe();
    expect(description.mockVersion).toBe("portal-site-mock 1.0.0");
    expect(description.copies).toContain("power-pages-submissions.openapi.yaml 1.0.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["PRT-01", "PRT-02", "PRT-03", "PRT-04", "PRT-05"]);
    expect(description.leftOut.join(" ")).toMatch(/web roles/i);
    expect(description.leftOut.join(" ")).toMatch(/attachments/i);
  });
});

describe("T-SEED-03 a seed from another pack version is refused", () => {
  it("does not make a run, so the mock does not serve", async () => {
    const folder = seedsFolderWithEdit((seed) => { seed.packVersion = "0.0.1"; }, "sys-019.json");
    await expect(startPortalMockAlone({ seedsFolder: folder, identity: createStandaloneIdentity() })).rejects.toThrow(/pack version/);
  });
});
