// T066 (TS-CONN-MAP): CON-14 maps between the hub's records and the tool's format, and keeps what the hub
// needs as evidence: the approver's group membership and the tool's own timestamp (FR-026, FR-028, SIM-CON-07).
import { describe, expect, it } from "vitest";
import {
  fromWireAttempt,
  fromWirePage,
  fromWireRequest,
  toWireCreate,
} from "../../connectors/privileged-access/mapping";
import { ConnectorFailure } from "../../connectors/privileged-access/failure";
import type { ToolRequest } from "../../packages/security-domain/src/ports";

const approvedWire = {
  id: "pam-0001",
  user: "STAFF-UST-SUPPORT-01",
  role: "placeholder-support-role-a",
  minutes: 60,
  submittedAt: "2026-12-01T09:00:00.000Z",
  state: "approved",
  approverId: "STAFF-APPROVER-01",
  approverGroups: ["placeholder-elevation-approvers"],
  decidedAt: "2026-12-01T09:10:00.000Z",
  removal: "not_due",
};

const attemptWire = {
  attemptId: "attempt-1",
  requestId: "pam-0001",
  approverId: "STAFF-UST-SUPPORT-02",
  at: "2026-12-01T09:05:00.000Z",
  accepted: false,
  refusal: "approver_in_support_group",
};

function badDataFrom(read: () => unknown): void {
  try {
    read();
  } catch (thrown) {
    expect(thrown).toBeInstanceOf(ConnectorFailure);
    expect((thrown as ConnectorFailure).category).toBe("bad_data");
    return;
  }
  throw new Error("The reader accepted data it should have refused");
}

describe("what the hub sends (only class security, only the four fields)", () => {
  it("sends user, role, reason and minutes", () => {
    const { wire, omittedFieldNames } = toWireCreate({ user: "u-1", role: "role-a", reason: "Fix a job", minutes: 60 });
    expect(wire).toEqual({ user: "u-1", role: "role-a", reason: "Fix a job", minutes: 60 });
    expect(omittedFieldNames).toEqual([]);
  });

  it("drops a field of any other class and names it, never sending it", () => {
    const withExtra = { user: "u-1", role: "role-a", reason: "Fix a job", minutes: 60, approverNote: "extra" };
    const { wire, omittedFieldNames } = toWireCreate(withExtra);
    expect(wire).not.toHaveProperty("approverNote");
    expect(omittedFieldNames).toEqual(["approverNote"]);
  });
});

describe("what the hub reads: a request keeps the approver's groups and the tool's timestamp (P-10, D-CLK)", () => {
  it("round trips an approved request exactly", () => {
    const request: ToolRequest = fromWireRequest(approvedWire);
    expect(request).toEqual(approvedWire);
    expect(request.approverGroups).toEqual(["placeholder-elevation-approvers"]);
    expect(request.decidedAt).toBe("2026-12-01T09:10:00.000Z");
  });

  it("reads a request that is still waiting, with no approver and no decision time", () => {
    const waiting = { ...approvedWire, state: "awaiting_approval" } as Record<string, unknown>;
    delete waiting.approverId;
    delete waiting.approverGroups;
    delete waiting.decidedAt;
    const request = fromWireRequest(waiting);
    expect(request.state).toBe("awaiting_approval");
    expect(request.approverId).toBeUndefined();
    expect(request.decidedAt).toBeUndefined();
  });

  it.each([
    ["an undeclared property", { ...approvedWire, reason: "leaked" }],
    ["a missing id", { ...approvedWire, id: undefined }],
    ["a state that is not one of the five", { ...approvedWire, state: "maybe" }],
    ["minutes that are not whole", { ...approvedWire, minutes: 1.5 }],
    ["a submission time that is not a date", { ...approvedWire, submittedAt: "yesterday" }],
    ["groups that are not text", { ...approvedWire, approverGroups: [7] }],
    ["a removal outcome that is not one of the three", { ...approvedWire, removal: "gone" }],
    ["something that is not an object", "approved"],
  ])("refuses %s as bad data", (_name, wire) => {
    badDataFrom(() => fromWireRequest(wire));
  });
});

describe("a refused approval attempt keeps the tool's code (FR-003)", () => {
  it("round trips an attempt", () => {
    expect(fromWireAttempt(attemptWire)).toEqual(attemptWire);
  });

  it.each([
    ["a refusal code the hub does not know", { ...attemptWire, refusal: "because" }],
    ["an undeclared property", { ...attemptWire, note: "x" }],
    ["a missing attempt id", { ...attemptWire, attemptId: undefined }],
    ["accepted that is not true or false", { ...attemptWire, accepted: "no" }],
  ])("refuses %s as bad data", (_name, wire) => {
    badDataFrom(() => fromWireAttempt(wire));
  });
});

describe("a page of a list", () => {
  const requestPage = { requests: [approvedWire], cursor: "c0.1" };

  it("reads the items, the cursor and the next page token", () => {
    const page = fromWirePage({ ...requestPage, "nextPageToken": "test-only-c0.2" }, "requests", fromWireRequest, (item) => item.id);
    expect(page.items).toEqual([approvedWire]);
    expect(page.cursor).toBe("c0.1");
    expect(page.nextPageToken).toBe("test-only-c0.2");
  });

  it("takes an item that came twice once", () => {
    const page = fromWirePage({ requests: [approvedWire, approvedWire], cursor: "c0.1" }, "requests", fromWireRequest, (item) => item.id);
    expect(page.items).toHaveLength(1);
  });

  it.each([
    ["no cursor", { requests: [] }],
    ["a cursor outside the allowed characters", { requests: [], cursor: "has space" }],
    ["items under another name", { attempts: [], cursor: "c0.1" }],
    ["an undeclared property", { requests: [], cursor: "c0.1", total: 3 }],
    ["one bad item", { requests: [{ ...approvedWire, state: "maybe" }], cursor: "c0.1" }],
  ])("refuses a page with %s as bad data", (_name, wire) => {
    badDataFrom(() => fromWirePage(wire, "requests", fromWireRequest, (item) => item.id));
  });
});
