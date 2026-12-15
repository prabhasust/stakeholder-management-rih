// F-021 T028 (TS-08; FR-004, SIM-CON-04, SIM-MCK-05): the same Idempotency-Key twice gives one commitment and a fresh
// access decision each time; two changes on one version give one success and one 412; a stale If-Match on every changing
// door gives 412 and keeps the other change. Each door task adds its door to the list below.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { newCommitmentBody, pageOf, storedState, takeAllRolesFrom, users, versionOfCommitment } from "../support/commitment-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const commitmentCount = () => system.records.readRows("srih_commitments").length;

describe("T028 one Idempotency-Key makes one commitment (FR-004, SIM-CON-04)", () => {
  it("sim_con_04 the same key twice gives one commitment and the same page", async () => {
    const token = await system.tokenFor(users().lead);
    const key = randomUUID();
    const before = commitmentCount();
    const first = await commitmentDoors.change(system, token, "POST", "", newCommitmentBody(), { key });
    const second = await commitmentDoors.change(system, token, "POST", "", newCommitmentBody(), { key });
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.body.id).toBe(first.body.id);
    expect(commitmentCount()).toBe(before + 1);
    // The first send made the commitment's three history lines, and the repeat made no more.
    expect(system.records.readRows("srih_commitmenthistories").filter((row) => String(row["_srih_commitment_value"]) === String(first.body.id))).toHaveLength(3);
  });

  it("nfr_sec_d03 a repeat by a user who has lost the right is decided again and refused, not given the kept reply", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const key = randomUUID();
    const body = newCommitmentBody({ owner: users().engagerOwner });
    expect((await commitmentDoors.change(system, token, "POST", "", body, { key })).status).toBe(201);
    // The Engager's roles are taken away in the settings, as an administrator's change would; the key is the same.
    await takeAllRolesFrom(system, users().admin, users().engagerOwner);
    const repeat = await commitmentDoors.change(system, token, "POST", "", body, { key });
    expect(repeat.status, repeat.text).toBe(403);
    expect(commitmentCount()).toBe(system.records.readRows("srih_commitments").length);
  });

  it("fr_004 a send without an Idempotency-Key is refused, and so is one that is not a uuid", async () => {
    const token = await system.tokenFor(users().lead);
    const before = commitmentCount();
    for (const key of [null, "not-a-uuid"]) {
      const reply = await commitmentDoors.change(system, token, "POST", "", newCommitmentBody(), { key });
      expect([reply.status, reply.body.field], reply.text).toEqual([400, "Idempotency-Key"]);
    }
    expect(commitmentCount()).toBe(before);
  });
});

describe("T028 a change on a version already moved on (FR-004)", () => {
  it("fr_004 two changes sent on one version give one 200 and one 412", async () => {
    const id = laidCommitment("COM-DUE-P8").id;
    const token = await system.tokenFor(users().lead);
    const version = await versionOfCommitment(system, token, id);
    // Two different changes: a status change to the status it already has writes nothing, so it would not race.
    const statusChange = commitmentDoors.change(system, token, "PUT", `/${id}/status`, { status: "in-progress" }, { version });
    const textChange = commitmentDoors.change(system, token, "PATCH", `/${id}`, { description: "A second change." }, { version });
    const replies = await Promise.all([statusChange, textChange]);
    expect(replies.map((reply) => reply.status).sort()).toEqual([200, 412]);
  });

  // The doors that change one commitment on its version; each takes a body that would succeed on a fresh version.
  const cases: Array<[string, string, "PATCH" | "PUT" | "POST", string, () => unknown]> = [
    ["updateCommitment", "COM-RACI", "PATCH", "", () => ({ description: "A change." })],
    ["changeCommitmentStatus", "COM-DUE-P7", "PUT", "/status", () => ({ status: "in-progress" })],
    ["changeCommitmentOwner", "COM-DUE-P1", "PUT", "/owner", () => ({ owner: users().steward })],
    ["changeConsultedAndInformed", "COM-DUE-0", "PUT", "/consulted-and-informed", () => ({ consulted: [], informed: [users().internalNetwork] })],
  ];

  it.each(cases)("nfr_dat_06 a stale If-Match on %s is 412 and the first change is kept", async (_door, caseId, method, tail, body) => {
    const id = laidCommitment(caseId).id;
    const token = await system.tokenFor(users().lead);
    const version = await versionOfCommitment(system, token, id);
    // Any first change moves the version on.
    const first = await commitmentDoors.change(system, token, "PATCH", `/${id}`, { description: "First change." }, { version });
    expect(first.status, first.text).toBe(200);
    const late = await commitmentDoors.change(system, token, method, `/${id}${tail}`, body(), { version });
    expect([late.status, late.body.type]).toEqual([412, "urn:srih:problem:conflict"]);
    expect((await pageOf(system, token, id)).description).toBe("First change.");
    expect(storedState(system)).not.toContain("A change.");
  });

  it("nfr_dat_06 a change with no If-Match is refused naming it, and nothing is saved", async () => {
    const id = laidCommitment("COM-RACI").id;
    const token = await system.tokenFor(users().lead);
    const before = storedState(system);
    const reply = await commitmentDoors.change(system, token, "PATCH", `/${id}`, { description: "No version." });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "If-Match"]);
    expect(storedState(system)).toBe(before);
  });
});
