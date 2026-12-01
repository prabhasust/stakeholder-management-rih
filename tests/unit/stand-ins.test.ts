// T007: the test stand-ins for F-004, F-006 and F-008 (FR-002, FR-005, FR-007, D-Q7, T-02, T-13).
import { describe, expect, it } from "vitest";
import { createMockTokenCallerVerifier } from "../stand-ins/mock-token-caller-verifier";
import { createTestRoleCheck } from "../stand-ins/test-role-check";
import { createTestElevation } from "../stand-ins/test-elevation";
import { createTestHubUserList } from "../stand-ins/test-hub-user-list";
import { createAuditLogDouble, createCon13Double } from "../stand-ins/con-13-and-audit-log-double";

describe("mock-token caller verifier", () => {
  it("reports that it is a mock-token verifier", () => {
    expect(createMockTokenCallerVerifier().kind).toBe("mock-token");
  });

  it("returns a caller kind only for a MOCK-TOKEN- token bound to a persona", async () => {
    const verifier = createMockTokenCallerVerifier();
    const bearer = verifier.issueToken("scenario-engine");
    expect(bearer.startsWith("MOCK-TOKEN-")).toBe(true);
    expect(await verifier.verify(bearer)).toEqual({ callerKind: "scenario-engine" });
  });

  it("refuses any other bearer as unauthenticated", async () => {
    const verifier = createMockTokenCallerVerifier();
    for (const bearer of [undefined, "", "real-looking-token", "MOCK-TOKEN-never-issued"]) {
      expect(await verifier.verify(bearer)).toEqual({ callerKind: "unauthenticated" });
    }
  });

  it("carries the user id of a signed-in persona", async () => {
    const verifier = createMockTokenCallerVerifier();
    const bearer = verifier.issueToken("hub-administrator", "user-admin-1");
    expect(await verifier.verify(bearer)).toEqual({ callerKind: "hub-administrator", userId: "user-admin-1" });
  });
});

describe("test role check, elevation and hub-user list", () => {
  it("returns the values the test set and records every call", async () => {
    const roles = createTestRoleCheck(["user-admin-1"]);
    expect(await roles.isHubAdministrator("user-admin-1")).toBe(true);
    expect(await roles.isHubAdministrator("user-other")).toBe(false);
    expect(roles.calls).toHaveLength(2);

    const elevation = createTestElevation();
    elevation.approve("elev-1", "user-admin-1");
    expect(await elevation.isApproved("elev-1", { callerKind: "hub-administrator", userId: "user-admin-1" })).toBe(true);
    expect(await elevation.isApproved("elev-1", { callerKind: "hub-administrator", userId: "user-other" })).toBe(false);
    expect(await elevation.isApproved("elev-2", { callerKind: "hub-administrator", userId: "user-admin-1" })).toBe(false);
    expect(elevation.calls).toHaveLength(3);

    const directory = createTestHubUserList(["a@example.test"]);
    expect(await directory.isHubUser("a@example.test")).toBe(true);
    expect(await directory.isHubUser("b@example.test")).toBe(false);
    directory.setUnavailable(true);
    await expect(directory.isHubUser("a@example.test")).rejects.toThrow(/unavailable/);
    expect(directory.calls).toHaveLength(3);
  });
});

describe("CON-13 and audit log doubles", () => {
  it("keeps the audit records written and fails when set down", async () => {
    const audit = createAuditLogDouble();
    const { auditRecordId } = await audit.write({
      action: "job.manual-trigger.used", jobId: "synthetic-test-job", triggerRule: "simulation", callerKind: "test-runner",
    });
    expect(auditRecordId).toMatch(/^[0-9a-f-]{36}$/);
    expect(audit.records).toHaveLength(1);
    audit.setDown(true);
    await expect(audit.write({
      action: "job.manual-trigger.used", jobId: "synthetic-test-job", triggerRule: "simulation", callerKind: "test-runner",
    })).rejects.toThrow(/unavailable/);
    expect(audit.records).toHaveLength(1);
  });

  it("accepts an alert once, refuses it when the catalogue lacks general, and dedupes on alertId", async () => {
    const withoutGeneral = createCon13Double({ systemAcceptsGeneral: false });
    const alert = {
      alertId: "9a1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10", jobId: "synthetic-test-job",
      runId: "6f1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10", occurredAt: "2026-12-01T00:00:00.000Z", failureCategory: "unavailable" as const,
    };
    expect(await withoutGeneral.deliver(alert)).toEqual({ status: "refused" });
    expect(withoutGeneral.received).toHaveLength(0);

    const withGeneral = createCon13Double({ systemAcceptsGeneral: true });
    expect(await withGeneral.deliver(alert)).toEqual({ status: "accepted" });
    expect(await withGeneral.deliver(alert)).toEqual({ status: "accepted" });
    expect(withGeneral.received).toHaveLength(1);
    expect(withGeneral.calls).toHaveLength(2);
  });
});
