// T030 (TS-22, TS-36; FR-008, FR-019, FR-021, FR-023, FS-ACC-08): `getRisk` and `getRiskSettings` through the started
// system. Every expected page comes from the risk answer key, per seeded user.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { RiskRecordView, RiskSettingsView } from "../../apps/web/src/features/risks/risk-client";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { usersWithRole } from "../support/admin-doors";
import { laidRisk, packDate, riskContractErrors, riskDoors, riskKey, riskLayout } from "../support/risk-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface ExpectedPage {
  riskId: string; found: boolean; header?: Record<string, unknown>; peopleIds?: string[]; relatedIds?: string[];
  history?: Array<Record<string, unknown>>; maskedFields?: string[];
}
const pagesOf = (prefix: string) => riskKey().entries.filter((entry) => entry.caseId.startsWith(prefix) && "riskId" in entry.page);

/** The reply of a found risk, cut down to what the key states. */
function asKeyPage(body: RiskRecordView) {
  return {
    riskId: body.id,
    found: true,
    header: {
      title: body.title, rating: body.rating, bandId: body.band?.id ?? null, status: body.status, ownerId: body.owner.id,
      escalationLevel: body.escalation?.level ?? null, escalatedBy: body.escalation?.by.id ?? null,
      escalatedOn: body.escalation ? packDate(body.escalation.on) : null,
      sensitivity: body.sensitivity, archived: body.archived,
    },
    peopleIds: body.people.map((link) => link.person.id).sort(),
    relatedIds: body.related.map((record) => record.id).sort(),
    history: body.history.map((line) =>({ entryType: line.entryType, level: line.level, by: line.by.id, on: packDate(line.on), note: line.note })),
    maskedFields: body.maskedFields,
  };
}

describe("T030 the risk page (FR-008, FR-019)", () => {
  it("fr_008 every named and linked risk page equals the answer key for each seeded user", async () => {
    let checked = 0;
    for (const entry of [...pagesOf("RSK-ESC"), ...pagesOf("RSK-READY"), ...pagesOf("RSK-TWICE"), ...pagesOf("RSK-SOFTDEL"), ...pagesOf("RSK-6-"), ...pagesOf("RSK-CANARY")]) {
      const expected = entry.page as unknown as ExpectedPage;
      const reply = await riskDoors.get(system, await system.tokenFor(entry.seededUser), expected.riskId);
      checked += 1;
      if (!expected.found) {
        expect(reply.status, `${entry.caseId} ${entry.seededUser}`).toBe(404);
        continue;
      }
      expect(reply.status, `${entry.caseId} ${reply.text}`).toBe(200);
      expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
      expect(asKeyPage(reply.body as unknown as RiskRecordView),`${entry.caseId} ${entry.seededUser}`).toEqual(expected);
    }
    expect(checked).toBeGreaterThan(20);
  }, 60_000); // one page read for each user and named risk: more than the default 5 seconds once the pack holds F-026's rows.

  it("fr_008 counts are the list lengths and the actions follow the user's rights", async () => {
    const risk = laidRisk("RSK-READY");
    const { userIds } = riskLayout();
    const asLead = (await riskDoors.get(system, await system.tokenFor(userIds.lead), risk.id)).body as unknown as RiskRecordView;
    expect(asLead.counts).toEqual({
      people: asLead.people.length,
      issues: asLead.related.filter((record) => record.table === "issue").length,
      interactions: asLead.related.filter((record) => record.table === "interaction").length,
      history: asLead.history.length,
    });
    expect(asLead.counts.people).toBeGreaterThan(0);
    expect(asLead.riskActions).toEqual({ mayEdit: true, mayChangeOwner: true, mayClose: true, mayEscalate: true, mayClear: false, mayArchive: true, mayLink: true });
    const asReader = (await riskDoors.get(system, await system.tokenFor(userIds.execFull), risk.id)).body as unknown as RiskRecordView;
    expect(Object.values(asReader.riskActions)).toEqual(Array(7).fill(false));
    // The owner may change and escalate their own risk but may not delete it.
    const asOwner = (await riskDoors.get(system, await system.tokenFor(userIds.engagerOwner), risk.id)).body as unknown as RiskRecordView;
    expect([asOwner.riskActions.mayEscalate, asOwner.riskActions.mayArchive]).toEqual([true, false]);
  });

  it("fs_acc_08 a restricted read writes one access-log entry, and no content is sent when it cannot be written", async () => {
    const restricted = riskLayout().risks.find((risk) => risk.sensitivity === "restricted" && risk.scope === "network")!;
    const token = await system.tokenFor(riskLayout().userIds.lead);
    const requestId = "1f0f0000-0000-4000-8000-000000000030";
    expect((await riskDoors.get(system, token, restricted.id, requestId)).status).toBe(200);
    const logged = system.records.accessLogRows().filter((row) => JSON.stringify(row).includes(requestId) && JSON.stringify(row).includes(restricted.id));
    expect(logged).toHaveLength(1);
    system.records.setAccessLogWritable(false);
    try {
      const refused = await riskDoors.get(system, token, restricted.id);
      expect([refused.status, (refused.body as { type: string }).type]).toEqual([503, "urn:srih:problem:log_unavailable"]);
      expect(refused.text).not.toContain(restricted.title);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });

  it("fr_019 with the description hidden from a user, every clearing note is hidden too", async () => {
    const { userIds } = riskLayout();
    const admin = await system.tokenFor(userIds.admin);
    const view = (await callBackend(system, admin, "GET", "/api/v1/access/settings")).body as { settings: Record<string, string[]>; versions: Record<string, string> };
    const changed = await callBackend(system, admin, "PUT", "/api/v1/access/settings/access.hiddenFields", {
      body: { value: [...view.settings["access.hiddenFields"], "risk.description"] },
      headers: { "if-match": view.versions["access.hiddenFields"], "idempotency-key": "1f0f0000-0000-4000-8000-000000000031" },
    });
    expect(changed.status, changed.text).toBe(200);
    try {
      const cleared = laidRisk("RSK-TWICE");
      expect(cleared.history.some((line) => line.note !== null)).toBe(true);
      const body = (await riskDoors.get(system, await system.tokenFor(userIds.execFull), cleared.id)).body as unknown as RiskRecordView;
      expect(body.maskedFields).toEqual(["description", "note"]);
      expect(body.description).toBeNull();
      expect(body.history).toHaveLength(cleared.history.length);
      expect(body.history.map((line) => line.note)).toEqual(cleared.history.map(() => null));
    } finally {
      system.records.reset();
    }
  });

  it("fr_023 the settings hold the matrix, every risk category and role, and the two levels", async () => {
    const reply = await riskDoors.settings(system, await system.tokenFor(riskLayout().userIds.engagerGeneral));
    expect(reply.status).toBe(200);
    expect(riskContractErrors("RiskSettingsView", reply.body)).toEqual([]);
    const body = reply.body as unknown as RiskSettingsView;
    expect(body.matrix).toEqual(riskLayout().matrices.synthetic);
    expect(typeof body.matrixVersion).toBe("string");
    const planned = riskLayout().categories.filter((category) => category.parentId !== null);
    expect(body.categories.map((category) => [category?.name, category?.retired]).sort()).toEqual(planned.map((category) => [category.name, !category.active]).sort());
    expect(body.roles.some((role) => role.retired)).toBe(true);
    expect(body.levels).toEqual(["elt", "board"]);
  });

  it("fs_adm_02 F-014's category list holds no risk category", async () => {
    // F-034 CR-13 (D-13): retired values are the hub administrator's alone, so the list with retired values is read as
    // the administrator; any other caller gets 403.
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    const reply = await callBackend(system, token, "GET", "/api/v1/register/reference-values/category?includeRetired=true&pageSize=100");
    expect(reply.status).toBe(200);
    const names = (reply.body as { values: Array<{ name: string }> }).values.map((value) => value.name);
    for (const category of riskLayout().categories) expect(names).not.toContain(category.name);
  });
});
