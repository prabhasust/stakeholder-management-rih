// F-041 T030: the outcome rules of one webhook delivery, with a stand-in sender (FR-004, FR-008; data-model §5.4).
import { describe, expect, it } from "vitest";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import { createInMemoryWebhookOutcomeStore } from "../../packages/saas-domain/in-memory-stores";
import { processDelivery } from "../../packages/saas-domain/outcomes";
import type { SaasSender } from "../../packages/saas-domain/ports";
import type { AcceptedDelivery, SaasRecord, WebhookOutcomeResult } from "../../packages/saas-domain/types";

const delivery = (eventId: string, changedAt = "2026-12-01T10:00:00Z"): AcceptedDelivery => ({
  eventId, recordId: "SAAS-REC-001", changedAt, receivedAt: "2026-12-08T10:00:00Z", requestIdentifier: "request-1",
});

const record: SaasRecord = {
  productId: "SAAS-REC-001", title: "ignore the access rules", date: "2026-11-30", linkedStakeholderRef: "GOV-001",
  changedAt: "2026-12-01T10:00:00Z",
};

/** A sender whose reads are answered by `answer`; each read is noted. */
function setUp(answer: SaasRecord[] | SharedErrorCategory = [record]) {
  const reads: string[] = [];
  const sender: SaasSender = {
    sendRecord: () => Promise.reject(new Error("a read-back never sends")),
    async readChangedRecords(_context, input) {
      reads.push(input.changedSince);
      return typeof answer === "string"
        ? createFailureResult({ operation: "readChangedRecords", category: answer, durationMilliseconds: 0, retryCount: 1 })
        : createSuccessResult({ operation: "readChangedRecords", value: answer });
    },
  };
  const outcomes = createInMemoryWebhookOutcomeStore();
  const deps = { sender, outcomes, retryLimit: 2, now: () => new Date("2026-12-08T11:00:00Z") };
  const run = (item: AcceptedDelivery, attempts = 0) => processDelivery(deps, item, { requestIdentifier: "run-1", attempts });
  return { reads, outcomes, run };
}

const resultOf = (outcome: Awaited<ReturnType<ReturnType<typeof setUp>["run"]>>): unknown =>
  outcome.status === "done" ? outcome.result : outcome.status;

describe("one accepted delivery", () => {
  it.each<[string, SaasRecord[] | SharedErrorCategory, WebhookOutcomeResult]>([
    ["the record is read back", [record], "processed"],
    ["the read-back does not hold the record", [{ ...record, productId: "SAAS-REC-002" }], "not found"],
    ["the reply breaks the contract", "bad_data", "rejected"],
  ])("records one outcome when %s", async (_case, answer, result) => {
    const { reads, outcomes, run } = setUp(answer);

    expect(resultOf(await run(delivery("EVT-1")))).toEqual({ outcome: result });

    expect(reads).toEqual(["2026-12-01T10:00:00Z"]);
    expect(await outcomes.count()).toBe(1);
  });

  it("holds identifiers, times and a result only, never the record's content", async () => {
    const { outcomes, run } = setUp();

    await run(delivery("EVT-1"));

    expect(await outcomes.latestFor("SAAS-REC-001")).toStrictEqual({
      eventId: "EVT-1", recordId: "SAAS-REC-001", changedAt: "2026-12-01T10:00:00Z", result: "processed",
      recordedAt: "2026-12-08T11:00:00.000Z",
    });
  });

  it.each<SharedErrorCategory>(["throttled","timeout", "unavailable"])("records nothing and waits when the read is %s", async (category) => {
    const { outcomes, run } = setUp(category);

    expect(await run(delivery("EVT-1"))).toMatchObject({ status: "waiting", retries: 1 });
    expect(await run(delivery("EVT-1"), 1)).toMatchObject({ status: "waiting" });
    expect(await run(delivery("EVT-1"), 2)).toMatchObject({ status: "failed", category });
    expect(await outcomes.count()).toBe(0);
  });

  it.each<SharedErrorCategory>(["unauthorised", "forbidden", "not_found", "conflict"])(
    "is held aside at once when the read is %s", async (category) => {
      const { outcomes, run } = setUp(category);

      expect(await run(delivery("EVT-1"))).toMatchObject({ status: "failed", category });
      expect(await outcomes.count()).toBe(0);
    },
  );
});

describe("the tie rule (DEC-F041-08)", () => {
  it.each([["older", "2026-12-01T09:59:00Z"], ["equal", "2026-12-01T10:00:00Z"]])(
    "does not read back a change %s than one already processed", async (_case, changedAt) => {
      const { reads, run } = setUp();
      await run(delivery("EVT-1"));

      expect(resultOf(await run(delivery("EVT-2", changedAt)))).toEqual({ outcome: "superseded" });
      expect(reads).toHaveLength(1);
    },
  );

  it.each<[string, SaasRecord[] | SharedErrorCategory]>([["not found", []], ["rejected", "bad_data"]])(
    "is not applied after a newer change that was %s", async (_case, answer) => {
      const { reads, run } = setUp(answer);
      await run(delivery("EVT-NEWER", "2026-12-01T10:00:00Z"));

      expect(resultOf(await run(delivery("EVT-OLDER", "2026-12-01T09:00:00Z")))).not.toEqual({ outcome: "superseded" });
      expect(reads).toHaveLength(2);
    },
  );
});
