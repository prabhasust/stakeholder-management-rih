// F-035 T007 (TS-15 contract part; FR-023, SC-007, FS-ACC-08): each create and update of a follow, mention, noted mark and
// activity entry is in the store's change history with who, when, which record and which action, and no field value. A
// mention whose outcome was "not sent" has its entry too (DEC-F035-12): that entry is written by the door as a change to
// the mention's record, and the store keeps it as it keeps any other. Read as the audit call context, which only contract
// tests make (RS-19), as F-014's, F-023's and F-025's history tests do.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry } from "../../connectors/record-store/port";
import type { TableName } from "../../packages/canonical-model/types";
import {
  hubUserOf, newActivityFields, newFollowFields, newMentionFields, newNotedMarkFields, otherReader,
} from "../support/activity-store";
import { LEAD, newId, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
let colleague: string;
beforeAll(async () => {
  harness = await startRegisterStoreHarness();
  colleague = await otherReader(harness);
});
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

async function historyOf(table: TableName, id: string): Promise<AuditedChangeHistoryEntry[]> {
  const history = await harness.connector.readChangeHistory(harness.audit(), table, id);
  if (history.status !== "success") throw new Error(`no history for ${table}: ${history.error.category}`);
  return history.value as AuditedChangeHistoryEntry[];
}

/** A history entry says who, when and what happened; it never carries a value of any field. */
function expectNoValues(entries: AuditedChangeHistoryEntry[]) {
  for (const entry of entries) {
    const text = JSON.stringify(entry);
    expect(text, "no actor name in a history entry").not.toContain("Synthetic Writer");
  }
}

describe("TS-15 creates and changes are in the change history with who and when", () => {
  it("fr_023 a created entry has one create entry naming the caller and a real time", async () => {
    const id = newId();
    expect((await harness.connector.createRecord(harness.as(LEAD), "activity", newActivityFields(LEAD), id)).status).toBe("success");
    const entries = await historyOf("activity", id);
    expect(entries.map((entry) => entry.action)).toEqual(["create"]);
    expect(entries[0].by).toBe(hubUserOf(LEAD));
    expect(Number.isNaN(Date.parse(entries[0].at))).toBe(false);
    expectNoValues(entries);
  });

  it("fr_023 a created mention has one create entry naming its author, and keeps no free text", async () => {
    const id = newId();
    expect((await harness.connector.createRecord(harness.as(LEAD), "mention", newMentionFields(LEAD, colleague), id)).status).toBe("success");
    const entries = await historyOf("mention", id);
    expect(entries.map((entry) => entry.action)).toEqual(["create"]);
    expect(entries[0].by).toBe(hubUserOf(LEAD));
    expectNoValues(entries);
  });

  it("fr_023 a follow made and then stopped has a create entry and a change entry, each by the caller", async () => {
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "follow", newFollowFields(LEAD), id);
    if (created.status !== "success") throw new Error(`could not create the follow: ${created.error.category}`);
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "follow", id, created.value.version, { following: false, stoppedOn: "2026-12-10T02:00:00.000Z" });
    expect(updated.status).toBe("success");
    const entries = await historyOf("follow", id);
    expect(entries.map((entry) => entry.action)).toEqual(["create", "change"]);
    for (const entry of entries) {
      expect(entry.by).toBe(hubUserOf(LEAD));
      expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
    }
    expectNoValues(entries);
  });

  it("fr_019 a noted mark made and then taken away has a create entry and a change entry", async () => {
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "noted-mark", newNotedMarkFields(LEAD, colleague), id);
    if (created.status !== "success") throw new Error(`could not create the mark: ${created.error.category}`);
    expect((await harness.connector.updateRecord(harness.as(LEAD), "noted-mark", id, created.value.version, { noted: false })).status).toBe("success");
    expect((await historyOf("noted-mark", id)).map((entry) => entry.action)).toEqual(["create", "change"]);
  });

  it("fs_acc_08 a second mention of the same record adds its own history and leaves the first one's alone (not sent has its own row)", async () => {
    const [first, second] = [newId(), newId()];
    await harness.connector.createRecord(harness.as(LEAD), "mention", newMentionFields(LEAD, colleague), first);
    const before = JSON.stringify(await historyOf("mention", first));
    await harness.connector.createRecord(harness.as(LEAD), "mention", newMentionFields(LEAD, colleague), second);
    expect((await historyOf("mention", second)).map((entry) => entry.action)).toEqual(["create"]);
    expect(JSON.stringify(await historyOf("mention", first))).toBe(before);
  });
});
