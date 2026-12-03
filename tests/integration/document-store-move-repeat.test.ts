// T055: repeating a move across scopes (T-MOV-08, T-MOV-09, T-MOV-10). Inside one call the connector repeats a failed
// step with back-off (500 ms, doubling, at most 30,000 ms) until 840,000 ms from the request; a later request carries
// the journal entry the failure returned, and the connector continues from the first step not done.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf, type MoveJournalEntry } from "../../connectors/document-store/port";
import { hubStatusOfMove } from "../../services/bff/src/documents/documents-gateway";
import { entriesOf, filesOf, letBreakerClose, moveRequestFor, operationsOf, storeForMove, waitsBetween, type StoredForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

const MOVE_BUDGET = 840_000;

describe("T055 repeating a move across scopes", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  /** A move whose promotion keeps failing past the budget: the file is held with the old item removed. */
  async function heldMove(): Promise<{ stored: StoredForMove; journal: MoveJournalEntry; elapsedMilliseconds: number }> {
    harness = await startConnectorHarness({ runSettings: { failStep: { step: "promote" } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    useFakeTime();
    const { value: failed, elapsedMilliseconds } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive")),
      harness.busy,
    );
    await letBreakerClose(harness);
    useRealTime();
    const incomplete = detailsOf(failed)?.incompleteMove;
    expect(incomplete).toMatchObject({ failedStep: "promote", holdState: "held_unreachable" });
    expect(incomplete?.journal.stepsCompleted).toEqual(["copy", "apply_label", "remove_old_item"]);
    harness.running.mock.changeRunSettings(harness.run.runId, { failStep: undefined });
    return { stored, journal: incomplete!.journal, elapsedMilliseconds };
  }

  it("T-MOV-08: a promote failure past the budget gives failedStep promote; a later request promotes without copying again", async () => {
    const { stored, journal, elapsedMilliseconds } = await heldMove();
    expect(elapsedMilliseconds).toBeGreaterThanOrEqual(MOVE_BUDGET - 30_000);
    expect(elapsedMilliseconds).toBeLessThanOrEqual(MOVE_BUDGET);

    // T-MOV-10 (a): the old item's 404 with this journal entry means "removed by an earlier try".
    const requestId = newRequestId("repeat");
    const repeat = await harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive", { journal }));
    expect(repeat.status === "success" && repeat.value.outcome).toBe("moved");
    expect(hubStatusOfMove(repeat)).toBeUndefined();
    expect(operationsOf(harness, requestId)).not.toContain("copyItem");
    expect(operationsOf(harness, requestId)).not.toContain("deleteItem");
    expect(harness.log().filter((entry) => entry.operation === "copyItem")).toHaveLength(1);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });

  it("T-MOV-09: promote fails twice then works: moved inside one call, back-off 500 ms then 1,000 ms, one copy", async () => {
    harness = await startConnectorHarness({ runSettings: { failStep: { step: "promote", count: 2 } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const requestId = newRequestId("move");
    useFakeTime();
    const { value: result } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004", requestId), moveRequestFor(stored, "retail-facing", "sensitive")),
      harness.busy,
    );

    expect(result.status === "success" && result.value.outcome).toBe("moved");
    if (result.status !== "success") return;
    expect(result.value.pointer.ref.driveId).toBe("drive-retail-facing");
    expect(hubStatusOfMove(result)).toBeUndefined();
    const entries = entriesOf(harness, requestId);
    expect(waitsBetween(entries, "moveItem")).toEqual([500, 1_000]);
    expect(entries.filter((entry) => entry.operation === "copyItem")).toHaveLength(1);
    expect(entries.filter((entry) => entry.operation === "deleteItem")).toHaveLength(1);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });

  it("T-MOV-10 (b): a 404 with no journal entry, or one for another hub document id, is bad_data from; nothing deleted or promoted", async () => {
    const { stored, journal } = await heldMove();

    const noEntryId = newRequestId("repeat");
    const noEntry = await harness.connector.moveDocument(harness.as("SEED-USER-004", noEntryId), moveRequestFor(stored, "retail-facing", "sensitive"));
    const otherId = newRequestId("repeat");
    const other = await harness.connector.moveDocument(
      harness.as("SEED-USER-004", otherId),
      moveRequestFor(stored, "retail-facing", "sensitive", { journal: { ...journal, hubDocumentId: randomUUID() } }),
    );

    for (const [result, requestId] of [[noEntry, noEntryId], [other, otherId]] as const) {
      expect(result.status === "failure" && [result.error.category, result.error.fieldName]).toEqual(["bad_data", "from"]);
      expect(operationsOf(harness, requestId)).not.toContain("deleteItem");
      expect(operationsOf(harness, requestId)).not.toContain("moveItem");
    }
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["staged:retail-facing/sensitive"]);
  });
});
