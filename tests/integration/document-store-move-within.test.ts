// T052: a move inside one library (T-MOV-01, T-MOV-02, T-MOV-04, T-MOV-06, the within-library part of T-MOV-13).
// The 15-minute budget (SC-004) is checked with fake timers against the mock's move delay, read in simulated minutes.
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf } from "../../connectors/document-store/port";
import { entriesOf, filesOf, moveRequestFor, operationsOf, reachablePlaces, storeForMove } from "../helpers/document-move-checks";
import { LABEL_OF, newRequestId, startConnectorHarness, type ConnectorHarness, type HarnessOptions } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

const FIFTEEN_MINUTES = 15 * 60_000;
const NETWORK_GENERAL = { scope: "network", sensitivity: "general" } as const;
const NETWORK_RESTRICTED = { scope: "network", sensitivity: "restricted" } as const;

describe("T052 a move inside one library", () => {
  let harness: ConnectorHarness;
  const start = async (options: HarnessOptions = {}): Promise<void> => {
    harness = await startConnectorHarness(options);
  };

  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it("T-MOV-01: with a 13-minute move delay the answer is moved within 15 minutes, same ids, the Restricted label, no service call", async () => {
    await start({ runSettings: { moveDelayMinutes: 13 } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    const requestId = newRequestId("move");
    useFakeTime();
    const { value: result, elapsedMilliseconds } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "network", "restricted")),
      harness.busy,
    );

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.outcome).toBe("moved");
    expect(result.value.moveKind).toBe("within_library");
    expect(result.value.pointer.ref).toEqual(stored.ref);
    expect(result.value.pointer.folder).toMatchObject(NETWORK_RESTRICTED);
    expect(elapsedMilliseconds).toBeGreaterThanOrEqual(13 * 60_000);
    expect(elapsedMilliseconds).toBeLessThanOrEqual(FIFTEEN_MINUTES);

    const applied = harness.labels.applyCalls();
    expect(applied.at(-1)).toMatchObject({ document: stored.ref, labelId: LABEL_OF.restricted });
    const entries = entriesOf(harness, requestId);
    expect(entries.every((entry) => entry.tokenKind === "user" && entry.persona === "SEED-USER-004")).toBe(true);
    expect(operationsOf(harness, requestId).filter((operation) => operation === "moveItem").length).toBeGreaterThan(1);

    // T-MOV-02: SEED-USER-001 (cleared to Sensitive) gets nothing of the file by any route, nor by the old link.
    expect(await reachablePlaces(harness, stored.hubDocumentId, [NETWORK_GENERAL, NETWORK_RESTRICTED], "SEED-USER-001")).toEqual([]);
    expect((await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), stored.ref)).status).toBe("failure");
    expect(await reachablePlaces(harness, stored.hubDocumentId, [NETWORK_GENERAL, NETWORK_RESTRICTED])).toEqual(["network/restricted"]);
  });

  it("T-MOV-01: with a 16-minute move delay the answer is timeout, never moved, and the file stays where it was", async () => {
    await start({ runSettings: { moveDelayMinutes: 16 } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    useFakeTime();
    const { value: result, elapsedMilliseconds } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "network", "restricted")),
      harness.busy,
    );

    expect(result.status).toBe("failure");
    if (result.status !== "failure") return;
    expect(result.error.category).toBe("timeout");
    expect(elapsedMilliseconds).toBeLessThanOrEqual(FIFTEEN_MINUTES);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/general"]);
  });

  it("T-MOV-04: when CON-12 fails to apply the label the outcome is moved_label_not_applied, and a later read says does_not_match", async () => {
    await start();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    harness.labels.failApplyWith = "unavailable";
    const result = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "network", "restricted"));

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.outcome).toBe("moved_label_not_applied");
    expect(result.value.labelFailure).toBe("unavailable");
    harness.labels.failApplyWith = undefined;
    harness.labels.labelOnRead.set(stored.ref.itemId, LABEL_OF.general);
    const read = await harness.connector.readDocumentDetails(harness.as("SEED-USER-004"), stored.ref);
    expect(read.status === "success" && read.value.labelCheck).toBe("does_not_match");
  });

  it("T-MOV-06: a target that differs from parentNow is bad_data naming the field, and the file is not moved", async () => {
    await start();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    const scopeDiffers = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "network", "restricted", { parentNow: { scope: "retail-facing", sensitivity: "restricted" } }));
    const levelDiffers = await harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "network", "restricted", { parentNow: { scope: "network", sensitivity: "sensitive" } }));

    expect(scopeDiffers.status === "failure" && [scopeDiffers.error.category, scopeDiffers.error.fieldName]).toEqual(["bad_data", "target.scope"]);
    expect(levelDiffers.status === "failure" && [levelDiffers.error.category, levelDiffers.error.fieldName]).toEqual(["bad_data", "target.sensitivity"]);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/general"]);
  });

  it("T-MOV-06: a requester who may not open the old or the target folder is refused forbidden first, before the parent rule", async () => {
    await start();
    // SEED-USER-001 is cleared to Sensitive in Network: it may not open Network Restricted.
    const restricted = await storeForMove(harness, "SEED-USER-004", "network", "restricted");
    const own = await storeForMove(harness, "SEED-USER-001", "network", "sensitive");
    const mismatch = { parentNow: { scope: "network", sensitivity: "general" } as const };

    const oldHidden = await harness.connector.moveDocument(harness.as("SEED-USER-001"), moveRequestFor(restricted, "network", "sensitive", mismatch));
    const targetHidden = await harness.connector.moveDocument(harness.as("SEED-USER-001"), moveRequestFor(own, "network", "restricted", mismatch));

    expect(oldHidden.status === "failure" && oldHidden.error.category).toBe("forbidden");
    expect(targetHidden.status === "failure" && targetHidden.error.category).toBe("forbidden");
    expect(filesOf(harness, restricted.hubDocumentId).map((file) => file.place)).toEqual(["network/restricted"]);
    expect(filesOf(harness, own.hubDocumentId).map((file) => file.place)).toEqual(["network/sensitive"]);
  });

  it("T-MOV-13 (within a library): a requester who holds read only in the old folder gets remove_not_permitted, no moveItem, the file unmoved", async () => {
    await start({ runSettings: { readOnlyPersonas: { "SEED-USER-002": ["network/general"] } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "general");
    const requestId = newRequestId("move");
    const result = await harness.connector.moveDocument(harness.as("SEED-USER-002", requestId), moveRequestFor(stored, "network", "restricted"));

    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(detailsOf(result)).toEqual({ reason: "remove_not_permitted", message: "not permitted: you may not remove this file from its current folder" });
    expect(operationsOf(harness, requestId)).toEqual(["getItem", "getItem", "listPermissions"]);
    expect(harness.labels.applyCalls().filter((call) => call.requestIdentifier === requestId)).toEqual([]);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["network/general"]);
  });
});
