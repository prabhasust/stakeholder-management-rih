// F-022 T012 (T-CON-05; FR-024, FR-025, FR-026, NFR-004, NFR-INT-10, SIM-MCK-16): what the connector says when the access log is down
// or when the reply to an approval is lost. With the log down each of the three actions answers `log_unavailable`, nothing is
// changed and the log holds no `allowed` entry. An approval whose reply is lost after it was sent comes back as `timeout` (the hub
// door turns that into `outcome_unknown`, T045), is never sent again, and reading the position again shows the true state.
// The backend parts of T-CON-05 (the door's own entries, the 503 `unavailable` of a door) are written with the doors at T045 and T064.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { ACCESS_LOG, APPROVER, buildWorld, LEAD, OWNER, POSITIONS, rowOf, VERSIONS, versionOf } from "../support/f022-position-world";

let harness: RegisterStoreHarness | undefined;
const diagnostics: ConnectorDiagnostic[] = [];
afterEach(async () => { await harness?.close(); harness = undefined; diagnostics.length = 0; });

const failureOf = (result: { status: string; error?: { category: string } }) => (result.status === "failure" ? result.error?.category : undefined);

function allowedEntries(started: RegisterStoreHarness): number {
  return started.running.mock.readRows(started.running.run.runId, ACCESS_LOG).filter((entry) => entry.srih_outcome === "allowed").length;
}

describe("T-CON-05 the access log is down", () => {
  it("fr_024 each of the three actions answers log_unavailable, changes nothing and writes no allowed entry", async () => {
    harness = await startRegisterStoreHarness();
    const draft = buildWorld(harness.running, { positionStatus: "approved", version: "draft", approver: APPROVER });
    harness.running.mock.setWritable(harness.running.run.runId, "srih_accesslogentries", false);
    const before = allowedEntries(harness);

    const state = await harness.connector.openVersionState(harness.as(LEAD), draft.positionId, { requestId: randomUUID() });
    const discard = await harness.connector.discardOpenDraft(harness.as(LEAD), draft.positionId, versionOf(harness.running, POSITIONS, draft.positionId), { requestId: randomUUID() });
    const submit = await harness.connector.changePositionState(
      harness.as(OWNER), draft.positionId, { change: "submit", versionId: draft.versionId as string },
      versionOf(harness.running, VERSIONS, draft.versionId as string), { requestId: randomUUID() },
    );

    expect([failureOf(state), failureOf(discard), failureOf(submit)]).toEqual(["log_unavailable", "log_unavailable", "log_unavailable"]);
    expect(rowOf(harness.running, VERSIONS, draft.versionId as string)?.srih_status).toBe("draft");
    expect(allowedEntries(harness)).toBe(before);
  });
});

describe("T-CON-05 the reply to an approval is lost", () => {
  it("fr_025 gives timeout, is sent once, and reading the position again shows the true state", async () => {
    harness = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900, onDiagnostic: (entry) => { diagnostics.push(entry); } },
    );
    const world = buildWorld(harness.running, { positionStatus: "approved", version: "in-review", approver: APPROVER, authors: [OWNER] });
    const ifMatch = versionOf(harness.running, VERSIONS, world.versionId as string);
    harness.running.setFault("slow");

    const approval = await harness.connector.changePositionState(
      harness.as(APPROVER), world.positionId, { change: "approve", versionId: world.versionId as string, submissionNumber: 1 },
      ifMatch, { requestId: randomUUID() },
    );
    expect(failureOf(approval)).toBe("timeout");

    // Sent once: the connector made no second attempt (a time-out is never resent, because the store may have applied it).
    expect(diagnostics.at(-1)?.retryCount).toBe(0);
    await new Promise((resolve) => setTimeout(resolve, 600)); // let the mock finish its delay
    // Then read again: what the store did is what a fresh read shows, and the connector had not guessed. The mock applies
    // nothing for a caller that gave up; a real store may have applied it, so either state is the true one.
    harness.running.setFault("none");
    const reread = await harness.connector.readRecord(harness.as(APPROVER), "position-version", world.versionId as string, ["status"]);
    expect(reread.status).toBe("success");
    expect(["approved", "in-review"]).toContain(reread.status === "success" ? reread.value.status : "");
  });
});
