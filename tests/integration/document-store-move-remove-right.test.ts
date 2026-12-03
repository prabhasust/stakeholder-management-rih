// T095: who removes the old item (T-MOV-13, T-ID-04; C1). The remove check (DS-10) comes before any copy, and the
// removal is always the signed-in user's own DELETE: the hub service identity never removes anything.
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf } from "../../connectors/document-store/port";
import { filesOf, moveRequestFor, operationsOf, reachablePlaces, storeForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

const NOT_PERMITTED = { reason: "remove_not_permitted", message: "not permitted: you may not remove this file from its current folder" };

describe("T095 the removal is the user's, after the remove check", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    await harness?.close();
  });

  /** Nothing in the target folder's `_srih-move`. */
  const stagingIsEmpty = (scope: string, sensitivity: "general" | "sensitive" | "restricted"): boolean => {
    const folder = harness.folder(scope, sensitivity);
    const staging = harness.store().childrenOf(folder.driveId, folder.folderItemId).find((child) => !("bytes" in child) && child.isStaging);
    return staging !== undefined && harness.store().childrenOf(folder.driveId, staging.id).length === 0;
  };

  it("(a) a requester who holds read only in the old folder is refused before any copy, and nothing changes", async () => {
    harness = await startConnectorHarness({ runSettings: { readOnlyPersonas: { "SEED-USER-004": ["network/sensitive"] } } });
    const stored = await storeForMove(harness, "SEED-USER-002", "network", "sensitive");
    const requestId = newRequestId("move");
    const result = await harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive"));

    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(detailsOf(result)).toEqual(NOT_PERMITTED);
    expect(operationsOf(harness, requestId)).toEqual(["getItem", "getItem", "listPermissions"]);
    expect(harness.labels.applyCalls()).toHaveLength(1); // the store's own label call only
    expect(stagingIsEmpty("retail-facing", "sensitive")).toBe(true);
    expect(await reachablePlaces(harness, stored.hubDocumentId, [{ scope: "network", sensitivity: "sensitive" }], "SEED-USER-002")).toEqual(["network/sensitive"]);
  });

  it("(a) MOCK-READONLY-PERSONA, read only everywhere, is refused the same way", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    const requestId = newRequestId("move");
    const result = await harness.connector.moveDocument(harness.as("MOCK-READONLY-PERSONA", requestId), moveRequestFor(stored, "retail-facing", "general"));

    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(detailsOf(result)).toEqual(NOT_PERMITTED);
    expect(operationsOf(harness, requestId)).toEqual(["getItem", "getItem", "listPermissions"]);
    expect(stagingIsEmpty("retail-facing", "general")).toBe(true);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/general"]);
  });

  it("(b) a connector built with the service credential still removes with the caller's user token", async () => {
    // The harness always gives the connector the run's service credential (for folder set-up).
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const result = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive"));

    expect(result.status === "success" && result.value.outcome).toBe("moved");
    const deletes = harness.log().filter((entry) => entry.operation === "deleteItem");
    expect(deletes).toHaveLength(1);
    expect(deletes.every((entry) => entry.tokenKind === "user" && entry.persona === "SEED-USER-004")).toBe(true);
    expect(harness.log().filter((entry) => entry.tokenKind === "service")).toEqual([]);
  });

  it("(b) a DELETE sent with the service token is refused 403 accessDenied and the item is unchanged", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const reply = await harness.running.send(harness.run.serviceToken, "application", "DELETE", `/v1.0/drives/${stored.ref.driveId}/items/${stored.ref.itemId}`);

    expect(reply.status).toBe(403);
    expect((reply.body as { error: { code: string } }).error.code).toBe("accessDenied");
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/sensitive"]);
  });

  it("(b) moveDocument called as the service identity is refused forbidden before any call", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const requestId = newRequestId("svc");
    const asService = { ...harness.as("SEED-USER-004", requestId), identity: { kind: "service" as const, reference: "MOCK-BACKGROUND-SERVICE-PERSONA" } };
    const result = await harness.connector.moveDocument(asService, moveRequestFor(stored, "retail-facing", "sensitive"));

    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(harness.log().filter((entry) => entry.requestId === requestId)).toEqual([]);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/sensitive"]);
  });
});
