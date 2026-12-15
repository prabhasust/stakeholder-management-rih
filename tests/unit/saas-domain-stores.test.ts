// F-041 T004 (FR-007, FR-008, FR-012): the in-memory stores and the product source reader, through their ports.
import { describe, expect, it } from "vitest";
import {
  createInMemorySendRequestStore, createInMemoryWebhookInbox, createInMemoryWebhookOutcomeStore,
} from "../../packages/saas-domain/in-memory-stores";
import { createRefusingSourceReader } from "../../packages/saas-domain/refusing-source-reader";
import type { AcceptedDelivery, SendRequest, WebhookOutcome, WebhookOutcomeResult } from "../../packages/saas-domain/types";

const delivery = (eventId: string, receivedAt = "2026-12-01T00:00:00Z"): AcceptedDelivery => ({
  eventId, recordId: "SAAS-REC-001", changedAt: "2026-11-30T00:00:00Z", receivedAt, requestIdentifier: "request-1",
});

const outcome = (eventId: string, changedAt: string, result: WebhookOutcomeResult): WebhookOutcome => ({
  eventId, recordId: "SAAS-REC-001", changedAt, result, recordedAt: "2026-12-01T00:00:00Z",
});

const sendRequest = (sendRequestId: string, state: SendRequest["state"]): SendRequest => ({
  sendRequestId, state, requestedBy: { userId: "user-1" }, requestIdentifier: "request-1",
  requestedAt: "2026-12-01T00:00:00Z", filteredFields: {}, source: { itemRef: "ITEM-1" },
});

describe("webhook inbox (FR-007)", () => {
  it("stores an event id once", async () => {
    const inbox = createInMemoryWebhookInbox(createInMemoryWebhookOutcomeStore());

    expect(await inbox.putOnce(delivery("SAAS-EVT-001"))).toBe("stored");
    expect(await inbox.putOnce(delivery("SAAS-EVT-001"))).toBe("already_stored");
    expect(await inbox.count()).toBe(1);
  });

  it("lists the deliveries with no outcome, oldest received first", async () => {
    const outcomes = createInMemoryWebhookOutcomeStore();
    const inbox = createInMemoryWebhookInbox(outcomes);
    await inbox.putOnce(delivery("SAAS-EVT-002", "2026-12-01T00:00:02Z"));
    await inbox.putOnce(delivery("SAAS-EVT-001", "2026-12-01T00:00:01Z"));
    await inbox.putOnce(delivery("SAAS-EVT-003", "2026-12-01T00:00:03Z"));
    await outcomes.record(outcome("SAAS-EVT-003", "2026-11-30T00:00:00Z", "processed"));

    expect((await inbox.listUnprocessed()).map((item) => item.eventId)).toEqual(["SAAS-EVT-001", "SAAS-EVT-002"]);
    expect(await inbox.count()).toBe(3);
  });
});

describe("webhook outcomes (FR-008)", () => {
  it("records one outcome for an event id", async () => {
    const outcomes = createInMemoryWebhookOutcomeStore();

    expect(await outcomes.record(outcome("SAAS-EVT-001", "2026-11-30T00:00:00Z", "processed"))).toBe("recorded");
    expect(await outcomes.record(outcome("SAAS-EVT-001", "2026-11-30T00:00:00Z", "rejected"))).toBe("already_recorded");
    expect(await outcomes.count()).toBe(1);
  });

  it("gives the processed outcome with the latest change time, and no other result", async () => {
    const outcomes = createInMemoryWebhookOutcomeStore();
    await outcomes.record(outcome("a", "2026-11-02T00:00:00Z", "processed"));
    await outcomes.record(outcome("b", "2026-11-01T00:00:00Z", "processed"));
    await outcomes.record(outcome("c", "2026-11-05T00:00:00Z", "not found"));
    await outcomes.record(outcome("d", "2026-11-06T00:00:00Z", "rejected"));
    await outcomes.record(outcome("e", "2026-11-07T00:00:00Z", "superseded"));

    expect((await outcomes.latestFor("SAAS-REC-001"))?.eventId).toBe("a");
    expect(await outcomes.latestFor("SAAS-REC-002")).toBeUndefined();
  });
});

describe("send requests (FR-012)", () => {
  it("lists pending requests only", async () => {
    const store = createInMemorySendRequestStore();
    await store.put(sendRequest("one", "pending"));
    await store.put(sendRequest("two", "refused"));
    await store.put(sendRequest("three", "delivered"));

    expect((await store.listPending()).map((item) => item.sendRequestId)).toEqual(["one"]);
    expect((await store.get("two"))?.state).toBe("refused");
    expect(await store.get("missing")).toBeUndefined();
  });

  it("keeps its own copy, so a caller cannot change a stored request without putting it", async () => {
    const store = createInMemorySendRequestStore();
    const request = sendRequest("one", "pending");
    await store.put(request);
    request.state = "delivered";

    expect((await store.get("one"))?.state).toBe("pending");
  });
});

describe("the product source reader (DEC-F041-05)", () => {
  it("finds no record for any item or user", async () => {
    const reader = createRefusingSourceReader();

    expect(await reader.read({ userId: "user-1" }, "COM-001")).toBe("not_found");
    expect(await reader.read({ userId: "user-2" }, "anything")).toBe("not_found");
  });
});
