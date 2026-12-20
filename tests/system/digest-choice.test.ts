// F-031 T085 (TS-33; FR-021, FS-ADM-01, NFR-MNT-01; DEC-F031-19): a user's own digest channel and day. A user saves them and reads them back.
// A user who never chose reads the defaults (Teams, Monday 07:00). No user reads or changes another's row: the door has no user in its path or
// body, and a body that names one is refused. Two saves in a row: the second wins, with no If-Match and no version. A user without a business
// role is refused. The administrator changes the defaults through F-034's doors and they read back. The fault clause.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, seededAdministrator } from "../support/admin-doors";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectProblem, expectReadFaults, expectWriteFaults } from "../support/data-quality-faults";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const PATH = "/api/v1/me/digest-choice";
const BUSINESS_ROLES = ["engager", "relationship_owner", "data_steward", "se_lead", "approver", "executive"];
const businessUsers = () => seededUsers().filter((user) => user.roles.some((role) => BUSINESS_ROLES.includes(role)));
const choiceRowsOf = (hubUserId: string) => system.records.readRows("srih_digestchoices").filter((row) => row._srih_user_value === hubUserId);

const read = async (hubUserId: string): Promise<DoorReply> => callBackend(system, await system.tokenFor(hubUserId), "GET", PATH);
const save = async (hubUserId: string, body: unknown, key: string | null = randomUUID()): Promise<DoorReply> =>
  callBackend(system, await system.tokenFor(hubUserId), "PUT", PATH, { body, headers: key === null ? {} : { "idempotency-key": key } });

/** A user who has never chosen: the seed holds a few choices (DQ-CHOICE-*), and the rest of the business users hold none. */
const userWithNoChoice = () => businessUsers().find((user) => choiceRowsOf(user.hubUserId).length === 0)!;

describe("TS-33 reading the choice in force (FR-021)", () => {
  it("fr_021 a user who never chose reads the defaults: Teams, Monday, 07:00, and chosen false", async () => {
    const user = userWithNoChoice();
    const reply = await read(user.hubUserId);
    expect(reply.status, reply.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DigestChoiceView", reply.body)).toEqual([]);
    expect(reply.body).toEqual({ channel: "teams", day: "monday", time: "07:00", chosen: false });
  });

  it("fr_021 a user with a seeded choice reads it, and chosen true", async () => {
    const seeded = businessUsers().find((user) => choiceRowsOf(user.hubUserId).length === 1)!;
    const row = choiceRowsOf(seeded.hubUserId)[0];
    const reply = await read(seeded.hubUserId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ channel: row.srih_channel, day: row.srih_day, chosen: true });
  });
});

describe("TS-33 saving the choice (FR-021, DEC-F031-19)", () => {
  it("fr_021 a user saves a channel and a day and reads them back; only their own row is made", async () => {
    const user = userWithNoChoice();
    const other = businessUsers().find((one) => one.hubUserId !== user.hubUserId && choiceRowsOf(one.hubUserId).length === 0)!;
    const otherBefore = await read(other.hubUserId);
    const saved = await save(user.hubUserId, { channel: "email", day: "friday" });
    expect(saved.status, saved.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DigestChoiceView", saved.body)).toEqual([]);
    expect(saved.body).toEqual({ channel: "email", day: "friday", time: "07:00", chosen: true });
    expect((await read(user.hubUserId)).body).toEqual(saved.body);
    expect(choiceRowsOf(user.hubUserId).length, "one row, made for the user").toBe(1);
    expect((await read(other.hubUserId)).body, "another user's choice is untouched").toEqual(otherBefore.body);
  });

  it("nfr_mnt_01 two saves in a row: the second wins, with no If-Match and no version in the reply, and still one row", async () => {
    const user = userWithNoChoice();
    expect((await save(user.hubUserId, { channel: "email", day: "tuesday" })).status).toBe(200);
    const second = await save(user.hubUserId, { channel: "teams", day: "wednesday" });
    expect(second.status, second.text).toBe(200);
    expect(second.body).not.toHaveProperty("version");
    expect((await read(user.hubUserId)).body).toMatchObject({ channel: "teams", day: "wednesday", chosen: true });
    expect(choiceRowsOf(user.hubUserId).length).toBe(1);
  });

  it("fr_021 a body that names a user, a version, a row or anything else undeclared is refused, and no row changes", async () => {
    const [user, other] = businessUsers();
    const before = JSON.stringify(system.records.readRows("srih_digestchoices"));
    for (const extra of [{ user: other.hubUserId }, { version: "1" }, { id: randomUUID() }]) {
      const reply = await save(user.hubUserId, { channel: "teams", day: "monday", ...extra });
      expectProblem(reply, 400, ["bad_request"], JSON.stringify(Object.keys(extra)));
    }
    expect(JSON.stringify(system.records.readRows("srih_digestchoices")), "nothing was written").toBe(before);
  });

  it("fr_021 a channel or day outside the lists, a missing property and a non-object are each refused", async () => {
    const user = userWithNoChoice();
    for (const body of [{ channel: "sms", day: "monday" }, { channel: "teams", day: "someday" }, { channel: "teams" }, { day: "monday" }, "teams", null, []]) {
      expectProblem(await save(user.hubUserId, body), 400, ["bad_request"], JSON.stringify(body));
    }
  });

  it("fr_021 a save with no Idempotency-Key is refused", async () => {
    expectProblem(await save(userWithNoChoice().hubUserId, { channel: "teams", day: "monday" }, null), 400, ["bad_request"], "no key");
  });

  it("fr_021 the same key sent twice is served once: the second send gets the first reply and writes nothing more", async () => {
    const user = userWithNoChoice();
    const key = randomUUID();
    const first = await save(user.hubUserId, { channel: "email", day: "thursday" }, key);
    const rowBefore = JSON.stringify(choiceRowsOf(user.hubUserId));
    const again = await save(user.hubUserId, { channel: "email", day: "thursday" }, key);
    expect(again.status).toBe(first.status);
    expect(again.body).toEqual(first.body);
    expect(JSON.stringify(choiceRowsOf(user.hubUserId)), "the row is as the first send left it").toBe(rowBefore);
  });
});

describe("TS-33 who may use the choice (FR-016)", () => {
  it("fr_016 a user without a business role is refused on both doors, with no choice named", async () => {
    const without = seededUsers().filter((user) => !user.roles.some((role) => BUSINESS_ROLES.includes(role)));
    expect(without.length, "the seed holds users without a business role").toBeGreaterThan(0);
    for (const user of without) {
      expectProblem(await read(user.hubUserId), 403, ["not_allowed", "action_not_allowed"], `${user.roles.join("+")} read`);
      expectProblem(await save(user.hubUserId, { channel: "teams", day: "monday" }), 403, ["not_allowed", "action_not_allowed"], `${user.roles.join("+")} save`);
    }
  }, 120_000);

  it("fr_021 every business role can save its own choice", async () => {
    for (const role of BUSINESS_ROLES) {
      const user = businessUsers().find((one) => one.roles.includes(role));
      if (user === undefined) continue;
      const reply = await save(user.hubUserId, { channel: "teams", day: "monday" });
      expect(reply.status, `${role}: ${reply.text}`).toBe(200);
    }
  }, 120_000);
});

describe("TS-33 the defaults the administrator sets (FS-ADM-01)", () => {
  it("fs_adm_01 a changed default day and default channel are read back by a user who never chose, with no release", async () => {
    const admin = await system.tokenFor(seededAdministrator().hubUserId);
    const listed = await adminDoors.listAdminSettings(system, admin);
    const versionOf = (key: string) => listed.body.settings.find((setting: { key: string }) => setting.key === key).version;
    const day = await adminDoors.changeAdminSetting(system, admin, "notification.digest.dayAndTime", { day: "thursday", time: "08:30" }, { version: versionOf("notification.digest.dayAndTime") });
    expect(day.status, day.text).toBe(200);
    const channel = await adminDoors.changeAdminSetting(system, admin, "notification.digest.defaultChannel", "email", { version: versionOf("notification.digest.defaultChannel") });
    expect(channel.status, channel.text).toBe(200);
    const reply = await read(userWithNoChoice().hubUserId);
    expect(reply.body).toEqual({ channel: "email", day: "thursday", time: "08:30", chosen: false });
  });
});

describe("TS-33 the fault clause", () => {
  it("nfr_001 the read gives a refusal under each fault, and the save changes nothing under any of them", async () => {
    const user = businessUsers().find((one) => choiceRowsOf(one.hubUserId).length === 0)!;
    await expectReadFaults(async (target) => callBackend(target, await target.tokenFor(user.hubUserId), "GET", PATH), system, "getDigestChoice", (reply) => expect(reply.status).toBe(200));
    const before = JSON.stringify(system.records.readRows("srih_digestchoices"));
    await expectWriteFaults(
      async (target) => callBackend(target, await target.tokenFor(user.hubUserId), "PUT", PATH, { body: { channel: "email", day: "sunday" }, headers: { "idempotency-key": randomUUID() } }),
      system, "changeDigestChoice", async () => { expect(JSON.stringify(system.records.readRows("srih_digestchoices"))).toBe(before); },
    );
  }, 300_000);
});
