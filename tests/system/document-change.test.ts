// F-024 T078 (TS-12 tags part, TS-21 change part; FR-007, FR-018, FR-021, SC-006, SC-008, NFR-DAT-01): changing a
// document's title, type, date and topics through `changeDocument`, through the started system. Every document and user
// comes from the pack's layout and the document answer key.
// - An off-list type, free text and an unknown topic give 400 not_on_list naming the field.
// - A retired type or topic gives retired_value as a new choice, and still shows on a document that holds it
//   (DOC-TYPE-RETIRED, DOC-TOPICS-MIXED).
// - A change of title, type, date and topics is saved with one `changed` history row per field, holding from and to,
//   who and when, in the same change set.
// - A stale If-Match gives 412 and the other change is kept. Approver and Executive get 403. At most 20 topics.
// - A removed document takes no change (document_removed). Not asserted: document_moving (M-19), which needs a read of
//   held moves the hub does not have (owner decision of 10 Dec on FR-020; see implementation-notes.md).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentContractErrors, documentDoors, laidDocument, requireAddress, userOf, type DocumentAddress } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test starts from the seed, so one test's change does not change the next one's.
beforeEach(() => { system.records.reset(); });

/** A general Network document with no topics, which the lead, the Approver and the Executive may all open. */
const PLAIN_CASE = "DOC-TYPE-BRIEFING-NOTE";

const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
const addressOf = (caseId: string) => requireAddress(system, laidDocument(caseId).id);

interface PageView {
  version: string;
  details: { title: string; documentType: { code: string; retired?: boolean }; documentDate: string; topics: Array<{ id: string; name: string; retired: boolean }> };
}

async function pageOf(address: DocumentAddress, persona = "lead"): Promise<PageView> {
  const reply = await documentDoors.get(system, await tokenOf(persona), address);
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return reply.body;
}

/** Changes a document on the version given, or on its current one. */
async function change(persona: string, address: DocumentAddress, body: unknown, version?: string): Promise<DoorReply> {
  const ifMatch = version ?? (await pageOf(address)).version;
  return documentDoors.change(system, await tokenOf(persona), address, "PATCH", "", body, { version: ifMatch });
}

function expectRefusal(reply: DoorReply, reason: DocumentRefusal, field: string, label: string): void {
  const problem = problemOfDocumentRefusal(reason, { field });
  expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(400);
  expect(reply.body.field, label).toBe(problem.field);
  expect(reply.body.detail, label).toBe(problem.detail);
}

const changedRows = (documentId: string) => system.records.readRows("srih_documenthistories")
  .filter((row) => row._srih_document_value === documentId && row.srih_action === "changed");

/** The topic ids of DOC-TOPICS-MIXED, which holds the two active topics and the retired one. */
async function topicIds(): Promise<{ active: string[]; retired: string }> {
  const topics = (await pageOf(addressOf("DOC-TOPICS-MIXED"))).details.topics;
  expect(topics).toHaveLength(3);
  return { active: topics.filter((topic) => !topic.retired).map((topic) => topic.id), retired: topics.find((topic) => topic.retired)!.id };
}

describe("TS-12 type and topics come from the lists (FR-007, SC-006)", () => {
  it("fr_007 an off-list type, free text and an unknown topic give not_on_list naming the field", async () => {
    const address = addressOf(PLAIN_CASE);
    const before = JSON.stringify(system.records.readRows("srih_documents"));
    expectRefusal(await change("lead", address, { documentType: "no-such-type" }), "not_on_list", "documentType", "unknown type");
    expectRefusal(await change("lead", address, { documentType: "A letter we wrote" }), "not_on_list", "documentType", "free text");
    expectRefusal(await change("lead", address, { topics: [randomUUID()] }), "not_on_list", "topics", "unknown topic");
    expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
  });

  it("fr_007 a retired type or topic is refused as a new choice", async () => {
    const address = addressOf(PLAIN_CASE);
    expectRefusal(await change("lead", address, { documentType: "internal-memo" }), "retired_value", "documentType", "retired type");
    expectRefusal(await change("lead", address, { topics: [(await topicIds()).retired] }), "retired_value", "topics", "retired topic");
  });

  it("fr_007 a document that holds a retired type or topic still shows it, and keeps it through another change", async () => {
    const retiredType = addressOf("DOC-TYPE-RETIRED");
    expect((await pageOf(retiredType)).details.documentType).toMatchObject({ code: "internal-memo", retired: true });
    const renamed = await change("lead", retiredType, { title: "Older memo, renamed in a test" });
    expect(renamed.status, renamed.text.slice(0, 300)).toBe(200);
    expect(renamed.body.details.documentType).toMatchObject({ code: "internal-memo", retired: true });

    const { active, retired } = await topicIds();
    const kept = await change("lead", addressOf("DOC-TOPICS-MIXED"), { topics: [active[0], retired] });
    expect(kept.status, kept.text.slice(0, 300)).toBe(200);
    expect(kept.body.details.topics.map((topic: { id: string }) => topic.id).sort()).toEqual([active[0], retired].sort());
  });

  it("fr_007 more than 20 topics is refused on topics", async () => {
    const topics = Array.from({ length: 21 }, () => randomUUID());
    const reply = await change("lead", addressOf(PLAIN_CASE), { topics });
    expect(reply.status, reply.text.slice(0, 300)).toBe(400);
    expect(reply.body.field).toBe("topics");
  });
});

describe("TS-21 a change is saved with one history row per field (FR-018, FR-021, SC-008)", () => {
  it("fr_021 title, type, date and topics change together, each with its own changed row", async () => {
    const document = laidDocument(PLAIN_CASE);
    const address = addressOf(PLAIN_CASE);
    const before = await pageOf(address);
    const { active } = await topicIds();
    const body = { title: "Sample of a briefing note, changed", documentType: "talking-points", documentDate: "2026-10-01", topics: active };
    const startedAt = Date.now();
    const reply = await change("lead", address, body, before.version);
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(documentContractErrors("DocumentView", reply.body)).toEqual([]);
    expect(reply.body.details).toMatchObject({ title: body.title, documentType: { code: "talking-points" }, documentDate: body.documentDate });
    expect(reply.body.details.topics.map((topic: { id: string }) => topic.id).sort()).toEqual([...active].sort());

    const rows = changedRows(document.id);
    expect(rows.map((row) => row.srih_field).sort()).toEqual(["documentDate", "documentType", "title", "topics"]);
    const rowOf = (field: string) => rows.find((row) => row.srih_field === field)!;
    expect(rowOf("title")).toMatchObject({ srih_fromvalue: before.details.title, srih_tovalue: body.title });
    expect(rowOf("documentType")).toMatchObject({ srih_fromvalue: "briefing-note", srih_tovalue: "talking-points" });
    expect(rowOf("documentDate")).toMatchObject({ srih_fromvalue: before.details.documentDate, srih_tovalue: body.documentDate });
    expect(String(rowOf("topics").srih_fromvalue ?? "")).toBe("");
    expect(String(rowOf("topics").srih_tovalue).split(",").sort()).toEqual([...active].sort());
    for (const row of rows) {
      expect(JSON.stringify(row), "who").toContain(userOf("lead"));
      expect(Date.parse(String(row.srih_actedon)), "when").toBeGreaterThanOrEqual(startedAt - 60_000);
    }
  });

  it("fr_021 only the fields sent change, and a field sent with its present value writes no row", async () => {
    const document = laidDocument(PLAIN_CASE);
    const address = addressOf(PLAIN_CASE);
    const before = await pageOf(address);
    const reply = await change("lead", address, { title: "Only the title", documentType: before.details.documentType.code }, before.version);
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(reply.body.details).toMatchObject({ title: "Only the title", documentDate: before.details.documentDate });
    expect(changedRows(document.id).map((row) => row.srih_field)).toEqual(["title"]);
  });

  it("fr_018 a stale If-Match gives 412 and the other change is kept", async () => {
    const address = addressOf(PLAIN_CASE);
    const { version } = await pageOf(address);
    expect((await change("lead", address, { title: "First change wins" }, version)).status).toBe(200);
    const stale = await change("lead", address, { title: "Second change on the old version" }, version);
    expect(stale.status, stale.text.slice(0, 300)).toBe(412);
    expect((await pageOf(address)).details.title).toBe("First change wins");
  });

  it.each([["approver"], ["execFull"]])("fr_018 %s may open the document but gets 403 for a change", async (persona) => {
    const address = addressOf(PLAIN_CASE);
    const { version } = await pageOf(address, persona);
    const before = JSON.stringify(system.records.readRows("srih_documents"));
    const reply = await change(persona, address, { title: "Not allowed" }, version);
    expect(reply.status, `${persona}: ${reply.text.slice(0, 200)}`).toBe(403);
    expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
  });

  it.each([["DOC-SOFTDEL"], ["DOC-ARCHIVED"]])("fr_019 %s takes no change: document_removed", async (caseId) => {
    const address = addressOf(caseId);
    const before = JSON.stringify(system.records.readRows("srih_documents"));
    expectRefusal(await change("lead", address, { title: "Not on a removed document" }), "document_removed", "state", caseId);
    expect(JSON.stringify(system.records.readRows("srih_documents"))).toBe(before);
  });
});
