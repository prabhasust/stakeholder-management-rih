// A user without capture is refused at every capture door, and no mailbox or calendar is read for them (TS-10;
// FR-040, FS-ACC-01, FS-ACC-02). The document list of an interaction is not one of the 15: it follows the
// interaction's own rule.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureCase } from "../support/capture-answer-key";
import { CAPTURE_DOOR_CALLS, callCaptureDoor } from "../support/capture-doors";

const CAPTURE_ONLY_DOORS = CAPTURE_DOOR_CALLS.filter((door) => door.path.startsWith("/api/v1/capture/"));
const REFUSAL = { type: "urn:srih:problem:not_allowed", field: "capture", detail: "Capture is not part of your role." };

function only(role: string): SeededUser {
  const found = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === role);
  if (!found) throw new Error(`No seeded user holds ${role} alone.`);
  return found;
}

/** A user whose role may create interactions but who belongs to no team. */
function userWithNoTeam(): SeededUser {
  const found = seededUsers().find((user) => user.roles.includes("relationship_owner") && user.scopes.length === 0);
  if (!found) throw new Error("No seeded relationship owner is without a team scope.");
  return found;
}

const REFUSED_USERS: ReadonlyArray<[string, () => SeededUser]> = [
  ["Executive", () => only("executive")],
  ["Approver", () => only("approver")],
  ["Compliance Reviewer", () => only("compliance_reviewer")],
  ["Hub Administrator", () => only("hub_administrator")],
  ["Support Admin", () => only("support_admin")],
  ["a user with no team scope", userWithNoTeam],
];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const mailCalls = () => system.outlook.mail.mock.requestLog(system.outlook.mail.runId).length;
const calendarCalls = () => system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId).length;

describe("TS-10 capture is refused to a user without it", () => {
  it.each(REFUSED_USERS)("fr_040 %s is refused 403 at all 15 capture doors, logged, with no mail or calendar call", async (_name, user) => {
    const token = await system.tokenFor(user().hubUserId);
    const before = { mail: mailCalls(), calendar: calendarCalls() };
    const answers: Record<string, unknown> = {};
    const unlogged: string[] = [];
    for (const door of CAPTURE_ONLY_DOORS) {
      const reply = await callCaptureDoor(system, token, door);
      answers[door.operationId] = { status: reply.status, ...reply.body };
      if (!system.records.accessLogRows().some((row) => row.srih_requestid === reply.requestId)) unlogged.push(door.operationId);
    }
    expect(CAPTURE_ONLY_DOORS).toHaveLength(15);
    for (const door of CAPTURE_ONLY_DOORS) expect(answers[door.operationId], door.operationId).toMatchObject({ status: 403, ...REFUSAL });
    expect(unlogged).toEqual([]);
    expect({ mail: mailCalls(), calendar: calendarCalls() }).toEqual(before);
  });

  it("fr_040 the seeded user without capture (CAP-C13) is refused the inbox", async () => {
    const seeded = captureCase("CAP-C13-user-without-capture-role").users;
    expect(seeded.length).toBeGreaterThan(0);
    for (const user of seeded) {
      const reply = await callCaptureDoor(system, await system.tokenFor(user.userId), CAPTURE_ONLY_DOORS[3]);
      expect({ status: reply.status, ...reply.body }).toMatchObject({ status: 403, ...REFUSAL });
    }
  });
});
