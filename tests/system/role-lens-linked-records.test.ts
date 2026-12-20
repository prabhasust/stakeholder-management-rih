// T022 (TS-05; FR-004, FR-006, FS-REG-04, FS-DM-05, FS-ROL-01, FS 12 FR-55; CR-F015-02 part B): `listLinkedRecords` for a
// person and an organisation, through the started system.
// - Each user, subject and role choice of the answer key lists exactly the key's commitments, issues, risks and documents
//   (surfaces LS-01 and LS-03), and the count tiles are those lists' lengths (W-12).
// - The lens is applied before the 100-record cut: 101 records of one role give 100 listed and `more` true (RL-VOLUME-RECORDS).
// - An organisation of 301 people says its roll-up is not complete, with a role chosen (RL-VOLUME-PEOPLE).
// - Roles seen on the person page is unchanged by the lens, and for the item 8 person both numbers equal the key and differ.
// - Neither role chosen, a role of the wrong side, an id that is no role, a bad id and an extra parameter are 400; a record the
//   user may not open is 404; no token is 401.
// ASSUMPTION: the key's RL-MULTI-ROLE-PEOPLE entry holds timeline lists only (LS-02). Here its people are checked for what the key
// does not say but the rule does: a list under a role is never longer than the same list under "All contexts" for the same person.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadVolumeParameters, makeVolumePeople, makeVolumeRecords, volumePersonKey, volumeRecordKey } from "../../data/synthetic/role-lens-volume";
import { callBackend } from "../helpers/record-doors";
import { countEntryRun, entriesFor, expectEntriesRun, resetEntryCount } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hubUsers } from "../support/register-pack";
import { sweepProfilePath } from "../support/register-doors";
import { hubIdOfItem, hubIdOfRole, knowItems, lensOfChoice, organisationOfPersonItem } from "../support/role-lens-ids";
import { linkedIdsOf, listLinkedRecords, lensContractErrors, userOfProfile, type LinkedRecordsReply } from "../support/role-lens-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every entry of these cases holds LS-01 lists (and RL-ROLES-ON-TYPES also LS-03) for the user it names. */
const PERSON_CASES = ["RL-TWO-ROLES-MEETING", "RL-ROLES-SEEN-DIFF", "RL-MIXED-TYPE", "RL-THREE-ROLES", "RL-CLIENT-ROLES", "RL-RETIRED-ROLE", "RL-NO-LINK", "RL-SCOPE-SPREAD"];
const ORGANISATION_CASES = ["RL-ROLES-ON-TYPES"];

async function linkedFor(user: string, kind: "people" | "organisations", id: string, choice: { internalRole?: string; externalRole?: string }) {
  const reply = await listLinkedRecords(system, user, kind, id, lensOfChoice(choice));
  expect(reply.status, `${kind} ${id} ${JSON.stringify(choice)}: ${reply.text}`).toBe(200);
  expect(lensContractErrors("LinkedRecordsView", reply.body)).toEqual([]);
  return reply.body as unknown as LinkedRecordsReply;
}

describe("TS-05 the linked lists under a role are the key's (FR-004, FR-006)", () => {
  it("fr_004 each person page of the key lists exactly the key's records, with tiles equal to the lists", async () => {
    resetEntryCount();
    let compared = 0;
    const keyed = entriesFor(PERSON_CASES);
    for (const entry of keyed) {
      countEntryRun();
      const user = userOfProfile(entry.user);
      for (const surface of (entry.surfaces ?? []).filter((one) => one.surface === "LS-01")) {
        // The key's All contexts surface is the page's own read, not this door's (a lens is required here).
        if (surface.choice.internalRole === undefined && surface.choice.externalRole === undefined) continue;
        const view = await linkedFor(user, "people", hubIdOfItem(surface.subject!), surface.choice);
        const label = `${entry.caseKey} ${entry.user} ${surface.subject} ${JSON.stringify(surface.choice)}`;
        expect(linkedIdsOf(view).sort(), label).toEqual(surface.listed.map(hubIdOfItem).sort());
        for (const hidden of surface.mustNotAppear) expect(linkedIdsOf(view), `${label} must not show ${hidden}`).not.toContain(hubIdOfItem(hidden));
        expect({ commitments: view.linked.commitments.length, issues: view.linked.issues.length, risks: view.linked.risks.length }, `${label} tiles`).toEqual(surface.tileCounts);
        expect(view.rollUpComplete, label).toBe(true);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
    expectEntriesRun(PERSON_CASES);
  }, 600_000);

  it("fr_004 each organisation page of the key lists exactly the key's records over its people and units", async () => {
    let compared = 0;
    let entriesRun = 0;
    // RL-ROLES-ON-TYPES also holds the removed lists of two other users (LS-05): only the entries with LS-03 are read here.
    const keyed = entriesFor(ORGANISATION_CASES).filter((entry) => (entry.surfaces ?? []).some((one) => one.surface === "LS-03"));
    for (const entry of keyed) {
      entriesRun += 1;
      const user = userOfProfile(entry.user);
      for (const surface of entry.surfaces!.filter((one) => one.surface === "LS-03")) {
        if (surface.choice.internalRole === undefined && surface.choice.externalRole === undefined) continue;
        const view = await linkedFor(user, "organisations", organisationOfPersonItem(surface.subject!), surface.choice);
        const label = `${entry.caseKey} ${entry.user} ${surface.subject} ${JSON.stringify(surface.choice)}`;
        expect(linkedIdsOf(view).sort(), label).toEqual(surface.listed.map(hubIdOfItem).sort());
        expect({ commitments: view.linked.commitments.length, issues: view.linked.issues.length, risks: view.linked.risks.length }, `${label} tiles`).toEqual(surface.tileCounts);
        expect(view.rollUpComplete, label).toBe(surface.rollUpComplete ?? true);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
    expect(keyed.length, "the key's entries with an organisation page").toBeGreaterThan(0);
    expect(entriesRun, "entries run against the key's entries with an organisation page").toBe(keyed.length);
  }, 600_000);

  it("fr_004 a role never lists more than the person's All contexts lists, for the people who hold two or more roles", async () => {
    const entry = entriesFor(["RL-MULTI-ROLE-PEOPLE"])[0];
    const user = userOfProfile(entry.user);
    const people = [...new Set(entry.surfaces!.map((one) => one.subject!))];
    expect(people.length).toBeGreaterThanOrEqual(4);
    const token = await system.tokenFor(user);
    for (const person of people) {
      const all = await callBackend(system, token, "GET", `/api/v1/register/people/${hubIdOfItem(person)}`, {});
      expect(all.status).toBe(200);
      const body = all.body as { linked: LinkedRecordsReply["linked"] };
      const everything = new Set(linkedIdsOf({ linked: body.linked, rollUpComplete: true }));
      for (const role of ["Owner", "Regulator", "Policy setter"]) {
        const view = await linkedFor(user, "people", hubIdOfItem(person), { externalRole: role });
        for (const id of linkedIdsOf(view)) expect(everything.has(id), `${person} ${role} lists ${id} that All contexts does not`).toBe(true);
      }
    }
  }, 300_000);
});

describe("TS-05 the lens is applied before the 100-record cut (FR-004, NFR-001)", () => {
  it("fr_004 101 records of one role list 100 and say there are more; each one listed holds the role", async () => {
    const parameters = loadVolumeParameters();
    const volume = makeVolumeRecords(hubUsers(), parameters);
    system.records.addSeedRows(volume.items.map((item) => item.mockSeedForm));
    try {
      knowItems([{ itemId: "VOL-PERSON", mockSeedForm: volume.person.mockSeedForm }, ...volume.records.map((record, index) => ({ itemId: volumeRecordKey(index), mockSeedForm: record.mockSeedForm }))]);
      resetEntryCount();
      for (const entry of entriesFor(["RL-VOLUME-RECORDS"])) {
        countEntryRun();
        const surface = entry.surfaces![0];
        const view = await linkedFor(userOfProfile(entry.user), "people", hubIdOfItem("VOL-PERSON"), surface.choice);
        const volumeAll = [...surface.listed, ...surface.mustNotAppear].map(hubIdOfItem);
        // The key lists 100 and holds one back; the cut keeps 100 of the 101 and says more.
        expect(view.linked.issues).toHaveLength(surface.listed.length);
        expect(view.linked.more).toBe(surface.more);
        for (const id of linkedIdsOf(view)) expect(volumeAll).toContain(id);
        expect(new Set(linkedIdsOf(view)).size).toBe(surface.listed.length);
      }
      expectEntriesRun(["RL-VOLUME-RECORDS"]);
    } finally {
      system.records.reset();
    }
  }, 300_000);

  it("fr_004 a role no record of the person holds lists nothing and says no more, even where the person has 101 linked records", async () => {
    const volume = makeVolumeRecords(hubUsers());
    system.records.addSeedRows(volume.items.map((item) => item.mockSeedForm));
    try {
      knowItems([{ itemId: "VOL-PERSON", mockSeedForm: volume.person.mockSeedForm }]);
      const entry = entriesFor(["RL-VOLUME-RECORDS"])[0];
      const view = await linkedFor(userOfProfile(entry.user), "people", hubIdOfItem("VOL-PERSON"), { externalRole: "Owner" });
      expect(linkedIdsOf(view)).toEqual([]);
      expect(view.linked.more).toBeUndefined();
    } finally {
      system.records.reset();
    }
  }, 300_000);

  it("fr_006 an organisation of 301 people says its roll-up is not complete, with a role chosen", async () => {
    const parameters = loadVolumeParameters();
    const volume = makeVolumePeople(hubUsers(), parameters);
    system.records.addSeedRows(volume.items.map((item) => item.mockSeedForm));
    try {
      knowItems([{ itemId: "VOL-ORG", mockSeedForm: volume.organisation.mockSeedForm }, ...volume.people.map((person, index) => ({ itemId: volumePersonKey(index), mockSeedForm: person.mockSeedForm }))]);
      resetEntryCount();
      for (const entry of entriesFor(["RL-VOLUME-PEOPLE"])) {
        countEntryRun();
        const surface = entry.surfaces![0];
        const view = await linkedFor(userOfProfile(entry.user), "organisations", hubIdOfItem("VOL-ORG"), { externalRole: "Regulator" });
        expect(view.rollUpComplete).toBe(surface.rollUpComplete);
        expect(view.rollUpComplete).toBe(false);
        // The same page says so with no role chosen: the record read's flag is the same.
        const all = await callBackend(system, await system.tokenFor(userOfProfile(entry.user)), "GET", `/api/v1/register/organisations/${hubIdOfItem("VOL-ORG")}`, {});
        expect((all.body as { rollUpComplete: boolean }).rollUpComplete).toBe(false);
      }
      expectEntriesRun(["RL-VOLUME-PEOPLE"]);
    } finally {
      system.records.reset();
    }
  }, 300_000);
});

describe("TS-05 Roles seen is not touched by the lens (FR-006, FR-018 item 8)", () => {
  it("fr_006 both numbers of the item 8 person equal the key and differ; Roles seen is the same before and after a lens read", async () => {
    resetEntryCount();
    const entry = entriesFor(["RL-ROLES-SEEN-DIFF"])[0];
    countEntryRun();
    const diff = entry.rolesSeenVersusLens!;
    const user = userOfProfile(entry.user);
    const token = await system.tokenFor(user);
    const personId = hubIdOfItem(diff.person);
    const roleId = hubIdOfRole(diff.role);
    const page = async () => (await callBackend(system, token, "GET", `/api/v1/register/people/${personId}`, {})).body as { rolesSeen: Array<{ roleId: string; count: number }> };
    const before = await page();
    await linkedFor(user, "people", personId, { externalRole: diff.role });
    const after = await page();
    expect(after.rolesSeen).toEqual(before.rolesSeen);
    expect(before.rolesSeen.find((seenRole) => seenRole.roleId === roleId)?.count).toBe(diff.rolesSeenCount);
    expect(diff.lensListed).not.toBe(diff.rolesSeenCount);
    expectEntriesRun(["RL-ROLES-SEEN-DIFF"]);
  });

  it("fr_006 the person page's own read takes no lens: a lens parameter there is 400", async () => {
    const entry = entriesFor(["RL-ROLES-SEEN-DIFF"])[0];
    const token = await system.tokenFor(userOfProfile(entry.user));
    const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${hubIdOfItem(entry.rolesSeenVersusLens!.person)}?externalRole=${hubIdOfRole("Regulator")}`, {});
    expect(reply.status).toBe(400);
  });
});

describe("TS-05 the input and the record are checked (FR-004)", () => {
  const entry = () => entriesFor(["RL-TWO-ROLES-MEETING"])[0];
  const person = () => hubIdOfItem(entry().surfaces![0].subject!);

  it("fr_004 neither role chosen is 400 naming internalRole", async () => {
    const reply = await listLinkedRecords(system, userOfProfile(entry().user), "people", person(), {});
    expect(reply.status).toBe(400);
    expect(reply.text).toContain("internalRole");
  });

  it("fr_004 a role of the wrong side, an id that is no role and a bad id are 400 naming the parameter", async () => {
    const user = userOfProfile(entry().user);
    const wrongSide = await listLinkedRecords(system, user, "people", person(), { internalRole: hubIdOfRole("Regulator") });
    expect(wrongSide.status).toBe(400);
    expect(wrongSide.text).toContain("internalRole");
    const noRole = await listLinkedRecords(system, user, "people", person(), { externalRole: "5eed0000-0000-4000-8000-00000000dead" });
    expect(noRole.status).toBe(400);
    expect(noRole.text).toContain("externalRole");
    const badId = await listLinkedRecords(system, user, "people", "not-an-id", { externalRole: hubIdOfRole("Regulator") });
    expect(badId.status).toBe(400);
    const badKind = await callBackend(system, await system.tokenFor(user), "GET", `/api/v1/register/things/${person()}/linked-records?externalRole=${hubIdOfRole("Regulator")}`, {});
    expect(badKind.status).toBe(400);
    const extra = await callBackend(system, await system.tokenFor(user), "GET", `/api/v1/register/people/${person()}/linked-records?externalRole=${hubIdOfRole("Regulator")}&view=card`, {});
    expect(extra.status).toBe(400);
  });

  it("fr_004 a person that is missing is 404, and a request with no token is 401", async () => {
    const user = userOfProfile(entry().user);
    const missing = await listLinkedRecords(system, user, "people", "5eed0000-0000-4000-8000-00000000dead", { externalRole: hubIdOfRole("Regulator") });
    expect(missing.status).toBe(404);
    const noToken = await callBackend(system, "", "GET", `/api/v1/register/people/${person()}/linked-records?externalRole=${hubIdOfRole("Regulator")}`, {});
    expect(noToken.status).toBe(401);
  });
});
