// F-020 T046 (TS T-LOG-02; FR-015, FS-AIC-03, FS-AIG-04, FS-ACC-05, FS-ACC-08, DC-08): the `sentiment` row of the AI Suggestion log
// is an opinion. Read by a user without the column profile (U4) by any route of the records mock, its value is masked and never
// returned. Read by a holder (U1) it is returned, and the hub writes one access-log entry for the read.
// U4 is never proposed a sentiment (PC-09), so the row U4 reads is set up by the log writer on U4's own item: it proves the
// mock's masking by itself, whatever the owner rule says. A copy of the rule: early warning (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, copyItemTo, itemOwnedBy, logRowsOf, logWriterOf, openAndRequest, prepareAiCapture, requestProposal, startAiCaptureSystem,
  START_LIMIT, storeAs, valuesOfField,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U4 } = aiUsers();
const CASE = "CAP-C37";
const VALUE = "negative";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** The writer creates one sentiment row on an item, as the first phase of a proposal would for a holder of the profile. */
async function writeSentimentRow(itemId: string, owner: string): Promise<string> {
  const { connector, context } = logWriterOf(system);
  const id = randomUUID();
  const written = await connector.createAiSuggestionRows(context, [{
    id, targetRecord: `capture-item:${itemId}`, field: "sentiment", suggestedValue: VALUE,
    sources: JSON.stringify({ requestId: randomUUID(), source: "email", spans: [] }), time: new Date().toISOString(), user: owner,
  }]);
  expect(written.status, JSON.stringify(written)).toBe("success");
  return id;
}

describe("T-LOG-02 FS-ACC-05 a user without the column profile never reads a sentiment value", () => {
  it("fs_acc_05 U4 reading the row by its id or in a list gets no value", async () => {
    const itemId = await copyItemTo(system, CASE, U1, U4);
    const rowId = await writeSentimentRow(itemId, U4);
    const { connector, context } = storeAs(system, U4);

    const listed = await connector.listRecords(context, "ai-suggestion", { where: { targetRecord: `capture-item:${itemId}` }, fields: ["field", "suggestedValue"], pageSize: 100 });
    const read = await connector.readRecord(context, "ai-suggestion", rowId, ["field", "suggestedValue"]);
    for (const [route, result] of [["list", listed], ["read by id", read]] as const) {
      const text = JSON.stringify(result);
      expect(text, `${route} holds the value`).not.toContain(VALUE);
    }
    if (listed.status === "success") expect(listed.value.records.filter((row) => row.field === "sentiment" && row.suggestedValue !== undefined && row.suggestedValue !== null), "an unmasked sentiment row in the list").toEqual([]);
  });

  it("fs_acc_05 the same row is not masked for U1 in the mock: the control that the value is there to be hidden", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const rowId = await writeSentimentRow(itemId, U1);
    const { connector, context } = storeAs(system, U1);
    const read = await connector.readRecord(context, "ai-suggestion", rowId, ["field", "suggestedValue"]);
    expect(read.status).toBe("success");
    if (read.status === "success") expect(read.value.suggestedValue).toBe(VALUE);
  });
});

describe("T-LOG-02 FR-015 the hub logs a read of the sentiment value", () => {
  it("fs_acc_08 U1's proposal is shown with its sentiment, and a later view of it adds one access-log entry for that row", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    expect(valuesOfField(first, "sentiment")).toHaveLength(1);
    const [row] = logRowsOf(system, itemId).filter((entry) => entry.srih_field === "sentiment");
    const rowId = String(row.srih_aisuggestionid);

    const entriesFor = () => system.records.accessLogRows().filter((entry) => entry.srih_action === "read" && String(entry.srih_recordtable) === "srih_aisuggestion" && String(entry.srih_recordids).split("\n").includes(rowId));
    const before = entriesFor().length;
    const again = await requestProposal(system, await system.tokenFor(U1), itemId);
    expect(again.status, again.text).toBe(200);
    expect(valuesOfField(again, "sentiment")).toHaveLength(1);
    expect(entriesFor().length - before, "access-log entries for one more view of the sentiment row").toBe(1);
  });
});
