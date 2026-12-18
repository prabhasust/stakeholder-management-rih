// T009 (FR-013; TS T-RULE-05): wording built only of the approved placeholders is accepted; free text is refused with
// the error naming `value`; a change carries who, when, the old value and the new value for the audit log.
import { describe, expect, it } from "vitest";
import { changeWording, checkWording } from "../../packages/notification-rules/wording";

describe("T-RULE-05 wording", () => {
  it("accepts placeholders of the approved four, separated by single spaces", () => {
    expect(checkWording("{whatHappened} {recordKind} {date}")).toEqual({ ok: true });
    expect(checkWording("{title}")).toEqual({ ok: true });
  });

  it("refuses free text and names the field `value`", () => {
    const tooLong = `{title}${" {date}".repeat(40)}`;
    for (const text of ["Hello {title}", "{title} please act", "{unknown}", "", "{title}  {date}", "{title}{date}", tooLong]) {
      const result = checkWording(text);
      expect(result.ok, text).toBe(false);
      if (!result.ok) expect(result.field).toBe("value");
    }
  });

  it("returns the audit entry of an accepted change: who, when, old value, new value", () => {
    const change = changeWording({ kind: "position-approved", oldValue: "{whatHappened}", newValue: "{recordKind} {date}", who: "u-admin", when: "2026-12-18T00:00:00Z" });
    expect(change).toEqual({
      ok: true,
      audit: { setting: "notification.wording.positionApproved", who: "u-admin", when: "2026-12-18T00:00:00Z", oldValue: "{whatHappened}", newValue: "{recordKind} {date}" },
    });
  });

  it("returns no audit entry when the change is refused", () => {
    const change = changeWording({ kind: "position-approved", oldValue: "{whatHappened}", newValue: "Dear {title}", who: "u-admin", when: "2026-12-18T00:00:00Z" });
    expect(change).toMatchObject({ ok: false, field: "value" });
    expect(change).not.toHaveProperty("audit");
  });
});
