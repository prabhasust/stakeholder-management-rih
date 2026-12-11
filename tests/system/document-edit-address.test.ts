// F-024 T083 (TS-20; FR-016, FR-022, SC-007, FS-DOC-03, NFR-SEC-A11): the edit address on the document page, through the
// started system, compared with the document answer key.
// - `editAddress` and `actions.editInMicrosoft365` are set exactly where the key's `editAddressShown` says, and null and
//   false everywhere else. The key gives it only to users who may update a docx, xlsx or pptx document.
// - In simulated mode no tenant SharePoint host is configured and the pack's stored host is `simulated.invalid`, so the
//   key says null for every page (coordinator decision of 10 Dec). The good address is proved on the rule itself in
//   tests/security/document-edit-address.test.ts, and the real link by a person in sandbox (T099).
// - For DOC-EDIT-BAD-URL-HTTP, -JS, -HOST and -NOTURL (a seeded docx whose stored address is http:, javascript:, on
//   another host or not an address) the key's pages say null, read from the key; no row is written by hand.
// - An Approver, who may open but not update, gets null and no action.
// - Reading the page makes no copy, check-out or lock in the documents mock.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, keyPages, laidDocument, requireAddress, userOf } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const BAD_ADDRESS_CASES = ["DOC-EDIT-BAD-URL-HTTP", "DOC-EDIT-BAD-URL-JS", "DOC-EDIT-BAD-URL-HOST", "DOC-EDIT-BAD-URL-NOTURL"];
/** The document store operations that would copy, check out or lock a file. */
const COPY_OR_LOCK = /copy|checkout|checkin|lock/i;

interface PageReply { status: number; body: { editAddress: string | null; actions: Record<string, boolean> }; requestId: string }

/** The file extension of a document, from the file name the records mock stores (earlier files included). */
function extensionOf(documentId: string): string {
  const row = system.records.readRows("srih_documents").find((candidate) => candidate.srih_documentid === documentId);
  return String(row?.srih_filename ?? "").split(".").pop()?.toLowerCase() ?? "";
}

async function pageAs(persona: string, documentId: string): Promise<PageReply> {
  return documentDoors.get(system, await system.tokenFor(userOf(persona)), requireAddress(system, documentId));
}

describe("TS-20 the edit address equals the key (FR-016, SC-007)", () => {
  it("fr_016 every page the key opens gives an edit address exactly where the key says", async () => {
    const entries = keyPages().filter((entry) => entry.expected.status === 200);
    expect(entries.length).toBeGreaterThan(100);
    const differences: string[] = [];
    for (const entry of entries) {
      const reply = await pageAs(entry.persona, entry.documentId);
      const label = `${entry.caseId} ${entry.persona}`;
      if (reply.status !== 200) { differences.push(`${label}: status ${reply.status}`); continue; }
      const shown = reply.body.editAddress !== null;
      if (shown !== entry.expected.editAddressShown) differences.push(`${label}: address ${shown}, key ${entry.expected.editAddressShown}`);
      if (reply.body.actions.editInMicrosoft365 !== shown) differences.push(`${label}: action ${reply.body.actions.editInMicrosoft365} with address ${shown}`);
    }
    expect(differences).toEqual([]);
  });

  it("fr_016 the key gives an address only to users who may update an Office document", () => {
    for (const entry of keyPages().filter((page) => page.expected.editAddressShown === true)) {
      expect(entry.expected.actions, `${entry.caseId} ${entry.persona}`).toContain("change");
      expect(["docx", "xlsx", "pptx"], entry.caseId).toContain(extensionOf(entry.documentId));
    }
  });

  it.each(BAD_ADDRESS_CASES.map((caseId) => [caseId]))("nfr_sec_a11 %s: the key says null for every persona, and so does the page", async (caseId) => {
    const entries = keyPages().filter((entry) => entry.caseId === caseId && entry.expected.status === 200);
    expect(entries.length, caseId).toBeGreaterThan(0);
    expect(laidDocument(caseId).extension).toBe("docx");
    for (const entry of entries) {
      expect(entry.expected.editAddressShown, `${caseId} ${entry.persona}`).toBe(false);
      const reply = await pageAs(entry.persona, entry.documentId);
      expect(reply.body.editAddress, `${caseId} ${entry.persona}`).toBeNull();
      expect(reply.body.actions.editInMicrosoft365, `${caseId} ${entry.persona}`).toBe(false);
    }
  });

  it("fr_016 an Approver may open a Word document but gets no edit address and no action", async () => {
    const letter = laidDocument("DOC-LETTER-NETWORK-1");
    expect(letter.extension).toBe("docx");
    const reply = await pageAs("approver", letter.id);
    expect(reply.status).toBe(200);
    expect(reply.body.editAddress).toBeNull();
    expect(reply.body.actions.editInMicrosoft365).toBe(false);
  });

  it("fs_doc_03 reading Word, Excel and PowerPoint pages makes no copy, check-out or lock", async () => {
    const office = keyPages().filter((entry) => entry.persona === "lead" && entry.expected.status === 200
      && ["docx", "xlsx", "pptx"].includes(extensionOf(entry.documentId)));
    expect(office.length).toBeGreaterThan(0);
    const requestIds = new Set<string>();
    for (const entry of office) requestIds.add((await pageAs("lead", entry.documentId)).requestId);
    const calls = system.documents.requestLog().filter((log) => requestIds.has(log.requestId));
    expect(calls.filter((log) => COPY_OR_LOCK.test(log.operation))).toEqual([]);
  });
});
