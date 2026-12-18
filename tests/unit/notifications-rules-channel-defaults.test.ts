// T008 (FR-015, FR-016; TS T-RULE-04): the F-034 default values `teams` and `teams-and-email` read as Teams on, every
// other value as off, and risk escalation is on whatever anyone chose.
import { describe, expect, it } from "vitest";
import { NOTIFICATION_KINDS } from "../../packages/notification-rules/kinds";
import { teamsDefaultIsOn, teamsIsOn } from "../../packages/notification-rules/channel-defaults";

describe("T-RULE-04 Teams on or off", () => {
  it("reads the F-034 values `teams` and `teams-and-email` as on", () => {
    expect(teamsDefaultIsOn("teams")).toBe(true);
    expect(teamsDefaultIsOn("teams-and-email")).toBe(true);
  });

  it("reads every other value, and a missing one, as off", () => {
    for (const value of ["email", "in-app", "none", "", "TEAMS", undefined]) expect(teamsDefaultIsOn(value), String(value)).toBe(false);
  });

  it("uses the user's own choice before the default", () => {
    expect(teamsIsOn("commitment-reminder", false, "teams")).toBe(false);
    expect(teamsIsOn("commitment-reminder", true, "email")).toBe(true);
    expect(teamsIsOn("commitment-reminder", undefined, "teams")).toBe(true);
    expect(teamsIsOn("commitment-reminder", undefined, "email")).toBe(false);
  });

  it("keeps risk escalation on whatever the choice or the default", () => {
    expect(teamsIsOn("risk-escalated", false, "none")).toBe(true);
    expect(teamsIsOn("risk-escalated", undefined, undefined)).toBe(true);
  });

  it("lets every other kind be turned off", () => {
    for (const kind of NOTIFICATION_KINDS.filter((each) => each !== "risk-escalated")) expect(teamsIsOn(kind, false, "teams"), kind).toBe(false);
  });
});
