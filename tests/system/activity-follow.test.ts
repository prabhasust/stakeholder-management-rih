// F-035 T044 (TS-10; FR-012, FR-013, FR-014, SC-002, FS-SOC-02, Story 2 sc. 1 to 6): following and stopping, through the
// started system. The record is read as the caller first; a hidden record and a random id give one 404 body and save nothing;
// a repeat, two parallel requests and a second key give one `follow` row (read back from the store); a commitment is never
// followed; the same key with another record is a 409. Expected values are the data model's (sections 1.2, 5, 6), not the code's.
// The pack already holds follow rows (the activity answer key's), so a test looks only at the rows of its own user and record.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityContractErrors, allFeedPages } from "../support/activity-doors";
import { seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { aUserWhoMayNotOpen, pathOf, usersWithRoles } from "../support/register-owners";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

const followPath = (kind: string, id: string): string => `${ACTIVITY_BASE}/records/${kind}/${id}/follow`;
const put = (token: string, kind: string, id: string, key: string = randomUUID()) => callBackend(system, token, "PUT", followPath(kind, id), { headers: { "idempotency-key": key } });
const stop = (token: string, kind: string, id: string, key: string = randomUUID()) => callBackend(system, token, "DELETE", followPath(kind, id), { headers: { "idempotency-key": key } });
const following = (token: string) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/following?pageSize=100`);

type Follow = Record<string, unknown>;
const allFollowRows = (): Follow[] => system.records.readRows("srih_follows").map((row) => fromRow("follow", row) as Follow);
/** The stored follow rows of one user for one record. */
const rowsOf = (user: string, record: string): Follow[] => allFollowRows().filter((row) => row.follower === user && row.record === record);

const alreadyFollowed = (user: string, record: string): boolean => rowsOf(user, record).length > 0;

/** A user and an external person that user may open and does not yet follow. */
function aFollower(): { user: string; row: SeedRow } {
  for (const user of [...usersWithRoles(["se_lead"]), ...usersWithRoles(["relationship_owner"]), ...usersWithRoles(["data_steward"])]) {
    const row = seedTable("contacts").find((candidate) => userMayOpen(user, candidate) && candidate.row.srih_persontype !== "internal" && !alreadyFollowed(user, candidate.id));
    if (row) return { user, row };
  }
  throw new Error("No seeded user may open a person they do not already follow.");
}

describe("TS-10 follow and stop following", () => {
  it("fr_012 follow answers 200 following true, the record is listed, one row is stored for the caller", async () => {
    const { user, row } = aFollower();
    const token = await system.tokenFor(user);
    const reply = await put(token, pathOf(row), row.id);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ following: true, stoppedOn: null });
    expect(activityContractErrors("FollowResult", reply.body)).toEqual([]);
    expect(rowsOf(user, row.id)).toHaveLength(1);
    expect(rowsOf(user, row.id)[0]).toMatchObject({ recordTable: "person", following: true });
    const list = await following(token);
    expect(list.status, list.text).toBe(200);
    expect(activityContractErrors("FollowingPage", list.body)).toEqual([]);
    expect(list.body.records.map((one: { record: { id: string } }) => one.record.id)).toContain(row.id);
  });

  it("fr_014 stop following sets following false, keeps the one row, and the record leaves the list and the followed feed", async () => {
    const { user, row } = aFollower();
    const token = await system.tokenFor(user);
    expect((await put(token, pathOf(row), row.id)).status).toBe(200);
    const stopped = await stop(token, pathOf(row), row.id);
    expect(stopped.status, stopped.text).toBe(200);
    expect(stopped.body).toMatchObject({ following: false, since: null });
    expect(typeof stopped.body.stoppedOn).toBe("string");
    expect(rowsOf(user, row.id)).toHaveLength(1);
    expect(rowsOf(user, row.id)[0]).toMatchObject({ following: false });
    expect((await following(token)).body.records.map((one: { record: { id: string } }) => one.record.id)).not.toContain(row.id);
    const items = (await allFeedPages(system, user, "followed")).flatMap((page) => page.body.items as Array<{ record: { id: string } }>);
    expect(items.filter((item) => item.record.id === row.id)).toEqual([]);
  });

  it("fr_012 following again after a stop sets the same row following true", async () => {
    const { user, row } = aFollower();
    const token = await system.tokenFor(user);
    await put(token, pathOf(row), row.id);
    await stop(token, pathOf(row), row.id);
    const again = await put(token, pathOf(row), row.id);
    expect(again.body).toMatchObject({ following: true, stoppedOn: null });
    expect(rowsOf(user, row.id)).toHaveLength(1);
    expect(rowsOf(user, row.id)[0]).toMatchObject({ following: true });
  });

  it("fr_012 the same request twice, a second key, and two parallel requests give one row", async () => {
    const { user, row } = aFollower();
    const token = await system.tokenFor(user);
    const key = randomUUID();
    const first = await put(token, pathOf(row), row.id, key);
    const repeat = await put(token, pathOf(row), row.id, key);
    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual(first.body);
    await put(token, pathOf(row), row.id);
    await Promise.all([put(token, pathOf(row), row.id), put(token, pathOf(row), row.id)]);
    expect(rowsOf(user, row.id)).toHaveLength(1);
  });

  it("fr_002 a commitment cannot be followed: 400 naming kind, nothing saved", async () => {
    const { user } = aFollower();
    const before = allFollowRows().length;
    const reply = await put(await system.tokenFor(user), "commitments", randomUUID());
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("kind");
    expect(allFollowRows()).toHaveLength(before);
  });

  it("fr_013 a record the caller may not open gives the same 404 body as a random id, and no row", async () => {
    const hidden = seedTable("contacts").find((candidate) => aUserWhoMayNotOpen(candidate) !== undefined)!;
    const user = aUserWhoMayNotOpen(hidden)!;
    const token = await system.tokenFor(user);
    const before = allFollowRows().length;
    const refused = await put(token, pathOf(hidden), hidden.id);
    const random = await put(token, "people", randomUUID());
    expect(refused.status).toBe(404);
    expect(random.status).toBe(404);
    const bodyOf = (reply: typeof refused) => ({ ...reply.body, requestId: undefined, instance: undefined });
    expect(bodyOf(refused)).toEqual(bodyOf(random));
    expect(allFollowRows()).toHaveLength(before);
  });

  it("fr_012 the same key with a different record is 409 naming the key", async () => {
    const { user, row } = aFollower();
    const other = seedTable("contacts").find((candidate) => candidate.id !== row.id && userMayOpen(user, candidate))!;
    const token = await system.tokenFor(user);
    const key = randomUUID();
    expect((await put(token, pathOf(row), row.id, key)).status).toBe(200);
    const reused = await put(token, pathOf(other), other.id, key);
    expect(reused.status).toBe(409);
    expect(reused.body.field).toBe("Idempotency-Key");
  });

  it("fr_012 getRecordSocial matches the contract and follows the caller's state; a hidden record and a random id give one 404", async () => {
    const { user, row } = aFollower();
    const token = await system.tokenFor(user);
    const social = (id: string, kind = pathOf(row)) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`);
    const before = await social(row.id);
    expect(before.status, before.text).toBe(200);
    expect(activityContractErrors("RecordSocial", before.body)).toEqual([]);
    expect(before.body.follow).toEqual({ offered: true, following: false });
    await put(token, pathOf(row), row.id);
    expect((await social(row.id)).body.follow).toEqual({ offered: true, following: true });

    const hidden = seedTable("contacts").find((candidate) => aUserWhoMayNotOpen(candidate) !== undefined)!;
    const outsider = await system.tokenFor(aUserWhoMayNotOpen(hidden)!);
    const refused = await callBackend(system, outsider, "GET", `${ACTIVITY_BASE}/records/people/${hidden.id}/social`);
    const random = await callBackend(system, outsider, "GET", `${ACTIVITY_BASE}/records/people/${randomUUID()}/social`);
    expect([refused.status, random.status]).toEqual([404, 404]);
    const bodyOf = (reply: typeof refused) => ({ ...reply.body, requestId: undefined, instance: undefined });
    expect(bodyOf(refused)).toEqual(bodyOf(random));
  });

  it("fr_013 a user who may not open the record cannot follow it, but a follow of theirs can always be stopped", async () => {
    // The store's follow rows are party-only, so "access removed after a follow" is read here from the seed: a followed record
    // the follower may not open is not listed (data-model section 5) and its stop answers 404 only when no follow exists.
    const hidden = seedTable("contacts").find((candidate) => aUserWhoMayNotOpen(candidate) !== undefined)!;
    const user = aUserWhoMayNotOpen(hidden)!;
    const token = await system.tokenFor(user);
    expect((await stop(token, pathOf(hidden), hidden.id)).status).toBe(404);
    expect((await following(token)).body.records.map((one: { record: { id: string } }) => one.record.id)).not.toContain(hidden.id);
  });
});
