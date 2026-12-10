// F-023 T007 (TS-23, TS-09 history part; FR-021, FS-ACC-08, NFR-DAT-01): every risk write is in the store's change
// history with who and when. Read as the audit call context, which only contract tests make (RS-19). An owner change
// also keeps the earlier and new owner.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry, RecordFields } from "../../connectors/record-store/port";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { LEAD, newId, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { clearWrites, escalateWrites, newRiskFields, OTHER_HUB_USER, relationFields, RISK_OWNER } from "../support/risk-store";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const LEAD_HUB_USER = resolveSeededUserId(LEAD);

async function create(table: TableName, fields: RecordFields): Promise<string> {
  const created = await harness.connector.createRecord(harness.as(LEAD), table, fields);
  if (created.status !== "success") throw new Error(`could not create ${table}: ${created.error.category}`);
  return created.value.id;
}

async function versionOf(table: TableName, id: string): Promise<string> {
  const read = await harness.connector.readRecord(harness.as(LEAD), table, id, ["state"]);
  if (read.status !== "success") throw new Error(`could not read ${table} ${id}`);
  return read.value.version;
}

async function historyOf(table: TableName, id: string): Promise<AuditedChangeHistoryEntry[]> {
  const history = await harness.connector.readChangeHistory(harness.audit(), table, id);
  if (history.status !== "success") throw new Error(`no history for ${table}: ${history.error.category}`);
  return history.value as AuditedChangeHistoryEntry[];
}

/** Each entry names the lead and a real time. */
function expectByLead(entries: AuditedChangeHistoryEntry[], actions: string[]): void {
  expect(entries.map((entry) => entry.action)).toEqual(actions);
  for (const entry of entries) {
    expect(entry.by).toBe(LEAD_HUB_USER);
    expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
  }
}

describe("TS-23 risk writes are in the change history with who and when", () => {
  it("fr_021 create, owner change, escalate, clear and archive of a risk", async () => {
    const riskId = await create("risk", newRiskFields());
    await harness.connector.updateRecord(harness.as(LEAD), "risk", riskId, await versionOf("risk", riskId), { responsiblePerson: OTHER_HUB_USER });
    const historyId = newId();
    const eventId = newId();
    await harness.connector.applyChangeSet(harness.as(LEAD), escalateWrites(riskId, await versionOf("risk", riskId), historyId, eventId));
    const clearId = newId();
    await harness.connector.applyChangeSet(harness.as(LEAD), clearWrites(riskId, await versionOf("risk", riskId), clearId));
    await harness.connector.archiveRecord(harness.as(LEAD), "risk", riskId, await versionOf("risk", riskId));

    const history = await historyOf("risk", riskId);
    expectByLead(history, ["create", "change", "change", "change", "archive"]);
    expect(history[1].changes).toEqual([{ field: "responsiblePerson", earlier: RISK_OWNER, new: OTHER_HUB_USER }]);
    expect(history[2].changes).toEqual(expect.arrayContaining([{ field: "escalatedTo", earlier: null, new: "elt" }]));
    expectByLead(await historyOf("risk-escalation", historyId), ["create"]);
    expectByLead(await historyOf("risk-escalation", clearId), ["create"]);
    expectByLead(await historyOf("escalation-event", eventId), ["create"]);
  });

  it("fr_021 adding and ending a person link and a relation", async () => {
    const riskId = await create("risk", newRiskFields());
    const person = seedRowsOf("contacts").find((row) => row.scope === "network" && row.sensitivity === "general" && row.mockSeedForm.srih_persontype === "external");
    const role = seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_side === "stakeholder" && row.mockSeedForm.srih_active !== false);
    const linkId = await create("link", { person: person?.mockSeedForm.contactid, artefact: `risk:${riskId}`, role: role?.mockSeedForm.srih_roleid, roleSource: "user" });
    const relationId = await create("risk-relation", relationFields(riskId));
    await harness.connector.archiveRecord(harness.as(LEAD), "link", linkId, await versionOf("link", linkId));
    await harness.connector.archiveRecord(harness.as(LEAD), "risk-relation", relationId, await versionOf("risk-relation", relationId));

    expectByLead(await historyOf("link", linkId), ["create", "archive"]);
    expectByLead(await historyOf("risk-relation", relationId), ["create", "archive"]);
  });
});
