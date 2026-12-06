// T-STO-01 to T-STO-06: storing a file in the folder for its parent's scope and sensitivity (FR-003, FR-005, FR-009,
// FR-010, FR-035, US1-s1 to s4, US1-s11, BRU-011, FS-ACC-07, FS-DOC-01, NFR-SEC-D03).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LABEL_OF, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";

const MAX_BYTES = 4_194_304;

function failureOf(result: { status: string; error?: { category: string; fieldName?: string } }): { category: string; fieldName?: string } {
  expect(result.status).toBe("failure");
  return result.error as { category: string; fieldName?: string };
}

describe("document store: store (T-STO-01 to T-STO-06)", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  const filesNamed = (hubDocumentId: string) => [...harness.store().files.values()].filter((file) => file.name.startsWith(`${hubDocumentId}--`));

  it("T-STO-01 stores SEED-USER-001's file in drive-network /sensitive and labels it once, as the user", async () => {
    const request = storeRequestFor("network", "sensitive");
    const context = harness.as("SEED-USER-001");
    const result = await harness.connector.storeDocument(context, request);

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.outcome).toBe("stored");
    const stored = filesNamed(request.hubDocumentId);
    expect(stored).toHaveLength(1);
    expect(stored[0].driveId).toBe("drive-network");
    expect(harness.store().folders.get(stored[0].parentId)?.name).toBe("sensitive");
    expect(stored[0].name).toBe(`${request.hubDocumentId}--meeting-notes.txt`);
    expect(Buffer.compare(stored[0].bytes, request.content)).toBe(0);

    const pointer = result.value.pointer;
    expect(pointer.ref).toEqual({ driveId: "drive-network", itemId: stored[0].id });
    expect(pointer.title).toBe("Meeting notes");
    expect(pointer.webUrl).toMatch(/^https:\/\//);
    expect(pointer.documentType).toBe("briefing-note");
    expect(pointer.documentDate).toBe("2026-11-30");
    expect(pointer.folder).toEqual(harness.folder("network", "sensitive"));
    expect(pointer.sensitivityLabelId).toBe(LABEL_OF.sensitive);
    expect(pointer.labelCheck).toBe("matches");

    const applied = harness.labels.applyCalls();
    expect(applied).toHaveLength(1);
    expect(applied[0]).toMatchObject({ document: pointer.ref, labelId: LABEL_OF.sensitive, userToken: context.userToken });
  });

  it("T-STO-02 refuses a target that differs from the parent, naming the field, and stores nothing", async () => {
    const files = harness.store().files.size;
    // SEED-USER-004 may open both scopes, so the open check passes and the parent rule decides.
    const otherScope = await harness.connector.storeDocument(harness.as("SEED-USER-004"), storeRequestFor("network", "sensitive", { target: { scope: "retail-facing", sensitivity: "sensitive" } }));
    expect(failureOf(otherScope)).toMatchObject({ category: "bad_data", fieldName: "target.scope" });
    const otherLevel = await harness.connector.storeDocument(harness.as("SEED-USER-004"), storeRequestFor("network", "sensitive", { target: { scope: "network", sensitivity: "general" } }));
    expect(failureOf(otherLevel)).toMatchObject({ category: "bad_data", fieldName: "target.sensitivity" });
    expect(harness.store().files.size).toBe(files);
    expect(harness.log().some((entry) => entry.operation === "uploadSmallFile")).toBe(false);
  });

  it("T-STO-03 refuses no parent and two parents as bad_data parent with no call", async () => {
    const none = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "sensitive", { parent: [] }));
    expect(failureOf(none)).toMatchObject({ category: "bad_data", fieldName: "parent" });
    const parent = { table: "interaction", recordId: "INT-013", scope: "network", sensitivity: "sensitive" };
    const two = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "sensitive", { parent: [parent, { ...parent, recordId: "INT-001" }] }));
    expect(failureOf(two)).toMatchObject({ category: "bad_data", fieldName: "parent" });
    expect(harness.log()).toEqual([]);
  });

  it("T-STO-04 answers forbidden, not bad_data, to a user who may not open the target folder, and the same for a missing folder", async () => {
    const files = harness.store().files.size;
    // SEED-USER-003 holds retail-facing only; the parent also differs from the target, and still the answer is forbidden.
    const notAllowed = await harness.connector.storeDocument(
      harness.as("SEED-USER-003"),
      storeRequestFor("retail-facing", "sensitive", { target: { scope: "network", sensitivity: "sensitive" } }),
    );
    const notAllowedError = failureOf(notAllowed);
    expect(notAllowedError.category).toBe("forbidden");

    // A folder that does not exist gets the same answer.
    harness.store().folders.delete(harness.folder("network", "general").folderItemId);
    const missing = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "general"));
    expect(failureOf(missing)).toEqual(notAllowedError);
    expect(harness.store().files.size).toBe(files);
  });

  it("T-STO-05 stores the same request twice as one file, both stored; the same name with other content is a conflict", async () => {
    const request = storeRequestFor("network", "general");
    const first = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
    const second = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
    expect(first.status === "success" && first.value.outcome).toBe("stored");
    expect(second.status === "success" && second.value.outcome).toBe("stored");
    expect(filesNamed(request.hubDocumentId)).toHaveLength(1);
    if (first.status === "success" && second.status === "success") expect(second.value.pointer.ref).toEqual(first.value.pointer.ref);

    const changed = await harness.connector.storeDocument(harness.as("SEED-USER-001"), { ...request, content: Buffer.from("Other content.", "utf8") });
    expect(failureOf(changed).category).toBe("conflict");
    expect(filesNamed(request.hubDocumentId)).toHaveLength(1);
    expect(Buffer.compare(filesNamed(request.hubDocumentId)[0].bytes, request.content)).toBe(0);
  });

  it("T-STO-06 refuses content of 4,194,305 bytes as bad_data content with no call; 4,194,304 bytes is accepted", async () => {
    const tooLarge = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "general", { content: Buffer.alloc(MAX_BYTES + 1, 0x41) }));
    expect(failureOf(tooLarge)).toMatchObject({ category: "bad_data", fieldName: "content" });
    expect(harness.log()).toEqual([]);

    const atLimit = await harness.connector.storeDocument(harness.as("SEED-USER-001"), storeRequestFor("network", "general", { content: Buffer.alloc(MAX_BYTES, 0x41) }));
    expect(atLimit.status).toBe("success");
  });
});
