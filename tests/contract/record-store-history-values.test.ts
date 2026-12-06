// T003 part B, the CON-08 history-values contract test (TS-15, TS-25, TS-28 history parts; FR-012, FR-021, FR-025,
// NFR-DAT-01; CR-F014-01 B, RS-19, DEC-F014-13). "Audited" in FR-012 and FR-025 is proved here: after a primary-owner
// change, a rename and a confirmation made through CON-08, the change history read as the audit call context holds
// who, when, and the earlier and new value of exactly the audited column. No register door reads these values; the
// negative side (no user and no persona gets them) is tests/security/audit-call-context.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry, ChangeSetWrite } from "../../connectors/record-store/port";
import {
  assignmentFields, canonicalFieldsOf, LEAD, newId, newPersonFieldsLike, seededExternalPerson, seededOrganisation,
  startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness,
} from "../support/register-store-harness";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const [FIRST_OWNER, SECOND_OWNER] = twoHubUsers();
const LEAD_HUB_USER = resolveSeededUserId(LEAD);
const TODAY = "2026-12-05";

async function auditedHistoryOf(table: "person" | "organisation", id: string): Promise<AuditedChangeHistoryEntry[]> {
  const history = await harness.connector.readChangeHistory(harness.audit(), table, id);
  if (history.status !== "success") throw new Error(`the audited history could not be read: ${history.error.category}`);
  return history.value as AuditedChangeHistoryEntry[];
}

async function versionOf(table: "person" | "organisation" | "relationship-assignment", id: string): Promise<string> {
  const read = await harness.connector.readRecord(harness.as(LEAD), table, id, ["state"]);
  if (read.status !== "success") throw new Error(`could not read ${table} ${id}`);
  return read.value.version;
}

describe("TS-15 a primary-owner change is audited with the earlier and new owner", () => {
  it("fr_012 holds who, when and responsiblePerson earlier and new, and no other column", async () => {
    const personId = newId();
    const firstAssignment = newId();
    const created: ChangeSetWrite[] = [
      { action: "create", table: "person", id: personId, fields: newPersonFieldsLike(seededExternalPerson(), FIRST_OWNER) },
      { action: "create", table: "relationship-assignment", id: firstAssignment, fields: assignmentFields({ table: "person", id: personId }, FIRST_OWNER, "primary-owner", TODAY) },
    ];
    expect((await harness.connector.applyChangeSet(harness.as(LEAD), created)).status).toBe("success");
    const change: ChangeSetWrite[] = [
      { action: "end-assignment", id: firstAssignment, version: await versionOf("relationship-assignment", firstAssignment), end: TODAY },
      { action: "create", table: "relationship-assignment", id: newId(), fields: assignmentFields({ table: "person", id: personId }, SECOND_OWNER, "primary-owner", TODAY) },
      { action: "update", table: "person", id: personId, version: await versionOf("person", personId), changes: { responsiblePerson: SECOND_OWNER } },
    ];
    expect((await harness.connector.applyChangeSet(harness.as(LEAD), change)).status).toBe("success");

    const history = await auditedHistoryOf("person", personId);
    const ownerChange = history.find((entry) => entry.action === "change");
    expect(ownerChange).toMatchObject({ by: LEAD_HUB_USER, changes: [{ field: "responsiblePerson", earlier: FIRST_OWNER, new: SECOND_OWNER }] });
    expect(Number.isNaN(Date.parse(ownerChange?.at ?? ""))).toBe(false);
  });
});

describe("TS-25 a rename is audited with the earlier and new name", () => {
  it("fr_021 holds name earlier and new, and the stored earlierName is not itself an audited column", async () => {
    const organisation = seededOrganisation();
    const earlierName = canonicalFieldsOf("organisation", organisation).name as string;
    const id = organisation.mockSeedForm.accountid as string;
    const renamed = `${earlierName} (renamed)`;
    const update = await harness.connector.updateRecord(harness.as(LEAD), "organisation", id, await versionOf("organisation", id), {
      name: renamed, earlierName, nameChangedOn: TODAY,
    });
    expect(update.status).toBe("success");

    const rename = (await auditedHistoryOf("organisation", id)).find((entry) => entry.action === "change");
    expect(rename).toMatchObject({ by: LEAD_HUB_USER, changes: [{ field: "name", earlier: earlierName, new: renamed }] });
  });
});

describe("TS-28 a confirmation is audited with verified earlier false and new true", () => {
  it("fr_025 holds verified false then true", async () => {
    // An unverified person as an import would leave it (F-033 sets the flag on import; the register never does).
    const unverified = { ...newPersonFieldsLike(seededExternalPerson(), FIRST_OWNER), verified: false, source: "import" };
    const created = await harness.connector.createRecord(harness.as(LEAD), "person", unverified);
    if (created.status !== "success") throw new Error("the unverified person could not be created");
    const createdId = created.value.id;

    const confirm = await harness.connector.updateRecord(harness.as(LEAD), "person", createdId, await versionOf("person", createdId), { verified: true });
    expect(confirm.status).toBe("success");

    const confirmation = (await auditedHistoryOf("person", createdId)).find((entry) => entry.action === "change");
    expect(confirmation).toMatchObject({ by: LEAD_HUB_USER, changes: [{ field: "verified", earlier: false, new: true }] });
  });

  it("fr_025 a change to a column that is not audited carries no values", async () => {
    const person = seededExternalPerson();
    const id = person.mockSeedForm.contactid as string;
    const changed = await harness.connector.updateRecord(harness.as(LEAD), "person", id, await versionOf("person", id), { positionTitle: "Synthetic title changed" });
    expect(changed.status).toBe("success");
    const entry = (await auditedHistoryOf("person", id)).find((candidate) => candidate.action === "change");
    expect(entry?.changes).toEqual([]);
  });
});
