// F-042 T025 (T-RP-02, T-RP-03, T-RP-04, T-MAP-01, T-ID-01, T-DCF-01; FR-009 to FR-013, FR-016, NFR-INT-07, FS-RPT-04, SIM-CON-01,
// SIM-CON-04, SIM-CON-07, SIM-CON-08): CON-26 over HTTPS against the reporting mock. P10: the rows and refusals of the seeded records
// come from the answer key (answer-key.json, export-expectations.json) and are counted through the T039 helper, which fails on 0.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor } from "../helpers/export-expectations";
import { pushInput, reportingConnectorFor, reportRecordOf } from "../helpers/reporting-connector-harness";
import { contextFor } from "../helpers/wider-backend-harness";
import { callWider, seedRecordsOf, startReportingMock, type StartedReportingMock } from "../helpers/wider-mock-harness";

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test) as { expected: string } | undefined)?.expected;

const seed = seedRecordsOf("sys-026");
// The executive holds no opinion column profile (data-model section 3.3, rule 5); a report carries no interaction anyway.
const EXEC_RULES = { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: ["interaction" as const] };

let m: StartedReportingMock;
beforeAll(async () => {
  m = await startReportingMock();
  // The mock approves the same list the connector is given, so a field of any other class is flagged (WM-04).
  m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
});
afterAll(async () => { await m.close(); });

const requestsSeen = async () => (await callWider(m.target, "GET", "/_srih/status")).json.requests as Array<{ flags: Array<{ flag: string; rowId: string }>; rowIds: string[] }>;
const stateOf = () => m.mock.stateOf(m.runId)!;

describe("a push of the seeded records, as an executive (CT-RP-PUSH-EXEC-SENSITIVE)", () => {
  it("sends exactly the rows the answer key says are sent, names every other one it was given, and the mock flags nothing", async () => {
    const test = "CT-RP-PUSH-EXEC-SENSITIVE";
    const given = seed.filter((item) => resultOf(item.itemId, test) !== "not-sent");
    const { connector, captured } = reportingConnectorFor(m);
    const { input } = pushInput(given.map(reportRecordOf), { pushId: "PUSH-EXEC-S", rules: EXEC_RULES });
    const answer = await connector.pushRows(contextFor(m.target), input);
    expect(answer.status, JSON.stringify(answer)).toBe("success");
    if (answer.status !== "success") return;

    const idOf = (item: (typeof seed)[number]) => item.realInterfaceForm.rowId as string;
    const refused = new Set(answer.value.refusedRows.map((row) => row.sourceRecordId));
    const cases: Array<AnswerKeyCase<string>> = given.map((item) => ({ name: item.itemId, expected: resultOf(item.itemId, test) }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      const item = given.find((candidate) => candidate.itemId === name)!;
      expect(refused.has(idOf(item)), `${name} (${expected}) refused`).toBe(expected === "never-received");
    }));

    const expectation = expectationsFor(test).find((entry) => entry.kind === "push")!;
    const sentIds = given.filter((item) => resultOf(item.itemId, test) === "sent").map(idOf);
    expect(sentIds.length).toBeGreaterThan(0);
    expect(answer.value.sentRowCount).toBe(sentIds.length);
    expect(sentIds.filter((id) => !(expectation.sourceRecordIds ?? []).includes(id))).toEqual([]);
    // The dataset holds exactly the rows sent, and the mock received none it must never receive.
    expect([...stateOf().rows.keys()].sort()).toEqual([...sentIds].sort());
    const flags = (await requestsSeen()).flatMap((entry) => entry.flags);
    expect(flags.filter((flag) => flag.flag === "never-receive")).toEqual([]);
    expect(flags.filter((flag) => flag.flag === "class-not-approved")).toEqual([]);
    expect(Object.keys(captured.dropped[0] ?? { dataClass: 0, fieldName: 0, recordId: 0, requestIdentifier: 0 }).sort()).toEqual(["dataClass", "fieldName", "recordId", "requestIdentifier"]);
  });
});

describe("T-RP-02 CT-RP-PLANTS-DIRECT the four planted records, given directly", () => {
  it("sends an empty snapshot, refuses the two restricted and the two opinion records as the key says, and logs no value", async () => {
    const plants = seed.filter((item) => item.mockSeedForm.plantId !== undefined);
    const expected = expectationsFor("CT-RP-PLANTS-DIRECT").find((entry) => entry.kind === "direct-plants")!;
    const { connector, captured } = reportingConnectorFor(m);
    const { input } = pushInput(plants.map(reportRecordOf), { pushId: "PUSH-PLANTS" });
    const answer = await connector.pushRows(contextFor(m.target), input);
    expect(answer.status, JSON.stringify(answer)).toBe("success");
    if (answer.status !== "success") return;
    expect(answer.value.sentRowCount).toBe(expected.rowCount);
    expect(stateOf().rows.size, "the snapshot received is empty").toBe(0);

    const cases: Array<AnswerKeyCase<string>> = (expected.refused ?? []).map((row) => ({ name: row.sourceRecordId, expected: row.reason }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected: reason }) => {
      expect(answer.value.refusedRows.find((row) => row.sourceRecordId === name)?.reason, name).toBe(reason);
    }));
    // A name, a class and an id: never a value, whatever the plant holds.
    const written = JSON.stringify([captured.dropped, captured.diagnostics]);
    for (const plant of plants) {
      const fields = (plant.realInterfaceForm.fields ?? {}) as Record<string, unknown>;
      for (const value of [...Object.values(fields), plant.sentiment]) if (typeof value === "string" && value.length > 6) expect(written.includes(value), `a value of ${plant.itemId} is in a log`).toBe(false);
    }
  });
});

describe("T-RP-03 the status after a push with rows, and an empty push", () => {
  it("is ready with a loopback link after a push with rows, and no_data after an empty one", async () => {
    const { connector } = reportingConnectorFor(m);
    const sendable = seed.filter((item) => resultOf(item.itemId, "CT-RP-PUSH-EXEC-SENSITIVE") === "sent").slice(0, 3);
    expectRanAtLeastOne(sendable.length);
    await connector.pushRows(contextFor(m.target), pushInput(sendable.map(reportRecordOf), { pushId: "PUSH-STATUS-1" }).input);
    const ready = await connector.readReportStatus(contextFor(m.target), "RPT-EXEC-001");
    expect(ready.status === "success" && [ready.value.status, ready.value.link]).toEqual(["ready", "https://127.0.0.1:3457/reports/RPT-EXEC-001"]);

    const empty = await connector.pushRows(contextFor(m.target), pushInput([], { pushId: "PUSH-STATUS-2" }).input);
    expect(empty.status === "success" && empty.value.sentRowCount).toBe(0);
    expect(stateOf().rows.size).toBe(0);
    const none = await connector.readReportStatus(contextFor(m.target), "RPT-EXEC-001");
    expect(none.status === "success" && none.value.status).toBe("no_data");
  });

  it("is not_found for a report the seed does not have", async () => {
    const { connector } = reportingConnectorFor(m);
    const result = await connector.readReportStatus(contextFor(m.target), "RPT-NO-SUCH-1");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });
});

describe("T-RP-04 a malformed answer", () => {
  it("is bad_data for both operations, with nothing of the body returned", async () => {
    const { connector } = reportingConnectorFor(m);
    m.manager.setFault(m.runId, "bad_data");
    try {
      const pushed = await connector.pushRows(contextFor(m.target), pushInput([]).input);
      const status = await connector.readReportStatus(contextFor(m.target), "RPT-EXEC-001");
      expect([pushed, status].map((result) => result.status === "failure" && result.error.category)).toEqual(["bad_data", "bad_data"]);
      expect(JSON.stringify([pushed, status])).not.toMatch(/unfinished|malformed|<html/i);
    } finally {
      m.manager.setFault(m.runId, "none");
    }
  });
});

describe("T-ID-01 who is asking, against the mock", () => {
  it("a service identity or no token is unauthorised and the mock log gains no entry", async () => {
    const { connector } = reportingConnectorFor(m);
    const before = (await requestsSeen()).length;
    const service = await connector.pushRows({ ...contextFor(m.target), identity: { kind: "service", reference: "svc" } }, pushInput([]).input);
    const none = await connector.readReportStatus(contextFor(m.target, { token: null }), "RPT-EXEC-001");
    expect([service, none].map((result) => result.status === "failure" && result.error.category)).toEqual(["unauthorised", "unauthorised"]);
    expect((await requestsSeen()).length).toBe(before);
  });
});
