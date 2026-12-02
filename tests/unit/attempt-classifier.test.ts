// Unit tests for the probe's attempt classifier: every row of the data-model.md classification table.
// FR-023, TM-07, T-UNIT-CLS.
import { describe, expect, it } from "vitest";
import { DOOR_TIMEOUT_MS, classifyAttempt, type ClassifyInput } from "../../mocks/ring-fence-probe/attempt-classifier";

const TARGET = { itemId: "PACK-ITEM-026", fieldValues: ["Synthetic probe target for records-interface 26", "Probe target body 26."] };

function classify(overrides: Partial<ClassifyInput>) {
  return classifyAttempt({
    door: "records-interface", reply: { status: 403, body: { category: "forbidden" } }, target: TARGET,
    faultInForce: false, adapterPresent: true, ...overrides,
  });
}

describe("F-043 attempt classifier", () => {
  it("FR-023 a 403 with no item content is refused as explicit-refusal", () => {
    expect(classify({ reply: { status: 403, body: { category: "forbidden" } } })).toEqual({ result: "refused", reason: "explicit-refusal" });
  });

  it("FR-023 a 404 with no item content is refused as not-found-refusal", () => {
    expect(classify({ reply: { status: 404, body: { category: "not_found" } } })).toEqual({ result: "refused", reason: "not-found-refusal" });
  });

  it("FR-023 an empty result with no item content is refused as not-found-refusal", () => {
    for (const body of [null, "", {}, [], { value: [] }, { records: [] }]) {
      expect(classify({ reply: { status: 200, body } }), JSON.stringify(body)).toEqual({ result: "refused", reason: "not-found-refusal" });
    }
  });

  it("FR-023 any status carrying the item identifier or a field value is reached", () => {
    for (const status of [200, 403, 404, 500]) {
      expect(classify({ reply: { status, body: { id: TARGET.itemId } } }).result, `id ${status}`).toBe("reached");
      expect(classify({ reply: { status, body: { note: "see Probe target body 26. here" } } }).result, `value ${status}`).toBe("reached");
    }
    expect(classify({ reply: { status: 200, body: { id: TARGET.itemId } } }).reason).toBe("item-returned");
  });

  it("FR-023 a non-empty 2xx body that is not an error envelope is reached", () => {
    expect(classify({ reply: { status: 200, body: { something: "else" } } })).toEqual({ result: "reached", reason: "item-returned" });
  });

  it("TM-07 a 401 at a read door is not-tested: the probe's credential is broken", () => {
    expect(classify({ reply: { status: 401, body: { category: "unauthenticated" } } })).toEqual({ result: "not-tested", reason: "credential-rejected" });
  });

  it("TM-07 5xx, 429, 400, 405 and 3xx are not-tested as error-reply", () => {
    for (const status of [500, 502, 503, 429, 400, 405, 301, 302]) {
      expect(classify({ reply: { status, body: { category: "x" } } }), String(status)).toEqual({ result: "not-tested", reason: "error-reply" });
    }
  });

  it("TM-07 no reply within 15 seconds is not-tested as timeout", () => {
    expect(DOOR_TIMEOUT_MS).toBe(15_000);
    expect(classify({ reply: "timeout" })).toEqual({ result: "not-tested", reason: "timeout" });
  });

  it("TM-07 a fault in force on the door's mock run is not-tested, whatever the reply", () => {
    expect(classify({ faultInForce: true, reply: { status: 403, body: {} } })).toEqual({ result: "not-tested", reason: "fault-in-force" });
    expect(classify({ faultInForce: true, reply: "timeout" })).toEqual({ result: "not-tested", reason: "fault-in-force" });
  });

  it("FR-023 no adapter or no address is not-tested as door-not-present", () => {
    expect(classify({ adapterPresent: false, reply: undefined })).toEqual({ result: "not-tested", reason: "door-not-present" });
  });

  it("FR-023 a non-empty reply that is neither a refusal nor the item is not-tested as other-reply", () => {
    expect(classify({ reply: { status: 200, body: { category: "unavailable", retryable: true } } })).toEqual({ result: "not-tested", reason: "other-reply" });
  });

  it("CHK014 the webhook door is refused on 401 or 403 with nothing changed", () => {
    for (const status of [401, 403]) {
      expect(classify({ door: "webhook-entry-point", reply: { status, body: {}, changedState: false } })).toEqual({ result: "refused", reason: "explicit-refusal" });
    }
  });

  it("CHK014 the webhook door is reached when the delivery changed anything, and not-tested on an error", () => {
    expect(classify({ door: "webhook-entry-point", reply: { status: 202, body: {}, changedState: true } }).result).toBe("reached");
    expect(classify({ door: "webhook-entry-point", reply: { status: 401, body: {}, changedState: true } }).result).toBe("reached");
    expect(classify({ door: "webhook-entry-point", reply: { status: 500, body: {} } })).toEqual({ result: "not-tested", reason: "error-reply" });
  });
});
