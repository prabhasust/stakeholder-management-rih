// T003 (TS-37; FR-017, FR-019, FR-035 "audited"; CR-F016-01, RS-19). Written first: it fails until T006 adds the
// interaction's audited columns. After a create, a change, a removal and a restore made through CON-08, the change
// history read as the audit call context (F-014's `AuditCallContext`, never a user route) holds who, when and the
// fields each step changed. No F-016 door returns change history: that side is checked in T021's TS-37 part.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry, CallContext } from "../../connectors/record-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const LEAD_HUB_USER = resolveSeededUserId(LEAD);
const lead = () => harness.as(LEAD);

// ASSUMPTION (T003): `restoreRecord` has the shape of `archiveRecord`; T006 builds it and replaces this local type.
const restore = (context: CallContext, id: string, version: string): Promise<ConnectorResult<{ version: string }>> =>
  (harness.connector as unknown as { restoreRecord(c: CallContext, t: "interaction", i: string, v: string): Promise<ConnectorResult<{ version: string }>> })
    .restoreRecord(context, "interaction", id, version);

async function auditedHistoryOf(id: string): Promise<AuditedChangeHistoryEntry[]> {
  const history = await harness.connector.readChangeHistory(harness.audit(), "interaction", id);
  if (history.status !== "success") throw new Error(`the audited history could not be read: ${history.error.category}`);
  return history.value as AuditedChangeHistoryEntry[];
}

describe("TS-37 an interaction's history holds who, when and the changed fields", () => {
  it("fr_017 a create, a change, a removal and a restore each add an entry by the acting user with the fields it changed", async () => {
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction({ subject: "Synthetic history subject" })));
    const changed = ok(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { subject: "Synthetic history subject, retitled" }));
    const removed = ok(await harness.connector.updateRecord(lead(), "interaction", created.id, changed.version, { state: "archived", removal: "soft-deleted" }));
    ok(await restore(lead(), created.id, removed.version));

    const history = await auditedHistoryOf(created.id);
    expect(history.length, "one entry for each of the four steps").toBeGreaterThanOrEqual(4);
    for (const entry of history) {
      expect(entry.by, "who").toBe(LEAD_HUB_USER);
      expect(Number.isNaN(Date.parse(entry.at)), "when is a date").toBe(false);
    }
    const fieldsChanged = history.flatMap((entry) => entry.changes.map((change) => change.field));
    expect(fieldsChanged).toEqual(expect.arrayContaining(["subject", "state", "removal"]));
    const subjectChange = history.flatMap((entry) => entry.changes).find((change) => change.field === "subject" && change.new === "Synthetic history subject, retitled");
    expect(subjectChange?.earlier).toBe("Synthetic history subject");
  });

  it("fr_035 a restore shows removal going back to empty and state to active", async () => {
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    const removed = ok(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { state: "archived", removal: "archived" }));
    ok(await restore(lead(), created.id, removed.version));
    const changes = (await auditedHistoryOf(created.id)).flatMap((entry) => entry.changes);
    expect(changes.find((change) => change.field === "removal" && change.new == null)?.earlier).toBe("archived");
    expect(changes.find((change) => change.field === "state" && change.new === "active")?.earlier).toBe("archived");
  });

  it("fr_019 a business user's history carries no values (RS-19 keeps them for the audit identity)", async () => {
    const created = ok(await harness.connector.createRecord(lead(), "interaction", sample.interaction()));
    ok(await harness.connector.updateRecord(lead(), "interaction", created.id, created.version, { subject: "Retitled for the user read" }));
    const asUser = await harness.connector.readChangeHistory(lead(), "interaction", created.id);
    const entries = ok(asUser as ConnectorResult<Array<Record<string, unknown>>>);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) expect(entry).not.toHaveProperty("changes");
  });
});
