// F-042 T027 (T-RP-01, T-RP-07, T-RP-08, T-RP-09, T-EXP-01, T-EXP-03, T-EXP-04 for the push; FR-009, FR-010, FR-012, FS-RPT-04,
// FS-ACC-02, NFR-SEC-A11, NFR-SEC-D05, NFR-RF-01, NFR-INT-13): a report push through the started system, with the push gateway and
// CON-26 built over the system's own records mock and reporting mock. P10: every expected row, count and refusal comes from the
// answer key (export-expectations.json); each test counts its cases through the T039 helper and fails on 0.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { entitySetOf } from "../../connectors/record-store/mapping";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { contentChecksumOfHeld, expectationsFor, requesterId } from "../helpers/export-expectations";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { reportPushes } from "../helpers/started-wider-gateways";
import { createReportPushGateway } from "../../services/bff/src/exports/report-push-gateway";
import { accessDependenciesOf } from "../helpers/started-wider-gateways";

vi.setConfig({ testTimeout: 120_000 });

const REPORT = "RPT-EXEC-001";
const DATASET = "DS-EXEC-001";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
}, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => {
  system.records.reset();
  system.records.setAccessLogWritable(true);
  system.wider.reporting.mock.resetRun(system.wider.reporting.runId);
  system.wider.reporting.mock.setRunSettings(system.wider.reporting.runId, { approvedDataClasses: ["general"] });
});

const stateOf = () => system.wider.reporting.mock.stateOf(system.wider.reporting.runId)!;
const heldRows = () => [...stateOf().rows.values()];
const requestCount = async () => (await system.wider.reporting.requests()).length;
const pushExpectation = (test: string, requester: string) => {
  const entry = expectationsFor(test).find((candidate) => candidate.requester === requester && candidate.kind.startsWith("push"));
  if (!entry) throw new Error(`The answer key has no ${test} entry for ${requester}.`);
  return entry;
};
const logRowsOf = (person: string) => system.records.accessLogRows().filter((row) => row.srih_actinguser === person && row.srih_action === "export");

/** A full push as `exec-S`, so a later test starts from a dataset that holds the report. */
async function fullPush(pushId: string) {
  const { gateway, userFor, captured } = reportPushes(system);
  const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).pushReport({ reportId: REPORT, pushId });
  return { answer, captured };
}

describe("T-RP-01 CT-RP-PUSH-EXEC-SENSITIVE: an executive's push carries exactly the rows the answer key lists", () => {
  it("replaces the dataset with the key's rows: no Retail-facing row, none above General, none the mock must never receive", async () => {
    const expected = pushExpectation("CT-RP-PUSH-EXEC-SENSITIVE", "exec-S");
    const { answer } = await fullPush("PUSH-EXEC-S");
    expect(answer.status, JSON.stringify(answer)).toBe("success");
    if (answer.status !== "success") return;
    const held = heldRows();
    const cases: Array<AnswerKeyCase<string>> = (expected.sourceRecordIds ?? []).map((id) => ({ name: id, expected: "pushed" }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name }) => { expect(held.some((row) => row.rowId === name), `${name} held`).toBe(true); }));
    expect(held).toHaveLength(expected.rowCount ?? -1);
    expect(answer.value.sentRowCount).toBe(expected.rowCount);
    expect(held.every((row) => row.scope === "network" && row.sensitivity === "general")).toBe(true);
    expect(contentChecksumOfHeld(held.map((row) => ({ ...row, sourceRecordId: row.rowId })), system.simulationNow)).toBe(expected.contentChecksum);
    const flags = (await system.wider.reporting.requests()).flatMap((entry) => entry.flags as Array<{ flag: string }>);
    expect(flags.filter((flag) => flag.flag === "never-receive")).toEqual([]);
    expect(stateOf().status).toBe("ready");
  });

  it("writes the export entries before the request, naming ids and a count and never a value", async () => {
    const { answer } = await fullPush("PUSH-EXEC-LOG");
    expect(answer.status).toBe("success");
    const entries = logRowsOf(requesterId("exec-S"));
    expect(entries.length).toBeGreaterThan(0);
    expect(JSON.stringify(entries)).not.toMatch(/"title"|"description"|closureNote/);
  });
});

describe("T-RP-07 CT-RP-PUSH-RETAIL-ONLY: a requester who may not see the audience is refused with no call", () => {
  it("is not_allowed / AUDIENCE-ACCESS, writes a refusal entry, sends 0 requests and leaves the dataset as it was", async () => {
    const expected = pushExpectation("CT-RP-PUSH-RETAIL-ONLY", "retail-G");
    await fullPush("PUSH-BEFORE-RETAIL");
    const before = await requestCount();
    const held = heldRows().length;
    const { gateway, userFor } = reportPushes(system);
    const answer = await gateway.forUser(userFor("retail-G"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-RETAIL" });
    expect(answer.status === "failure" && { category: answer.error.category, ruleId: answer.error.ruleId }).toEqual(expected.refusal);
    expect(await requestCount()).toBe(before);
    expect(heldRows()).toHaveLength(held);
    expect(logRowsOf(requesterId("retail-G")).filter((row) => row.srih_outcome === "refused")).toHaveLength(1);
  });
});

describe("T-RP-09 CT-RP-PUSH-OWN-NARROWER: a narrower export right never replaces the report", () => {
  it("is not_allowed / EXPORT-PARTIAL with the key's count, 0 new requests, one refusal entry, and the dataset unchanged", async () => {
    const expected = pushExpectation("CT-RP-PUSH-OWN-NARROWER", "own-G");
    await fullPush("PUSH-BEFORE-OWN");
    const before = await requestCount();
    const heldBefore = heldRows().map((row) => row.rowId).sort();
    const { gateway, userFor, captured } = reportPushes(system);
    const answer = await gateway.forUser(userFor("own-G"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-OWN" });
    expect(answer.status === "failure" && { category: answer.error.category, ruleId: answer.error.ruleId }).toEqual(expected.refusal);
    expect(await requestCount()).toBe(before);
    expect(heldRows().map((row) => row.rowId).sort()).toEqual(heldBefore);
    const person = requesterId("own-G");
    const refusals = logRowsOf(person).filter((row) => row.srih_outcome === "refused");
    expect(refusals).toHaveLength(1);
    expect(captured.logs.filter((entry) => entry.outcome === "EXPORT-PARTIAL")).toHaveLength(1);
  });

  // OPEN QUESTION A (implementation-notes.md, "Engager export right"): the key counts 125, which treats own-G's one commitment as
  // exportable ("own"); the base role table gives an engager `own-saved-view`, which exports none, so the hub counts 126. Two approved
  // sources disagree, so a person decides (G02). Held as a named skip with the key's number, not changed to match the code.
  it.skip("counts the key's notExportableInAudienceCount for own-G", async () => {
    const expected = pushExpectation("CT-RP-PUSH-OWN-NARROWER", "own-G");
    await fullPush("PUSH-BEFORE-OWN-COUNT");
    const { gateway, userFor, captured } = reportPushes(system);
    await gateway.forUser(userFor("own-G"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-OWN-COUNT" });
    expect(captured.logs.find((entry) => entry.outcome === "EXPORT-PARTIAL")?.notExportableInAudienceCount).toBe(expected.notExportableInAudienceCount);
  });
});

describe("T-RP-08 a push is always a full snapshot", () => {
  it("sends an empty snapshot when no record is left in the audience, and the status becomes no_data", async () => {
    await fullPush("PUSH-FULL");
    expect(heldRows().length).toBeGreaterThan(0);
    for (const table of ["commitment", "risk"] as const) {
      for (const row of system.records.readRows(entitySetOf(table))) system.records.removeRow(entitySetOf(table), String(row[`srih_${table}id`]));
    }
    const { answer } = await fullPush("PUSH-EMPTY");
    expect(answer.status === "success" && answer.value.sentRowCount).toBe(0);
    expect(heldRows()).toHaveLength(0);
    expect(stateOf().status).toBe("no_data");
  });

  it("sends nothing when one page of the record store fails", async () => {
    const before = await requestCount();
    const base = accessDependenciesOf(system);
    // Only the commitment pages fail: the access settings are read from the same store and must still be readable.
    const wrapped = {
      ...base,
      gateway: {
        ...base.gateway,
        forUser: (user: never, requestId: string) => {
          const store = base.gateway.forUser(user, requestId);
          return { ...store, listRecords: async (table: "commitment", ...rest: unknown[]) => (table === "commitment" ? { status: "failure", error: { category: "unavailable", retryable: true } } : (store.listRecords as (...args: unknown[]) => unknown)(table, ...rest)) };
        },
      },
    };
    const { connector, userFor } = reportPushes(system);
    const gateway = createReportPushGateway({ access: wrapped as never, reporting: connector, sendSecurityEvent: () => undefined });
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-PAGE-FAIL" });
    expect(answer.status === "failure" && answer.error.category, JSON.stringify(answer)).toBe("unavailable");
    expect(await requestCount()).toBe(before);
  });
});

describe("the report setting and the real catalogue", () => {
  it("an unknown reportId is not_found and nothing is sent", async () => {
    const before = await requestCount();
    const { gateway, userFor } = reportPushes(system);
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).pushReport({ reportId: "RPT-NO-SUCH", pushId: "PUSH-X" });
    expect(answer.status === "failure" && answer.error.category).toBe("not_found");
    expect(await requestCount()).toBe(before);
  });

  it("T-RP-06 the real catalogue is blocked: not_allowed / OI-01 and 0 mock requests", async () => {
    const before = await requestCount();
    const { gateway, userFor } = reportPushes(system, { catalogue: "real" });
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-BLOCKED" });
    expect(answer.status === "failure" && { category: answer.error.category, ruleId: answer.error.ruleId }).toEqual({ category: "not_allowed", ruleId: "OI-01" });
    expect(await requestCount()).toBe(before);
  });
});

describe("T-RP-04 bad_data from the tool", () => {
  it("is bad_data, sends one flow.failed with flowId=report-push, and carries nothing of the body", async () => {
    system.wider.reporting.setFault("bad_data");
    try {
      const { gateway, userFor, captured } = reportPushes(system);
      const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).pushReport({ reportId: REPORT, pushId: "PUSH-BAD" });
      expect(answer.status === "failure" && answer.error.category).toBe("bad_data");
      expect(captured.events).toHaveLength(1);
      expect(captured.events[0]).toMatchObject({ type: "flow.failed" });
      expect(captured.events[0].detail).toContain("flowId=report-push");
    } finally {
      system.wider.reporting.setFault("none");
    }
  });
});

describe("T-FLT-03 the tool is down", () => {
  it("opens the breaker on the 5th failed push, and exactly one flow.failed is sent", async () => {
    system.wider.reporting.setFault("down");
    try {
      const { gateway, userFor, captured } = reportPushes(system, { guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } } });
      const person = gateway.forUser(userFor("exec-S"), randomUUID());
      const answers = [];
      for (let n = 1; n <= 6; n += 1) answers.push(await person.pushReport({ reportId: REPORT, pushId: `PUSH-DOWN-${n}` }));
      expect(answers.map((answer) => answer.status === "failure" && answer.error.ruleId)).toEqual([undefined, undefined, undefined, undefined, "BREAKER-OPENED", "BREAKER-OPEN"]);
      expect(captured.events).toHaveLength(1);
      expect(captured.events[0].detail).toContain("flowId=report-push");
    } finally {
      system.wider.reporting.setFault("none");
    }
  });
});

describe("DATASET and status", () => {
  it("reads the report status as ready after a push with rows", async () => {
    await fullPush("PUSH-STATUS");
    const { gateway, userFor } = reportPushes(system);
    const status = await gateway.forUser(userFor("exec-S"), randomUUID()).readReportStatus(REPORT);
    expect(status.status === "success" && status.value.status).toBe("ready");
    expect(DATASET).toBe("DS-EXEC-001");
  });
});
