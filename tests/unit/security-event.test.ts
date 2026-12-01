// The security event builder and detail grammar (data-model.md section 3).
// TS-EVT-01, TS-EVT-02, TS-EVT-03, TS-EVT-03b, TS-EVT-07: exactly nine fields, a directory identifier for the user,
// a detail made only of listed keys and plain values, and no reason text, ever.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildSecurityEvent,
  SecurityEventRefused,
} from "../../packages/security-domain/src/events/security-event";

const NINE_FIELDS = ["time", "source", "type", "user", "scope", "sensitivity", "record", "result", "detail"];

/** A valid event. A test changes the one field it is about. */
function validInput(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    time: "2026-12-01T09:00:00+11:00",
    source: "srih-hub",
    type: "privilege.elevated",
    user: "synthetic-requester-1",
    scope: "hub",
    sensitivity: "general",
    record: { table: "srih_elevationrequest", id: "11111111-1111-4111-8111-111111111111" },
    result: "allowed",
    detail: "step=requested",
    ...changes,
  };
}

function refusedField(input: unknown): string | undefined {
  try {
    buildSecurityEvent(input);
  } catch (thrown) {
    expect(thrown).toBeInstanceOf(SecurityEventRefused);
    return (thrown as SecurityEventRefused).field;
  }
  return undefined;
}

/** A detail of `pairCount` pairs. Each is `step=` and 64 characters (69), except the last, which has `lastValueLength`. */
function longDetail(pairCount: number, lastValueLength = 64): string {
  const pairs = Array.from({ length: pairCount }, (_, index) => `step=${"a".repeat(index === pairCount - 1 ? lastValueLength : 64)}`);
  return pairs.join(";");
}

describe("FR-009 FR-010: the nine fields", () => {
  it("TS-EVT-01 emits exactly the nine fields, with the record as table and id", () => {
    const event = buildSecurityEvent(validInput());
    expect(Object.keys(event).sort()).toEqual([...NINE_FIELDS].sort());
    expect(Object.keys(event.record).sort()).toEqual(["id", "table"]);
  });

  it("TS-EVT-01 does not hand back the caller's own object", () => {
    const input = validInput();
    const event = buildSecurityEvent(input);
    expect(event).not.toBe(input);
    expect(event.record).not.toBe(input.record);
  });

  it("TS-EVT-02 US2-2: an extra field is refused, and so is a missing one", () => {
    expect(refusedField(validInput({ reason: "access to fix a fault" }))).toBe("reason");
    expect(refusedField(validInput({ workEmail: "x" }))).toBe("workEmail");
    const { detail, ...withoutDetail } = validInput();
    void detail;
    expect(refusedField(withoutDetail)).toBe("detail");
  });

  it("TS-EVT-02: an extra field inside the record is refused", () => {
    const record = { table: "srih_elevationrequest", id: "abc-1", title: "free text" };
    expect(refusedField(validInput({ record }))).toBe("record");
  });

  it("FR-010: the user is a directory identifier, never an email address", () => {
    expect(refusedField(validInput({ user: "synthetic.person@example.invalid" }))).toBe("user");
    expect(refusedField(validInput({ user: "" }))).toBe("user");
    expect(refusedField(validInput({ user: "a".repeat(65) }))).toBe("user");
    expect(refusedField(validInput({ user: "a".repeat(64) }))).toBeUndefined();
  });

  it("FR-010: a time with no offset, an unknown type, sensitivity or result, and another source are refused", () => {
    expect(refusedField(validInput({ time: "2026-12-01T09:00:00" }))).toBe("time");
    expect(refusedField(validInput({ type: "record.delete" }))).toBe("type");
    expect(refusedField(validInput({ sensitivity: "secret" }))).toBe("sensitivity");
    expect(refusedField(validInput({ result: "maybe" }))).toBe("result");
    expect(refusedField(validInput({ source: "other-system" }))).toBe("source");
  });

  it("FR-010: all ten event types are accepted", () => {
    const types = [
      "signin", "record.read", "record.change", "record.export", "access.denied",
      "permission.change", "admin.action", "privilege.elevated", "ai.query", "flow.failed",
    ];
    for (const type of types) expect(refusedField(validInput({ type }))).toBeUndefined();
  });
});

describe("FR-011 TS-EVT-03: the detail grammar", () => {
  it("accepts listed keys with plain values, joined by semicolons", () => {
    const detail = "origin=m365_audit;auditId=audit-0001";
    expect(buildSecurityEvent(validInput({ type: "record.read", detail })).detail).toBe(detail);
    expect(refusedField(validInput({ type: "record.export", detail: "rows=501" }))).toBeUndefined();
    expect(refusedField(validInput({ type: "record.read", detail: "adminRole=ust_support_admin" }))).toBeUndefined();
    expect(refusedField(validInput({ type: "ai.query", detail: "permissionTest=failed" }))).toBeUndefined();
    expect(refusedField(validInput({ type: "flow.failed", detail: "flowId=flow-1" }))).toBeUndefined();
  });

  it("refuses a key outside the list", () => {
    expect(refusedField(validInput({ detail: "colour=red" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=requested;colour=red" }))).toBe("detail");
  });

  it("refuses free text, a missing value and an empty detail", () => {
    expect(refusedField(validInput({ detail: "the user asked for access" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=requested;" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "" }))).toBe("detail");
  });

  it("refuses a value outside [A-Za-z0-9_.:-]", () => {
    expect(refusedField(validInput({ detail: "step=two words" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "rows=1,000" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=a/b" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=a=b" }))).toBe("detail");
  });

  it("refuses a value over 64 characters and accepts 64", () => {
    expect(refusedField(validInput({ detail: `step=${"a".repeat(65)}` }))).toBe("detail");
    expect(refusedField(validInput({ detail: `step=${"a".repeat(64)}` }))).toBeUndefined();
  });

  it("refuses a detail over 512 characters and accepts exactly 512", () => {
    const atTheLimit = longDetail(8, 17); // seven pairs of 69, one of 22, and seven separators
    expect(atTheLimit.length).toBe(512);
    expect(refusedField(validInput({ detail: atTheLimit }))).toBeUndefined();
    const overTheLimit = longDetail(8, 18);
    expect(overTheLimit.length).toBe(513);
    expect(refusedField(validInput({ detail: overTheLimit }))).toBe("detail");
  });

  it("TS-EVT-03b FR-011: a detail carrying reason= is refused, wherever it sits", () => {
    expect(refusedField(validInput({ detail: "reason=fix_a_fault" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=requested;reason=fix_a_fault" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "reason=fix_a_fault;step=requested" }))).toBe("detail");
    expect(refusedField(validInput({ detail: "step=requested reason=anything" }))).toBe("detail");
  });
});

describe("FR-034: the pack's security event inputs", () => {
  it("every event in the pack passes the builder unchanged", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/inputs/sys-011-events.json", "utf8")) as {
      securityEventInputs: { inputId: string; events: unknown[] }[];
    };
    const events = pack.securityEventInputs.flatMap((input) => input.events);

    expect(events.length).toBeGreaterThan(0);
    for (const event of events) expect(buildSecurityEvent(event)).toEqual(event);
  });
});

describe("US2-13 FR-010 TS-EVT-07: refusal events", () => {
  const denied = { type: "access.denied", result: "denied" };

  it("accepts door and requestId together", () => {
    expect(refusedField(validInput({ ...denied, detail: "door=bff;requestId=req-123" }))).toBeUndefined();
  });

  it("refuses door with no requestId, and requestId with no door", () => {
    expect(refusedField(validInput({ ...denied, detail: "door=bff" }))).toBe("detail");
    expect(refusedField(validInput({ ...denied, detail: "requestId=req-123" }))).toBe("detail");
    expect(refusedField(validInput({ ...denied, detail: "action=modify_elevation_record;door=bff" }))).toBe("detail");
  });

  it("US1-20: a refused approval attempt carries action=approve_elevation;refusal=<code> for the approver", () => {
    const detail = "action=approve_elevation;refusal=approver_in_support_group";
    const event = buildSecurityEvent(validInput({ ...denied, user: "synthetic-approver-1", detail }));
    expect(event.detail).toBe(detail);
    expect(event.user).toBe("synthetic-approver-1");
  });
});
