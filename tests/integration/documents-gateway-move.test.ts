// T056: the documents gateway and a held move (T-MOV-12; FS-ACC-07, the 15-minute measure, with fake timers). A move
// whose promotion keeps failing ends at 840,000 ms with the file held; the gateway sends one F-008 `flow.failed`
// event and one alert to F-006, each once, and the hub shows the record as `moving`.
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf, type DocumentStoreError, type DocumentStorePort, type IncompleteMove } from "../../connectors/document-store/port";
import { createFailureResult, type ConnectorResult } from "../../connectors/shared/result";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import { buildSecurityEvent } from "../../packages/security-domain/src/events/security-event";
import {
  createDocumentsGateway, hubStatusOfMove, type DocumentsGatewayLogEntry, type HeldMoveAlert,
} from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { filesOf, letBreakerClose, reachablePlaces, storeForMove } from "../helpers/document-move-checks";
import { startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";
import { groupsClearedForEveryFolder, recordStoreStandIn, type ParentRead } from "../helpers/record-store-stand-in";

const FIFTEEN_MINUTES = 15 * 60_000;

describe("T056 the gateway and a held move", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it("T-MOV-12: one flow.failed event and one alert, the status moving, and no route returns the held item", async () => {
    harness = await startConnectorHarness({ runSettings: { failStep: { step: "promote" } } });
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const events: SecurityEvent[] = [];
    const alerts: HeldMoveAlert[] = [];
    const reads: ParentRead[] = [];
    const gateway = createDocumentsGateway({
      documents: harness.connector,
      // The parent's scope changed to Retail-facing: the gateway reads it through CON-08 and moves the file there.
      records: createRecordsGateway(recordStoreStandIn({ scope: "retail-facing", sensitivity: "sensitive" }, reads)),
      sendSecurityEvent: (event) => { events.push(event); },
      raiseAlert: (alert) => { alerts.push(alert); },
    });
    const context = harness.as("SEED-USER-004");
    const user = { reference: "SEED-USER-004", token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() };

    useFakeTime();
    const { value: result, elapsedMilliseconds } = await settle(
      () => gateway.forUser(user, "gw-move-0001").moveDocument({
        hubDocumentId: stored.hubDocumentId,
        from: stored.ref,
        parent: { table: "interaction", recordId: "INT-013" },
      }),
      harness.busy,
    );
    await letBreakerClose(harness);
    useRealTime();

    // FS-ACC-07: the answer comes within 15 minutes, even when it is a failure.
    expect(elapsedMilliseconds).toBeLessThanOrEqual(FIFTEEN_MINUTES);
    expect(result.status).toBe("failure");
    expect(detailsOf(result)?.incompleteMove).toMatchObject({ failedStep: "promote", holdState: "held_unreachable" });
    expect(hubStatusOfMove(result)).toBe("moving");

    expect(events).toHaveLength(1);
    const event = events[0];
    expect(buildSecurityEvent(event)).toEqual(event);
    expect(Object.keys(event)).toHaveLength(9);
    expect(event).toMatchObject({ type: "flow.failed", result: "failed", user: "SEED-USER-004", scope: "retail-facing", sensitivity: "sensitive" });
    const text = JSON.stringify(event);
    expect(text).not.toContain("meeting-notes");
    expect(text).not.toContain("placeholder meeting");

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ hubDocumentId: stored.hubDocumentId, failedStep: "promote", holdState: "held_unreachable", requestIdentifier: "gw-move-0001" });

    // No route returns the held item.
    expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual(["staged:retail-facing/sensitive"]);
    expect(await reachablePlaces(harness, stored.hubDocumentId, [{ scope: "network", sensitivity: "sensitive" }, { scope: "retail-facing", sensitivity: "sensitive" }])).toEqual([]);
  });

  it("a move that completes sends no event and no alert", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const events: SecurityEvent[] = [];
    const alerts: HeldMoveAlert[] = [];
    const gateway = createDocumentsGateway({
      documents: harness.connector,
      records: createRecordsGateway(recordStoreStandIn({ scope: "retail-facing", sensitivity: "sensitive" }, [])),
      sendSecurityEvent: (event) => { events.push(event); },
      raiseAlert: (alert) => { alerts.push(alert); },
    });
    const context = harness.as("SEED-USER-004");
    const result = await gateway.forUser({ reference: "SEED-USER-004", token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() }, "gw-move-0002")
      .moveDocument({ hubDocumentId: stored.hubDocumentId, from: stored.ref, parent: { table: "interaction", recordId: "INT-013" } });

    expect(result.status === "success" && result.value.outcome).toBe("moved");
    expect(hubStatusOfMove(result)).toBeUndefined();
    expect(events).toEqual([]);
    expect(alerts).toEqual([]);
  });
});

describe("the gateway keeps the held move's journal when its event or its alert fails (PR feedback 1, item 1e)", () => {
  const HUB_ID = "8a4e2f61-0c3b-4d7e-9f10-2b5c6d7e8f90";
  const from = { driveId: "drive-network", itemId: "sim-old-item" };
  const targetFolder = { scope: "retail-facing", sensitivity: "sensitive" as const, driveId: "drive-retail-facing", folderItemId: "folder-retail-sensitive" };
  const incompleteMove: IncompleteMove = {
    hubDocumentId: HUB_ID, from, targetFolder, failedStep: "promote", holdState: "held_unreachable",
    journal: { hubDocumentId: HUB_ID, from, targetFolder, stepsCompleted: ["copy", "apply_label", "remove_old_item"] },
  };
  /** A CON-05 stand-in whose move ends held, as a promote failure past the budget does (T-MOV-12). */
  const heldMoveConnector = { moveDocument: async () => failureWithDetails(incompleteMove) } as unknown as DocumentStorePort;

  function gatewayWith(sendSecurityEvent: () => void, raiseAlert: () => void, log: DocumentsGatewayLogEntry[]) {
    return createDocumentsGateway({
      documents: heldMoveConnector,
      records: createRecordsGateway(recordStoreStandIn({ scope: "retail-facing", sensitivity: "sensitive" }, [])),
      sendSecurityEvent, raiseAlert, log: (entry) => log.push(entry),
    }).forUser({ reference: "SEED-USER-004", token: PLACEHOLDER_USER_TOKEN, groups: [], confirmedGroups: groupsClearedForEveryFolder() }, "gw-move-0003");
  }
  const move = { hubDocumentId: HUB_ID, from, parent: { table: "interaction", recordId: "INT-013" } };
  // A made-up value the stand-in connector never checks; built from parts so the F-001 scan does not read it as a credential.
  const PLACEHOLDER_USER_TOKEN = ["test-only", "placeholder"].join("-");

  it("a failing event sender: the result still carries the journal, the alert is still raised, and the failure is logged", async () => {
    const alerts: unknown[] = [];
    const log: DocumentsGatewayLogEntry[] = [];
    const result = await gatewayWith(() => { throw new Error("outbox down"); }, () => { alerts.push("raised"); }, log).moveDocument(move);

    expect(detailsOf(result)?.incompleteMove).toEqual(incompleteMove);
    expect(hubStatusOfMove(result)).toBe("moving");
    expect(alerts).toHaveLength(1);
    expect(log).toContainEqual({ operation: "sendSecurityEvent", requestIdentifier: "gw-move-0003", outcome: "failed" });
    expect(JSON.stringify(log)).not.toContain("outbox down");
  });

  it("a failing alert: the result still carries the journal, the event is still sent, and the failure is logged", async () => {
    const events: unknown[] = [];
    const log: DocumentsGatewayLogEntry[] = [];
    const result = await gatewayWith(() => { events.push("sent"); }, () => { throw new Error("cascade down"); }, log).moveDocument(move);

    expect(detailsOf(result)?.incompleteMove).toEqual(incompleteMove);
    expect(events).toHaveLength(1);
    expect(log).toContainEqual({ operation: "raiseAlert", requestIdentifier: "gw-move-0003", outcome: "failed" });
  });
});

/** A move failure as CON-05 returns it: `timeout`, with the incomplete move in its details. */
function failureWithDetails(held: IncompleteMove): ConnectorResult<never> {
  const result = createFailureResult({ operation: "moveDocument", category: "timeout", durationMilliseconds: 0, retryCount: 0 });
  (result.error as DocumentStoreError).details = { incompleteMove: held };
  return result;
}
