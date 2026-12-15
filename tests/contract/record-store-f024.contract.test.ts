// F-024 T005 (TS-27 records part; FR-002, FR-007, FR-009, FR-021, FR-025, SC-011, NFR-DAT-01, SIM-CON-08, SIM-MCK-05,
// SIM-MCK-15; CR-F024-01): CON-08 and the records mock for the document change. A Document row holds seven new columns;
// its parent never changes (RS-25); a link to a record of another scope or level is refused (RS-26); history rows are
// never changed (RS-27) and a link ends only by archive (RS-12); topics hang from a document; the change sets are all
// or nothing; and each shape behaves under the five fault modes. A person runs this same file in sandbox mode.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ChangeSetWrite, RecordFields } from "../../connectors/record-store/port";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import { LEAD, newId, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import {
  documentAnswerKeySeededBackends, documentHistoryFields, documentLinkFields, newDocumentFields, seededInteraction,
  seededOrganisationLike, seededOrganisationOtherThan, seededTopicId,
} from "../support/document-store";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const stored = (entitySet: string, id: string) => harness.running.mock.readRow(harness.running.run.runId, entitySet, id);

async function create(store: RegisterStoreHarness, table: TableName, fields: RecordFields): Promise<string> {
  const created = await store.connector.createRecord(store.as(LEAD), table, fields);
  if (created.status !== "success") throw new Error(`could not create ${table}: ${created.error.category} ${JSON.stringify(created.error)}`);
  return created.value.id;
}

async function versionOf(store: RegisterStoreHarness, table: TableName, id: string): Promise<string> {
  const read = await store.connector.readRecord(store.as(LEAD), table, id, ["state"]);
  if (read.status !== "success") throw new Error(`could not read ${table} ${id}`);
  return read.value.version;
}

describe("TS-27 the Document row holds the seven new columns and keeps its parent (CR-F024-01 A, RS-25)", () => {
  it("fr_002 reads back parentTable, parentRecord, retentionLabel, labelState, fileName, fileSize and removal unchanged", async () => {
    const parent = seededInteraction();
    const id = await create(harness, "document", newDocumentFields(parent));
    const read = await harness.connector.readRecord(harness.as(LEAD), "document", id, ["parentTable", "parentRecord", "retentionLabel", "labelState", "fileName", "fileSize", "removal"]);
    expect(read.status === "success" && read.value).toMatchObject({
      parentTable: "srih_interaction", parentRecord: parent.id, retentionLabel: "Retain 7 years", labelState: "applied",
      fileName: "letter.docx", fileSize: 2048,
    });
  });

  it.each([["parentTable", "srih_risk"], ["parentRecord", newId()]])("fr_002 RS-25: a change of %s is refused bad_data naming the column", async (field, value) => {
    const id = await create(harness, "document", newDocumentFields());
    const result = await harness.connector.updateRecord(harness.as(LEAD), "document", id, await versionOf(harness, "document", id), { [field]: value });
    // The connector names the field in the hub's words and carries the rule that refused it.
    expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", fieldName: field, ruleId: "RS-25" });
  });

  it("fr_002 a parentTable outside the enum is bad_data", async () => {
    const result = await harness.connector.createRecord(harness.as(LEAD), "document", newDocumentFields(seededInteraction(), { parentTable: "srih_message" }));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });

  it("fr_021 soft delete and archive are one action: removal is stored with the archived state", async () => {
    const id = await create(harness, "document", newDocumentFields());
    const removed = await harness.connector.updateRecord(harness.as(LEAD), "document", id, await versionOf(harness, "document", id), { state: "archived", removal: "soft-deleted" });
    expect(removed.status).toBe("success");
    expect(stored("srih_documents", id)).toMatchObject({ statecode: 1, srih_removal: "soft-deleted" });
  });
});

describe("TS-27 the document link table (CR-F024-01 B, RS-12, RS-26)", () => {
  it("fr_009 takes a link whose record has the document's scope and level", async () => {
    const parent = seededInteraction();
    const documentId = await create(harness, "document", newDocumentFields(parent));
    const linkId = await create(harness, "document-link", documentLinkFields(documentId, seededOrganisationLike(parent.scope, parent.sensitivity)));
    const read = await harness.connector.readRecord(harness.as(LEAD), "document-link", linkId, ["document", "scope", "sensitivity"]);
    expect(read.status === "success" && read.value).toMatchObject({ document: documentId, scope: parent.scope, sensitivity: parent.sensitivity });
  });

  it("fr_009 RS-26: a link whose record has another scope or level is refused naming srih_linkedrecord, and nothing is stored", async () => {
    const parent = seededInteraction();
    const documentId = await create(harness, "document", newDocumentFields(parent));
    const linkId = newId();
    const result = await harness.connector.createRecord(harness.as(LEAD), "document-link", documentLinkFields(documentId, seededOrganisationOtherThan(parent.scope, parent.sensitivity)), linkId);
    expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", fieldName: "linkedRecord", ruleId: "RS-26" });
    expect(stored("srih_documentlinks", linkId)).toBeUndefined();
  });

  it("fr_009 ending a link archives it; a delete is refused and the row stays", async () => {
    const parent = seededInteraction();
    const documentId = await create(harness, "document", newDocumentFields(parent));
    const linkId = await create(harness, "document-link", documentLinkFields(documentId, seededOrganisationLike(parent.scope, parent.sensitivity)));
    const deleted = await harness.running.call(LEAD, "DELETE", `${API}/srih_documentlinks(${linkId})`, { headers: { "If-Match": "*" } });
    expect(deleted.status).toBe(403);
    expect(stored("srih_documentlinks", linkId)).toBeDefined();
    const archived = await harness.connector.archiveRecord(harness.as(LEAD), "document-link", linkId, await versionOf(harness, "document-link", linkId));
    expect(archived.status).toBe("success");
    expect(stored("srih_documentlinks", linkId)?.statecode).toBe(1);
  });
});

describe("TS-27 history rows are never changed (CR-F024-01 B, RS-27)", () => {
  it("fr_025 update and delete of a document history row get 403 for every seeded user, and the row stays", async () => {
    const documentId = await create(harness, "document", newDocumentFields());
    const rowId = await create(harness, "document-history", documentHistoryFields(documentId));
    const before = JSON.stringify(stored("srih_documenthistories", rowId));
    let tried = 0;
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_toValue: "changed" }], ["DELETE", undefined]] as const) {
        const reply = await harness.running.call(user.personaId, method, `${API}/srih_documenthistories(${rowId})`, { headers: { "If-Match": "*" }, body });
        expect(reply.status, `${method} by ${user.personaId}`).toBe(403);
        tried += 1;
      }
    }
    expect(tried).toBeGreaterThan(0);
    expect(JSON.stringify(stored("srih_documenthistories", rowId))).toBe(before);
  });
});

describe("TS-27 topics hang from a document (CR-F024-01 C)", () => {
  it("fr_007 documentTopics is expanded with a document and filters a list with relatedTo", async () => {
    const topic = seededTopicId();
    const withTopic = await create(harness, "document", newDocumentFields());
    const without = await create(harness, "document", newDocumentFields());
    const associated = await harness.connector.associate(harness.as(LEAD), "document", withTopic, "documentTopics", topic);
    expect(associated.status).toBe("success");

    // The seeded pack now holds hundreds of documents (F-024), so one page of 100 may not hold the new one: read every page.
    const listAll = async (query: Parameters<typeof harness.connector.listRecords>[2]) => {
      const records: Array<{ id: string }> = [];
      for (let cursor: string | undefined; ;) {
        const page = await harness.connector.listRecords(harness.as(LEAD), "document", { ...query, ...(cursor ? { cursor } : {}) });
        if (page.status !== "success") break;
        records.push(...page.value.records);
        cursor = page.value.nextCursor;
        if (!cursor) break;
      }
      return records;
    };
    const expanded = await listAll({ expandTopics: true, fields: ["title"] });
    const row = expanded.find((record) => record.id === withTopic);
    expect(JSON.stringify(row)).toContain(topic);

    const filtered = await listAll({ relatedTo: { topics: topic }, fields: ["title"] });
    const ids = filtered.map((record) => record.id);
    expect(ids).toContain(withTopic);
    expect(ids).not.toContain(without);
  });
});

describe("TS-27 the change sets are all or nothing", () => {
  it("fr_009 a refused second write applies nothing", async () => {
    const parent = seededInteraction();
    const documentId = newId();
    const historyId = newId();
    const writes: ChangeSetWrite[] = [
      { action: "create", table: "document", id: documentId, fields: newDocumentFields(parent) },
      // The history row's document does not exist, so RS-02 refuses it.
      { action: "create", table: "document-history", id: historyId, fields: documentHistoryFields(newId()) },
    ];
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), writes);
    expect(result.status).toBe("failure");
    expect(stored("srih_documents", documentId)).toBeUndefined();
    expect(stored("srih_documenthistories", historyId)).toBeUndefined();
  });

  it("sim_mck_15 a field outside a table's data classes is not accepted", async () => {
    const documentId = await create(harness, "document", newDocumentFields());
    for (const [table, fields] of [
      ["document", newDocumentFields(seededInteraction(), { content: "bytes" })],
      ["document-link", documentLinkFields(documentId, seededOrganisationLike("network", "general"), { note: "free text" })],
      ["document-history", documentHistoryFields(documentId, { content: "bytes" })],
    ] as const) {
      const result = await harness.connector.createRecord(harness.as(LEAD), table, fields);
      expect(result.status === "failure" && result.error.category, table).toBe("bad_data");
    }
  });
});

interface Shape {
  name: string;
  call(store: RegisterStoreHarness, documentId: string): Promise<{ status: string; error?: { category: string } }>;
}
let writtenIds: Array<[string, string]> = [];

const SHAPES: Shape[] = [
  {
    name: "create document with history",
    call: (store) => {
      const documentId = newId();
      const historyId = newId();
      writtenIds = [["srih_documents", documentId], ["srih_documenthistories", historyId]];
      return store.connector.applyChangeSet(store.as(LEAD), [
        { action: "create", table: "document", id: documentId, fields: newDocumentFields() },
        { action: "create", table: "document-history", id: historyId, fields: documentHistoryFields(documentId) },
      ]);
    },
  },
  { name: "list documents", call: (store) => store.connector.listRecords(store.as(LEAD), "document", { fields: ["title"] }) },
  {
    name: "list document links",
    call: (store, documentId) => store.connector.listRecords(store.as(LEAD), "document-link", { whereIn: { field: "document", values: [documentId] }, fields: ["document"] }),
  },
  {
    name: "list document history",
    call: (store, documentId) => store.connector.listRecords(store.as(LEAD), "document-history", { whereIn: { field: "document", values: [documentId] }, fields: ["document"] }),
  },
];

describe.each(SHAPES)("TS-27 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    const documentId = await create(faulted, "document", newDocumentFields());
    writtenIds = [];
    faulted.running.setFault(mode);
    return shape.call(faulted, documentId);
  }

  /** All of the change set's new rows are stored, or none. */
  function expectWholeOrNothing(): void {
    const found = writtenIds.filter(([entitySet, id]) => faulted?.running.mock.readRow(faulted.running.run.runId, entitySet, id));
    expect([0, writtenIds.length]).toContain(found.length);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"], ["bad_data", "bad_data"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 500));
    expectWholeOrNothing();
  });

  it("sim_mck_05 duplicate succeeds with nothing doubled", async () => {
    const result = await runUnder("duplicate");
    expect(result.status).toBe("success");
    expectWholeOrNothing();
  });
});

// The expected results come from the document answer key (T018, T020): this part is fully green at T020, and it fails
// on a key that has no entry for SYS-006 so that an empty replay cannot pass.
describe("TS-27 the answer key's seeded backends for SYS-006", () => {
  it("sc_011 every SYS-006 entry has CON-08 results, and at least one entry ran", () => {
    const entries = documentAnswerKeySeededBackends().filter((entry) => entry.backends.includes("SYS-006"));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const results = entry.expectedConnectorResults.filter((result) => result.connector === "CON-08");
      expect(results.length, entry.caseId).toBeGreaterThan(0);
    }
  });
});
