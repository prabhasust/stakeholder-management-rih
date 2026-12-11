// F-024 T057 (TS-06; FR-003, FR-004, NFR-DAT-06, SC-001): every refused upload of the answer key, through the started
// system. Each gives 400 with the key's reason as its field and its message words (M-03 to M-11), and stores nothing:
// no file in the documents mock, no record and no label call.
// - With no document settings (SET-NONE) every upload that passes the size, name and required checks is refused as
//   `no_document_settings` first, even one that would also break a list check.
// - 4,194,304 bytes are accepted and 4,194,305 refused; the size words say "4 MB".
// - A body over 5,600,000 characters is 413 and is read no further.
// The configurations SET-NO-RETENTION-RISK and SET-TYPE-RETIRED are set through the settings door, so those cases are
// green with that door (T079); SET-SYNTHETIC and SET-NONE need no door.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { problemOfDocumentRefusal, type DocumentRefusal } from "../../services/bff/src/api/document-problems";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentDoors, keyUploads, storedState, uploadBodyOf, uploadCase, useDocumentConfiguration, userOf, type KeyUpload,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The 400 refusals of the key, by configuration. A 403 (`not_allowed`) is T058's. */
const refusalsUnder = (configurationId: string) => keyUploads()
  .filter((entry) => entry.configurationId === configurationId && entry.expected.outcome === "refused" && entry.expected.refusal !== "not_allowed");

/** The key's reason as the door answers it: the field, and the message words of `document-screens-ui.md`. */
function expectedProblem(entry: KeyUpload) {
  return problemOfDocumentRefusal(entry.expected.refusal as DocumentRefusal, entry.expected.field === undefined ? {} : { field: entry.expected.field });
}

/** Sends one key upload and checks it is refused as the key says, with nothing stored and no label call. */
async function expectRefusedAndNothingStored(entry: KeyUpload): Promise<void> {
  const label = `${entry.caseId} ${entry.configurationId}`;
  const before = storedState(system);
  const reply = await documentDoors.upload(system, await system.tokenFor(userOf(entry.persona)), uploadBodyOf(entry));
  const problem = expectedProblem(entry);
  expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(400);
  expect(reply.body.field, label).toBe(problem.field);
  expect(reply.body.detail, label).toBe(problem.detail);
  expect(system.documents.requestLog().filter((log) => log.requestId === reply.requestId && log.operation === "uploadSmallFile"), `${label}: files`).toHaveLength(0);
  expect(storedState(system), `${label}: records`).toBe(before);
  expect(system.labels.assignments(), `${label}: label calls`).not.toContain(reply.requestId);
}

describe("TS-06 the key's refused uploads store nothing (FR-003, FR-004)", () => {
  it("sc_001 the key has refusals to check under SET-SYNTHETIC and SET-NONE", () => {
    expect(refusalsUnder("SET-SYNTHETIC").length).toBeGreaterThanOrEqual(7);
    expect(refusalsUnder("SET-NONE").length).toBeGreaterThanOrEqual(14);
  });

  it("fr_004 each SET-SYNTHETIC refusal gives the key's reason, field and words", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    for (const entry of refusalsUnder("SET-SYNTHETIC")) await expectRefusedAndNothingStored(entry);
  });

  it("fr_008 with no settings (SET-NONE) the settings check comes before every list check", async () => {
    await useDocumentConfiguration(system, "SET-NONE");
    const entries = refusalsUnder("SET-NONE");
    // The file-type case would also break the allowed-types list; with no settings it is still no_document_settings.
    expect(entries.find((entry) => entry.caseId === "UPL-TYPE-NOT-ALLOWED")?.expected.refusal).toBe("no_document_settings");
    for (const entry of entries) await expectRefusedAndNothingStored(entry);
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
  });
});

describe("TS-06 the size limit (FR-004)", () => {
  it("fr_004 4,194,304 bytes are accepted and 4,194,305 refused, in words that say 4 MB", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const token = await system.tokenFor(userOf("lead"));
    const exact = await documentDoors.upload(system, token, uploadBodyOf(uploadCase("UPL-EXACT-4MB")));
    expect(exact.status, exact.text.slice(0, 300)).toBe(201);
    const over = await documentDoors.upload(system, token, uploadBodyOf(uploadCase("UPL-OVER-4MB")));
    expect(over.status, over.text.slice(0, 300)).toBe(400);
    expect(over.body.detail).toContain("4 MB");
  });

  it("fr_004 a body over 5,600,000 characters is 413 and nothing is stored", async () => {
    const token = await system.tokenFor(userOf("lead"));
    const before = storedState(system);
    const body = uploadBodyOf(uploadCase("UPL-TXT-OK"), { content: "A".repeat(5_600_001) });
    const reply = await callBackend(system, token, "POST", "/api/v1/documents", { body, headers: { "idempotency-key": crypto.randomUUID() } });
    expect(reply.status, reply.text.slice(0, 300)).toBe(413);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-06 configurations set through the settings door (green with T079)", () => {
  it.each(["SET-NO-RETENTION-RISK", "SET-TYPE-RETIRED"])("fr_003 each %s refusal gives the key's reason, field and words", async (configurationId) => {
    const entries = refusalsUnder(configurationId);
    expect(entries.length).toBeGreaterThan(0);
    await useDocumentConfiguration(system, configurationId);
    for (const entry of entries) await expectRefusedAndNothingStored(entry);
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
  });
});
