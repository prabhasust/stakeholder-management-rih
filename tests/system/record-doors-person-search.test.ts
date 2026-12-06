// F-014 T025 (CR-F014-05 part B; FR-001): F-013's `searchRecords` finds a person by position title, branch, work email
// and work phone, as well as by name.
// ASSUMPTION: the pack holds no phone value (F-003 decision D-001: none until a fictional range is recorded), so the
// phone case writes one person's work phone in this run, through the register's update door, as a value that is all
// zeros and so is no one's number.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RECORD_DOOR_FIELDS } from "../../services/bff/src/records/record-door-fields";
import { searchDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, seedTable, userMayOpen } from "../support/register-doors";
import { factsOfSeed, mayDo, registerWrites } from "../support/register-writes";
import { seededUsers } from "../../data/synthetic/seeded-users";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const NEW_FIELDS = [
  { field: "positionTitle", column: "jobtitle" }, { field: "branch", column: "srih_branch" }, { field: "workEmail", column: "emailaddress1" },
] as const;
const ZERO_PHONE = "0000 0000";

/** An external person a user may open whose column holds a value, and that user. */
function personWith(column: string): { user: string; id: string; value: string } {
  for (const person of seedTable("contacts").filter((row) => row.row.statecode !== 1 && typeof row.row[column] === "string" && row.row[column] !== "")) {
    const user = seededUsers().map((seeded) => seeded.hubUserId).find((candidate) => userMayOpen(candidate, person));
    if (user) return { user, id: person.id, value: String(person.row[column]) };
  }
  throw new Error(`No seeded person the users may open has ${column}.`);
}

async function foundIds(token: string, keyword: string): Promise<string[]> {
  const reply = await searchDoor(system, token, "person", { keyword, fields: ["fullName"], pageSize: 100 });
  expect(reply.status, reply.text).toBe(200);
  return (reply.body.records as Array<{ id: string }>).map((record) => record.id);
}

describe("CR-F014-05 B F-013's person search reaches the work fields", () => {
  it("fr_001 the person table's searchable fields name the four work fields", () => {
    expect(RECORD_DOOR_FIELDS.person!.searchable).toEqual(expect.arrayContaining(["positionTitle", "branch", "workEmail", "workPhone"]));
  });

  it.each(NEW_FIELDS)("fr_001 a person is found by $field", async ({ column }) => {
    const { user, id, value } = personWith(column);
    expect(await foundIds(await system.tokenFor(user), value)).toContain(id);
  });

  it("fr_001 a person is found by work phone", async () => {
    const person = seedTable("contacts").find((row) => row.row.statecode !== 1 && row.row.srih_persontype !== "internal"
      && seededUsers().some((user) => userMayOpen(user.hubUserId, row) && mayDo(user.hubUserId, "edit", factsOfSeed(row))))!;
    const user = seededUsers().map((seeded) => seeded.hubUserId).find((candidate) => userMayOpen(candidate, person) && mayDo(candidate, "edit", factsOfSeed(person)))!;
    const token = await system.tokenFor(user);
    const page = await registerDoors.getPersonRecord(system, token, person.id);
    const changed = await registerWrites.updatePerson(system, token, person.id, { workPhone: ZERO_PHONE }, { version: page.body.version });
    expect(changed.status, changed.text).toBe(200);
    expect(await foundIds(token, ZERO_PHONE)).toContain(person.id);
  });
});
