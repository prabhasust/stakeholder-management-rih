// F-024 T061 (TS-10; FR-005, SC-002, SIM-CON-04, SIM-MCK-05): the same upload sent more than once. The upload id is
// worked out from the user, the parent, the title and the content (R-05), so a repeat names the same file and the same
// record however it arrives.
// - The same Idempotency-Key twice: one file and one record; the repeat is decided again before any kept reply.
// - Different keys, and a second backend whose kept replies are empty (a restart): still one file and one record, the
//   repeat answered `already_stored`.
// - The documents mock in duplicate mode: one row on the parent's tab.
// - The same file with another type, date and topics: `already_stored` with the stored values, none of the new applied.
// - The same file to a second parent: a new upload, a second file and record.
// - A user who may not open the matching document gets the one 404 body (carried G3 item 2).
// - The same file after the document was soft-deleted or archived: 400 `document_removed` (M-27), nothing stored and
//   the document not brought back. Removing it needs the removal door, so that part is green at T091.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { serveDocumentDoor } from "../../services/bff/src/api/document-door-registry";
import { problemOfDocumentRefusal } from "../../services/bff/src/api/document-problems";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, documentLayout, storedState, uploadBodyOf, uploadCase, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => {
  system.setMockFault(system.documents.runId, "none");
  system.records.reset();
});

const lead = () => userOf("lead");
const leadToken = () => system.tokenFor(lead());
const recordsTitled = (title: string) => system.records.readRows("srih_documents").filter((row) => row.srih_title === title);
const filesStoredFor = (requestIds: string[]) => system.documents.requestLog()
  .filter((log) => requestIds.includes(log.requestId) && log.operation === "uploadSmallFile" && /^2\d\d$/.test(log.outcome)).length;

describe("TS-10 one Idempotency-Key, sent twice (FR-005)", () => {
  it("fr_005 one file and one record, and the repeat is decided again before the kept reply", async () => {
    const entry = uploadCase("UPL-DOCX-OK");
    const key = randomUUID();
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry), { key });
    const second = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry), { key });
    expect([first.status, second.status], second.text.slice(0, 300)).toEqual([201, 201]);
    expect(second.body.document.id).toBe(first.body.document.id);
    expect(filesStoredFor([first.requestId, second.requestId])).toBe(1);
    expect(recordsTitled(entry.input.title)).toHaveLength(1);

    // The lead can no longer open the parent: the same key is now refused, not answered from the kept reply.
    system.records.changeUserAccess(lead(), { scopes: [] });
    const third = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry), { key });
    expect(third.status, third.text.slice(0, 300)).toBe(404);
  });
});

/** A second backend over the same mocks, with no kept replies: what the hub is after a restart. */
function restartedServices(): Parameters<typeof serveDocumentDoor>[0] {
  return {
    access: system.backendParts().access, cursorKey: undefined, settingsReader: createAccessSettingsReader(),
    diagnostics: createAccessDiagnostics(() => undefined), replies: { kept: createIdempotentReplies(), inFlight: new Map() },
  };
}

describe("TS-10 different keys, and after a restart (FR-005, SIM-CON-04)", () => {
  it("fr_005 a new key gives already_stored, one file and one record", async () => {
    const entry = uploadCase("UPL-XLSX-OK");
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    const second = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    expect([first.status, second.status], second.text.slice(0, 300)).toEqual([201, 201]);
    expect(second.body.outcome).toBe("already_stored");
    expect(filesStoredFor([first.requestId, second.requestId])).toBe(1);
    expect(recordsTitled(entry.input.title)).toHaveLength(1);
  });

  it("sim_con_04 the same key after a restart (kept replies lost) still gives one file and one record", async () => {
    const entry = uploadCase("UPL-PPTX-OK");
    const key = randomUUID();
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry), { key });
    expect(first.status, first.text.slice(0, 300)).toBe(201);
    const user = seededUsers().find((seeded) => seeded.hubUserId === lead())!;
    const again = await serveDocumentDoor(restartedServices(), {
      claims: { oid: lead(), groups: user.groupIds } as never, requestId: randomUUID(), route: { operation: "uploadDocument" },
      query: new URLSearchParams(), body: uploadBodyOf(entry), headers: { idempotencyKey: key },
    });
    expect(again).toMatchObject({ kind: "ok", status: 201, body: { outcome: "already_stored", document: { id: first.body.document.id } } });
    expect(recordsTitled(entry.input.title)).toHaveLength(1);
  });

  it("sim_mck_05 the documents mock in duplicate mode still lists one row on the parent's tab", async () => {
    const entry = uploadCase("UPL-TXT-OK");
    system.setMockFault(system.documents.runId, "duplicate");
    const reply = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    system.setMockFault(system.documents.runId, "none");
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    const tab = await documentDoors.tab(system, await leadToken(), entry.parent.table, entry.parent.recordId, { q: entry.input.title.slice(0, 40), pageSize: 100 });
    expect((tab.body.rows as Array<{ title: string }>).filter((row) => row.title === entry.input.title)).toHaveLength(1);
  });
});

describe("TS-10 the same file with other values, or to another parent (FR-005)", () => {
  it("fr_005 another type, date and topics: already_stored with the stored values, none of the new applied", async () => {
    const entry = uploadCase("UPL-PDF-OK");
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    expect(first.status, first.text.slice(0, 300)).toBe(201);
    const changed = uploadBodyOf(entry, { documentType: "briefing-note", documentDate: "2026-01-02", topics: [documentLayout().topicIdOf("TOP-GAS")] });
    const second = await documentDoors.upload(system, await leadToken(), changed);
    expect(second.status, second.text.slice(0, 300)).toBe(201);
    expect(second.body.outcome).toBe("already_stored");
    expect(second.body.document.details.documentType.code).toBe(entry.input.documentType);
    expect(second.body.document.details.documentDate).toBe(entry.input.documentDate);
    expect(second.body.document.details.topics).toEqual([]);
    expect(recordsTitled(entry.input.title)).toHaveLength(1);
  });

  it("fr_005 the same file to a second parent is a new upload: a second file and a second record", async () => {
    const entry = uploadCase("UPL-INJECTION-TITLE");
    const other = documentLayout().recordAt({ kind: "interaction", scope: "network", level: "sensitive" });
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    const second = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry, { parentId: other.id }));
    expect([first.status, second.status], second.text.slice(0, 300)).toEqual([201, 201]);
    expect(second.body.outcome).toBe("stored");
    expect(second.body.document.id).not.toBe(first.body.document.id);
    expect(filesStoredFor([first.requestId, second.requestId])).toBe(2);
    expect(recordsTitled(entry.input.title)).toHaveLength(2);
  });
});

describe("TS-10 a matching document the user may not open (carried G3 item 2)", () => {
  it("fs_acc_04 the repeat gets the one 404 body, not already_stored", async () => {
    const entry = uploadCase("UPL-DOCX-OK");
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    expect(first.status, first.text.slice(0, 300)).toBe(201);
    system.records.changeUserAccess(lead(), { scopes: ["retail-facing"] });
    const requestId = randomUUID();
    const hidden = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry), { requestId });
    const missing = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry, { parentId: randomUUID() }), { requestId });
    expect([hidden.status, missing.status]).toEqual([404, 404]);
    expect(hidden.text).toBe(missing.text);
  });
});

describe("TS-10 the same file after the document was removed (FR-005; green at T091 with the removal door)", () => {
  it.each([["soft-deleted", "lead"], ["archived", "steward"]] as const)("fr_005 after %s: 400 document_removed, nothing stored, not brought back", async (kind, persona) => {
    const entry = uploadCase("UPL-TXT-OK");
    const first = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    expect(first.status, first.text.slice(0, 300)).toBe(201);
    const { id, driveId, itemId } = first.body.document as { id: string; driveId: string; itemId: string };
    const removed = await documentDoors.change(system, await system.tokenFor(userOf(persona)), { driveId, itemId }, "POST", "/removal", { kind },
      { version: system.records.readVersion("srih_documents", id) });
    expect(removed.status, removed.text.slice(0, 300)).toBe(200);
    const before = storedState(system);
    const again = await documentDoors.upload(system, await leadToken(), uploadBodyOf(entry));
    expect(again.status, again.text.slice(0, 300)).toBe(400);
    expect(again.body).toMatchObject({ field: "state", detail: problemOfDocumentRefusal("document_removed_upload").detail });
    expect(storedState(system)).toBe(before);
    expect(system.records.readRow("srih_documents", id)?.srih_removal).toBe(kind);
  });
});
