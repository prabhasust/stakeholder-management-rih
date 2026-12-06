// F-050 T023 (FR-059; UI-27): the record page's tabs come in one order whoever adds them, and a tab exists only while a
// feature has registered it.
import { afterEach, describe, expect, it } from "vitest";
import { orderRecordTabs, recordPageSlotsOf, registerRecordPageSlots } from "./record-page-slots";

const removers: Array<() => void> = [];
afterEach(() => {
  while (removers.length > 0) removers.pop()!();
});

describe("orderRecordTabs", () => {
  it("fr_059 puts Summary, Details, Roles seen, Timeline, Commitments, Documents in that order", () => {
    const ids = ["documents", "roles-seen", "summary", "timeline", "details"].map((id) => ({ id }));
    expect(orderRecordTabs(ids).map((tab) => tab.id)).toEqual(["summary", "details", "roles-seen", "timeline", "documents"]);
  });

  it("fr_059 keeps a tab it does not know after the named ones, in the order given", () => {
    const ids = ["related", "summary", "other"].map((id) => ({ id }));
    expect(orderRecordTabs(ids).map((tab) => tab.id)).toEqual(["summary", "related", "other"]);
  });
});

describe("tabs as a record page slot", () => {
  it("fr_059 has no tab until a feature registers one, and none again once it takes it away", () => {
    expect(recordPageSlotsOf("person").tabs).toBeUndefined();
    removers.push(registerRecordPageSlots("person", { tabs: [{ id: "timeline", label: "Timeline", content: () => null }] }));
    expect(recordPageSlotsOf("person").tabs?.map((tab) => tab.label)).toEqual(["Timeline"]);
    removers.pop()!();
    expect(recordPageSlotsOf("person").tabs).toBeUndefined();
  });
});
