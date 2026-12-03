// PR feedback 1 item 1: a move across scopes whose write SharePoint applied but answered after the 8,000 ms attempt
// limit (spec Story 6 scenario 2; FR-006, SC-004, threat D-02). The documents mock's `lateReply` setting carries out
// the write, then holds its answer, so the connector times out on a write that was done. The move must still end
// `moved`, or held with an `IncompleteMove`; never a bare `bad_data`, and never with a second staged file.
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf } from "../../connectors/document-store/port";
import { filesOf, moveRequestFor, storeForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

describe("a move across scopes after a write that was applied but answered late", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  /**
   * The fake-time driver's "busy" for a late reply: the clock may move while the late write is the only request on its
   * way and the mock has already carried it out, so the connector's 8,000 ms attempt limit ends it. Any request sent
   * after it is waited for as usual. Also counts the requests the connector sent whose address ends with `pathEnd`.
   */
  function busyExceptLateWrite(method: string, pathEnd: RegExp, applied: () => boolean): { busy: () => boolean; sent: () => number } {
    let lateSent = false;
    let laterSent = false;
    let sent = 0;
    harness.onSend = (outgoing) => {
      const isLateWrite = outgoing.method === method && pathEnd.test(outgoing.path);
      if (isLateWrite) sent += 1;
      if (lateSent) laterSent = true;
      else if (isLateWrite) lateSent = true;
    };
    return { busy: () => harness.busy() && !(lateSent && !laterSent && applied()), sent: () => sent };
  }

  it("a DELETE that SharePoint applied but answered after the attempt limit: the move ends moved, with one DELETE and one file", async () => {
    harness = await startConnectorHarness({ runSettings: { lateReply: { operation: "deleteItem", count: 1 } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const deletes = busyExceptLateWrite("DELETE", /\/items\/[^/]+$/, () => harness.store().file(stored.ref.itemId) === undefined);
    useFakeTime();
    const { value: result } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004", newRequestId("move")), moveRequestFor(stored, "retail-facing", "sensitive")),
      deletes.busy,
    );

    // Before the fix the repeat's delete guard read a 404 and answered a bare bad_data `from`, with no IncompleteMove.
    expect(result.status === "failure" ? [result.error.category, result.error.fieldName, detailsOf(result)?.incompleteMove?.holdState] : "success").toBe("success");
    expect(result.status === "success" && result.value.outcome).toBe("moved");
    expect(deletes.sent()).toBe(1); // the removal is never sent twice: the guard's 404 after this call's DELETE means "removed"
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });

  it("a copy that SharePoint applied but answered after the attempt limit: the repeat finds the staged copy and does not copy again", async () => {
    harness = await startConnectorHarness({ runSettings: { lateReply: { operation: "copyItem", count: 1 } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const staged = (): boolean => filesOf(harness, stored.hubDocumentId).some((file) => file.place.startsWith("staged:"));
    const copies = busyExceptLateWrite("POST", /\/copy$/, staged);
    useFakeTime();
    const { value: result } = await settle(
      () => harness.connector.moveDocument(harness.as("SEED-USER-004", newRequestId("move")), moveRequestFor(stored, "retail-facing", "sensitive")),
      copies.busy,
    );

    // Before the fix the repeat sent copyItem again, got 409 for the name, and ended conflict.
    expect(result.status === "failure" ? result.error.category : "success").toBe("success");
    expect(result.status === "success" && result.value.outcome).toBe("moved");
    expect(copies.sent()).toBe(1);
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["retail-facing/sensitive"]);
  });
});
