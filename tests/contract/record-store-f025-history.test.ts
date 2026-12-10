// F-025 T007 (TS-28; FR-021, NFR-DAT-01, FS-ACC-08): each assessment create and each settings change is in the store's
// change history with who and when. Read as the audit call context, which only contract tests make (RS-19), as F-014's
// and F-023's history tests do. The settings are the three F-025 keys; the weights row is made, then changed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry } from "../../connectors/record-store/port";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { newAssessmentFields } from "../support/assessment-store";
import { LEAD, newId, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const LEAD_HUB_USER = resolveSeededUserId(LEAD);
const WEIGHTS_KEY = "relationships.priorityWeights";

async function historyOf(table: TableName, id: string): Promise<AuditedChangeHistoryEntry[]> {
  const history = await harness.connector.readChangeHistory(harness.audit(), table, id);
  if (history.status !== "success") throw new Error(`no history for ${table}: ${history.error.category}`);
  return history.value as AuditedChangeHistoryEntry[];
}

describe("TS-28 assessment creates and settings changes are in the change history with who and when", () => {
  it("fr_021 a created assessment has one create entry naming the caller and a real time", async () => {
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "assessment", newAssessmentFields(), id);
    expect(created.status).toBe("success");
    const entries = await historyOf("assessment", id);
    expect(entries.map((entry) => entry.action)).toEqual(["create"]);
    expect(entries[0].by).toBe(LEAD_HUB_USER);
    expect(Number.isNaN(Date.parse(entries[0].at))).toBe(false);
  });

  it("nfr_dat_01 a second assessment of the same stakeholder adds its own history and leaves the first one's alone", async () => {
    const [first, second] = [newId(), newId()];
    await harness.connector.createRecord(harness.as(LEAD), "assessment", newAssessmentFields(), first);
    const before = JSON.stringify(await historyOf("assessment", first));
    await harness.connector.createRecord(harness.as(LEAD), "assessment", // F-034 (FR-006, RS-26) retires `cooling` in the seed, so a new assessment may not carry it; any other status will do here.
    newAssessmentFields({ statusRating: "at-risk" }), second);
    expect((await historyOf("assessment", second)).map((entry) => entry.action)).toEqual(["create"]);
    expect(JSON.stringify(await historyOf("assessment", first))).toBe(before);
  });

  it("fr_021 a settings row made and then changed has a create entry and a change entry, each by the caller", async () => {
    const created = await harness.connector.createRecord(harness.as(LEAD), "setting", { key: WEIGHTS_KEY, value: JSON.stringify({ power: 1, proximity: 1, interest: 1, urgency: 1 }) });
    if (created.status !== "success") throw new Error(`could not create the setting: ${created.error.category}`);
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "setting", created.value.id, created.value.version, { value: JSON.stringify({ power: 4, proximity: 1, interest: 1, urgency: 1 }) });
    expect(updated.status).toBe("success");
    const entries = await historyOf("setting", created.value.id);
    expect(entries.map((entry) => entry.action)).toEqual(["create", "change"]);
    for (const entry of entries) {
      expect(entry.by).toBe(LEAD_HUB_USER);
      expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
    }
  });
});
