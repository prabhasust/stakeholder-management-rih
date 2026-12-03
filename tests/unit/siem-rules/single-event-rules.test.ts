// The four single-event alert rules of the security monitoring mock (data-model.md section 4).
// TS-SIEM-04 to TS-SIEM-08: one alert for each of the four events, none for the four near misses (US2-12).
import { describe, expect, it } from "vitest";
import { isAdminRestrictedRead } from "../../../mocks/sys-011-security-monitoring/rules/admin-restricted-read";
import { isAiPermissionTestFailure } from "../../../mocks/sys-011-security-monitoring/rules/ai-permission-test-failure";
import { isFlowFailure } from "../../../mocks/sys-011-security-monitoring/rules/flow-failure";
import { isPrivilegeElevation } from "../../../mocks/sys-011-security-monitoring/rules/privilege-elevation";
import { eventOf } from "../../support/security-event-fixtures";

const elevationStarted = eventOf({ type: "privilege.elevated", scope: "hub", detail: "step=started" });
const adminReadsRestricted = (adminRole: string) =>
  eventOf({ type: "record.read", sensitivity: "restricted", detail: `adminRole=${adminRole}` });
const aiPermissionTestFailed = eventOf({ type: "ai.query", detail: "permissionTest=failed" });
const flowFailed = eventOf({ type: "flow.failed", result: "failed", detail: "flowId=flow-1" });

describe("FR-013 US2-7: each event that must raise an alert raises it", () => {
  it("TS-SIEM-04: an elevation start", () => {
    expect(isPrivilegeElevation(elevationStarted)).toBe(true);
  });

  it("TS-SIEM-05: an administrator reading a restricted record, for support_admin and for hub_administrator", () => {
    expect(isAdminRestrictedRead(adminReadsRestricted("support_admin"))).toBe(true);
    expect(isAdminRestrictedRead(adminReadsRestricted("hub_administrator"))).toBe(true);
  });

  it("TS-SIEM-06 NFR-AI-05: an AI permission-test failure", () => {
    expect(isAiPermissionTestFailure(aiPermissionTestFailed)).toBe(true);
  });

  it("TS-SIEM-07: a flow failure", () => {
    expect(isFlowFailure(flowFailed)).toBe(true);
  });

  it("an event raises at most one of these alerts", () => {
    const rules = [isPrivilegeElevation, isAdminRestrictedRead, isAiPermissionTestFailure, isFlowFailure];
    for (const event of [elevationStarted, adminReadsRestricted("hub_administrator"), aiPermissionTestFailed, flowFailed]) {
      expect(rules.filter((rule) => rule(event))).toHaveLength(1);
    }
  });
});

describe("TS-SIEM-08 US2-12 NFR-SEC-L03: the four near-miss events raise no alert", () => {
  const rules = {
    privilege_elevation: isPrivilegeElevation,
    admin_restricted_read: isAdminRestrictedRead,
    ai_permission_test_failure: isAiPermissionTestFailure,
    flow_failure: isFlowFailure,
  };

  const nearMisses = {
    "an elevation that ended, not started": eventOf({ type: "privilege.elevated", detail: "step=ended" }),
    "a restricted record read by someone who is not an administrator": eventOf({ type: "record.read", sensitivity: "restricted", detail: "action=read" }),
    "an administrator reading a record that is not restricted": eventOf({ type: "record.read", sensitivity: "general", detail: "adminRole=hub_administrator" }),
    "an AI permission test that passed": eventOf({ type: "ai.query", detail: "permissionTest=passed" }),
  };

  for (const [description, event] of Object.entries(nearMisses)) {
    it(`${description} raises none`, () => {
      const raised = Object.entries(rules).filter(([, rule]) => rule(event)).map(([name]) => name);
      expect(raised).toEqual([]);
    });
  }
});
