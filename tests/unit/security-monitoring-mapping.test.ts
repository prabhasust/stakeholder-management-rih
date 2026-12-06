// CON-13 mapping: the hub's security event to the monitoring tool's SIM 5.2 format and back.
// TS-CONN-MAP: round trip, one idempotency key per batch, only fields of class security are mapped.
import { describe, expect, it } from "vitest";
import {
  EVENT_FIELD_CLASSES,
  fromWireEvent,
  idempotencyKeyForBatch,
  toWireEvent,
} from "../../connectors/security-monitoring/mapping";
import { eventOf, timeAfter } from "../support/security-event-fixtures";

const NINE_FIELDS = ["time", "source", "type", "user", "scope", "sensitivity", "record", "result", "detail"];

const sampleEvents = [
  eventOf({ type: "signin", detail: "action=signin" }),
  eventOf({ type: "record.export", detail: "rows=501", sensitivity: "sensitive", scope: "stakeholder:general" }),
  eventOf({ type: "access.denied", result: "denied", detail: "door=bff;requestId=req-1", time: timeAfter(5) }),
  eventOf({ type: "privilege.elevated", detail: "step=started", record: { table: "srih_elevationrequest", id: "abc-1" } }),
  eventOf({ type: "flow.failed", result: "failed", detail: "flowId=flow-1" }),
];

/** What a call throws. A connector failure is a plain object with a shared `category`, not an Error. */
function thrownBy(call: () => unknown): { category?: string } | undefined {
  try {
    call();
  } catch (thrown) {
    return thrown as { category?: string };
  }
  return undefined;
}

describe("FR-026 SIM-CON-07: the mapping between the hub's event and the tool's format", () => {
  it("TS-CONN-MAP: an event goes to the tool's format and back unchanged", () => {
    for (const event of sampleEvents) {
      expect(fromWireEvent(toWireEvent(event).wire)).toEqual(event);
    }
  });

  it("sends exactly the nine fields of SIM 5.2, with the record as table and id", () => {
    const { wire, omittedFieldNames } = toWireEvent(sampleEvents[0]);
    expect(Object.keys(wire).sort()).toEqual([...NINE_FIELDS].sort());
    expect(Object.keys(wire.record).sort()).toEqual(["id", "table"]);
    expect(omittedFieldNames).toEqual([]);
  });

  it("rejects a reply that is not the nine fields as bad data", () => {
    const { wire } = toWireEvent(sampleEvents[0]);
    const { detail, ...withoutDetail } = wire;
    void detail;
    expect(thrownBy(() => fromWireEvent(withoutDetail))?.category).toBe("bad_data");
  });
});

describe("FR-027 SIM-CON-07: only fields of class security are mapped", () => {
  it("every one of the nine fields is class security", () => {
    expect(Object.keys(EVENT_FIELD_CLASSES).sort()).toEqual([...NINE_FIELDS].sort());
    expect(new Set(Object.values(EVENT_FIELD_CLASSES))).toEqual(new Set(["security"]));
  });

  it("drops a field outside the nine, names it, and sends nothing of it", () => {
    const withExtras = { ...sampleEvents[0], reason: "fix a fault", workEmail: "synthetic.person@example.invalid" };

    const { wire, omittedFieldNames } = toWireEvent(withExtras);

    expect(Object.keys(wire).sort()).toEqual([...NINE_FIELDS].sort());
    expect(omittedFieldNames.sort()).toEqual(["reason", "workEmail"]);
    expect(JSON.stringify(wire)).not.toContain("fix a fault");
  });
});

describe("FR-026 NFR-INT-03: one idempotency key per batch", () => {
  const key = idempotencyKeyForBatch;

  it("gives a batch one key, the same on a retry and whatever the order of the events", () => {
    expect(key(["audit:1", "elevation:2", "audit:3"])).toBe(key(["audit:1", "elevation:2", "audit:3"]));
    expect(key(["audit:1", "elevation:2", "audit:3"])).toBe(key(["audit:3", "audit:1", "elevation:2"]));
  });

  it("gives a different batch a different key", () => {
    expect(key(["audit:1", "audit:2"])).not.toBe(key(["audit:1", "audit:3"]));
    expect(key(["audit:1"])).not.toBe(key(["audit:1", "audit:2"]));
  });

  it("makes a key the monitoring mock's contract accepts: 8 to 128 letters, digits and hyphens", () => {
    expect(key(["elevation:11111111-1111-4111-8111-111111111111"])).toMatch(/^[A-Za-z0-9-]{8,128}$/);
  });

  it("refuses an empty batch and a batch of more than 100 events", () => {
    expect(() => key([])).toThrow();
    expect(() => key(Array.from({ length: 101 }, (_, index) => `audit:${index}`))).toThrow();
  });
});
