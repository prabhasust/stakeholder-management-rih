// The two threshold alert rules of the security monitoring mock (data-model.md section 4).
// TS-SIEM-01, TS-SIEM-02: the export row count against a setting. TS-SIEM-03: five denials in ten minutes.
import { describe, expect, it } from "vitest";
import { loadSecuritySettings } from "../../../packages/security-domain/src/settings";
import { isMassExport } from "../../../mocks/sys-011-security-monitoring/rules/mass-export";
import { findRepeatedDenialAlerts } from "../../../mocks/sys-011-security-monitoring/rules/repeated-denials";
import { denialOf, eventOf } from "../../support/security-event-fixtures";

// The smallest settings the loader accepts; everything else takes its default.
const baseSettings = {
  sensitivityLabels: [
    { id: "label-general", name: "General", level: "general" },
    { id: "label-sensitive", name: "Sensitive", level: "sensitive" },
    { id: "label-restricted", name: "Restricted", level: "restricted" },
  ],
  // The base address, with no path: the connector adds /siem/events itself (connectors/security-monitoring/index.ts).
  securityMonitorAddress: "http://127.0.0.1:3000/v1/mock-runs/run-1",
  privilegedAccessAddress: "http://127.0.0.1:3000/v1/mock-runs/run-2/pam",
  auditLabelsAddress: "http://127.0.0.1:3000/v1/mock-runs/run-3/m365",
};

function exportOf(rows: number) {
  return eventOf({ type: "record.export", detail: `rows=${rows}` });
}

describe("FR-013 NFR-SEC-D05: mass export", () => {
  const defaultThreshold = loadSecuritySettings(baseSettings).exportAlertThresholdRows;
  const raisedThreshold = loadSecuritySettings({ ...baseSettings, exportAlertThresholdRows: 1000 }).exportAlertThresholdRows;

  it("TS-SIEM-01 US2-5: 501 rows alert and 500 do not, at the default", () => {
    expect(defaultThreshold).toBe(500);
    expect(isMassExport(exportOf(501), defaultThreshold)).toBe(true);
    expect(isMassExport(exportOf(500), defaultThreshold)).toBe(false);
  });

  it("TS-SIEM-02 US2-5: with the setting at 1,000, 501 rows do not alert and 1,001 do", () => {
    expect(raisedThreshold).toBe(1000);
    expect(isMassExport(exportOf(501), raisedThreshold)).toBe(false);
    expect(isMassExport(exportOf(1000), raisedThreshold)).toBe(false);
    expect(isMassExport(exportOf(1001), raisedThreshold)).toBe(true);
  });

  it("only an export event can be a mass export", () => {
    const largeRead = eventOf({ type: "record.read", detail: "rows=5000" });
    expect(isMassExport(largeRead, defaultThreshold)).toBe(false);
  });
});

describe("FR-013 NFR-SEC-L03: repeated denials", () => {
  const user = "synthetic-user-1";

  /** Denials for one user at these minutes after the start. */
  function denialsAt(...minutes: number[]) {
    return minutes.map((minute) => denialOf(user, minute));
  }

  it("TS-SIEM-03 US2-6: five denials in ten minutes alert once, naming the five events", () => {
    expect(findRepeatedDenialAlerts(denialsAt(0, 2, 4, 6, 8))).toEqual([[0, 1, 2, 3, 4]]);
  });

  it("TS-SIEM-03: four denials do not alert", () => {
    expect(findRepeatedDenialAlerts(denialsAt(0, 2, 4, 6))).toEqual([]);
  });

  it("TS-SIEM-03: five denials spread over more than ten minutes do not alert", () => {
    expect(findRepeatedDenialAlerts(denialsAt(0, 3, 6, 9, 12))).toEqual([]);
  });

  it("data-model section 4: the window is ten minutes counted from the first of the five, and includes its last second", () => {
    const fifthAtTenMinutes = [...denialsAt(0, 1, 2, 3), denialOf(user, 10)];
    const fifthOneSecondLater = [...denialsAt(0, 1, 2, 3), denialOf(user, 10, 1)];
    expect(findRepeatedDenialAlerts(fifthAtTenMinutes)).toEqual([[0, 1, 2, 3, 4]]);
    expect(findRepeatedDenialAlerts(fifthOneSecondLater)).toEqual([]);
  });

  it("TS-SIEM-03: a sixth denial inside the window raises no second alert", () => {
    expect(findRepeatedDenialAlerts(denialsAt(0, 1, 2, 3, 4, 5))).toHaveLength(1);
  });

  it("TS-SIEM-03: five denials after the window raise their own alert", () => {
    const alerts = findRepeatedDenialAlerts(denialsAt(0, 1, 2, 3, 4, 5, 20, 21, 22, 23, 24));
    expect(alerts).toEqual([[0, 1, 2, 3, 4], [6, 7, 8, 9, 10]]);
  });

  it("counts each person's denials on their own", () => {
    const events = [0, 1, 2, 3].flatMap((minute) => [denialOf("synthetic-user-1", minute), denialOf("synthetic-user-2", minute)]);
    expect(findRepeatedDenialAlerts(events)).toEqual([]);
  });

  it("names positions in the whole list of events received, so other events in between are skipped over", () => {
    const events = [denialOf(user, 0), denialOf(user, 1), eventOf({ time: denialOf(user, 2).time }), ...denialsAt(3, 4, 5)];
    expect(findRepeatedDenialAlerts(events)).toEqual([[0, 1, 3, 4, 5]]);
  });
});
