// F-031 T043 (TS-08; FR-004, FS-DQ-02, NFR-DAT-08, NFR-MNT-01, FS-ADM-01): a new external person or organisation gets a review date
// of today (the Canberra day) plus the period the administrator set: 6 months for a person or organisation. After the administrator
// changes the period through F-034's doors the next create uses it and earlier dates are unchanged. An issue has no review date. When
// the setting cannot be read the create succeeds with no date and the record says "No review date" (A-10). The position period (3 months) is
// tested through recertify (T044). A position's create is not tested: no position create door exists (FR-004 position create is carried to F-022, T124).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { nextReviewDateFrom } from "../../packages/data-quality-rules";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, recordsWorldOf, seededAdministrator } from "../support/admin-doors";
import { expectWriteFaults } from "../support/data-quality-faults";
import { keyCase, keyUser } from "../support/data-quality-key";
import { readQuality } from "../support/data-quality-steward";
import { creationScopeOf, mayDo, newOrganisationBody, newPersonBody, organisationUserMayOpen, proposedFacts, registerWrites, storedOrganisation, storedPerson } from "../support/register-writes";
import { sweepProfilePath } from "../support/register-doors";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const PERSON_KEY = "review.months.personAndOrganisation";
const admin = () => seededAdministrator();

/** A seeded user who may create an external person and an organisation in their own scope. */
function creator(): string {
  const found = seededUsers().find((user) => {
    const { scope, sensitivity } = creationScopeOf(user.hubUserId);
    return mayDo(user.hubUserId, "create", proposedFacts("person", scope, sensitivity, user.hubUserId))
      && mayDo(user.hubUserId, "create", proposedFacts("organisation", scope, sensitivity, user.hubUserId))
      && organisationUserMayOpen(user.hubUserId, scope) !== undefined;
  });
  if (found === undefined) throw new Error("No seeded user may create a person and an organisation.");
  return found.hubUserId;
}

async function createPersonAs(hubUserId: string): Promise<string> {
  const { scope, sensitivity } = creationScopeOf(hubUserId);
  const organisation = organisationUserMayOpen(hubUserId, scope)!;
  const reply = await registerWrites.createPerson(system, await system.tokenFor(hubUserId), newPersonBody(organisation.id, scope, sensitivity));
  expect(reply.status, reply.text).toBe(201);
  return String(reply.body.id);
}

async function createOrganisationAs(hubUserId: string): Promise<string> {
  const { scope, sensitivity } = creationScopeOf(hubUserId);
  const reply = await registerWrites.createOrganisation(system, await system.tokenFor(hubUserId), newOrganisationBody(organisationUserMayOpen(hubUserId, scope)!, scope, sensitivity));
  expect(reply.status, reply.text).toBe(201);
  return String(reply.body.id);
}

const today = () => canberraDateOf(new Date());
const dateOf = (stored: Record<string, unknown> | undefined) => String(stored?.nextReviewDate ?? "").slice(0, 10);

async function setMonths(months: number): Promise<void> {
  const token = await system.tokenFor(admin().hubUserId);
  const listed = await adminDoors.listAdminSettings(system, token);
  const version = listed.body.settings.find((setting: { key: string }) => setting.key === PERSON_KEY).version;
  expect((await adminDoors.changeAdminSetting(system, token, PERSON_KEY, months, { version })).status).toBe(200);
}

describe("TS-08 the review date on create (FR-004)", () => {
  it("fr_004 a new external person and a new organisation get today plus 6 months", async () => {
    const user = creator();
    const personId = await createPersonAs(user);
    const organisationId = await createOrganisationAs(user);
    expect(dateOf(storedPerson(system, personId))).toBe(nextReviewDateFrom(today(), 6));
    expect(dateOf(storedOrganisation(system, organisationId))).toBe(nextReviewDateFrom(today(), 6));
  }, 60_000);

  it("fr_004 after the administrator changes the period the next create uses it and earlier dates are unchanged", async () => {
    const user = creator();
    const earlier = await createPersonAs(user);
    const earlierDate = dateOf(storedPerson(system, earlier));
    await setMonths(4);
    try {
      const later = await createPersonAs(user);
      expect(dateOf(storedPerson(system, later))).toBe(nextReviewDateFrom(today(), 4));
      expect(dateOf(storedOrganisation(system, await createOrganisationAs(user)))).toBe(nextReviewDateFrom(today(), 4));
      expect(dateOf(storedPerson(system, earlier)), "an earlier date is not moved by the setting").toBe(earlierDate);
    } finally {
      await setMonths(6);
    }
  }, 90_000);

  it("fr_004 an issue has no review date", async () => {
    const issue = keyCase("DQ-NO-STEWARD-5");
    const reply = await readQuality(system, await system.tokenFor(keyUser("leadA")), "issue", issue.recordId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.nextReviewDate).toBeNull();
    expect(reply.body.reviewState).toBe("none");
  });

  it("nfr_mnt_01 when the period cannot be read the create succeeds with no date and the record says so (A-10)", async () => {
    const world = recordsWorldOf(system);
    const original = (await storedSettingRows(world, admin()))[PERSON_KEY].value;
    await writeSettingRow(world, admin(), PERSON_KEY, "not a number");
    try {
      const user = creator();
      const id = await createPersonAs(user);
      expect(storedPerson(system, id)?.nextReviewDate ?? null, "no guessed date").toBeNull();
      const seen = await readQuality(system, await system.tokenFor(user), "person", id);
      expect(seen.status, seen.text).toBe(200);
      expect(seen.body.nextReviewDate).toBeNull();
      expect(seen.body.reviewState).toBe("none");
    } finally {
      await writeSettingRow(world, admin(), PERSON_KEY, original);
    }
  }, 60_000);
});

describe("TS-08 the fault clause (TS-45)", () => {
  it("fr_004 under the store faults a create gives 429 or 503 and no record is half made", async () => {
    const user = creator();
    const { scope, sensitivity } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope)!;
    const body = newPersonBody(organisation.id, scope, sensitivity);
    const call = async (on: StartedSystem) => registerWrites.createPerson(on, await on.tokenFor(user), body);
    await expectWriteFaults(call, system, "createPerson", async () => {
      const healthy = await call(system);
      expect(healthy.status, "after the faults the same create works once").toBe(201);
    });
  }, 300_000);
});
