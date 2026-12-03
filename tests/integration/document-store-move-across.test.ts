// T053: a move across scopes (T-MOV-03, T-MOV-07, T-MOV-11), every call as the signed-in user: copy into the target's
// `_srih-move`, label the copy through CON-12, remove the old item with the user's own DELETE, then promote (ADR-004).
// SEED-USER-004 may open, and remove from, both folders.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf } from "../../connectors/document-store/port";
import { entriesOf, filesOf, letBreakerClose, moveRequestFor, operationsOf, reachablePlaces, storeForMove } from "../helpers/document-move-checks";
import { LABEL_OF, newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

const NETWORK_SENSITIVE = { scope: "network", sensitivity: "sensitive" } as const;
const RETAIL_SENSITIVE = { scope: "retail-facing", sensitivity: "sensitive" } as const;
const BOTH = [NETWORK_SENSITIVE, RETAIL_SENSITIVE];
const EVERY_PERSONA = ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005", "SEED-USER-006"];

describe("T053 a move across scopes", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it("T-MOV-03: the calls go in order, all as the user, and the answer is moved with the new reference", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const requestId = newRequestId("move");
    harness.labels.stamp = () => harness.log().length;
    const result = await harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive"));

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.outcome).toBe("moved");
    expect(result.value.moveKind).toBe("across_scopes");
    expect(result.value.pointer.ref.driveId).toBe("drive-retail-facing");
    expect(result.value.pointer.ref.itemId).not.toBe(stored.ref.itemId);
    expect(result.value.pointer.folder).toMatchObject(RETAIL_SENSITIVE);

    // In order: both folders, the remove check, copy, copy status, (label), delete guard, the user's DELETE, promote.
    expect(operationsOf(harness, requestId)).toEqual([
      "getItem", "getItem", "listPermissions", "copyItem", "getCopyStatus", "getItem", "deleteItem", "moveItem",
    ]);
    const entries = entriesOf(harness, requestId);
    expect(entries.filter((entry) => entry.tokenKind === "service")).toEqual([]);
    expect(entries.filter((entry) => entry.tokenKind === "user").every((entry) => entry.persona === "SEED-USER-004")).toBe(true);
    // The label call sits between the copy status and the delete guard, on the new item, with the Sensitive label.
    const label = harness.labels.applyCalls().filter((call) => call.requestIdentifier === requestId);
    expect(label).toHaveLength(1);
    expect(label[0]).toMatchObject({ document: { driveId: "drive-retail-facing" }, labelId: LABEL_OF.sensitive });
    const log = harness.log();
    const stamp = label[0].stamp ?? -1;
    expect(log[stamp - 1]?.operation).toBe("getCopyStatus");
    expect(log.slice(stamp).find((entry) => entry.requestId === requestId && entry.operation === "getItem")).toBeDefined();
    expect(log.slice(0, stamp).some((entry) => entry.requestId === requestId && entry.operation === "deleteItem")).toBe(false);

    // The old id gives not_found to everyone; SEED-USER-001 (Network only) gets nothing by any route.
    for (const persona of EVERY_PERSONA) {
      const old = await harness.connector.readDocumentDetails(harness.as(persona), stored.ref);
      expect(old.status === "failure" && old.error.category).toBe("not_found");
    }
    expect(await reachablePlaces(harness, stored.hubDocumentId, BOTH, "SEED-USER-001")).toEqual([]);
    expect(await reachablePlaces(harness, stored.hubDocumentId, BOTH)).toEqual(["retail-facing/sensitive"]);
    expect(filesOf(harness, stored.hubDocumentId)).toHaveLength(1);
  });

  it("T-MOV-07: when CON-12 fails to label the copy, the old item stays the one place and a repeat completes with one copy", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    harness.labels.failApplyWith = "forbidden";
    const requestId = newRequestId("move");
    const failed = await harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive"));

    expect(failed.status === "failure" && failed.error.category).toBe("forbidden");
    const incomplete = detailsOf(failed)?.incompleteMove;
    expect(incomplete).toMatchObject({ hubDocumentId: stored.hubDocumentId, failedStep: "apply_label", holdState: "old_item_reachable" });
    expect(incomplete?.journal.stepsCompleted).toEqual(["copy"]);
    expect(operationsOf(harness, requestId)).not.toContain("deleteItem");
    expect(await reachablePlaces(harness, stored.hubDocumentId, BOTH)).toEqual(["network/sensitive"]);

    harness.labels.failApplyWith = undefined;
    const repeat = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive", { journal: incomplete?.journal }));
    expect(repeat.status === "success" && repeat.value.outcome).toBe("moved");
    expect(harness.log().filter((entry) => entry.operation === "copyItem")).toHaveLength(1);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });

  it("T-MOV-07: when the user's DELETE fails, the failure is remove_old_item, the old item stays, and a repeat completes with one copy", async () => {
    harness = await startConnectorHarness({ runSettings: { failStep: { step: "remove_old_item" } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    useFakeTime();
    const { value: failed } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive")),
      harness.busy,
    );

    await letBreakerClose(harness);
    useRealTime();
    expect(failed.status).toBe("failure");
    const incomplete = detailsOf(failed)?.incompleteMove;
    expect(incomplete).toMatchObject({ failedStep: "remove_old_item", holdState: "old_item_reachable" });
    expect(incomplete?.journal.stepsCompleted).toEqual(["copy", "apply_label"]);
    expect(await reachablePlaces(harness, stored.hubDocumentId, BOTH)).toEqual(["network/sensitive"]);
    // Every DELETE the move sent was the user's, and came after the label was applied.
    const deletes = harness.log().filter((entry) => entry.operation === "deleteItem");
    expect(deletes.length).toBeGreaterThan(0);
    expect(deletes.every((entry) => entry.tokenKind === "user" && entry.persona === "SEED-USER-004")).toBe(true);

    harness.running.mock.changeRunSettings(harness.run.runId, { failStep: undefined });
    const repeat = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive", { journal: incomplete?.journal }));
    expect(repeat.status === "success" && repeat.value.outcome).toBe("moved");
    expect(harness.log().filter((entry) => entry.operation === "copyItem")).toHaveLength(1);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });

  it("T-MOV-11: the delete guard refuses a from item named for another hub document id: bad_data from, no DELETE, the old item unchanged", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const otherId = randomUUID();
    const requestId = newRequestId("move");
    const result = await harness.connector.moveDocument(
      harness.as("SEED-USER-004", requestId),
      moveRequestFor({ ...stored, hubDocumentId: otherId }, "retail-facing", "sensitive"),
    );

    expect(result.status === "failure" && [result.error.category, result.error.fieldName]).toEqual(["bad_data", "from"]);
    expect(harness.log().filter((entry) => entry.operation === "deleteItem")).toEqual([]);
    expect(await reachablePlaces(harness, stored.hubDocumentId, BOTH)).toEqual(["network/sensitive"]);
    // The staged copy (named for the request's id) is reached by no route.
    expect(await reachablePlaces(harness, otherId, BOTH)).toEqual([]);
  });
});
