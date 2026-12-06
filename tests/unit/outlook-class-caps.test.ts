// F-017 mid-build decision 3 (DEC-F017-15): the generator's class caps change mail and calendar items only. An item
// that also goes to another target would carry the lowered sensitivity into that target's seed, so it is refused.
import { describe, expect, it } from "vitest";
import { applyOutlookClassCaps, CALENDAR_TARGET, MAIL_TARGET } from "../../data/synthetic/mail-calendar-forms";
import type { PackItem } from "../../data/synthetic/types";

/** A synthetic pack item; only the fields the caps read matter here. */
function itemFor(seedTargets: string[], sensitivity: PackItem["sensitivity"] = "restricted"): PackItem {
  return {
    itemId: "CAP-TEST-001", kind: "email", scope: "network", sensitivity, dataClass: "sensitive",
    realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true, sentiment: null, rebasingRuleId: "rebasing-t",
    dateOffsetDays: 0, seedTargets, permittedViewers: ["MOCK-TEST-PERSONA"],
  } as PackItem;
}

describe("applyOutlookClassCaps", () => {
  it("caps a mail item at sensitive and a calendar item at general", () => {
    const [mail, calendar] = applyOutlookClassCaps([itemFor([MAIL_TARGET]), itemFor([CALENDAR_TARGET])], new Set());
    expect(mail.sensitivity).toBe("sensitive");
    expect(calendar).toMatchObject({ sensitivity: "general", dataClass: "general-personal" });
  });

  it("leaves an item of another target alone", () => {
    const other = itemFor(["SYS-008"]);
    expect(applyOutlookClassCaps([other], new Set())[0]).toBe(other);
  });

  it.each([[MAIL_TARGET], [CALENDAR_TARGET]])("refuses an item that goes to %s and to another target, naming it", (target) => {
    expect(() => applyOutlookClassCaps([itemFor([target, "SYS-008"])], new Set())).toThrow(/CAP-TEST-001.*SYS-008/);
  });
});
