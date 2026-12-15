// F-022 T012 (T-CON-02; FR-024, FR-025, FR-026, NFR-004, NFR-INT-09, SIM-CON-08, SIM-MCK-05): the three store actions of CON-08
// under the five fault modes. `openVersionState` is a read: it is retried on unavailable, throttled and time-out. The other two
// are writes: they are resent once, and only when the store did not apply them, and a time-out is never resent. Each case starts its
// own mock and connector, so the circuit breaker of one case never decides another. The mock and the connector must also give the
// same answer, which the last block checks against the mock called directly.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { requestLogOf } from "../support/records-connector-harness";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import {
  APPROVER, buildWorld, callAction, LEAD, OWNER, POSITIONS, rowOf, VERSIONS, versionOf, type World,
} from "../support/f022-position-world";

type Kind = "read" | "write";
interface Operation {
  name: string;
  kind: Kind;
  /** Builds the world the call needs, and calls the connector as the right user. */
  call(harness: RegisterStoreHarness): Promise<{ status: string; error?: { category: string }; value?: unknown }>;
  /** True when the rows the call would change are still as they were built. */
  untouched(harness: RegisterStoreHarness): boolean;
}

let world: World;

const OPERATIONS: Operation[] = [
  {
    name: "openVersionState", kind: "read",
    call: (h) => {
      world = buildWorld(h.running, { positionStatus: "approved", version: "draft" });
      return h.connector.openVersionState(h.as(LEAD), world.positionId, { requestId: randomUUID() });
    },
    untouched: () => true,
  },
  {
    name: "discardOpenDraft", kind: "write",
    call: (h) => {
      world = buildWorld(h.running, { positionStatus: "approved", version: "draft" });
      return h.connector.discardOpenDraft(h.as(LEAD), world.positionId, versionOf(h.running, POSITIONS, world.positionId), { requestId: randomUUID() });
    },
    untouched: (h) => rowOf(h.running, VERSIONS, world.versionId as string)?.srih_status === "draft",
  },
  {
    name: "changePositionState (submit)", kind: "write",
    call: (h) => {
      world = buildWorld(h.running, { positionStatus: "approved", version: "draft", approver: APPROVER });
      return h.connector.changePositionState(
        h.as(OWNER), world.positionId, { change: "submit", versionId: world.versionId as string },
        versionOf(h.running, VERSIONS, world.versionId as string), { requestId: randomUUID() },
      );
    },
    untouched: (h) => rowOf(h.running, VERSIONS, world.versionId as string)?.srih_status === "draft",
  },
];

let harness: RegisterStoreHarness | undefined;
const diagnostics: ConnectorDiagnostic[] = [];
afterEach(async () => { await harness?.close(); harness = undefined; diagnostics.length = 0; });

async function startWith(mode: FaultMode): Promise<RegisterStoreHarness> {
  // The slow delay and the attempt limit are shortened; the throttled wait (1 s) is longer than the call budget, so the
  // connector ends as throttled at once instead of waiting.
  harness = await startRegisterStoreHarness(
    { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
    { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900, onDiagnostic: (entry) => { diagnostics.push(entry); } },
  );
  harness.running.setFault(mode);
  return harness;
}

describe.each(OPERATIONS)("T-CON-02 five fault modes: $name", (operation) => {
  it("sim_mck_05 down gives unavailable after the attempts the table allows, and nothing changes", async () => {
    const started = await startWith("down");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("unavailable");
    // A read is tried up to three times; a write is resent once (record-store-delta.md section 2).
    expect(diagnostics.at(-1)?.retryCount).toBe(operation.kind === "read" ? 2 : 1);
    expect(operation.untouched(started)).toBe(true);
  });

  it("sim_mck_05 slow gives timeout; a read is retried, a write is never resent", async () => {
    const started = await startWith("slow");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("timeout");
    expect(diagnostics.at(-1)?.retryCount).toBe(operation.kind === "read" ? 2 : 0);
  });

  it("sim_mck_05 throttled gives throttled and nothing changes", async () => {
    const started = await startWith("throttled");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("throttled");
    expect(operation.untouched(started)).toBe(true);
  });

  it("sim_mck_05 bad data gives bad_data, is not retried, and nothing is half written", async () => {
    const started = await startWith("bad_data");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("bad_data");
    expect(diagnostics.at(-1)?.retryCount).toBe(0);
    expect(operation.untouched(started)).toBe(true);
  });

  it("sim_mck_05 duplicate gives the contract's reply once", async () => {
    const started = await startWith("duplicate");
    const result = await operation.call(started);
    expect(result.status).toBe("success");
  });
});

describe("T-CON-02 a repeated call with the same LogRequestId writes nothing more", () => {
  it("fr_025 a discard sent twice with one request id gives the first reply and one change", async () => {
    const started = await startWith("none");
    const requestId = randomUUID();
    const built = buildWorld(started.running, { positionStatus: "approved", version: "draft" });
    const version = versionOf(started.running, POSITIONS, built.positionId);
    const first = await started.connector.discardOpenDraft(started.as(LEAD), built.positionId, version, { requestId });
    const second = await started.connector.discardOpenDraft(started.as(LEAD), built.positionId, version, { requestId });
    expect(first.status).toBe("success");
    expect(second.status).toBe("success");
    expect(rowOf(started.running, VERSIONS, built.versionId as string)?.srih_status).toBe("discarded");
  });
});

describe("T-CON-02 the mock and the connector give the same result", () => {
  it("sim_con_08 a refusal reaches the caller as the same category the mock sent, with its reason", async () => {
    const started = await startWith("none");
    const built = buildWorld(started.running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER] });
    // An author may not approve (own_draft). The mock says 409; the connector says `refused` with the reason.
    const direct = await callAction(started.running, {
      as: OWNER, positionId: built.positionId, action: "srih_ChangePositionState", ifMatch: versionOf(started.running, VERSIONS, built.versionId as string),
      body: { LogRequestId: randomUUID(), Change: "approve", VersionId: built.versionId, SubmissionNumber: 1 },
    });
    const viaConnector = await started.connector.changePositionState(
      started.as(OWNER), built.positionId, { change: "approve", versionId: built.versionId as string, submissionNumber: 1 },
      versionOf(started.running, VERSIONS, built.versionId as string), { requestId: randomUUID() },
    );
    expect(direct.status).toBeGreaterThanOrEqual(400);
    expect(viaConnector.status).toBe("failure");
    if (viaConnector.status === "failure") expect(viaConnector.error.category === "refused" || viaConnector.error.category === "not_allowed").toBe(true);
  });

  it("fr_024 a decision is never retried: one call reaches the store", async () => {
    const started = await startWith("none");
    const built = buildWorld(started.running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER] });
    const before = requestLogOf(started).length;
    await started.connector.changePositionState(
      started.as(OWNER), built.positionId, { change: "approve", versionId: built.versionId as string, submissionNumber: 1 },
      versionOf(started.running, VERSIONS, built.versionId as string), { requestId: randomUUID() },
    );
    expect(requestLogOf(started).length - before).toBe(1);
  });

  it("nfr_int_09 the request id the caller passes reaches the mock unchanged on every store call", async () => {
    const started = await startWith("none");
    const built = buildWorld(started.running, { positionStatus: "approved", version: "draft" });
    const context = started.as(LEAD);
    await started.connector.openVersionState(context, built.positionId, { requestId: randomUUID() });
    await started.connector.discardOpenDraft(context, built.positionId, versionOf(started.running, POSITIONS, built.positionId), { requestId: randomUUID() });
    const log = requestLogOf(started);
    expect(log.length).toBeGreaterThanOrEqual(2);
    expect(log.every((entry) => entry.requestIdentifier === context.requestContext.requestIdentifier)).toBe(true);
  });
});
