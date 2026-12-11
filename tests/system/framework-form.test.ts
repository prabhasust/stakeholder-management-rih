// T030 (TS-17 door call, TS-25 backend part, TS-26, TS-38; FR-017, FR-022 to FR-028, NFR-INT-03, NFR-AVL-12, SC-005,
// SIM-MCK-05): the test-only proving write door on `startSystem({ provingWriteDoor: true })`, through the real backend
// pipeline and CON-08 to the records mock. GAP-F013-01: this proves the save conventions against a test-only door; F-014's
// first write door repeats them through its own.
//
// The fault cases each start a system of their own: CON-08's circuit breaker opens after five failures.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import { grantCoversTable, ROLE_RIGHTS, type RoleId } from "../../packages/access-model";
import { frameworkKey } from "../helpers/framework-key";
import { callBackend, listDoor, recordDoor, type DoorReply, type RecordView } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const ISSUES = "srih_issues";
const BUSINESS_VIEW_ROLES = ["engager", "relationship_owner", "executive", "approver", "data_steward", "se_lead"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, provingWriteDoor: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** One field change through the proving door. */
function changeField(
  on: StartedSystem, token: string | undefined, id: string,
  change: { field: string; value: string }, headers: { key?: string; version?: string },
): Promise<DoorReply> {
  const sent: Record<string, string> = {};
  if (headers.key !== undefined) sent["idempotency-key"] = headers.key;
  if (headers.version !== undefined) sent["if-match"] = headers.version;
  return callBackend(on, token, "PATCH", `/api/test/records/issue/${id}`, { body: change, headers: sent });
}

/** The issue's stored title, read past every rule (the mock's test hook). */
const storedTitle = (on: StartedSystem, id: string) => on.records.readRow(ISSUES, id)?.srih_title;
/**
 * The issue-title changes the records mock received (its `writeRecord` operation carrying `srih_title`), optionally only
 * those of the given request ids. The log keeps the latest 100 entries, so a count is taken by request id.
 */
const changeCalls = (on: StartedSystem, requestIds?: readonly string[]) => on.records.requestLog().filter((entry) =>
  entry.outcome.startsWith("writeRecord:") && entry.fieldNames.includes("srih_title")
  && (requestIds === undefined || requestIds.includes(entry.requestIdentifier)));

/**
 * The key user and issue the first search found. The backend allows 120 requests a minute from one address (DG-23), and
 * a search reads every issue of each key user before the first editor: since F-026 that is 19 reads, and this file
 * searches seven times. Later calls read only the remembered issue again, for its current version.
 */
let foundEditor: { user: string; id: string } | undefined;

/** A key user and an issue they may edit, found through the read door's allowedActions. */
async function editorAndIssue(on: StartedSystem): Promise<{ user: string; token: string; record: RecordView }> {
  if (foundEditor !== undefined) {
    const token = await on.tokenFor(foundEditor.user);
    const reply = await recordDoor(on, token, "issue", foundEditor.id, ["title"]);
    if (reply.status === 200 && (reply.body as RecordView).allowedActions.includes("edit")) return { user: foundEditor.user, token, record: reply.body };
  }
  for (const entry of frameworkKey().lists.find((list) => list.table === "issue")!.users) {
    const token = await on.tokenFor(entry.user);
    for (const { id } of entry.visible.slice(0, 40)) {
      const reply = await recordDoor(on, token, "issue", id, ["title"]);
      if (reply.status === 200 && (reply.body as RecordView).allowedActions.includes("edit")) {
        foundEditor = { user: entry.user, id };
        return { user: entry.user, token, record: reply.body };
      }
    }
  }
  throw new Error("No key user may edit any of the issues they see.");
}

/** A seeded user who may view business records but whose roles grant no edit on them, with an issue they see. */
async function viewOnlyUserAndIssue(on: StartedSystem): Promise<{ token: string; record: RecordView }> {
  const viewOnly = seededUsers().find((user) =>
    user.roles.some((role) => BUSINESS_VIEW_ROLES.includes(role))
    && !user.roles.some((role) => ROLE_RIGHTS[role as RoleId].edit.some((grant) => grant.kindClass === "business" && grantCoversTable(grant, undefined))));
  if (!viewOnly) throw new Error("No seeded user is view-only on business records.");
  const token = await on.tokenFor(viewOnly.hubUserId);
  const page = await listDoor(on, token, "issue", { fields: ["title"], pageSize: 1 });
  expect(page.status).toBe(200);
  const id = (page.body.records as RecordView[])[0].id;
  return { token, record: (await recordDoor(on, token, "issue", id, ["title"])).body };
}

describe("TS-17 the proving door's edit decision", () => {
  it("fr_017 a view-only user's edit is 403 not_allowed and the record is unchanged; an editor's edit succeeds", async () => {
    const viewOnly = await viewOnlyUserAndIssue(system);
    expect(viewOnly.record.allowedActions).not.toContain("edit");
    const before = storedTitle(system, viewOnly.record.id);
    const refused = await changeField(system, viewOnly.token, viewOnly.record.id, { field: "title", value: "Not allowed" }, { key: randomUUID(), version: viewOnly.record.version });
    expect(refused.status).toBe(403);
    expect(refused.body.type).toBe("urn:srih:problem:not_allowed");
    expect(storedTitle(system, viewOnly.record.id)).toBe(before);

    const editor = await editorAndIssue(system);
    const saved = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Changed through the proving door" }, { key: randomUUID(), version: editor.record.version });
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual({ id: editor.record.id, version: expect.any(String) });
    expect(storedTitle(system, editor.record.id)).toBe("Changed through the proving door");
    system.records.reset();
  });
});

describe("TS-25 input limits and sign-in", () => {
  it("fr_022 a missing key, a missing version, an unknown field or property and no token are refused before any store call", async () => {
    const editor = await editorAndIssue(system);
    const id = editor.record.id;
    const cases: Array<[DoorReply, number, string, string | undefined]> = [
      [await changeField(system, editor.token, id, { field: "title", value: "x" }, { version: editor.record.version }), 400, "bad_request", "Idempotency-Key"],
      [await changeField(system, editor.token, id, { field: "title", value: "x" }, { key: randomUUID() }), 400, "bad_request", "If-Match"],
      [await changeField(system, editor.token, id, { field: "scope", value: "network" }, { key: randomUUID(), version: editor.record.version }), 400, "bad_request", "field"],
      [await callBackend(system, editor.token, "PATCH", `/api/test/records/issue/${id}`, { body: { field: "title", value: "x", role: "admin" }, headers: { "idempotency-key": randomUUID(), "if-match": editor.record.version } }), 400, "bad_request", "body"],
      [await changeField(system, undefined, id, { field: "title", value: "x" }, { key: randomUUID(), version: editor.record.version }), 401, "not_signed_in", undefined],
    ];
    for (const [reply, status, type, field] of cases) {
      expect(reply.status, reply.text).toBe(status);
      expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
      expect(reply.body.field).toBe(field);
    }
    expect(changeCalls(system, cases.map(([reply]) => reply.requestId))).toEqual([]);
  });

  it("fr_022 a value the store's rule refuses is 400 naming the field, and nothing changes", async () => {
    const editor = await editorAndIssue(system);
    const before = storedTitle(system, editor.record.id);
    const reply = await changeField(system, editor.token, editor.record.id, { field: "title", value: "t".repeat(201) }, { key: randomUUID(), version: editor.record.version });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.field).toBe("title");
    expect(storedTitle(system, editor.record.id)).toBe(before);
  });
});

describe("TS-25 one change per user action", () => {
  it("fr_024 a repeat with the same key after a dropped reply gets the first reply, and the record changes once", async () => {
    const editor = await editorAndIssue(system);
    const key = randomUUID();
    const first = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Changed once" }, { key, version: editor.record.version });
    const repeat = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Changed once" }, { key, version: editor.record.version });
    expect(first.status).toBe(200);
    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual(first.body);
    expect(changeCalls(system, [first.requestId, repeat.requestId])).toHaveLength(1);
    expect(storedTitle(system, editor.record.id)).toBe("Changed once");
    system.records.reset();
  });

  it("fr_026 a change on a version someone else changed first is 409 conflict and the other change stays", async () => {
    const editor = await editorAndIssue(system);
    const theirs = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Their change" }, { key: randomUUID(), version: editor.record.version });
    expect(theirs.status).toBe(200);
    const mine = await changeField(system, editor.token, editor.record.id, { field: "title", value: "My change" }, { key: randomUUID(), version: editor.record.version });
    expect(mine.status).toBe(409);
    expect(mine.body.type).toBe("urn:srih:problem:conflict");
    expect(storedTitle(system, editor.record.id)).toBe("Their change");
    system.records.reset();
  });
});

describe("TS-26 decide before replay", () => {
  it("fr_024 a repeat with the same key after the user lost access is refused and logged; it is not replayed", async () => {
    const editor = await editorAndIssue(system);
    const key = randomUUID();
    const first = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Changed before access went" }, { key, version: editor.record.version });
    expect(first.status).toBe(200);
    const refusalsBefore = system.records.accessLogRows().filter((row) => row.srih_outcome === "refused").length;
    system.records.changeUserAccess(resolveSeededUserId(editor.user)!, { scopes: [] });
    const repeat = await changeField(system, editor.token, editor.record.id, { field: "title", value: "Changed before access went" }, { key, version: editor.record.version });
    expect([403, 404]).toContain(repeat.status);
    expect(repeat.body.version).toBeUndefined();
    const refusalsAfter = system.records.accessLogRows().filter((row) => row.srih_outcome === "refused").length;
    expect(refusalsAfter).toBe(refusalsBefore + 1);
    system.records.reset();
  });
});

/** One change on a system of its own with a records-mock fault set; returns the reply and whether the record changed. */
async function changeWithFault(fault: "throttled" | "slow" | "down" | "bad_data"): Promise<{ reply: DoorReply; unchanged: boolean; tookMs: number }> {
  const own = await startSystem({ write: () => undefined, provingWriteDoor: true });
  try {
    const editor = await editorAndIssue(own);
    const before = storedTitle(own, editor.record.id);
    own.records.setFault(fault);
    const started = Date.now();
    const reply = await changeField(own, editor.token, editor.record.id, { field: "title", value: "Changed in a fault" }, { key: randomUUID(), version: editor.record.version });
    const tookMs = Date.now() - started;
    own.records.setFault("none");
    return { reply, unchanged: storedTitle(own, editor.record.id) === before, tookMs };
  } finally {
    await own.stop();
  }
}

describe("TS-25, TS-38 the records mock's fault modes", () => {
  it("fr_025 throttled: 429 throttled with Retry-After, record unchanged", async () => {
    const { reply, unchanged } = await changeWithFault("throttled");
    expect(reply.status, reply.text).toBe(429);
    expect(reply.body.type).toBe("urn:srih:problem:throttled");
    expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(unchanged).toBe(true);
  }, 120_000);

  it("fr_025 slow (10 s an attempt): 503 outcome_unknown after waiting, never a success (TS-38)", async () => {
    const { reply, tookMs } = await changeWithFault("slow");
    expect(reply.status).toBe(503);
    expect(reply.body.type).toBe("urn:srih:problem:outcome_unknown");
    expect(tookMs).toBeGreaterThan(8_000);
  }, 120_000);

  it.each(["down", "bad_data"] as const)("fr_025 %s: 503 unavailable, record unchanged", async (fault) => {
    const { reply, unchanged } = await changeWithFault(fault);
    expect(reply.status).toBe(503);
    expect(reply.body.type).toBe("urn:srih:problem:unavailable");
    expect(unchanged).toBe(true);
  }, 120_000);
});
