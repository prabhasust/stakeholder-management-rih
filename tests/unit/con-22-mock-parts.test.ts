// The messaging mock's other parts on their own (F-040): the workflow trigger (MSG-08), the reply of each fault mode,
// the request log (MSG-09) and the test-only controls.
import "../support/offline-setup";
import { describe, expect, it } from "vitest";
import { faultReply } from "../../mocks/azure-integration/faults";
import { MessagingRequestLog, fieldsOfBody } from "../../mocks/azure-integration/request-log";
import { ForcedReplies } from "../../mocks/azure-integration/test-controls";
import { WorkflowRuns } from "../../mocks/azure-integration/workflows";

describe("msg_08 workflow replies", () => {
  it("starts one run for a tracking id and answers 404 for another name", () => {
    const runs = new WorkflowRuns();
    const first = runs.trigger("srih-sim-event-relay", "MSG-A");
    expect(first).toMatchObject({ status: 202, duplicate: false });
    expect(runs.trigger("srih-sim-event-relay", "MSG-A")).toEqual({ ...first, duplicate: true });
    expect(runs.trigger("srih-unknown", "MSG-A")).toEqual({ status: 404 });
    expect(runs.count()).toBe(1);
  });
});

describe("fault replies", () => {
  it("down and throttled answer every operation", () => {
    for (const operationId of ["sendMessage", "peekLockFromQueue", "invokeWorkflowTrigger"]) {
      expect(faultReply("down", operationId)?.status).toBe(503);
      expect(faultReply("throttled", operationId)).toMatchObject({ status: 429, headers: { "Retry-After": "30" } });
    }
  });

  it("bad_data breaks a Peek-Lock and a workflow reply only; slow, duplicate and none let the operation act", () => {
    expect(faultReply("bad_data", "peekLockFromSubscription")?.status).toBe(201);
    expect(faultReply("bad_data", "invokeWorkflowTrigger")).toEqual({ status: 202 });
    expect(faultReply("bad_data", "sendMessage")).toBeUndefined();
    for (const mode of ["none", "slow", "duplicate"] as const) expect(faultReply(mode, "sendMessage")).toBeUndefined();
  });
});

describe("msg_09 the request log", () => {
  it("names a body's fields with their classes and keeps no value", () => {
    const fields = fieldsOfBody(Buffer.from(JSON.stringify({ recordId: "SECRET-VALUE", planted: "OTHER-VALUE" })), { recordId: "general" });
    expect(fields).toEqual([{ name: "recordId", dataClass: "general" }, { name: "planted", dataClass: "unclassed" }]);
    expect(fieldsOfBody(Buffer.from("not json"), {})).toEqual([]);
  });

  it("keeps every entry, however many, and gives out copies", () => {
    const log = new MessagingRequestLog();
    for (let index = 0; index < 500; index += 1) {
      log.add({ at: "", requestId: String(index), callerClientId: "c", audience: "a", operationId: "sendMessage", entity: "e", fields: [], outcome: "stored" });
    }
    log.read()[0].outcome = "changed";
    expect(log.read()).toHaveLength(500);
    expect(log.read()[0].outcome).toBe("stored");
  });
});

describe("test controls", () => {
  it("forces a status for one operation after the skipped calls, for as many calls as asked", () => {
    const forced = new ForcedReplies();
    forced.add({ operationId: "sendMessage", status: 503, skip: 1, times: 2 });
    expect(forced.take("peekLockFromQueue")).toBeUndefined();
    expect([1, 2, 3, 4].map(() => forced.take("sendMessage"))).toEqual([undefined, 503, 503, undefined]);
  });

  it("refuses a status it is not meant to force", () => {
    expect(() => new ForcedReplies().add({ operationId: "sendMessage", status: 200 as never })).toThrow("cannot force");
  });
});
