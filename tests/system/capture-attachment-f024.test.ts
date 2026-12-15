// F-024 T047 (CR-F024-05; FR-003, FR-013, FS-DOC-04, FS-CAP-09): a file kept at capture becomes a document like any other.
// - Its Document record names the interaction as its parent (`parentTable` srih_interaction, `parentRecord`) and holds the
//   file's name and size, its label state and the retention label of the interaction's mapping.
// - F-007's store request carries that retention label, so the labels mock holds both labels on the file.
// - With no retention mapping the file is still stored, with the sensitivity label only and `labelState: not_applied`.
// - The stored attachment is listed on the interaction's Documents tab, and F-018's row opens the document page (FR-017).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { hubRowId } from "../../data/synthetic/hub-records";
import type { TableName } from "../../packages/canonical-model/types";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, confirmBodyOf, firstOf } from "../support/capture-calls";
import { documentDoors, documentLayout } from "../support/document-doors";

// CAP-C01's email and the letter it carries: F-018's own pack case of a file that is stored.
const LETTER = "letter-depot-connection-staging.txt";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
});

/** Confirms CAP-C01 keeping the letter, as its owner; returns the user, the interaction and the stored document. */
async function confirmWithLetter() {
  const { userId, reference } = firstOf("CAP-C01");
  const user = await captureUserOn(system, userId);
  const review = await user.saveAndOpen(reference);
  const reply = await user.confirmWith(review.body.id, review.body.version, confirmBodyOf(review, [LETTER]));
  expect(reply.status, reply.text).toBe(201);
  const interactionId = reply.body.interactionId as string;
  const waiting = system.records.readRows("srih_waitingattachments")
    .map((row) => fromRow("waiting-attachment" as TableName, row))
    .find((row) => row.interaction === interactionId && row.attachmentName === LETTER);
  expect(waiting?.attachmentState).toBe("stored");
  const stored = system.records.readRows("srih_documents")
    .map((row) => fromRow("document", row))
    .find((row) => row.id === waiting?.hubDocumentId);
  expect(stored, "the stored letter has a Document record").toBeDefined();
  return { user, interactionId, document: stored as Record<string, unknown> };
}

/** The retention label the pack maps to an interaction parent. */
function interactionRetentionLabel(): string {
  const row = documentLayout().settingsRows.find((setting) => setting.key === "documents.retentionMapping")!;
  const mappings = (JSON.parse(row.value) as { mappings: Array<{ parentTable: string; retentionLabelName: string }> }).mappings;
  return mappings.find((mapping) => mapping.parentTable === "interaction")!.retentionLabelName;
}

describe("CR-F024-05 a stored capture attachment carries its parent, file facts and labels (FR-003, FR-013)", () => {
  it("fr_003 the Document record names the interaction, the file and both labels, and the labels mock holds both", async () => {
    const { interactionId, document } = await confirmWithLetter();
    expect(document).toMatchObject({
      parentTable: "srih_interaction", parentRecord: interactionId, fileName: LETTER,
      labelState: "applied", retentionLabel: interactionRetentionLabel(),
    });
    expect(document.fileSize).toBeGreaterThan(0);
    const driveId = String(document.driveId);
    const itemId = String(document.driveItemId);
    expect((await system.labels.labelsOf(driveId, itemId)).length).toBe(1);
    expect(await system.labels.retentionLabelOf(driveId, itemId)).toBe(interactionRetentionLabel());
  }, 120_000);

  it("fr_003 with no retention mapping the file is stored with the sensitivity label only and labelState not_applied", async () => {
    // The mapping is taken away the way a person would: its settings row is removed (a missing row is no settings).
    const mappingRow = documentLayout().settingsRows.find((setting) => setting.key === "documents.retentionMapping")!;
    system.records.removeRow("srih_settings", hubRowId("setting", mappingRow.number));
    const { document } = await confirmWithLetter();
    expect(document).toMatchObject({ labelState: "not_applied", fileName: LETTER });
    expect(document.retentionLabel ?? null).toBeNull();
    const driveId = String(document.driveId);
    const itemId = String(document.driveItemId);
    expect((await system.labels.labelsOf(driveId, itemId)).length).toBe(1);
    expect(await system.labels.retentionLabelOf(driveId, itemId)).toBeNull();
  }, 120_000);

  it("fr_013 the stored attachment is listed on the interaction's Documents tab, and F-018's row opens its page", async () => {
    const { user, interactionId, document } = await confirmWithLetter();
    const tab = await documentDoors.tab(system, user.token, "interaction", interactionId);
    expect(tab.status, tab.text).toBe(200);
    const row = (tab.body as { rows: Array<{ id: string; isParent: boolean }> }).rows.find((candidate) => candidate.id === document.id);
    expect(row, "the letter is on the interaction's tab").toBeDefined();
    expect(row?.isParent).toBe(true);

    const listed = await callBackend(system, user.token, "GET", `/api/v1/interactions/${interactionId}/documents`);
    expect(listed.status, listed.text).toBe(200);
    const card = (listed.body as { documents: Array<{ id: string; openUrl: string | null }> }).documents.find((candidate) => candidate.id === document.id);
    expect(card?.openUrl).toBe(`/documents/${String(document.driveId)}/${String(document.driveItemId)}`);
  }, 120_000);
});
