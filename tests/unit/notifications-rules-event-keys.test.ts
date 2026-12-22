// T007 (FR-008, FR-043; TS T-RULE-03): event keys follow data-model section 4 and the row id is UUID v5 of
// `eventKey:recipient`, so the same event for the same person is the same row.
import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_NAMESPACE, escalationEventKey, notificationRowId, ownerChangeEventKey, positionEventKey, reminderEventKey, uuidV5,
} from "../../packages/notification-rules/event-keys";

const DNS_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

describe("T-RULE-03 event keys and row ids", () => {
  it("writes each key as data-model section 4 says", () => {
    expect(reminderEventKey("c-1", "2026-12-01")).toBe("reminder:c-1:2026-12-01");
    expect(positionEventKey("p-1", "v-2", "submitted", 3)).toBe("position:p-1:v-2:submitted:3");
    expect(positionEventKey("p-1", "v-2", "approved", 3)).toBe("position:p-1:v-2:approved:3");
    expect(positionEventKey("p-1", "v-2", "returned", 3)).toBe("position:p-1:v-2:returned:3");
    expect(escalationEventKey("e-9")).toBe("escalation:e-9");
    expect(ownerChangeEventKey("s-4", 7)).toBe("owner-change:s-4:7");
  });

  it("makes UUID v5 the standard way (the published DNS example)", () => {
    expect(uuidV5("www.example.com", DNS_NAMESPACE)).toBe("2ed6657d-e927-568b-95e1-2665a8aea6a2");
  });

  it("gives the same id for the same event and recipient, and a different id for another recipient or event", () => {
    const key = reminderEventKey("c-1", "2026-12-01");
    expect(notificationRowId(key, "u-1")).toBe(notificationRowId(key, "u-1"));
    expect(notificationRowId(key, "u-1")).toBe(uuidV5(`${key}:u-1`, NOTIFICATION_NAMESPACE));
    expect(notificationRowId(key, "u-1")).not.toBe(notificationRowId(key, "u-2"));
    expect(notificationRowId(key, "u-1")).not.toBe(notificationRowId(reminderEventKey("c-1", "2026-12-02"), "u-1"));
  });

  it("gives one id for a person named twice for one event", () => {
    const key = positionEventKey("p-1", "v-2", "approved", 1);
    const recipients = ["u-author", "u-owner", "u-author"];
    expect(new Set(recipients.map((recipient) => notificationRowId(key, recipient))).size).toBe(2);
  });

  it("refuses a key part that holds the separator, so two events cannot share a key", () => {
    expect(() => reminderEventKey("c:1", "2026-12-01")).toThrow();
  });
});
