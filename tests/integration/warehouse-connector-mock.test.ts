// F-042 T017 (T-WH-03(b), T-WH-02, T-MAP-01, T-ID-01, T-OPS-01; FR-001, FR-004, FR-012, FR-013, FR-016, NFR-INT-07, NFR-PRV-04,
// SIM-CON-01, SIM-CON-04, SIM-CON-07, SIM-CON-08): CON-24 over HTTPS against the warehouse mock. P10: the rows and refusals of
// the seeded records come from the answer key (answer-key.json, export-expectations.json) and are counted through the T039
// helper, which fails on 0.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadChecksum } from "../../connectors/shared/load-checksum";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor } from "../helpers/export-expectations";
import { contextFor, exportRecordOf, loadInput, warehouseConnectorFor } from "../helpers/wider-backend-harness";
import { callWider, seedRecordsOf, startWarehouseMock, type StartedWarehouseMock } from "../helpers/wider-mock-harness";

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test) as { expected: string } | undefined)?.expected;

const seed = seedRecordsOf("sys-016");
// What an executive's load gives the connector: the executive holds no opinion column profile (data-model section 3.3, rule 5).
const EXEC_RULES = { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: ["interaction" as const] };

let m: StartedWarehouseMock;
beforeAll(async () => {
  m = await startWarehouseMock();
  // The mock approves the same list the connector is given, so a field of any other class is flagged (WM-04).
  m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
});
afterAll(async () => { await m.close(); });

const requestsSeen = async () => (await callWider(m.target, "GET", "/_srih/status")).json.requests as Array<{ flags: Array<{ flag: string; rowId: string }>; rowIds: string[] }>;

describe("a load of the seeded records, as an executive (CT-WH-LOAD-EXEC-SENSITIVE)", () => {
  it("sends exactly the rows the answer key says are loaded, names every other one it was given, and the mock flags nothing", async () => {
    const test = "CT-WH-LOAD-EXEC-SENSITIVE";
    // The records the hub would hand over: every one the answer key does not say the hub itself withholds from this requester.
    const given = seed.filter((item) => resultOf(item.itemId, test) !== "not-loaded");
    const { connector, captured } = warehouseConnectorFor(m);
    const { input } = loadInput(given.map(exportRecordOf), { loadId: "LOAD-EXEC-S", rules: EXEC_RULES });
    const answer = await connector.load(contextFor(m.target), input);
    expect(answer.status).toBe("success");
    if (answer.status !== "success") return;

    const idOf = (item: (typeof seed)[number]) => item.realInterfaceForm.sourceRecordId as string;
    const refused = new Set(answer.value.refusedRows.map((row) => row.sourceRecordId));
    const cases: Array<AnswerKeyCase<string>> = given.map((item) => ({ name: item.itemId, expected: resultOf(item.itemId, test) }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      const item = given.find((candidate) => candidate.itemId === name)!;
      expect(refused.has(idOf(item)), `${name} (${expected}) refused`).toBe(expected === "never-received");
    }));

    const expectation = expectationsFor("CT-WH-LOAD-EXEC-SENSITIVE").find((entry) => entry.kind === "load" && entry.requester === "exec-S")!;
    // The seed holds part of the store a started system loads (the key's `rowCount` is for that whole load, through the
    // gateway, T019): every seeded row the key calls loaded is in that load's id list, and exactly those were sent.
    const loadedIds = given.filter((item) => resultOf(item.itemId, test) === "loaded").map(idOf);
    expect(loadedIds.length).toBeGreaterThan(0);
    expect(answer.value.sentRowCount).toBe(loadedIds.length);
    expect(loadedIds.filter((id) => !(expectation.sourceRecordIds ?? []).includes(id))).toEqual([]);
    // The mock holds as many rows as were sent, with the checksum the hub computed, and received none it must never receive.
    const status = await callWider(m.target, "GET", "/warehouse/loads/LOAD-EXEC-S", { person: undefined, token: m.target.identity.tokenFor(contextFor(m.target).identity.reference, "warehouse") });
    expect(status.json).toMatchObject({ rowCount: answer.value.sentRowCount, checksum: answer.value.sentChecksum });
    const flags = (await requestsSeen()).flatMap((entry) => entry.flags);
    expect(flags.filter((flag) => flag.flag === "never-receive")).toEqual([]);
    expect(flags.filter((flag) => flag.flag === "class-not-approved")).toEqual([]);
    // Every dropped field is logged by name and class with no value.
    expect(captured.dropped.length).toBeGreaterThan(0);
    expect(Object.keys(captured.dropped[0]).sort()).toEqual(["dataClass", "fieldName", "recordId", "requestIdentifier"]);
  });
});

describe("T-WH-03(b) the four planted records, given directly", () => {
  it("receives 0 rows, refuses the two restricted and the two opinion records as the answer key says, and logs no value", async () => {
    const plants = seed.filter((item) => item.itemId.startsWith("PLANT-FILTER-"));
    const expected = expectationsFor("CT-WH-PLANTS-DIRECT").find((entry) => entry.kind === "direct-plants")!;
    const { connector, captured } = warehouseConnectorFor(m);
    const before = (await requestsSeen()).length;
    const { input } = loadInput(plants.map(exportRecordOf), { loadId: "LOAD-PLANTS" });
    const answer = await connector.load(contextFor(m.target), input);
    expect(answer.status).toBe("success");
    if (answer.status !== "success") return;

    const cases: Array<AnswerKeyCase<{ reason: string }>> = (expected.refused ?? []).map((row) => ({ name: row.sourceRecordId, expected: { reason: row.reason } }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected: want }) => {
      expect(answer.value.refusedRows.find((row) => row.sourceRecordId === name)?.reason, name).toBe(want.reason);
    }));
    expect(answer.value.refusedRows).toHaveLength(expected.refused?.length ?? -1);
    expect(answer.value.sentRowCount).toBe(expected.rowCount);
    // No request reached the mock.
    expect((await requestsSeen()).length).toBe(before);

    // Each record left out has an entry, and one more entry for each opinion field of an opinion record that holds a value.
    for (const row of answer.value.refusedRows) expect(captured.dropped.some((entry) => entry.recordId === row.sourceRecordId && entry.fieldName === "(record)"), row.sourceRecordId).toBe(true);
    const opinionEntries = captured.dropped.filter((entry) => entry.fieldName === "sentiment");
    expect(opinionEntries).toHaveLength(answer.value.refusedRows.filter((row) => row.reason === "opinion_value").length);
    // Neither the log nor the diagnostics hold a dropped value or a canary phrase.
    const everythingLogged = JSON.stringify([captured.dropped, captured.diagnostics]);
    for (const value of ["negative", "Synthetic restricted commitment.", "Synthetic interaction."]) expect(everythingLogged).not.toContain(value);
  });
});

describe("T-WH-02 a record with no scope and one with no level are named, and the others load", () => {
  it("names the two, sends the rest and the mock holds exactly those", async () => {
    const loadable = seed.filter((item) => resultOf(item.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded").slice(0, 4).map(exportRecordOf);
    const noScope = { ...loadable[0], record: { ...loadable[0].record, id: "5eed0000-0000-4000-8000-0000000f0001", scope: undefined } };
    const noLevel = { ...loadable[1], record: { ...loadable[1].record, id: "5eed0000-0000-4000-8000-0000000f0002", sensitivity: undefined } };
    const { connector } = warehouseConnectorFor(m);
    const { input } = loadInput([noScope, noLevel, loadable[2], loadable[3]], { loadId: "LOAD-NO-SCOPE" });
    const answer = await connector.load(contextFor(m.target), input);
    expect(answer.status === "success" && answer.value.refusedRows).toEqual([
      { sourceRecordId: noScope.record.id, reason: "missing_scope" },
      { sourceRecordId: noLevel.record.id, reason: "missing_sensitivity" },
    ]);
    expect(answer.status === "success" && answer.value.sentRowCount).toBe(2);
  });
});

describe("a sent row carries exactly the approved classes (T-MAP-01 over the wire)", () => {
  it("with [general] approved, no row field is of another class, and the mock records them", async () => {
    const loadable = seed.filter((item) => resultOf(item.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded" && item.realInterfaceForm.sourceTable === "risk").slice(0, 5).map(exportRecordOf);
    expect(loadable.length).toBeGreaterThan(0);
    const { connector } = warehouseConnectorFor(m);
    const before = (await requestsSeen()).length;
    const { input } = loadInput(loadable, { loadId: "LOAD-CLASSES" });
    const answer = await connector.load(contextFor(m.target), input);
    expect(answer.status).toBe("success");
    const added = (await requestsSeen()).slice(before);
    expect(added).toHaveLength(1);
    const received = added[0] as unknown as { fields: Array<{ name: string; dataClass: string }> };
    expect(received.fields.length).toBeGreaterThan(0);
    for (const field of received.fields) expect(field.dataClass, field.name).toBe("general");
    expect(loadChecksum([])).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("T-ID-01 against the mock", () => {
  it("a service identity or no token is unauthorised and the mock's request log gains no entry", async () => {
    const { connector } = warehouseConnectorFor(m);
    const before = (await requestsSeen()).length;
    const one = [exportRecordOf(seed.find((item) => resultOf(item.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded")!)];
    const asService = await connector.load(contextFor(m.target, { kind: "service" }), loadInput(one).input);
    const noToken = await connector.load(contextFor(m.target, { token: null }), loadInput(one).input);
    for (const answer of [asService, noToken]) expect(answer.status === "failure" && answer.error.category).toBe("unauthorised");
    expect((await requestsSeen()).length).toBe(before);
  });

  it("a token for another audience reaches the mock and is refused 401, which the connector reports as unauthorised", async () => {
    const { connector } = warehouseConnectorFor(m);
    const one = [exportRecordOf(seed.find((item) => resultOf(item.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded")!)];
    const wrong = m.target.identity.tokenFor(contextFor(m.target).identity.reference, "database");
    const answer = await connector.load(contextFor(m.target, { token: wrong }), loadInput(one).input);
    expect(answer.status === "failure" && answer.error.category).toBe("unauthorised");
  });
});

describe("readLoadStatus", () => {
  it("returns the held status after a load and not_found for a load the mock never saw", async () => {
    const { connector } = warehouseConnectorFor(m);
    const one = [exportRecordOf(seed.find((item) => resultOf(item.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded")!)];
    const sent = await connector.load(contextFor(m.target), loadInput(one, { loadId: "LOAD-STATUS" }).input);
    const status = await connector.readLoadStatus(contextFor(m.target), "LOAD-STATUS");
    expect(sent.status === "success" && status.status === "success" && status.value).toEqual({ loadId: "LOAD-STATUS", status: "complete", rowCount: 1, checksum: sent.status === "success" ? sent.value.sentChecksum : "" });
    const none = await connector.readLoadStatus(contextFor(m.target), "LOAD-NEVER-SENT");
    expect(none.status === "failure" && none.error.category).toBe("not_found");
  });
});
