// CON-08 against the records mock for what F-018 adds to the store (TS-24, TS-37 records part; FR-019, FR-020,
// FR-033, SIM-CON-08, SIM-MCK-05, SIM-MCK-09, NFR-SEC-D03; CR-F018-01): the new columns, the four new tables, the
// relationship from an interaction to its documents, and the five fault modes for each.
import { createHash, randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import type { ChangeSetWrite, Relationship, StoredRecord } from "../../connectors/record-store/port";
import { APPROVED_DATA_CLASSES } from "../../connectors/record-store/settings";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { CAPTURE_TABLES, captureSample, type CaptureTable } from "../support/capture-samples";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const ME = resolveSeededUserId(LEAD)!;
const SHARED_IDENTITY = createHash("sha256").update("synthetic meeting identity").digest("hex");
// The port's table and relationship words that F-018 adds; cast once here, so the rest of the file reads plainly.
const asTable = (table: CaptureTable) => table as TableName;
const DOCUMENTS = "documents" as Relationship;

const fieldNamesOf = (fields: Record<string, unknown>) => Object.keys(fields);
const documentFields = (number: number) => ({
  title: `Synthetic attachment ${number}`, url: `https://files.example.test/${number}`, scope: "network",
  sensitivity: "general", responsiblePerson: ME,
});

describe("TS-24 the capture tables through the connector", () => {
  let harness: RegisterStoreHarness;
  beforeAll(async () => { harness = await startRegisterStoreHarness(); });
  afterAll(async () => { await harness.close(); });

  const create = async (table: CaptureTable, fields = captureSample[table](ME)) =>
    ok(await harness.connector.createRecord(harness.as(LEAD), asTable(table), fields));
  const read = async (table: TableName, id: string, fields: string[]) =>
    ok(await harness.connector.readRecord(harness.as(LEAD), table, id, fields));

  it.each(CAPTURE_TABLES)("fr_019 %s: a new row reads back every field as sent, and is listed for its user", async (table) => {
    const fields = captureSample[table](ME);
    const { id } = await create(table, fields);
    expect(await read(asTable(table), id, fieldNamesOf(fields))).toMatchObject(fields);
    const listed = ok(await harness.connector.listRecords(harness.as(LEAD), asTable(table), { where: { user: ME }, pageSize: 100 }));
    expect(listed.records.map((record) => record.id)).toContain(id);
    // capture-records.ts asks for one row by its id and its user together.
    const one = ok(await harness.connector.listRecords(harness.as(LEAD), asTable(table), { where: { id, user: ME }, pageSize: 1 }));
    expect(one.records.map((record) => record.id)).toEqual([id]);
  });

  it("fr_019 a capture item holds its interaction, shared identity and note text, and empties each with null", async () => {
    const meeting = ok(await harness.connector.createRecord(harness.as(LEAD), "interaction", sample.interaction({ responsiblePerson: ME })));
    const added = { interaction: meeting.id, sharedIdentity: SHARED_IDENTITY, noteText: "Synthetic note" };
    const { id, version } = await create("capture-item", { ...captureSample["capture-item"](ME), ...added });
    expect(await read("capture-item", id, Object.keys(added))).toMatchObject(added);

    const emptied = { interaction: null, sharedIdentity: null, noteText: null };
    ok(await harness.connector.updateRecord(harness.as(LEAD), "capture-item", id, version, emptied));
    const after = await read("capture-item", id, Object.keys(emptied));
    expect([after.interaction ?? null, after.sharedIdentity ?? null, after.noteText ?? null]).toEqual([null, null, null]);
  });

  it("fr_020 an interaction holds a shared identity", async () => {
    const fields = sample.interaction({ responsiblePerson: ME, sharedIdentity: SHARED_IDENTITY });
    const { id } = ok(await harness.connector.createRecord(harness.as(LEAD), "interaction", fields));
    expect((await read("interaction", id, ["sharedIdentity"])).sharedIdentity).toBe(SHARED_IDENTITY);
  });

  it.each([
    ["calendar-opt-in", { decision: "maybe" }],
    ["capture-item", { sharedIdentity: "not-a-hash" }],
    ["waiting-attachment", { countedFailures: 9 }],
    ["waiting-attachment", { attachmentState: "lost" }],
    ["calendar-read-point", { failedRuns: -1 }],
    ["capture-item", { emailBody: "Synthetic body" }],
  ] as const)("fr_019 %s refuses %o, and takes the same row without it", async (table, wrong) => {
    const right = captureSample[table](ME);
    await create(table, right);
    const result = await harness.connector.createRecord(harness.as(LEAD), asTable(table), { ...right, ...wrong });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });

  it("sim_mck_09 a column the mapping does not know is not returned", () => {
    const row = { srih_failedruns: 0, srih_emailbody: "Synthetic body", srih_categories: "private" };
    expect(fromRow(asTable("calendar-read-point"), row)).toEqual({ failedRuns: 0 });
  });

  it("fr_033 an interaction holds 250 documents, each listed once", async () => {
    const meeting = ok(await harness.connector.createRecord(harness.as(LEAD), "interaction", sample.interaction({ responsiblePerson: ME })));
    const ids = Array.from({ length: 250 }, () => randomUUID());
    // A change set takes at most 60 writes: 30 documents created and 30 attached.
    for (let start = 0; start < ids.length; start += 30) {
      const writes: ChangeSetWrite[] = ids.slice(start, start + 30).flatMap((id, offset): ChangeSetWrite[] => [
        { action: "create", table: "document", id, fields: documentFields(start + offset) },
        { action: "associate", table: "interaction", id: meeting.id, relationship: DOCUMENTS, targetId: id },
      ]);
      ok(await harness.connector.applyChangeSet(harness.as(LEAD), writes));
    }
    const related = ok(await harness.connector.listRelated(harness.as(LEAD), "interaction", meeting.id, DOCUMENTS, { fields: ["title"] }));
    expect(new Set(related.records.map((record) => record.id))).toEqual(new Set(ids));
    expect(related.records).toHaveLength(250);
  }, 30_000);
});

describe("NFR-SEC-D03 data classes", () => {
  it("cf_09 a store not approved for opinion text is never sent the note text", async () => {
    const omitted: ConnectorDiagnostic[] = [];
    const harness = await startRegisterStoreHarness({}, {
      approvedDataClasses: APPROVED_DATA_CLASSES.filter((dataClass) => dataClass !== "opinion"),
      onDiagnostic: (entry) => omitted.push(entry),
    });
    try {
      const fields = { ...captureSample["capture-item"](ME), noteText: "Synthetic note" };
      const { id } = ok(await harness.connector.createRecord(harness.as(LEAD), "capture-item", fields));
      const stored = harness.running.mock.readRows(harness.running.run.runId, "srih_captureitems").find((row) => row.srih_captureitemid === id);
      expect(stored?.srih_notetext).toBeUndefined();
      expect(omitted.flatMap((entry) => entry.omittedFieldNames ?? [])).toEqual(["noteText"]);
    } finally {
      await harness.close();
    }
  });
});

// ----- the five fault modes for each new table and the new relationship (SIM-MCK-05) -----

type Outcome = ConnectorResult<unknown>;
interface Prepared { meetingId: string; documentId: string }
type Operation = { name: string; call(harness: RegisterStoreHarness, prepared: Prepared): Promise<Outcome> } & (
  | { kind: "read" }
  | { kind: "write"; entitySet: string }
);

const ENTITY_SETS: Record<CaptureTable, string> = {
  "capture-item": "srih_captureitems", "calendar-opt-in": "srih_calendaroptins", "calendar-read-point": "srih_calendarreadpoints",
  "capture-rate": "srih_capturerates", "waiting-attachment": "srih_waitingattachments",
};

const OPERATIONS: Operation[] = [
  ...CAPTURE_TABLES.flatMap((table): Operation[] => [
    {
      name: `listRecords ${table}`, kind: "read",
      call: (h) => h.connector.listRecords(h.as(LEAD), asTable(table), { where: { user: ME }, pageSize: 50 }),
    },
    {
      name: `createRecord ${table}`, kind: "write", entitySet: ENTITY_SETS[table],
      call: (h) => h.connector.createRecord(h.as(LEAD), asTable(table), captureSample[table](ME)),
    },
  ]),
  {
    name: "listRelated documents", kind: "read",
    call: (h, p) => h.connector.listRelated(h.as(LEAD), "interaction", p.meetingId, DOCUMENTS, { fields: ["title"] }),
  },
];

let started: RegisterStoreHarness | undefined;
afterEach(async () => { await started?.close(); started = undefined; });

/** A store holding one interaction with one document and one row of each capture table, then put into `mode`. */
async function startWith(mode: FaultMode): Promise<{ harness: RegisterStoreHarness; prepared: Prepared }> {
  // The slow delay and the call budget are shortened; the throttled wait is longer than the budget (as
  // record-store-interactions.test.ts does), so the connector ends at once instead of waiting.
  const harness = await startRegisterStoreHarness(
    { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
    { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
  );
  started = harness;
  const meeting = ok(await harness.connector.createRecord(harness.as(LEAD), "interaction", sample.interaction({ responsiblePerson: ME })));
  const document = ok(await harness.connector.createRecord(harness.as(LEAD), "document", documentFields(1)));
  ok(await harness.connector.associate(harness.as(LEAD), "interaction", meeting.id, DOCUMENTS, document.id));
  for (const table of CAPTURE_TABLES) ok(await harness.connector.createRecord(harness.as(LEAD), asTable(table), captureSample[table](ME)));
  harness.running.setFault(mode);
  return { harness, prepared: { meetingId: meeting.id, documentId: document.id } };
}

const categoryOf = (result: Outcome) => (result.status === "failure" ? result.error.category : "success");
const idsOf = (result: Outcome) => (ok(result) as { records: StoredRecord[] }).records.map((record) => record.id);
const rowCount = (harness: RegisterStoreHarness, entitySet: string) => harness.running.mock.readRows(harness.running.run.runId, entitySet).length;

describe.each(OPERATIONS)("SIM-MCK-05 five fault modes: $name", (operation) => {
  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("%s gives %s", async (mode, category) => {
    const { harness, prepared } = await startWith(mode);
    expect(categoryOf(await operation.call(harness, prepared))).toBe(category);
  });

  it("bad data: a read gives bad_data; a single write has no reply body to be wrong, so it is applied", async () => {
    const { harness, prepared } = await startWith("bad_data");
    const result = await operation.call(harness, prepared);
    expect(categoryOf(result)).toBe(operation.kind === "read" ? "bad_data" : "success");
  });

  it("duplicate: a read gives the same rows as no fault; a write is applied once", async () => {
    const { harness, prepared } = await startWith("none");
    if (operation.kind === "read") {
      const normal = idsOf(await operation.call(harness, prepared));
      harness.running.setFault("duplicate");
      expect(idsOf(await operation.call(harness, prepared))).toEqual(normal);
      expect(normal.length).toBeGreaterThan(0);
      return;
    }
    const before = rowCount(harness, operation.entitySet);
    harness.running.setFault("duplicate");
    expect(categoryOf(await operation.call(harness, prepared))).toBe("success");
    expect(rowCount(harness, operation.entitySet) - before).toBe(1);
  });
}, 30_000);

describe.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"], ["bad_data", "success"], ["duplicate", "success"]] as const)(
  "SIM-MCK-05 associate a document under %s", (mode, category) => {
    it(`gives ${category}`, async () => {
      const { harness, prepared } = await startWith(mode);
      expect(categoryOf(await harness.connector.associate(harness.as(LEAD), "interaction", prepared.meetingId, DOCUMENTS, prepared.documentId))).toBe(category);
    });
  }, 30_000,
);
