// F-024 T058 (TS-07 security part; FR-001, FS-ACC-02, FS-ACC-04, SC-004): an upload never takes who owns a document,
// or where it goes, from the request body. The contract's upload body has no scope, sensitivity or responsible person,
// so a body that names one is refused with 400 naming it, before anything is stored; an Engager therefore cannot upload
// as someone else, or into another access level than the parent's. The stored record takes all three from the parent and
// the signed-in user.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, storedState, uploadBodyOf, uploadCase, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Fields a caller might send to choose the owner or the level. None is in the contract's UploadRequest. */
const FORBIDDEN_FIELDS: ReadonlyArray<[string, unknown]> = [
  ["responsiblePerson", "00000000-0000-4000-8000-000000000001"],
  ["scope", "retail-facing"],
  ["sensitivity", "restricted"],
  ["owner", "00000000-0000-4000-8000-000000000001"],
  ["labelState", "applied"],
];

describe("TS-07 nothing about owner or level comes from the body (FR-001, FS-ACC-02)", () => {
  it.each(FORBIDDEN_FIELDS)("fs_acc_02 a body naming %s is refused with 400 naming it, and nothing is stored", async (field, value) => {
    const before = storedState(system);
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf("engagerOwner")), uploadBodyOf(uploadCase("UPL-TXT-OK"), { [field]: value }));
    expect(reply.status, reply.text.slice(0, 300)).toBe(400);
    expect(reply.body.field).toBe(field);
    expect(storedState(system)).toBe(before);
  });

  it("fs_acc_04 the stored record takes its level from the parent and its responsible person from the signed-in user", async () => {
    const entry = uploadCase("UPL-PDF-OK");
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf("engagerOwner")), uploadBodyOf(entry));
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    const row = system.records.readRows("srih_documents").find((candidate) => candidate.srih_documentid === reply.body.document.id);
    expect(reply.body.document.sensitivity).toBe(entry.expected.folder?.sensitivity);
    expect(row?.srih_scope).toBe(100000000); // the option value of "network", the parent's scope
    expect(row?._srih_responsibleperson_value).toBe(userOf("engagerOwner"));
  });
});
