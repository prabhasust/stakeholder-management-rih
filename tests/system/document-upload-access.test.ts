// F-024 T058 (TS-07; FR-001, FS-ACC-01, FS-ACC-02, FS-ACC-04, SC-004): who may upload, through the started system.
// - An Approver and an Executive have no create right: 403, and nothing is stored.
// - A parent the user may not open gives the one 404 body, byte for byte the same as a parent that does not exist.
// - A repeat of a refused Idempotency-Key is decided again: refused again, and the refusal logged again.
// The body side (no scope, sensitivity or responsible person is ever taken from it) is in tests/security/document-upload-access.test.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, storedState, uploadBodyOf, uploadCase, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The key's upload to a general Network interaction, which every persona below may open. */
const letter = () => uploadCase("UPL-TXT-OK");

/** Access log rows that record a refusal for one request. */
const refusalsLoggedFor = (requestId: string) => system.records.accessLogRows()
  .filter((row) => row.srih_outcome === "refused" && JSON.stringify(row).includes(requestId)).length;

describe("TS-07 only a role with the create right may upload (FR-001, FS-ACC-01)", () => {
  it("fs_acc_01 the key's own refusal: the Executive gets 403 and nothing is stored", async () => {
    const entry = uploadCase("UPL-DOCX-OK", "execFull");
    expect(entry.expected.refusal).toBe("not_allowed");
    const before = storedState(system);
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf("execFull")), uploadBodyOf(entry));
    expect(reply.status, reply.text.slice(0, 300)).toBe(403);
    expect(storedState(system)).toBe(before);
    expect(system.documents.requestLog().filter((log) => log.requestId === reply.requestId && log.operation === "uploadSmallFile")).toHaveLength(0);
  });

  it("fs_acc_02 the Approver, who may open the parent, gets 403 and nothing is stored", async () => {
    const before = storedState(system);
    const reply = await documentDoors.upload(system, await system.tokenFor(userOf("approver")), uploadBodyOf(letter()));
    expect(reply.status, reply.text.slice(0, 300)).toBe(403);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-07 a parent the user may not open (FS-ACC-04)", () => {
  it("fs_acc_04 gives the one 404 body, the same bytes as a parent that does not exist, and stores nothing", async () => {
    const token = await system.tokenFor(userOf("retailEngager"));
    const requestId = randomUUID();
    const before = storedState(system);
    const hidden = await documentDoors.upload(system, token, uploadBodyOf(letter()), { requestId });
    const missing = await documentDoors.upload(system, token, uploadBodyOf(letter(), { parentId: randomUUID() }), { requestId });
    expect([hidden.status, missing.status], hidden.text.slice(0, 300)).toEqual([404, 404]);
    expect(hidden.text).toBe(missing.text);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-07 a refused repeat (P7)", () => {
  it("fs_acc_01 the same Idempotency-Key sent again after a refusal is refused again and logged again", async () => {
    const token = await system.tokenFor(userOf("execFull"));
    const key = randomUUID();
    const first = await documentDoors.upload(system, token, uploadBodyOf(letter()), { key });
    const second = await documentDoors.upload(system, token, uploadBodyOf(letter()), { key });
    expect([first.status, second.status]).toEqual([403, 403]);
    expect(refusalsLoggedFor(first.requestId)).toBeGreaterThan(0);
    expect(refusalsLoggedFor(second.requestId)).toBeGreaterThan(0);
  });
});
