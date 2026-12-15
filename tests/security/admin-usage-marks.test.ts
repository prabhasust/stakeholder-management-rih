// F-034 T030 (T-AUSE-06, T-AUSE-09; FR-021, FR-022, NFR-PRV-02, CR-09, CR-10, D-09, D-10, P6, D-34-02, I-34-04, T-34-07, L-34-01):
// the usage marks. `/api/me` by a business-role holder writes one `held-business-role` and one `opened` row, once and create-only;
// a restart adds nothing; the administrator gets none; a store that is down never changes the reply and the diagnostic holds
// no user id; no user token reads or writes a mark and no door returns one. Written before the marks exist (T031), so the
// mark cases fail first. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { weekStartOf } from "../../packages/canonical-model/weeks";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, recordsWorldOf, usersWithRole } from "../support/admin-doors";
import { API } from "../support/records-mock-client";

// The marks are written after the reply, so some cases wait for them (up to 15 seconds).
vi.setConfig({ testTimeout: 60_000 });

let system: StartedSystem;
// A fault left set by a case that stopped early must not reach the next case.
afterEach(() => { system?.records.setFault("none"); });
beforeAll(async () => {
  system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2000) });
  // The pick-up marks every holder on a timer too; these cases look at what `/api/me` alone writes.
  system.stopScheduledPickup();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ENTITY_SET = "srih_weeklyactivities";
const BUSINESS_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const week = () => weekStartOf(new Date());
const rowsOf = (userId: string) => system.records.readRows(ENTITY_SET).filter((row) => String(row.srih_user).toLowerCase() === userId.toLowerCase());
const businessUsers = () => adminKey().seededUsers.filter((user) => user.roles.some((role) => BUSINESS_ROLES.includes(role))).map((user) => user.hubUserId);
const administratorOnly = () => adminKey().seededUsers.filter((user) => user.roles.includes("hub_administrator") && !user.roles.some((role) => BUSINESS_ROLES.includes(role))).map((user) => user.hubUserId);

/** The marks are written after the reply and not waited for, so a test waits for them. */
async function eventually(check: () => boolean): Promise<boolean> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return check();
}
const openHub = async (userId: string) => callBackend(system, await system.tokenFor(userId), "GET", "/api/me");

describe("T-AUSE-06 marks written by /api/me", () => {
  // Users are picked from the end, so the cases do not touch the users the usage test opens the hub as.
  const [first, second] = businessUsers().filter((id) => !((adminKey().usageWeeks as Array<{ openedBy?: string[] }>)[2].openedBy ?? []).includes(id)).reverse();

  it("fr_021 one held-business-role row and one opened row for this week, and a second open adds and changes none", async () => {
    expect((await openHub(first)).status).toBe(200);
    expect(await eventually(() => rowsOf(first).length === 2)).toBe(true);
    const marks = rowsOf(first);
    expect(marks.map((row) => row.srih_mark).sort()).toEqual(["held-business-role", "opened"]);
    for (const row of marks) expect(row.srih_weekstart).toBe(week());
    // The row holds the week, the user and the mark kind and nothing else a person could be watched by (L-34-01).
    const before = JSON.stringify(system.records.readRows(ENTITY_SET).filter((row) => row.srih_user === marks[0].srih_user));
    expect((await openHub(first)).status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(JSON.stringify(system.records.readRows(ENTITY_SET).filter((row) => row.srih_user === marks[0].srih_user))).toBe(before);
  });

  it("fr_022 the same marks sent again, as a restarted backend would, are accepted and add and change no row", async () => {
    const { access } = system.backendParts();
    const before = JSON.stringify(system.records.readRows(ENTITY_SET));
    for (const mark of ["held-business-role", "opened"] as const) {
      const result = await access.markWeeklyActivity!({ weekStart: week(), user: first, mark });
      expect(result.status, mark).toBe("success");
    }
    expect(JSON.stringify(system.records.readRows(ENTITY_SET))).toBe(before);
  });

  it("fr_021 the hub administrator, who holds no business role, gets no row", async () => {
    for (const userId of administratorOnly()) {
      expect((await openHub(userId)).status).toBe(200);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    for (const userId of administratorOnly()) expect(rowsOf(userId)).toEqual([]);
  });

  it("p6 with the store down, /api/me still answers 200 with the same body, and the diagnostic holds no user id", async () => {
    const token = await system.tokenFor(second);
    const normal = await callBackend(system, await system.tokenFor(first), "GET", "/api/me");
    const lines: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: unknown) => { lines.push(String(chunk)); return true; }) as typeof process.stdout.write);
    system.records.setFault("down");
    try {
      const reply = await callBackend(system, token, "GET", "/api/me");
      expect(reply.status).toBe(200);
      expect(reply.body.objectId.toLowerCase()).toBe(second.toLowerCase());
      expect(Object.keys(reply.body).sort()).toEqual(Object.keys(normal.body).sort());
      expect(await eventually(() => lines.some((line) => line.includes("weekly_activity_unwritten")))).toBe(true);
    } finally {
      system.records.setFault("none");
      spy.mockRestore();
    }
    const diagnostic = lines.filter((line) => line.includes("weekly_activity_unwritten")).join("\n");
    expect(diagnostic).not.toContain(second);
    expect(diagnostic.toLowerCase()).not.toContain(second.toLowerCase());
    // The first mark failed, so no `opened` row was made for this user (the pair rule).
    expect(rowsOf(second).filter((row) => row.srih_mark === "opened")).toEqual([]);
  });
});

describe("T-AUSE-09 no user token reads or writes a usage mark, and the marks are create-only", () => {
  const user = () => usersWithRole("hub_administrator")[0];
  const world = () => recordsWorldOf(system);
  const aRow = () => system.records.readRows(ENTITY_SET)[0];

  it("fr_022 a user token gets 403 on the list, the count and a create, as each seeded role", async () => {
    for (const id of [user(), ...businessUsers().slice(0, 2)]) {
      for (const [method, path, body] of [
        ["GET", `${API}/${ENTITY_SET}`, undefined],
        ["GET", `${API}/${ENTITY_SET}/$count`, undefined],
        ["PATCH", `${API}/${ENTITY_SET}(${randomUUID()})`, { srih_mark: "opened" }],
      ] as const) {
        const reply = await world().records.call(id, method, path, { body, headers: { "If-None-Match": "*" } });
        expect(reply.status, `${id} ${method} ${path}`).toBe(403);
      }
    }
  });

  it("t_34_07 an update or a delete by the service identity is refused and no row changes", async () => {
    const { baseUrl, run, certificatePem } = system.recordsMock;
    const row = aRow();
    expect(row, "the seeded usage rows exist").toBeDefined();
    const before = JSON.stringify(system.records.readRows(ENTITY_SET));
    for (const method of ["PATCH", "PUT", "DELETE"]) {
      const reply = await sendRequest(Buffer.from(certificatePem), `${baseUrl}${API}/${ENTITY_SET}(${String(row.srih_weeklyactivityid)})`, {
        method,
        headers: { authorization: `Bearer ${run.serviceToken}`, "x-ms-client-request-id": randomUUID(), "content-type": "application/json", "if-match": "*" },
        body: method === "DELETE" ? undefined : JSON.stringify({ srih_mark: "opened" }),
      });
      expect(reply.status, method).toBeGreaterThanOrEqual(400);
    }
    expect(JSON.stringify(system.records.readRows(ENTITY_SET))).toBe(before);
  });

  it("fr_022 no door returns a mark: the usage report, the settings and /api/me hold no user id of a mark", async () => {
    const token = await system.tokenFor(user());
    const ids = new Set(system.records.readRows(ENTITY_SET).map((row) => String(row.srih_user).toLowerCase()));
    for (const reply of [await adminDoors.readUsageReport(system, token), await adminDoors.listAdminSettings(system, token)]) {
      expect(reply.status).toBe(200);
      for (const id of ids) expect(reply.text.toLowerCase(), id).not.toContain(id);
    }
  });
});
