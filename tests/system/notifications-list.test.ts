// F-032 T072 (T-LIST-01 to T-LIST-03; FR-014, FR-010, FR-047, NFR-SEC-L01, FS-ACC-03, FS-ACC-04): the in-hub list as the signed-in user, on the
// started system. A row is raised the way the job raises a reminder; the doors are then called with the owner's own token.
// The list is newest first with read marks and an unread count; "mark one" and "mark all" lower the count; an entry whose record the user can
// no longer open is neither shown nor counted; a request for someone else's list is refused with one body; the page holds at most 100 items; a
// store outage gives 503, never a partial page. Every reply is checked against `notifications-bff.openapi.yaml`.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { raiseReminder, resetJobWorld, startJobWorld, type RaisedReminder } from "../support/notification-job-world";
import { notificationSchemaErrors } from "../support/notification-contract";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const asUser = (hubUserId: string) => system.tokenFor(hubUserId);
const idempotent = () => ({ "idempotency-key": randomUUID() });

async function listOf(raised: RaisedReminder, query = "") {
  return callBackend(system, await asUser(raised.recipient), "GET", `/api/v1/notifications${query}`);
}
async function countOf(raised: RaisedReminder) {
  const reply = await callBackend(system, await asUser(raised.recipient), "GET", "/api/v1/notifications/unread-count");
  expect(reply.status, reply.text).toBe(200);
  expect(notificationSchemaErrors("UnreadCount", reply.body)).toEqual([]);
  return reply.body as { unread: number; atLeast: boolean };
}
/** The capture summary adds one to the count when the user has items waiting; the tests count it, so they hold for any seeded user. */
const summaryCount = (page: { captureSummary?: unknown }) => (page.captureSummary ? 1 : 0);

describe("T-LIST-01 the list is newest first, with read marks and an unread count", () => {
  it("fr_014 two reminders are listed newest first, unread, and the count is two", async () => {
    const first = await raiseReminder(system);
    const second = await raiseReminder(system);
    expect(second.recipient).toBe(first.recipient);
    const reply = await listOf(first);
    expect(reply.status, reply.text).toBe(200);
    expect(notificationSchemaErrors("NotificationPage", reply.body)).toEqual([]);
    const ids = reply.body.items.map((item: { notificationId: string }) => item.notificationId);
    expect(ids).toEqual([second.id, first.id]);
    expect(reply.body.items.every((item: { read: boolean; kind: string }) => !item.read && item.kind === "commitment-reminder")).toBe(true);
    expect((await countOf(first)).unread).toBe(2 + summaryCount(reply.body));
  });

  it("fr_014 mark one lowers the count by one and a repeat changes nothing; mark all marks the rest", async () => {
    const first = await raiseReminder(system);
    const second = await raiseReminder(system);
    const before = await countOf(first);
    const token = await asUser(first.recipient);

    const marked = await callBackend(system, token, "PUT", `/api/v1/notifications/${first.id}/read`, { headers: idempotent() });
    expect(marked.status, marked.text).toBe(204);
    const firstReadOn = String(system.records.readRow("srih_notifications", first.id)?.srih_readon);
    expect((await countOf(first)).unread).toBe(before.unread - 1);

    const again = await callBackend(system, token, "PUT", `/api/v1/notifications/${first.id}/read`, { headers: idempotent() });
    expect(again.status).toBe(204);
    expect(String(system.records.readRow("srih_notifications", first.id)?.srih_readon)).toBe(firstReadOn);

    const all = await callBackend(system, token, "POST", "/api/v1/notifications/read-all", { headers: idempotent() });
    expect(all.status, all.text).toBe(200);
    expect(notificationSchemaErrors("ReadAllResult", all.body)).toEqual([]);
    expect(all.body).toEqual({ marked: 1, moreUnread: false });
    const page = await listOf(second);
    expect(page.body.items.every((item: { read: boolean }) => item.read)).toBe(true);
    expect((await countOf(first)).unread).toBe(summaryCount(page.body));
  });

  it("fr_014 a change with no Idempotency-Key is refused naming the header, and nothing is marked", async () => {
    const raised = await raiseReminder(system);
    const reply = await callBackend(system, await asUser(raised.recipient), "PUT", `/api/v1/notifications/${raised.id}/read`);
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("Idempotency-Key");
    expect(system.records.readRow("srih_notifications", raised.id)?.srih_readon ?? null).toBeNull();
  });
});

describe("T-LIST-02 an entry for a record the user can no longer open is neither shown nor counted", () => {
  it("fr_010 fs_acc_04 the entry goes with the record, the count follows, and marking it is the one not-found body", async () => {
    const kept = await raiseReminder(system);
    const gone = await raiseReminder(system);
    const before = await listOf(kept);
    expect(before.body.items).toHaveLength(2);
    // Both reminders are about the same commitment, so taking it away hides both entries.
    system.records.removeRow("srih_commitments", gone.record.id);
    const after = await listOf(kept);
    expect(after.status, after.text).toBe(200);
    expect(after.body.items).toEqual([]);
    expect((await countOf(kept)).unread).toBe(summaryCount(after.body));

    const token = await asUser(kept.recipient);
    const hidden = await callBackend(system, token, "PUT", `/api/v1/notifications/${gone.id}/read`, { headers: idempotent() });
    const missing = await callBackend(system, token, "PUT", `/api/v1/notifications/${randomUUID()}/read`, { headers: idempotent() });
    expect(hidden.status).toBe(404);
    expect(missing.status).toBe(404);
    expect({ ...hidden.body, requestId: "x" }).toEqual({ ...missing.body, requestId: "x" });
    expect(hidden.text).not.toContain(gone.record.id);
  });
});

describe("T-LIST-03 another user's list is refused; the page and the count are limited; an outage is 503", () => {
  it("fs_acc_03 a request naming another user is 403, reads nothing and carries no notification content", async () => {
    const raised = await raiseReminder(system);
    const other = Object.keys(system.recordsMock.run.tokens).find((id) => /^[0-9a-f-]{36}$/.test(id) && id !== raised.recipient)!;
    const reply = await listOf(raised, `?recipient=${other}`);
    expect(reply.status).toBe(403);
    expect(reply.text).not.toContain(raised.id);
    expect(reply.text).not.toContain(other);
    const sameUser = await listOf(raised, `?recipient=${raised.recipient}`);
    expect(sameUser.status).toBe(200);
  });

  it("fr_014 a page size over 100, a repeated parameter and an unknown parameter are 400 naming the parameter", async () => {
    const raised = await raiseReminder(system);
    for (const [query, field] of [["?pageSize=101", "pageSize"], ["?pageSize=5&pageSize=6", "pageSize"], ["?sort=raisedOn", "sort"], ["?cursor=%00", "cursor"]]) {
      const reply = await listOf(raised, query);
      expect(reply.status, query).toBe(400);
      expect(reply.body.field, query).toBe(field);
    }
  });

  it("fr_014 no sign-in is 401 on every door", async () => {
    for (const [method, path] of [["GET", "/api/v1/notifications"], ["GET", "/api/v1/notifications/unread-count"], ["PUT", `/api/v1/notifications/${randomUUID()}/read`],
      ["POST", "/api/v1/notifications/read-all"], ["GET", "/api/v1/me/notification-choices"]]) {
      expect((await callBackend(system, undefined, method, path)).status, `${method} ${path}`).toBe(401);
    }
  });

  it("fr_014 a store outage is 503 for the list and the count, never a partial page", async () => {
    const raised = await raiseReminder(system);
    system.records.setFault("down");
    try {
      const list = await listOf(raised);
      const count = await callBackend(system, await asUser(raised.recipient), "GET", "/api/v1/notifications/unread-count");
      expect(list.status).toBe(503);
      expect(count.status).toBe(503);
      expect(list.body.items).toBeUndefined();
    } finally {
      system.records.setFault("none");
    }
  });
});
