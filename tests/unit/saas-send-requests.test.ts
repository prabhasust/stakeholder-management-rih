// F-041 T020: asking for a send and delivering it, with fake ports (FR-010, FR-012, FR-013; data-model §4).
import { describe, expect, it } from "vitest";
import { createSaasProductConnector } from "../../connectors/saas-product";
import { simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createInMemorySendRequestStore } from "../../packages/saas-domain/in-memory-stores";
import type { SaasSender, SendableRecord } from "../../packages/saas-domain/ports";
import { deliverPendingSend, requestSend } from "../../packages/saas-domain/send-requests";
import type { OutboundRecord, SendRequest } from "../../packages/saas-domain/types";

const ASK = { requestedBy: { userId: "user-1" }, requestIdentifier: "request-1", sourceItemRef: "COM-001" };

function fixture() {
  const state = {
    approved: ["general"],
    location: "Australia",
    reads: [] as Array<{ userId: string; itemRef: string }>,
    sent: [] as Array<{ requestIdentifier: string; sendRequestId: string; record: SendableRecord }>,
    record: {
      title: "Invented title",
      date: "2026-12-01",
      linkedStakeholderRef: "GOV-001",
      customFields: [{ name: "colour", value: "green" }, { name: "view", value: "hidden" }],
      fieldClasses: { colour: "general", view: "opinion" },
      source: { itemRef: "COM-001", scope: "network", sensitivity: "general", dataClass: "general" },
    } as OutboundRecord | "not_found",
  };
  const gate = createSaasProductConnector(simulatedSaasSettings(), new LocalVaultStandIn({}), {
    testOnlyApprovedDataClasses: () => state.approved,
    testOnlyProcessingLocation: () => state.location,
    ringFencedScopes: async () => ["retail-facing"],
  }).gate;
  const sender: SaasSender = {
    async sendRecord(context, input) {
      state.sent.push({ requestIdentifier: context.requestContext.requestIdentifier, ...input });
      return createSuccessResult({ operation: "sendRecord", value: { productId: "SAAS-NEW-001", repeated: false } });
    },
    async readChangedRecords() {
      return createFailureResult({ operation: "readChangedRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
    },
  };
  const requests = createInMemorySendRequestStore();
  const sources = {
    async read(caller: { userId: string }, itemRef: string) {
      state.reads.push({ userId: caller.userId, itemRef });
      return structuredClone(state.record);
    },
  };
  return { state, deps: { gate, sources, requests, sender, retryLimit: 2 }, requests };
}

async function pendingRequest(test: ReturnType<typeof fixture>): Promise<SendRequest> {
  const answer = await requestSend(test.deps, ASK);
  if (answer === "not_found" || answer.state !== "pending") throw new Error("expected a pending request");
  return (await test.requests.get(answer.sendRequestId)) as SendRequest;
}

describe("requestSend", () => {
  it("refuses while no class is approved, recording who asked and reading no source", async () => {
    const test = fixture();
    test.state.approved = [];

    const answer = await requestSend(test.deps, ASK);

    expect(answer).toMatchObject({ state: "refused", refusalDetail: "no_class_approved" });
    expect(test.state.reads).toEqual([]);
    const stored = await test.requests.get((answer as { sendRequestId: string }).sendRequestId);
    expect(stored).toMatchObject({
      requestedBy: { userId: "user-1" }, requestIdentifier: "request-1", state: "refused",
      source: { itemRef: "COM-001" }, filteredFields: {},
    });
  });

  it("makes no request when the user cannot see the source", async () => {
    const test = fixture();
    test.state.record = "not_found";

    expect(await requestSend(test.deps, ASK)).toBe("not_found");
    expect(test.state.reads).toEqual([{ userId: "user-1", itemRef: "COM-001" }]);
    expect(await test.requests.listPending()).toEqual([]);
  });

  it("holds only the fields that passed the filter", async () => {
    const test = fixture();

    const stored = await pendingRequest(test);

    expect(stored.filteredFields).toStrictEqual({ title: "Invented title", date: "2026-12-01", customFields: [{ name: "colour", value: "green" }] });
    expect(JSON.stringify(stored.filteredFields)).not.toContain("hidden");
    expect(stored).toMatchObject({ state: "pending", heldDataClass: "general" });
  });

  it("refuses when no field passes", async () => {
    const test = fixture();
    test.state.approved = ["sensitive"];

    expect(await requestSend(test.deps, ASK)).toMatchObject({ state: "refused", refusalDetail: "no_field_passes" });
  });
});

describe("deliverPendingSend", () => {
  it("sends the held fields with the request's own identifiers and records the product id", async () => {
    const test = fixture();
    const request = await pendingRequest(test);

    const outcome = await deliverPendingSend(test.deps, request, 0);

    expect(outcome.status).toBe("done");
    expect(test.state.sent).toHaveLength(1);
    expect(test.state.sent[0]).toMatchObject({ requestIdentifier: "request-1", sendRequestId: request.sendRequestId });
    expect(test.state.sent[0]?.record).toMatchObject({ title: "Invented title", customFields: [{ name: "colour", value: "green" }] });
    expect(JSON.stringify(test.state.sent[0]?.record)).not.toContain("hidden");
    expect(JSON.stringify(test.state.sent[0]?.record)).not.toContain("GOV-001");
    expect(await test.requests.get(request.sendRequestId)).toMatchObject({ state: "delivered", productId: "SAAS-NEW-001" });
  });

  type State = ReturnType<typeof fixture>["state"];
  const current = (state: State) => state.record as OutboundRecord;
  it.each<[string, (state: State) => void, string]>([
    ["the approved list is now empty", (state) => { state.approved = []; }, "no_class_approved"],
    ["the location has changed", (state) => { state.location = "elsewhere"; }, "location_not_approved"],
    ["the source is gone or hidden", (state) => { state.record = "not_found"; }, "source_missing"],
    ["the scope has changed", (state) => { current(state).source.scope = "retail-facing"; }, "source_changed"],
    ["the sensitivity has changed", (state) => { current(state).source.sensitivity = "sensitive"; }, "source_changed"],
    ["the data class has changed", (state) => { current(state).source.dataClass = "public"; }, "source_changed"],
    ["a field class has changed", (state) => { current(state).fieldClasses!.colour = "public"; }, "source_changed"],
    ["a held value has changed", (state) => { current(state).title = "Corrected title"; }, "source_changed"],
    ["a held custom field is gone", (state) => { current(state).customFields = []; }, "source_changed"],
    ["a held field no longer passes", (state) => { state.approved = ["public"]; }, "no_field_passes"],
  ])("sends nothing when %s", async (_case, change, detail) => {
    const test = fixture();
    const request = await pendingRequest(test);
    change(test.state);

    const outcome = await deliverPendingSend(test.deps, request, 0);

    expect(outcome).toMatchObject({ status: "done", result: { state: "not_sent", refusalDetail: detail } });
    expect(test.state.sent).toEqual([]);
    expect(await test.requests.get(request.sendRequestId)).toMatchObject({ state: "not_sent", refusalDetail: detail });
  });
});
