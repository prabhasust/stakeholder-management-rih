// F-024 T059 (TS-08; FR-003, FR-021, SC-001): a label that could not be applied, and trying it again.
// - With the labels mock down, an upload is still stored: 201 `stored_label_not_applied`. The page shows `labelState:
//   not_applied` to every user who may open it, and never names a label.
// - `retryDocumentLabel` by a user who may change the document, once the fault is cleared, applies the key's labels and
//   answers `labelled`; by an Executive it is 403; on a document whose labels are applied it is `label_already_applied`;
//   a retry that fails again answers 200 `label_not_applied` (the web app shows M-25).
// - The retry writes a `label-retried` history row; that part reads the history door, so it is green at T091.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentDoors, keyAttempts, keyPages, laidDocument, requireAddress, uploadBodyOf, uploadCase, userOf, type DocumentAddress,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.setMockFault(system.labels.runId, "none"); });

const tokenOf = (persona: string) => system.tokenFor(userOf(persona));
const versionOf = (documentId: string) => system.records.readVersion("srih_documents", documentId) as string;
const retry = async (persona: string, address: DocumentAddress, documentId: string) =>
  documentDoors.change(system, await tokenOf(persona), address, "POST", "/label-retry", undefined, { version: versionOf(documentId) });

/** The personas the key lets open the seeded label-missing document. */
const readersOfLabelMissing = () => keyPages().filter((page) => page.caseId === "DOC-LABEL-MISSING" && page.expected.status === 200).map((page) => page.persona);

describe("TS-08 an upload whose labels fail is stored and says so (FR-003)", () => {
  it("fr_003 with the labels mock down the reply is 201 stored_label_not_applied, and no page names a label", async () => {
    system.setMockFault(system.labels.runId, "down");
    const entry = uploadCase("UPL-PPTX-OK");
    const reply = await documentDoors.upload(system, await tokenOf("lead"), uploadBodyOf(entry));
    // Cleared at once: the label connector opens its breaker after 3 failed calls in a row, and the pages read labels.
    system.setMockFault(system.labels.runId, "none");
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
    expect(reply.body.outcome).toBe("stored_label_not_applied");
    const address = { driveId: reply.body.document.driveId, itemId: reply.body.document.itemId };
    for (const persona of readersOfLabelMissing()) {
      const page = await documentDoors.get(system, await tokenOf(persona), address);
      expect(page.status, `${persona}: ${page.text.slice(0, 200)}`).toBe(200);
      expect(page.body.labels, persona).toEqual({ labelState: "not_applied", sensitivityLabel: null, retentionLabel: null });
      expect(page.text.includes(String(entry.expected.retentionLabel)), persona).toBe(false);
      expect(page.text.includes(String(entry.expected.sensitivityLabel)), persona).toBe(false);
    }
  });
});

/** The seeded document whose label step failed. */
const labelMissing = () => laidDocument("DOC-LABEL-MISSING");

/**
 * A document uploaded by the lead while the labels mock is down, so its labels are not applied. The labels mock knows a
 * file stored during the run; it holds no row for the seeded label-missing file, so a retry there cannot succeed in
 * simulation (implementation-notes, T066).
 */
async function uploadedWithoutLabels(caseId: string): Promise<{ id: string; address: DocumentAddress }> {
  system.setMockFault(system.labels.runId, "down");
  const reply = await documentDoors.upload(system, await tokenOf("lead"), uploadBodyOf(uploadCase(caseId)));
  system.setMockFault(system.labels.runId, "none");
  expect(reply.body?.outcome, reply.text.slice(0, 300)).toBe("stored_label_not_applied");
  return { id: reply.body.document.id, address: { driveId: reply.body.document.driveId, itemId: reply.body.document.itemId } };
}

describe("TS-08 trying the labels again (FR-003, FR-021)", () => {
  it("fr_003 the key's retry attempts exist", () => {
    expect(keyAttempts().filter((attempt) => attempt.operation === "retryDocumentLabel").length).toBeGreaterThanOrEqual(2);
  });

  it("fr_003 by an Executive the retry is 403 and nothing changes", async () => {
    system.records.reset();
    const document = labelMissing();
    const reply = await retry("execFull", requireAddress(system, document.id), document.id);
    expect(reply.status, reply.text.slice(0, 200)).toBe(403);
    expect(system.records.readRow("srih_documents", document.id)?.srih_labelstate).not.toBe("applied");
  });

  it("fr_003 once the fault is cleared, a retry by the lead applies the labels and answers labelled", async () => {
    const document = await uploadedWithoutLabels("UPL-XLSX-OK");
    const address = document.address;
    const reply = await retry("lead", address, document.id);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(reply.body.outcome).toBe("labelled");
    expect(reply.body.document.labels.labelState).toBe("applied");
    expect(reply.body.document.labels.sensitivityLabel).toEqual(expect.any(String));
    expect(reply.body.document.labels.retentionLabel).toEqual(expect.any(String));
    await expect(system.labels.retentionLabelOf(address.driveId, address.itemId)).resolves.toBe(reply.body.document.labels.retentionLabel);
    expect(system.records.readRow("srih_documents", document.id)).toMatchObject({ srih_labelstate: "applied" });
  });

  it("fr_003 on a document whose labels are applied the retry is 400 label_already_applied", async () => {
    system.records.reset();
    const attempt = keyAttempts().find((candidate) => candidate.operation === "retryDocumentLabel" && candidate.expected.refusal === "label_already_applied");
    const documentId = attempt?.documentId as string;
    const reply = await retry(attempt?.persona as string, requireAddress(system, documentId), documentId);
    expect(reply.status, reply.text.slice(0, 200)).toBe(400);
    expect(reply.body.field).toBe("labelState");
  });
});

describe("TS-08 the retry's history row (FR-021; green at T091 with the history door)", () => {
  it("fr_021 a retry writes one label-retried row", async () => {
    const document = await uploadedWithoutLabels("UPL-DOCX-OK");
    const address = document.address;
    const reply = await retry("lead", address, document.id);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    const history = await documentDoors.history(system, await tokenOf("lead"), address, { pageSize: 100 });
    expect(history.status, history.text.slice(0, 200)).toBe(200);
    expect((history.body.entries as Array<{ action: string }>).filter((entry) => entry.action === "label-retried")).toHaveLength(1);
  });
});

// Last in the file: a down labels mock makes the label connector open its breaker for 30 seconds (3 failed calls).
describe("TS-08 a retry that fails again (FR-003)", () => {
  it("fr_003 a retry that fails again answers 200 label_not_applied and leaves the state", async () => {
    system.records.reset();
    system.setMockFault(system.labels.runId, "down");
    const document = labelMissing();
    const reply = await retry("lead", requireAddress(system, document.id), document.id);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(reply.body.outcome).toBe("label_not_applied");
    expect(reply.body.document.labels.labelState).toBe("not_applied");
  });
});
