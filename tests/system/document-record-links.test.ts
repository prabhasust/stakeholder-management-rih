// F-024 T070 (TS-13; FR-009, FR-012, FR-022, SC-005, FS-DOC-02): linking a document to further records, through the
// started system. Every document, record and user comes from the document answer key and the pack's layout.
// - DOC-MULTI already holds one link of each further kind. Each is ended and made again: the new link gives 201, the
//   document is listed on that record's tab for each user the key lets open it, and the file is not moved, copied or
//   relabelled (filesMoved 0).
// - DOC-LINK-OTHER-SCOPE and DOC-LINK-OTHER-LEVEL give different_access_level (M-13, never the word "scope");
//   DOC-LINK-HIDDEN gives record_not_found with M-12, the same reply as a random id; `table: person` gives 400; the
//   parent and a linked record give already_linked.
// - Ending a link takes it off that tab and writes an `unlinked` history row; ending the parent gives
//   parent_link_cannot_end; a link id of another document gives the one 404.
// - A user who may open a record but not a linked document (DOC-SOFTDEL, soft-deleted) sees no row and no count.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentContractErrors, documentDoors, keyAttempts, keyTabs, laidDocument, requireAddress, userOf, type DocumentAddress, type KeyAttempt,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test starts from the seed, so one test's links do not change the next one's.
beforeEach(() => { system.records.reset(); });

/** The kind word the door takes, for each store table the key names. */
const KIND_OF_TABLE: Record<string, string> = {
  account: "organisation", srih_interaction: "interaction", srih_commitment: "commitment", srih_risk: "risk", srih_issue: "issue", srih_position: "position",
};
/** The file operations a link must never cause (FS-DOC-02: one file, never moved or copied). */
const FILE_CHANGES = new Set(["copyItem", "moveItem", "uploadSmallFile", "deleteItem", "updateListItemFields"]);

const multi = () => laidDocument("DOC-MULTI");
const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
const addressOf = (documentId: string) => requireAddress(system, documentId);

const addLink = async (persona: string, address: DocumentAddress, body: unknown) =>
  documentDoors.change(system, await tokenOf(persona), address, "POST", "/record-links", body);
const endLink = async (persona: string, address: DocumentAddress, linkId: string, version?: string) =>
  documentDoors.change(system, await tokenOf(persona), address, "POST", `/record-links/${linkId}/end`, undefined, { version: version ?? "1" });

/** The document's page as the lead sees it, for the current link ids and versions. */
async function pageOf(address: DocumentAddress): Promise<{ linkedRecords: Array<{ linkId: string | null; version?: string; isParent: boolean; record: { id: string } }> }> {
  const reply = await documentDoors.get(system, await tokenOf("lead"), address);
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return reply.body;
}

/** The ids a user's tab of a record lists, or the status when the tab is refused. */
async function tabIds(persona: string, kind: string, recordId: string): Promise<{ status: number; ids: string[]; total?: number }> {
  const reply = await documentDoors.tab(system, await tokenOf(persona), kind, recordId, { pageSize: 100 });
  return { status: reply.status, ids: (reply.body?.rows ?? []).map((row: { documentId: string }) => row.documentId), total: reply.body?.total };
}

/** Checks a reply is the refusal the key names: 400, its field and the message words. */
function expectRefusal(reply: DoorReply, reason: DocumentRefusal, field: string, label: string): void {
  const problem = problemOfDocumentRefusal(reason, { field });
  expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(400);
  expect(reply.body.field, label).toBe(problem.field);
  expect(reply.body.detail, label).toBe(problem.detail);
  expect(reply.text.toLowerCase(), `${label}: no "scope" word`).not.toContain("scope");
}

/** No file was moved, copied, stored or relabelled for these requests. */
function expectNoFileChange(replies: DoorReply[]): void {
  const ids = new Set(replies.map((reply) => reply.requestId));
  expect(system.documents.requestLog().filter((entry) => ids.has(entry.requestId) && FILE_CHANGES.has(entry.operation))).toEqual([]);
}

const historyRows = (documentId: string, action: string) => system.records.readRows("srih_documenthistories")
  .filter((row) => row._srih_document_value === documentId && row.srih_action === action);

const linkAttempts = (operation: string) => keyAttempts().filter((entry: KeyAttempt) => entry.operation === operation);

describe("TS-13 a link to each further kind (FR-009, SC-005)", () => {
  it("fr_009 each of DOC-MULTI's links ends and is made again: 201, listed for each key user, the file untouched", async () => {
    const document = multi();
    const address = addressOf(document.id);
    const labelsBefore = await system.labels.labelsOf(address.driveId, address.itemId);
    const replies: DoorReply[] = [];
    for (const link of document.recordLinks) {
      const shown = (await pageOf(address)).linkedRecords.find((entry) => entry.linkId === link.id)!;
      const ended = await endLink("lead", address, link.id, shown.version);
      expect(ended.status, `${link.kind}: ${ended.text.slice(0, 200)}`).toBe(200);
      const added = await addLink("lead", address, { table: link.kind, recordId: link.recordId });
      expect(added.status, `${link.kind}: ${added.text.slice(0, 300)}`).toBe(201);
      expect(documentContractErrors("DocumentView", added.body), link.kind).toEqual([]);
      replies.push(ended, added);
      for (const tab of keyTabs().filter((entry) => entry.caseId === "DOC-MULTI" && entry.record.recordId === link.recordId && Object.keys(entry.filter).length === 0)) {
        const seen = await tabIds(tab.persona, tab.record.table, link.recordId);
        expect(seen.status, `${link.kind} ${tab.persona}`).toBe(tab.expected.status);
        if (tab.expected.status === 200) expect(seen.ids, `${link.kind} ${tab.persona}`).toContain(document.id);
      }
    }
    expectNoFileChange(replies);
    await expect(system.labels.labelsOf(address.driveId, address.itemId)).resolves.toEqual(labelsBefore);
    expect(historyRows(document.id, "linked").length).toBeGreaterThanOrEqual(document.recordLinks.length * 2);
  });

  it("fr_009 the key's refused links give its reason and field, and change nothing", async () => {
    for (const attempt of linkAttempts("addDocumentRecordLink")) {
      const input = attempt.input as { table: string; recordId: string };
      const before = system.records.readRows("srih_documentlinks").length;
      const reply = await addLink(attempt.persona, addressOf(attempt.documentId!), { table: KIND_OF_TABLE[input.table], recordId: input.recordId });
      expectRefusal(reply, attempt.expected.refusal as DocumentRefusal, String(attempt.expected.field), `${attempt.caseId} ${input.table}`);
      expect(system.records.readRows("srih_documentlinks").length, attempt.caseId).toBe(before);
      expectNoFileChange([reply]);
    }
  });

  it("fr_012 a hidden record and a random id give the same reply (M-12)", async () => {
    const hidden = linkAttempts("addDocumentRecordLink").find((entry) => entry.caseId === "DOC-LINK-HIDDEN")!;
    const address = addressOf(hidden.documentId!);
    const seen = await addLink(hidden.persona, address, { table: "issue", recordId: (hidden.input as { recordId: string }).recordId });
    const random = await addLink(hidden.persona, address, { table: "issue", recordId: "5eed0006-0000-4000-8000-0000000fffff" });
    expect(seen.status).toBe(400);
    expect({ ...seen.body, requestId: undefined }).toEqual({ ...random.body, requestId: undefined });
  });

  it("fs_dm_01 a person is not a further record: table person gives 400", async () => {
    const reply = await addLink("lead", addressOf(multi().id), { table: "person", recordId: "5eed0002-0000-4000-8000-000000000004" });
    expect(reply.status, reply.text.slice(0, 200)).toBe(400);
    expect(reply.body.field).toBe("table");
  });

  it("fr_012 the parent is already linked", async () => {
    // DOC-MULTI's parent is a person, which is never a further record, so the parent case uses an interaction parent.
    const document = laidDocument("DOC-PERSON-ROLES");
    const reply = await addLink("lead", addressOf(document.id), { table: "interaction", recordId: document.parent.id });
    expectRefusal(reply, "already_linked", "recordId", "parent of DOC-PERSON-ROLES");
  });
});

describe("TS-13 ending a link (FR-009, FR-012)", () => {
  it("fr_009 an ended link leaves the record's tab and writes an unlinked history row", async () => {
    const document = multi();
    const address = addressOf(document.id);
    const link = document.recordLinks.find((entry) => entry.kind === "issue")!;
    const shown = (await pageOf(address)).linkedRecords.find((entry) => entry.linkId === link.id)!;
    const reply = await endLink("lead", address, link.id, shown.version);
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(documentContractErrors("DocumentView", reply.body)).toEqual([]);
    expect((await tabIds("lead", "issue", link.recordId)).ids).not.toContain(document.id);
    expect(historyRows(document.id, "unlinked").filter((row) => row.srih_linkedrecord === link.recordId)).toHaveLength(1);
    expectNoFileChange([reply]);
  });

  it("fr_012 the parent's link cannot end", async () => {
    const document = multi();
    const reply = await endLink("lead", addressOf(document.id), document.parent.id);
    expectRefusal(reply, "parent_link_cannot_end", "linkId", "parent");
  });

  it("fr_009 a link of another document, and a random link id, give the one 404", async () => {
    const other = laidDocument("DOC-PERSON-ROLES");
    const address = addressOf(other.id);
    const elsewhere = await endLink("lead", address, multi().recordLinks[0].id);
    const random = await endLink("lead", address, "5eed001a-0000-4000-8000-0000000fffff");
    expect(elsewhere.status).toBe(404);
    expect({ ...elsewhere.body, requestId: undefined }).toEqual({ ...random.body, requestId: undefined });
  });
});

describe("TS-13 a document the user may not open is not on a record's tab (FR-022)", () => {
  it("fr_022 DOC-SOFTDEL's linked record lists no row and counts nothing", async () => {
    const document = laidDocument("DOC-SOFTDEL");
    expect(document.removal).toBe("soft-deleted");
    const linked = new Set(document.recordLinks.map((link) => link.recordId));
    const tabs = keyTabs().filter((entry) => entry.caseId === "DOC-SOFTDEL" && linked.has(entry.record.recordId) && entry.expected.status === 200 && Object.keys(entry.filter).length === 0);
    expect(tabs.length).toBeGreaterThan(0);
    for (const tab of tabs) {
      const seen = await tabIds(tab.persona, tab.record.table, tab.record.recordId);
      expect(seen.ids, tab.persona).not.toContain(document.id);
      expect(seen.total, tab.persona).toBe((tab.expected as { total: number }).total);
    }
  });
});
