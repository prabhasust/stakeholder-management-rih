// T115 (T-ALR-01; FR-028, FR-034, NFR-SEC-L02; AM-16): the single-event alert rule `access_repair` in F-008's
// security monitoring mock. Every repair of the access settings sends `admin.action` with `action=repair_restore` or
// `action=repair_map_group` in `detail` (data-model sections 2 and 8, convergence feedback 1 rule 2); each one
// raises exactly one alert. Near misses raise nothing.
import { describe, expect, it } from "vitest";
import { isAccessRepair } from "../../../mocks/sys-011-security-monitoring/rules/access-repair";
import { MonitoringState } from "../../../mocks/sys-011-security-monitoring/state";
import { validateSchema } from "../../support/contract-validator";
import { eventOf, SEQUENCE_START } from "../../support/security-event-fixtures";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml";
const repairRestore = eventOf({ type: "admin.action", scope: "hub", sensitivity: "restricted", detail: "door=backend-for-frontend;action=repair_restore" });
const repairMapGroup = eventOf({ type: "admin.action", scope: "hub", sensitivity: "restricted", detail: "action=repair_map_group" });

describe("T-ALR-01 the repair events raise the alert", () => {
  it("fr_028 admin.action with action=repair_restore and with action=repair_map_group", () => {
    expect(isAccessRepair(repairRestore)).toBe(true);
    expect(isAccessRepair(repairMapGroup)).toBe(true);
  });

  it("fr_034 through MonitoringState.receive, one repair event raises exactly one alert, access_repair", () => {
    const state = new MonitoringState(500);
    state.receive([repairRestore], "key-1", SEQUENCE_START);
    const alerts = state.listAlerts();
    expect(alerts).toHaveLength(1);
    expect(alerts[0].rule).toBe("access_repair");
    expect(alerts[0].triggeringEventIndexes).toEqual([0]);
  });

  it("nfr_sec_l02 the channel message holds the rule name and identifiers, not the detail text", () => {
    const state = new MonitoringState(500);
    state.receive([repairMapGroup], "key-1", SEQUENCE_START);
    const [alert] = state.listAlerts();
    expect(alert.channelMessage).toContain("access_repair");
    expect(alert.channelMessage).toContain(repairMapGroup.user);
    expect(alert.channelMessage).not.toContain("repair_map_group");
  });

  it("fr_034 the alert validates against F-008's contract", () => {
    const state = new MonitoringState(500);
    state.receive([repairRestore], "key-1", SEQUENCE_START);
    expect(validateSchema(CONTRACT, "Alert", state.listAlerts()[0])).toEqual([]);
  });
});

describe("T-ALR-01 near misses raise nothing", () => {
  const nearMisses = {
    "an admin.action with no action key": eventOf({ type: "admin.action", detail: "door=backend-for-frontend" }),
    "an admin.action with another action": eventOf({ type: "admin.action", detail: "action=settings_change" }),
    "a permission.change holding action=repair_restore": eventOf({ type: "permission.change", detail: "action=repair_restore" }),
    "an access.denied holding action=repair_restore": eventOf({ type: "access.denied", result: "denied", detail: "action=repair_restore" }),
  };

  for (const [description, event] of Object.entries(nearMisses)) {
    it(`${description} raises no access_repair alert`, () => {
      expect(isAccessRepair(event)).toBe(false);
      const state = new MonitoringState(500);
      state.receive([event], "key-1", SEQUENCE_START);
      expect(state.listAlerts().map((alert) => alert.rule)).not.toContain("access_repair");
    });
  }

  it("F-008's existing near misses still raise no alert at all", () => {
    const state = new MonitoringState(500);
    state.receive([
      eventOf({ type: "privilege.elevated", detail: "step=ended" }),
      eventOf({ type: "record.read", sensitivity: "restricted", detail: "action=read" }),
      eventOf({ type: "record.read", sensitivity: "general", detail: "adminRole=hub_administrator" }),
      eventOf({ type: "ai.query", detail: "permissionTest=passed" }),
    ], "key-1", SEQUENCE_START);
    expect(state.listAlerts()).toEqual([]);
  });
});
