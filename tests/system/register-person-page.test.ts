// F-014 T015 (TS-06; FR-003, FR-005, FR-014, FR-016, FR-020, FS-REG-09): `getPersonRecord` on the started system, as each seeded
// user of the register answer key. The page's sections equal the key: the organisation shown is the nearest one the
// user may open, the linked commitments, issues, risks and documents are the key's, each with its stored status or its
// document type and date, with no "open" filter; Roles seen is the key's; there is no timeline or assessment section. A
// person the key says the user may not open is the same 404 as a random id.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { getAs, holders as relationshipHolders } from "../support/relationship-key";
import {
  keyEntries, onRunDay, problemWithoutRequestId, registerContractErrors, registerDoors, seedRow, seedTable, userMayOpen, type KeyEntry,
} from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isPerson = (id: string) => seedTable("contacts").some((row) => row.id === id);
const personRecordEntries = () => keyEntries().filter((entry) => entry.record !== undefined && isPerson(entry.record.id));

async function openPage(entry: KeyEntry, id: string) {
  return registerDoors.getPersonRecord(system, await system.tokenFor(entry.seededUser), id);
}

describe("TS-06 the person page (FR-003)", () => {
  it("fr_003 the key holds person records to compare, including one the user may not open", () => {
    expect(personRecordEntries().length).toBeGreaterThan(0);
    expect(personRecordEntries().some((entry) => entry.record!.found === false)).toBe(true);
  });

  it("fr_003 for each key person record and seeded user, the page is valid and its sections equal the key", async () => {
    for (const entry of personRecordEntries().filter((candidate) => candidate.record!.found !== false)) {
      const label = `${entry.caseId} ${entry.seededUser}`;
      const reply = await openPage(entry, entry.record!.id);
      expect(reply.status, label).toBe(200);
      expect(registerContractErrors("PersonRecordView", reply.body), label).toEqual([]);
      const page = reply.body;
      expect(page.organisation?.id ?? null, `${label} organisation`).toBe(entry.record!.visibleOrganisation ?? null);
      for (const list of ["commitments", "issues", "risks", "documents"] as const) {
        expect((page.linked[list] as Array<{ id: string }>).map((row) => row.id).sort(), `${label} ${list}`).toEqual([...entry.record![list]].sort());
      }
    }
  }, 120_000);

  it("fr_003 linked commitments, issues and risks carry their stored status; documents carry type and date", async () => {
    for (const entry of personRecordEntries().filter((candidate) => candidate.record!.found !== false)) {
      const page = (await openPage(entry, entry.record!.id)).body;
      for (const list of ["commitments", "issues", "risks"] as const) {
        for (const row of page.linked[list]) expect(Object.hasOwn(row, "status"), `${entry.caseId} ${list}`).toBe(true);
      }
      for (const row of page.linked.documents) {
        expect(Object.hasOwn(row, "documentType"), entry.caseId).toBe(true);
        expect(Object.hasOwn(row, "documentDate"), entry.caseId).toBe(true);
      }
    }
  }, 120_000);

  // F-025 T055 (CR-F025-03 part B) changed this test. The register's page body still has no timeline or assessment section: the
  // assessments are F-025's own door, which the page's "Latest assessment" section reads. That door gives a holder of the column
  // profile the assessments and a caller without it `assessmentAccess: false` with nothing else.
  it("fr_003 the page body has no timeline or assessment; the assessments come from F-025's door, for a holder only", async () => {
    const entry = personRecordEntries().find((candidate) => candidate.record!.found !== false)!;
    const page = (await openPage(entry, entry.record!.id)).body as Record<string, unknown>;
    for (const section of ["timeline", "assessment", "latestAssessment"]) expect(Object.hasOwn(page, section), section).toBe(false);
    const assessments = await getAs(system, entry.seededUser, `/people/${entry.record!.id}/assessments`);
    expect(assessments.status).toBe(200);
    expect(assessments.body.assessmentAccess, "access follows the column profile").toBe(relationshipHolders().includes(entry.seededUser));
    if (!assessments.body.assessmentAccess) expect(assessments.body.latest ?? null).toBeNull();
  });

  it("fr_016 Roles seen on the page equals the key for each Roles seen entry", async () => {
    const entries = keyEntries().filter((entry) => entry.rolesSeen !== undefined);
    for (const entry of entries) {
      const reply = await openPage(entry, entry.rolesSeen!.person);
      // A case may name a user who may not open the person (REG-4-4, other-scope link): the key then holds no role,
      // and the page is the same 404 as a random id, so nothing about the person reaches that user (FR-002).
      if (!userMayOpen(entry.seededUser, seedRow(entry.rolesSeen!.person)!)) {
        expect(entry.rolesSeen!.roles, `${entry.caseId} ${entry.seededUser} key`).toEqual([]);
        const random = await openPage(entry, randomUUID());
        expect(reply.status, `${entry.caseId} ${entry.seededUser}`).toBe(404);
        expect(problemWithoutRequestId(reply.body), `${entry.caseId} ${entry.seededUser}`).toEqual(problemWithoutRequestId(random.body));
        continue;
      }
      expect(reply.status, entry.caseId).toBe(200);
      const shown = (reply.body.rolesSeen as Array<{ roleId: string; count: number; lastDate: string; retired: boolean }>)
        .map(({ roleId, count, lastDate, retired }) => ({ roleId, count, lastDate, retired }))
        .sort((a, b) => a.roleId.localeCompare(b.roleId));
      // The key's dates are at the pack's day T; the started store shows them moved to the run day.
      const expected = [...entry.rolesSeen!.roles].map((role) => ({ ...role, lastDate: onRunDay(role.lastDate) }))
        .sort((a, b) => a.roleId.localeCompare(b.roleId));
      expect(shown, `${entry.caseId} ${entry.seededUser}`).toEqual(expected);
    }
  }, 120_000);

  it("fs_acc_04 a person the user may not open is the same 404 as a random id", async () => {
    for (const entry of personRecordEntries().filter((candidate) => candidate.record!.found === false)) {
      const hidden = await openPage(entry, entry.record!.id);
      const missing = await openPage(entry, randomUUID());
      expect(hidden.status, entry.caseId).toBe(404);
      expect(missing.status, entry.caseId).toBe(404);
      expect(problemWithoutRequestId(hidden), entry.caseId).toEqual(problemWithoutRequestId(missing));
    }
  }, 120_000);

  it("fr_014 an internal person's page shows no owners and names its responsible person", async () => {
    const internal = seedTable("contacts").find((row) => row.row.srih_persontype === "internal");
    expect(internal, "the seed holds an internal person").toBeDefined();
    const entry = personRecordEntries()[0];
    const reply = await openPage(entry, internal!.id);
    expect(reply.status).toBe(200);
    expect(Object.hasOwn(reply.body, "owners")).toBe(false);
    expect(reply.body.responsiblePerson?.id ?? null).toBe(internal!.row._srih_hubuser_value ?? null);
  });
});
