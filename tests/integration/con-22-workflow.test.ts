// Starting an approved workflow (F-040 Story 3; FR-001, FR-005, FR-007, FR-012, FR-017, NFR-INT-08).
// Test: T-WFL-01 and the data-class filter on a workflow call.
import "../support/offline-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { LOGIC_APPS, startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, connectorWithDiagnostics, failureOf, hubMessage, valueOf } from "../helpers/con-22-connector";

const WORKFLOW_NAME = "srih-sim-event-relay";

let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ slowDelayMilliseconds: 1500 }); }, 60_000);
afterEach(() => { harness.manager.setFault(harness.runId, "none"); harness.mock.resetRun(harness.runId); });
afterAll(async () => { await harness?.close(); });

const log = () => harness.mock.requestLog(harness.runId);
const runs = () => harness.mock.statusView(harness.runId).workflowRuns;

describe("t_wfl_01 an approved workflow", () => {
  it("is accepted with a run reference, as CON-22 and under the caller's request id", async () => {
    const requestId = "55555555-5555-4555-8555-555555555555";
    const message = hubMessage();
    const result = await connectorFor(harness).startWorkflow({ workflowName: WORKFLOW_NAME, message, requestId });
    expect(valueOf(result)).toEqual({ runReference: expect.stringMatching(/^[A-Za-z0-9]{1,64}$/), duplicate: false });
    expect(result.requestId).toBe(requestId);
    expect(runs()).toBe(1);
    expect(log()).toMatchObject([{
      operationId: "invokeWorkflowTrigger", entity: WORKFLOW_NAME, messageId: message.messageId, requestId,
      callerClientId: "srih-sim-messaging", audience: LOGIC_APPS, outcome: "accepted",
    }]);
  });

  it("started twice for one message gives the first run and no second one", async () => {
    const connector = connectorFor(harness);
    const message = hubMessage();
    const first = valueOf(await connector.startWorkflow({ workflowName: WORKFLOW_NAME, message }));
    expect(valueOf(await connector.startWorkflow({ workflowName: WORKFLOW_NAME, message }))).toEqual({ ...first, duplicate: true });
    expect(runs()).toBe(1);
  });

  it("that the service does not know is not_found", async () => {
    const connector = connectorFor(harness, { variables: { CON22_ENABLED_WORKFLOWS: `${WORKFLOW_NAME},srih-sim-unknown` } });
    expect(failureOf(await connector.startWorkflow({ workflowName: "srih-sim-unknown", message: hubMessage() }))).toBe("not_found");
    expect(runs()).toBe(0);
  });

  it("is never called when it is not on the list", async () => {
    const result = await connectorFor(harness).startWorkflow({ workflowName: "another-workflow", message: hubMessage() });
    expect(failureOf(result)).toBe("forbidden workflow_not_enabled: another-workflow");
    expect(log()).toEqual([]);
  });

  it("claims nothing when the service is slow, throttling or replying wrongly", async () => {
    const connector = connectorFor(harness, { variables: { CON22_ATTEMPT_TIMEOUT_MS: "300" } });
    const start = () => connector.startWorkflow({ workflowName: WORKFLOW_NAME, message: hubMessage() });
    harness.manager.setFault(harness.runId, "slow");
    expect(failureOf(await start())).toBe("timeout outcome_unknown");
    harness.manager.setFault(harness.runId, "throttled");
    expect(failureOf(await start())).toBe("throttled");
    harness.manager.setFault(harness.runId, "bad_data");
    expect(failureOf(await start())).toBe("bad_data");
  });

  it("retries with the same tracking id", async () => {
    harness.mock.forceReply(harness.runId, { operationId: "invokeWorkflowTrigger", status: 503 });
    const message = hubMessage();
    valueOf(await connectorFor(harness).startWorkflow({ workflowName: WORKFLOW_NAME, message }));
    expect(log().map((entry) => entry.outcome)).toEqual(["503", "accepted"]);
    expect(log()[1].messageId).toBe(message.messageId);
    expect(runs()).toBe(1);
  });
});

describe("the data-class filter on a workflow call", () => {
  const planted = { restrictedNote: "planted-restricted-value", opinion: "planted-opinion-value", healthDetail: "planted-prohibited-value" };

  it("sends exactly the six fields and names what it dropped", async () => {
    const { connector, diagnostics } = connectorWithDiagnostics(harness);
    valueOf(await connector.startWorkflow({ workflowName: WORKFLOW_NAME, message: { ...hubMessage(), ...planted } }));
    expect(log()[0].fields.map((field) => field.name)).toEqual(["messageId", "eventKind", "recordId", "eventTime", "scope", "sensitivity"]);
    expect(diagnostics[0].omittedFieldNames).toEqual(Object.keys(planted));
    expect(JSON.stringify([diagnostics, log()])).not.toContain("planted-");
  });

  it("refuses when a field of the message is not approved", async () => {
    const connector = connectorFor(harness, { testOnlyApprovedClasses: ["general-personal"] });
    const result = await connector.startWorkflow({ workflowName: WORKFLOW_NAME, message: hubMessage() });
    expect(failureOf(result)).toBe("forbidden required_field_not_approved: messageId");
    expect(log()).toEqual([]);
  });
});
