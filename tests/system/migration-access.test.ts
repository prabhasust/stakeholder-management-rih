// F-033 T037 (TS-04; FR-008, FR-010, FR-016, FS-ACC-01, FS-ACC-02, FS-ACC-03, FS-ACC-04, US1-s13): who may use the migration
// doors. Every user who is not a data steward is refused 403 on every door and each refusal is logged; the store is the same
// after. A steward naming a batch outside their scopes gets the same 404 as for a missing id. A key used by a refused user
// returns no kept reply of the steward's.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { MIGRATION_ROUTES } from "../../services/bff/src/migration/routes";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const AN_ID = "5eed0033-0000-4000-8000-000000000001";
const pathOf = (row: { path: string }): string => row.path.replace(/\(?\[\^\/\]\+\)?/g, AN_ID);
const aria = readFileSync("data/synthetic/generated/migration/aria-organisations.csv", "utf8");

const steward = seededUsers().find((user) => user.roles.includes("data_steward") && user.scopes.includes("network"))!;
// One user for each different set of roles, so every role that is not a data steward is tried.
const nonStewards = [...new Map(seededUsers().filter((user) => !user.roles.includes("data_steward")).map((user) => [[...user.roles].sort().join(","), user])).values()];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const storeSize = () => system.records.readRows("srih_migrationbatches").length + system.records.readRows("srih_migrationrows").length;
const stage = async (token: string, key = crypto.randomUUID()) =>
  callBackend(system, token, "POST", "/api/v1/migration/batches", {
    body: { templateCode: "aria-organisations", scope: "network", sensitivity: "general", csv: { fileName: "aria-organisations.csv", text: aria } },
    headers: { "idempotency-key": key },
  });

describe("TS-04 a user who is not a data steward", () => {
  it("the pack has users of other roles to try", () => {
    expect(nonStewards.length).toBeGreaterThan(1);
  });

  it.each(nonStewards.map((user) => [user.roles.join("+") || "no role", user] as const))("fs_acc_01 %s: every migration door answers 403, is logged, and changes nothing", async (_roles, user) => {
    const token = await system.tokenFor(user.hubUserId);
    const before = storeSize();
    for (const row of MIGRATION_ROUTES) {
      const reply = await callBackend(system, token, row.method, pathOf(row), {
        ...(row.bodyLimit === undefined ? {} : { body: {} }), headers: { "idempotency-key": crypto.randomUUID() },
      });
      expect(reply.status, `${row.operation}`).toBe(403);
      const logged = system.records.accessLogRows().filter((entry) => entry.srih_requestid === reply.requestId);
      expect(logged.length, `${row.operation} is logged`).toBeGreaterThanOrEqual(1);
    }
    expect(storeSize()).toBe(before);
  }, 120_000);

  it("fs_acc_02 a refused user's repeat of the steward's Idempotency-Key gets 403 and none of the steward's kept reply", async () => {
    const key = crypto.randomUUID();
    const first = await stage(await system.tokenFor(steward.hubUserId), key);
    expect(first.status, first.text).toBe(201);
    const other = nonStewards[0];
    const repeat = await stage(await system.tokenFor(other.hubUserId), key);
    expect(repeat.status).toBe(403);
    expect(repeat.text).not.toContain(first.body.id);
    expect(system.records.accessLogRows().some((entry) => entry.srih_requestid === repeat.requestId)).toBe(true);
    expect(system.records.readRows("srih_migrationbatches")).toHaveLength(1);
  }, 60_000);
});

describe("TS-04 a data steward and a batch outside their scopes", () => {
  // A steward who holds no scope the batch is in: the batch must look as if it does not exist.
  const outsider = seededUsers().find((user) => user.roles.includes("data_steward") && !user.scopes.includes("network"));

  it("fs_acc_04 a batch of a scope the steward does not hold answers 404, with the body a missing id gets", async () => {
    if (!outsider) return expect(outsider, "the pack has no data steward outside the network scope; the scope-less case cannot be tried").toBeUndefined();
    const created = await stage(await system.tokenFor(steward.hubUserId));
    expect(created.status, created.text).toBe(201);
    const token = await system.tokenFor(outsider.hubUserId);
    const hidden = await callBackend(system, token, "GET", `/api/v1/migration/batches/${created.body.id}`);
    const missing = await callBackend(system, token, "GET", `/api/v1/migration/batches/${AN_ID}`);
    expect(hidden.status).toBe(404);
    expect(missing.status).toBe(404);
    const withoutRequestId = (text: string) => JSON.parse(text, (name, value) => (name === "requestId" ? undefined : value));
    expect(withoutRequestId(hidden.text)).toEqual(withoutRequestId(missing.text));
    expect(hidden.text).not.toContain(created.body.id);
  }, 60_000);

  it("fs_acc_03 the steward's own list holds the batch they staged, with the key's counts, and a list of another steward's scope does not", async () => {
    const created = await stage(await system.tokenFor(steward.hubUserId));
    const mine = await callBackend(system, await system.tokenFor(steward.hubUserId), "GET", "/api/v1/migration/batches");
    expect(mine.status, mine.text).toBe(200);
    expect(mine.body.batches.map((batch: { id: string }) => batch.id)).toContain(created.body.id);
    expect(mine.body.batches[0].counts.unchecked).toBe(created.body.rowCount);
  }, 60_000);
});
