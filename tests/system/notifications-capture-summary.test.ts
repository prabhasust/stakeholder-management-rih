// F-032 T076 (T-CAP-02 to T-CAP-04; FR-006, FS-NOT-06, FS-CAP-06): the capture summary entry. A user with 3 capture items waiting that they may
// open sees one summary entry with the number 3, a link to the capture inbox and nothing of the items' content; with 0 waiting there is no
// entry; nothing is stored, scheduled or sent to Teams for it, and the job, which has no signed-in user, makes none.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { firstOf, storedItemsOf } from "../support/capture-calls";
import { notificationSchemaErrors } from "../support/notification-contract";
import { resetJobWorld, runSendJob, sendsToTeams, startJobWorld, NOTIFICATIONS } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

/** The lead the capture pack gives five waiting items (CAP-C35). The test leaves exactly `waiting` of them new, by setting the rest aside. */
async function leadWithWaiting(waiting: number): Promise<{ userId: string; items: Record<string, unknown>[] }> {
  const { userId } = firstOf("CAP-C35");
  const items = storedItemsOf(system, userId).filter((row) => row.srih_status === "new");
  expect(items.length).toBeGreaterThanOrEqual(waiting);
  for (const row of items.slice(waiting)) system.records.changeRow("srih_captureitems", String(row.srih_captureitemid), { srih_status: "dismissed" });
  return { userId, items: items.slice(0, waiting) };
}

const list = async (userId: string) => callBackend(system, await system.tokenFor(userId), "GET", "/api/v1/notifications");
const count = async (userId: string) => callBackend(system, await system.tokenFor(userId), "GET", "/api/v1/notifications/unread-count");

describe("T-CAP-02 three items waiting give one summary entry with the number and the link", () => {
  it("fr_006 fs_not_06 the first page holds a summary of 3 and the capture path, and nothing of the items' content", async () => {
    const { userId, items } = await leadWithWaiting(3);
    const reply = await list(userId);
    expect(reply.status, reply.text).toBe(200);
    expect(notificationSchemaErrors("NotificationPage", reply.body)).toEqual([]);
    expect(reply.body.captureSummary).toEqual({ kind: "capture-waiting", waitingCount: 3, capturePath: "/capture" });
    expect(reply.body.items).toEqual([]);
    for (const row of items) {
      expect(reply.text).not.toContain(String(row.srih_captureitemid));
      expect(reply.text).not.toContain(String(row.srih_proposedsummaryandfields).slice(0, 40));
    }
  });

  it("fr_006 the unread count includes the summary as one", async () => {
    const { userId } = await leadWithWaiting(3);
    const reply = await count(userId);
    expect(notificationSchemaErrors("UnreadCount", reply.body)).toEqual([]);
    expect(reply.body).toEqual({ unread: 1, atLeast: false });
  });
});

describe("T-CAP-03 nothing waiting gives no entry", () => {
  it("fr_006 with every item set aside the summary is absent or null and the count is 0", async () => {
    const { userId } = await leadWithWaiting(0);
    const reply = await list(userId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.captureSummary ?? null).toBeNull();
    expect((await count(userId)).body).toEqual({ unread: 0, atLeast: false });
  });

  it("fr_006 a user who may not use capture gets no summary and no error", async () => {
    const withoutCapture = Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id))
      .find((id) => storedItemsOf(system, id).length === 0);
    expect(withoutCapture).toBeDefined();
    const reply = await list(withoutCapture!);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.captureSummary ?? null).toBeNull();
  });
});

describe("T-CAP-04 nothing is stored, scheduled or sent to Teams for it, with no user signed in", () => {
  it("fr_006 fs_cap_06 after the job runs there is no notification row and no Teams message, and reading twice stores nothing", async () => {
    const { userId } = await leadWithWaiting(3);
    await list(userId);
    await list(userId);
    await runSendJob(system);
    expect(system.records.readRows(NOTIFICATIONS)).toEqual([]);
    expect(sendsToTeams(system)).toHaveLength(0);
  });
});
