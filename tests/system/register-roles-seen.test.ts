// F-014 T023 (TS-20; FR-016, FS-REG-04, FS-DM-05, BRU-03): Roles seen on the started system. A person's roles are
// never stored on the person (decision D2): they are worked out from the links of interactions the user may open.
// - For each Roles seen case of the register answer key, the page shows the key's roles, counts and last dates.
// - A link on a draft interaction, and a link the user may not open, are not counted (REG-4-3, REG-4-4): the key's
//   cases for them hold no such role, and the page equals the key.
// - A new link with a role the person did not show appears in Roles seen, and the person record is not changed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  isArchived, keyEntries, onRunDay, registerDoors, seedRow, seedTable, sweepProfilePath, userMayOpen,
} from "../support/register-doors";
import { usersWithRoles } from "../support/register-owners";
import { removeRoleLensRows } from "../support/f015-role-lens-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type ShownRole = { roleId: string; count: number; lastDate: string; retired: boolean };
const shownRoles = (body: { rolesSeen: ShownRole[] }) =>
  body.rolesSeen.map(({ roleId, count, lastDate, retired }) => ({ roleId, count, lastDate, retired })).sort((a, b) => a.roleId.localeCompare(b.roleId));

describe("TS-20 Roles seen (FR-016)", () => {
  it("fr_016 each Roles seen case, as each of its users, equals the key; draft and hidden links are not counted", async () => {
    const entries = keyEntries().filter((entry) => entry.rolesSeen !== undefined);
    // The key plants both cases that must not count (FR-030 item 4).
    expect(entries.map((entry) => entry.caseId)).toEqual(expect.arrayContaining(["REG-4-3", "REG-4-4"]));
    for (const entry of entries) {
      const person = seedRow(entry.rolesSeen!.person)!;
      if (!userMayOpen(entry.seededUser, person)) continue; // the page is a 404 for this user (TS-06 checks it)
      const reply = await registerDoors.getPersonRecord(system, await system.tokenFor(entry.seededUser), person.id);
      expect(reply.status, `${entry.caseId} ${entry.seededUser}`).toBe(200);
      const expected = entry.rolesSeen!.roles.map((role) => ({ ...role, lastDate: onRunDay(role.lastDate) })).sort((a, b) => a.roleId.localeCompare(b.roleId));
      expect(shownRoles(reply.body), `${entry.caseId} ${entry.seededUser}`).toEqual(expected);
    }
  }, 120_000);

  it("fr_016 a new link with a new role shows in Roles seen, and the person record is not changed", async () => {
    // F-015 (FR-018) gives the first person every active stakeholder role on its added links, so no role would be new. The check is
    // of F-014's own rows: F-015's rows are taken out of the run first (tests/support/f015-role-lens-rows.ts).
    removeRoleLensRows(system.records);
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    const person = seedTable("contacts").find((row) => !isArchived(row) && row.row.srih_persontype !== "internal" && userMayOpen(lead, row))!;
    const before = await registerDoors.getPersonRecord(system, token, person.id);
    expect(before.status, before.text).toBe(200);
    const shownBefore = new Set((before.body.rolesSeen as ShownRole[]).map((role) => role.roleId));
    const newRole = seedTable("srih_roles").find((row) => row.row.srih_side === "stakeholder" && row.row.srih_active !== false && !shownBefore.has(row.id));
    expect(newRole, "an active stakeholder role the person does not show yet").toBeDefined();
    const internalPerson = seedTable("contacts").find((row) => row.row.srih_persontype === "internal" && userMayOpen(lead, row))!;
    const clientRole = seedTable("srih_roles").find((row) => row.row.srih_side === "client" && row.row.srih_active !== false)!;
    const storedBefore = system.records.readRow("contacts", person.id);

    // Through the records mock as the lead: a meeting in the person's scope, the two links RS-05 needs, then confirmed.
    const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    const tokens = (system.recordsMock.run as unknown as { tokens: Record<string, string> }).tokens;
    const context = (): CallContext => ({ identity: { kind: "signed-in", reference: lead }, userToken: tokens[lead], requestContext: createRequestContext() });
    const meeting = await connector.createRecord(context(), "interaction", {
      subject: "Synthetic meeting", interactionType: "meeting", occurredAt: new Date().toISOString(), status: "draft",
      scope: String(person.record.scope), sensitivity: "general", responsiblePerson: lead,
    });
    expect(meeting.status, JSON.stringify(meeting)).toBe("success");
    if (meeting.status !== "success") return;
    for (const [linked, role] of [[person.id, newRole!.id], [internalPerson.id, clientRole.id]]) {
      const link = await connector.createRecord(context(), "link", { person: linked, artefact: `interaction:${meeting.value.id}`, role, roleSource: "user" });
      expect(link.status, JSON.stringify(link)).toBe("success");
    }
    const confirmed = await connector.updateRecord(context(), "interaction", meeting.value.id, meeting.value.version, { status: "confirmed" });
    expect(confirmed.status, JSON.stringify(confirmed)).toBe("success");

    const after = await registerDoors.getPersonRecord(system, token, person.id);
    const added = (after.body.rolesSeen as ShownRole[]).find((role) => role.roleId === newRole!.id);
    expect(added, "the new role shows").toBeDefined();
    expect(added!.count).toBe(1);
    // 0 edits to the person: the stored row is exactly as it was.
    expect(system.records.readRow("contacts", person.id)).toEqual(storedBefore);
    system.records.reset();
  });
});
