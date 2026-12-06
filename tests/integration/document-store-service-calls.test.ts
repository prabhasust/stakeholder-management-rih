// T078: the service identity is used for folder set-up only, and every removal is the user's own (T-ID-03, T-ID-04
// whole-run part; FR-001, FR-008, NFR-SEC-A11; Decision C1).
// The guard reads the connector-side call log: the requests CON-05 itself sent (G4 decision 1). Every test that uses
// the connector harness runs it when the harness closes, so the whole F-007 run is guarded, not only this file. The
// deliberate service-token DELETEs of T021 and T095(b) are sent straight to the mock and are outside its scope.
import { describe, expect, it } from "vitest";
import type { DocumentsRequestLogEntry } from "../../mocks/document-store/server";
import { moveRequestFor, storeForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness } from "../helpers/document-store-harness";
import { findServiceCallBreach, SET_UP_OPERATIONS, type GuardedEntry } from "../helpers/documents-service-log-guard";

// A whole mock log entry, so the same helper can stand in for the harness's connector log in the last case.
const entry = (operation: string, tokenKind: GuardedEntry["tokenKind"], overrides: Partial<GuardedEntry> = {}): DocumentsRequestLogEntry => ({
  requestId: "req-1", operation, tokenKind, persona: tokenKind === "user" ? "SEED-USER-004" : "MOCK-BACKGROUND-SERVICE-PERSONA",
  itemId: "item-1", outcome: "200", at: 0, ...overrides,
});

describe("T078 the service-call guard", () => {
  it("accepts service requests for the six set-up operations", () => {
    expect([...SET_UP_OPERATIONS].sort()).toEqual(
      ["createFolder", "createLibrary", "grantFolderPermission", "listChildren", "listDrives", "listPermissions"],
    );
    expect(findServiceCallBreach([...SET_UP_OPERATIONS].map((operation) => entry(operation, "service")))).toBeUndefined();
  });

  it("fails on the first service request outside the set-up list", () => {
    for (const operation of ["deleteItem", "copyItem", "moveItem", "uploadSmallFile", "getItemContent", "getItem"]) {
      const log = [entry("listDrives", "service"), entry(operation, "service", { requestId: "req-2" }), entry("getItemContent", "service", { requestId: "req-3" })];
      expect(findServiceCallBreach(log)).toMatch(new RegExp(`req-2.*${operation}`));
    }
  });

  it("fails on a user delete with no remove check, or no read of the same item, earlier in the same request", () => {
    const check = entry("listPermissions", "user", { itemId: "folder-old" });
    const read = entry("getItem", "user");
    const remove = entry("deleteItem", "user");
    expect(findServiceCallBreach([check, read, remove])).toBeUndefined();
    expect(findServiceCallBreach([read, remove])).toMatch(/remove check/);
    expect(findServiceCallBreach([check, remove])).toMatch(/read of the same item/);
    expect(findServiceCallBreach([check, entry("getItem", "user", { itemId: "item-2" }), remove])).toMatch(/read of the same item/);
    expect(findServiceCallBreach([check, read, entry("deleteItem", "user", { requestId: "req-other" })])).toMatch(/remove check/);
    expect(findServiceCallBreach([check, entry("getItem", "user", { persona: "SEED-USER-001" }), remove])).toMatch(/read of the same item/);
    // A remove check that came after the delete does not count.
    expect(findServiceCallBreach([read, remove, check])).toMatch(/remove check/);
  });
});

describe("T078 one run with every connector operation", () => {
  it("T-ID-03, T-ID-04: service calls are set-up calls only, and the one delete is the user's, after the checks", async () => {
    const harness = await startConnectorHarness();
    try {
      expect((await harness.connector.setUpScopeFolders(harness.service(), "network")).status).toBe("success");
      const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
      expect((await harness.connector.readDocumentDetails(harness.as("SEED-USER-004"), stored.ref)).status).toBe("success");
      expect((await harness.connector.downloadDocument(harness.as("SEED-USER-004"), stored.ref)).status).toBe("success");
      const within = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "network", "general"));
      if (within.status !== "success") throw new Error(`The move within the library failed: ${within.error.category}.`);
      const movedWithin = { ...stored, ref: within.value.pointer.ref, sensitivity: "general" as const };
      const across = await harness.connector.moveDocument(harness.as("SEED-USER-004", newRequestId("move")), moveRequestFor(movedWithin, "retail-facing", "general"));
      expect(across.status).toBe("success");

      const log = harness.connectorLog();
      // Not an empty pass: the run holds service set-up calls and a user delete.
      expect(log.some((item) => item.tokenKind === "service")).toBe(true);
      expect(log.filter((item) => item.operation === "deleteItem")).toHaveLength(1);
      expect(log.filter((item) => item.operation === "deleteItem").every((item) => item.tokenKind === "user")).toBe(true);
      expect(findServiceCallBreach(log)).toBeUndefined();
    } finally {
      await harness.close();
    }
  });

  it("the harness runs the guard when it closes, so a breach in any F-007 test fails that test", async () => {
    const harness = await startConnectorHarness();
    // The connector cannot be made to send a service read of a file, so its log is given one: close must refuse it.
    harness.connectorLog = () => [entry("getItemContent", "service", { requestId: "svc-breach-1" })];
    await expect(harness.close()).rejects.toThrow(/svc-breach-1.*getItemContent/);
  });
});
