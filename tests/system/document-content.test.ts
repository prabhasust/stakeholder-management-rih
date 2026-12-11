// F-024 T041 (TS-19 system part; FR-006, FR-015, FR-022, FS-INT-05, FS-ACC-08): opening and downloading a document's file
// through the hub, as each seeded user.
// - A user the key lets open the document gets the file's bytes (its text and the simulated-data footer), with the stored
//   file name in Content-Disposition, Content-Security-Policy sandbox and X-Content-Type-Options nosniff.
// - A restricted document's read writes one F-006 access-log entry; when the log cannot be written the reply is 503
//   log_unavailable with no bytes.
// - DOC-FILE-MISSING gives 404 with field "file" to a user who may open the record, and the one 404 to any other.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { idColumnOf } from "../../mocks/record-store/columns";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, keyAttempts, keyPages, laidDocument, requireAddress, userOf } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const header = (value: string | string[] | undefined) => (Array.isArray(value) ? value.join(",") : value ?? "");
const storedFileNameOf = (documentId: string) =>
  String(system.records.readRows("srih_documents").find((row) => row[idColumnOf("srih_documents")] === documentId)?.srih_filename ?? "");

/** The key's page entries for a case: who may open its file and who may not open the document at all. */
function personasOf(caseId: string): { allowed: string[]; hidden: string[] } {
  const entries = keyPages().filter((entry) => entry.caseId === caseId);
  return {
    allowed: entries.filter((entry) => entry.expected.actions?.includes("open")).map((entry) => entry.persona),
    hidden: entries.filter((entry) => entry.expected.status === 404).map((entry) => entry.persona),
  };
}

describe("TS-19 open and download through the hub (FR-015)", () => {
  const caseId = "DOC-LETTER-NETWORK-1";

  it("fr_015 each user the key allows gets the file with the stored name and the safe headers, inline and as a download", async () => {
    const document = laidDocument(caseId);
    const { allowed } = personasOf(caseId);
    expect(allowed.length).toBeGreaterThan(0);
    for (const persona of allowed) {
      const token = await system.tokenFor(userOf(persona));
      for (const disposition of ["inline", "attachment"] as const) {
        const reply = await documentDoors.content(system, token, requireAddress(system, document.id), disposition);
        expect(reply.status, `${persona} ${disposition}: ${reply.text.slice(0, 200)}`).toBe(200);
        expect(reply.text).toContain(document.body.slice(0, 40));
        expect(reply.text).toContain(FOOTER);
        expect(header(reply.headers["content-disposition"])).toContain(disposition);
        expect(header(reply.headers["content-disposition"])).toContain(storedFileNameOf(document.id));
        expect(header(reply.headers["content-security-policy"])).toBe("sandbox");
        expect(header(reply.headers["x-content-type-options"])).toBe("nosniff");
        expect(header(reply.headers["cache-control"])).toContain("no-store");
      }
    }
  });

  it("fs_acc_04 a user who may not open the document gets the one 404 and no bytes, decided again on each request", async () => {
    const document = laidDocument(caseId);
    const { hidden } = personasOf(caseId);
    expect(hidden.length).toBeGreaterThan(0);
    for (const persona of hidden) {
      const token = await system.tokenFor(userOf(persona));
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const reply = await documentDoors.content(system, token, requireAddress(system, document.id));
        expect(reply.status).toBe(404);
        expect(reply.text).not.toContain(document.body.slice(0, 40));
        expect((reply.body as { field?: string }).field).toBeUndefined();
      }
    }
  });
});

describe("TS-19 a restricted file is logged before any byte is sent (FS-ACC-08)", () => {
  it("fs_acc_08 one access-log entry for a restricted read, and 503 log_unavailable with no bytes when the log is down", async () => {
    const restricted = keyPages().find((entry) => entry.persona === "lead" && entry.expected.actions?.includes("open")
      && laidDocument(entry.caseId).sensitivity === "restricted" && laidDocument(entry.caseId).id === entry.documentId);
    expect(restricted, "the key has a restricted document the lead may open").toBeDefined();
    const document = laidDocument(restricted!.caseId);
    const token = await system.tokenFor(userOf("lead"));
    const requestId = "1f0f0000-0000-4000-8000-000000000241";
    const reply = await documentDoors.content(system, token, requireAddress(system, document.id), "attachment", requestId);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    const logged = system.records.accessLogRows().filter((row) => JSON.stringify(row).includes(requestId) && JSON.stringify(row).includes(document.id));
    expect(logged).toHaveLength(1);
    system.records.setAccessLogWritable(false);
    try {
      const refused = await documentDoors.content(system, token, requireAddress(system, document.id));
      expect([refused.status, (refused.body as { type: string }).type]).toEqual([503, "urn:srih:problem:log_unavailable"]);
      expect(refused.text).not.toContain(document.body.slice(0, 40));
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });
});

describe("TS-19 a file the store no longer has (FR-015, M-22)", () => {
  it("fr_015 DOC-FILE-MISSING gives 404 with field file to each user the key names, and the one 404 to the others", async () => {
    const attempts = keyAttempts().filter((attempt) => attempt.caseId === "DOC-FILE-MISSING" && attempt.operation === "openDocumentContent");
    expect(attempts.length).toBeGreaterThan(0);
    const document = laidDocument("DOC-FILE-MISSING");
    for (const attempt of attempts) {
      const reply = await documentDoors.content(system, await system.tokenFor(userOf(attempt.persona)), requireAddress(system, document.id));
      expect(reply.status, `${attempt.persona}: ${reply.text.slice(0, 200)}`).toBe(404);
      expect((reply.body as { field?: string }).field).toBe(attempt.expected.refusal === "file_missing" ? "file" : undefined);
    }
    for (const persona of personasOf("DOC-FILE-MISSING").hidden) {
      const reply = await documentDoors.content(system, await system.tokenFor(userOf(persona)), requireAddress(system, document.id));
      expect([reply.status, (reply.body as { field?: string }).field]).toEqual([404, undefined]);
    }
  });
});
