// T016 (TS-36, TS-10 edge case; FR-009, FR-012, P7): the read doors' cursor on the started system. A cursor is opaque
// and holds no keyword or filter value; one used with another query, or after the backend restarted, is 400 naming
// `cursor`. A record archived, or moved out of the user's reach, after page 1 was read is not on page 2, and no record
// appears twice.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import { pageIds, userWithMostRecords } from "../helpers/framework-key";
import { listDoor, recordDoor, searchDoor, type RecordView } from "../helpers/record-doors";
import { seedRow } from "../support/seed-rows";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ids = (records: readonly RecordView[]) => records.map((record) => record.id);

describe("TS-36 the cursor is opaque and bound to its query", () => {
  it("fr_012 a decoded list or search cursor holds no keyword and no filter value", async () => {
    const entry = userWithMostRecords("issue");
    const token = await system.tokenFor(entry.user);
    const page = await listDoor(system, token, "issue", { fields: ["title"], filter: { status: "open" }, pageSize: 1 });
    const searched = await searchDoor(system, token, "issue", { keyword: "bulk issue", fields: ["title"], pageSize: 1 });
    for (const cursor of [page.body.nextCursor, searched.body.nextCursor].filter((value) => value !== undefined)) {
      const decoded = Buffer.from(String(cursor), "base64url").toString("utf8");
      expect(decoded).not.toContain("bulk issue");
      expect(decoded).not.toMatch(/"open"/);
    }
    expect(searched.body.nextCursor).toBeDefined();
  });

  it("fr_012 a cursor reused with another query is 400 naming cursor", async () => {
    const entry = userWithMostRecords("issue");
    const token = await system.tokenFor(entry.user);
    const first = await listDoor(system, token, "issue", { fields: ["title"] });
    expect(first.body.nextCursor).toBeDefined();
    const reused = await listDoor(system, token, "issue", { fields: ["title"], order: "desc", cursor: first.body.nextCursor });
    expect(reused.status).toBe(400);
    expect(reused.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "cursor" });
    const searched = await searchDoor(system, token, "issue", { keyword: "bulk issue", fields: ["title"], pageSize: 1 });
    const otherKeyword = await searchDoor(system, token, "issue", { keyword: "bulk issue 1", fields: ["title"], pageSize: 1, cursor: searched.body.nextCursor });
    expect(otherKeyword.status).toBe(400);
    expect(otherKeyword.body.field).toBe("cursor");
  });

  it("fr_012 a cursor from before a restart is 400 naming cursor", async () => {
    const entry = userWithMostRecords("issue");
    const first = await listDoor(system, await system.tokenFor(entry.user), "issue", { fields: ["title"] });
    const restarted = await startSystem({ write: () => undefined });
    try {
      const reply = await listDoor(restarted, await restarted.tokenFor(entry.user), "issue", { fields: ["title"], cursor: first.body.nextCursor });
      expect(reply.status).toBe(400);
      expect(reply.body.field).toBe("cursor");
    } finally {
      await restarted.stop();
    }
  }, 180_000);
});

describe("TS-10 edge case: records that change between pages", () => {
  it("fr_009 a record moved out of the user's reach after page 1 is not on page 2, and nothing appears twice", async () => {
    const entry = userWithMostRecords("issue");
    const hubUserId = resolveSeededUserId(entry.user)!;
    const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserId)!;
    const token = await system.tokenFor(entry.user);
    const first = await listDoor(system, token, "issue", { fields: ["title"] });
    expect(ids(first.body.records)).toEqual(pageIds(entry, 1));
    // The user loses one of their scopes, as when the records on page 2 move to a scope the user does not hold.
    const kept = user.scopes.slice(0, 1);
    try {
      changeScopes(entry.user, kept);
      const second = await listDoor(system, token, "issue", { fields: ["title"], cursor: first.body.nextCursor });
      expect(second.status).toBe(200);
      const secondIds = ids(second.body.records);
      expect(secondIds.filter((id) => ids(first.body.records).includes(id))).toEqual([]);
      expect(new Set(secondIds).size).toBe(secondIds.length);
      // Every record on page 2 is one the user may still open now; one that moved out of reach is not there.
      for (const id of secondIds) expect((await recordDoor(system, token, "issue", id, ["title"])).status, id).toBe(200);
      // DEC-F022-15: the ids that must answer 404 are chosen by scope (records outside the user's kept scope), never by
      // page position. F-022's issues sort into page 1 and move the offset cursor's page boundary (OI-F022-CURSOR), so
      // "was on page 2" no longer means "moved out of reach". No access code changed.
      // A scope such as "hub-wide" is not a plain scope name, so the answer key's own rule decides what the kept scope still reaches.
      // `simulated: true` because the answer key's rule takes a seeded hub user entry, which marks every seeded user as simulated.
      const keptUser = { ...user, scopes: kept, simulated: true as const };
      const movedAway = entry.visible.map((row) => row.id).filter((id) => {
        const row = seedRow(id);
        return row !== undefined && !userSeesRecord(keptUser, row.entitySet, String(row.record.scope), row.record.sensitivity as "general" | "sensitive" | "restricted");
      });
      // Ten are opened: the door allows a limited number of requests a minute, and ten show the rule for every scope kind.
      movedAway.splice(10);
      expect(movedAway.length, "some record lies outside the kept scope").toBeGreaterThan(0);
      for (const id of movedAway) expect((await recordDoor(system, token, "issue", id, ["title"])).status, id).toBe(404);
    } finally {
      system.records.reset();
    }
  });

  it("fr_013 a record archived after page 1 was read is not on page 2", async () => {
    const entry = userWithMostRecords("issue");
    const token = await system.tokenFor(entry.user);
    const first = await listDoor(system, token, "issue", { fields: ["title"] });
    const target = archiveOneOf(pageIds(entry, 2));
    try {
      expect(await target).toBeDefined();
      const second = await listDoor(system, token, "issue", { fields: ["title"], cursor: first.body.nextCursor });
      expect(second.status).toBe(200);
      expect(ids(second.body.records)).not.toContain(await target);
      const both = [...ids(first.body.records), ...ids(second.body.records)];
      expect(new Set(both).size).toBe(both.length);
    } finally {
      system.records.reset();
    }
  });
});

/** Changes one seeded user's scopes in the records mock for the rest of the run (a reset undoes it). */
function changeScopes(user: string, scopes: string[]): void {
  system.records.changeUserAccess(resolveSeededUserId(user) ?? user, { scopes: scopes as never });
}

/** Archives the first record of the list that some seeded user may archive, through the store as that user. */
async function archiveOneOf(candidates: readonly string[]): Promise<string | undefined> {
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem,
  });
  for (const id of candidates) {
    for (const user of seededUsers().filter((candidate) => candidate.roles.some((role) => ["engager", "relationship_owner", "se_lead"].includes(role)))) {
      const context = {
        identity: { kind: "signed-in" as const, reference: user.hubUserId },
        userToken: system.recordsMock.run.tokens[user.hubUserId], requestContext: { requestIdentifier: crypto.randomUUID() },
      };
      const read = await connector.readRecord(context, "issue", id, ["title"]);
      if (read.status !== "success") continue;
      const archived = await connector.archiveRecord(context, "issue", id, read.value.version);
      if (archived.status === "success") return id;
    }
  }
  return undefined;
}
