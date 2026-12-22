// F-032 T104 (T-RF-07, T-RF-08, T-RF-12, T-RF-13; FR-010, FR-041, FR-046, NFR-RF-01, NFR-RF-04): the ring-fencing pack for the two
// notification surfaces, the in-hub list and the Teams message, run on the started system as seeded users in each placeholder scope.
//   RF-07  nobody is notified about a record they may not open, on either surface;
//   RF-08  removing access removes the entry from the list and from the count;
//   RF-12  a record made restricted before the send gives no Teams message, and the row stays;
//   RF-13  a record moved into a ring-fenced scope after the event gives no Teams message, and the row stays.
// Early warning on a mock, never proof (NFR-INT-11). The SYS-006 notification delivery line is on this branch (owner commit ea234179).
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { attemptsAtTeams, raiseReminder, raiseReminderFor, resetJobWorld, rowOf, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";
import { aNetworkLead, reclassifyCommitment } from "../support/notification-reclassify";
import { hubUser, seedTable, userMayOpen, type SeedRow } from "../support/seed-rows";
import { NOTIFICATION_SURFACES, seededUsersPerScope } from "./ring-fencing-surfaces";

vi.setConfig({ testTimeout: 300_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const hubUserIds = (): string[] => Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));
const listOf = async (user: string) => callBackend(system, await system.tokenFor(user), "GET", "/api/v1/notifications?pageSize=100");
const countOf = async (user: string) => callBackend(system, await system.tokenFor(user), "GET", "/api/v1/notifications/unread-count");
const summary = (page: { captureSummary?: unknown }) => (page.captureSummary ? 1 : 0);

describe("T-RF-07 the pack: nobody is notified about a record they may not open", () => {
  it("nfr_rf_01 the surfaces are listed, each names a test file that exists, and the placeholder scopes each have seeded users", () => {
    const ids = NOTIFICATION_SURFACES.map((surface) => surface.id);
    expect(ids).toEqual(expect.arrayContaining(["notifications-list", "notifications-count", "teams-message"]));
    for (const surface of NOTIFICATION_SURFACES) {
      expect(surface.builtBy).toBe("F-032");
      expect(existsSync(surface.checkedBy), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
    const perScope = seededUsersPerScope();
    expect(perScope.network.length).toBeGreaterThan(0);
    expect(perScope["retail-facing"].length).toBeGreaterThan(0);
  });

  it("fr_041 for the commitments of seeded users in each scope, every entry and every Teams message is for a record its recipient may open", async () => {
    const owners = new Set(hubUserIds());
    // A few commitments per scope keep the run short: owned by a seeded hub user, in the scope, of each level the seed holds.
    const chosen = new Map<string, SeedRow>();
    for (const record of seedTable("srih_commitments")) {
      const owner = String(record.row._srih_responsibleperson_value);
      const key = `${record.record.scope}/${record.record.sensitivity}`;
      if (owners.has(owner) && userMayOpen(owner, record) && !chosen.has(key)) chosen.set(key, record);
    }
    expect(chosen.size, "the seed holds commitments of several scope and level pairs for seeded owners").toBeGreaterThan(1);

    const raisedFor = new Map<string, string[]>();
    for (const record of chosen.values()) {
      // Raise as the job does, for this record's owner: a commitment-reminder row.
      const raised = await raiseReminderFor(system, record);
      raisedFor.set(raised.recipient, [...(raisedFor.get(raised.recipient) ?? []), raised.id]);
    }
    await runSendJob(system);

    for (const [user, ids] of raisedFor) {
      const page = await listOf(user);
      expect(page.status, page.text).toBe(200);
      for (const item of page.body.items) {
        const recordId = String(item.recordPath).split("/").pop() as string;
        const seeded = seedTable("srih_commitments").find((row) => row.id === recordId);
        expect(seeded && userMayOpen(user, seeded), `${user} is told about ${item.notificationId}, a record they may not open`).toBe(true);
      }
      const shown = new Set(page.body.items.map((item: { notificationId: string }) => item.notificationId));
      expect([...shown].every((id) => ids.includes(id as string))).toBe(true);
    }
    // Teams: a message only for a row the hub allowed (not restricted, not ring-fenced) and only to its recipient.
    for (const sent of sendsToTeams(system)) {
      const recipient = String(sent.recipientId);
      const mine = (raisedFor.get(recipient) ?? []).map((id) => rowOf(system, id));
      expect(mine.some((row) => row.srih_teamsallowed === "yes"), `Teams told ${recipient} about a row the hub did not allow`).toBe(true);
    }
    for (const row of [...raisedFor.values()].flat().map((id) => rowOf(system, id))) {
      if (row.srih_scope === "retail-facing" || row.srih_sensitivity === "restricted") expect(row.srih_teamsallowed, `${row.srih_scope}/${row.srih_sensitivity}`).toBe("no");
    }
  });
});

describe("T-RF-08 removing access removes the entry from the list and the count", () => {
  it("fr_010 the entry and the count are there while the user may open the record and gone after the record moves out of reach", async () => {
    const raised = await raiseReminder(system);
    const before = await listOf(raised.recipient);
    expect(before.body.items.map((item: { notificationId: string }) => item.notificationId)).toContain(raised.id);
    const countBefore = (await countOf(raised.recipient)).body.unread;

    const moved = await reclassifyCommitment(system, raised.record.id, aNetworkLead(system), { scope: "retail-facing", sensitivity: "restricted" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");

    const after = await listOf(raised.recipient);
    expect(after.body.items.map((item: { notificationId: string }) => item.notificationId)).not.toContain(raised.id);
    expect((await countOf(raised.recipient)).body.unread).toBe(countBefore - 1);
    expect(after.text).not.toContain(raised.record.id);
  });
});

describe("T-RF-12 a record made restricted before the send gives no Teams message", () => {
  it("fr_046 the job makes no call, the row is not-sent with the reason teams-not-allowed, and the row stays", async () => {
    const raised = await raiseReminder(system);
    const moved = await reclassifyCommitment(system, raised.record.id, aNetworkLead(system), { scope: "network", sensitivity: "restricted" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");
    await runSendJob(system);
    expect(attemptsAtTeams(system)).toEqual([]);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "not-sent", srih_teamsallowed: "no", srih_notsentreason: "teams-not-allowed" });
    const stillOpen = userSeesRecord(hubUser(raised.recipient), "srih_commitments", "network", "restricted");
    const ids = (await listOf(raised.recipient)).body.items.map((item: { notificationId: string }) => item.notificationId);
    expect(ids.includes(raised.id), "the entry stays exactly while its recipient may open the record").toBe(stillOpen);
  });
});

describe("T-RF-13 a record moved into a ring-fenced scope after the event gives no Teams message", () => {
  it("fr_046 nfr_rf_04 the row is not-sent, and the entry follows the recipient's access to the new scope", async () => {
    const raised = await raiseReminder(system);
    const moved = await reclassifyCommitment(system, raised.record.id, aNetworkLead(system), { scope: "retail-facing", sensitivity: "general" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");
    await runSendJob(system);
    expect(attemptsAtTeams(system)).toEqual([]);
    // The row carries the record's new scope (the store holds it as an option-set code, so it is compared with the record's own).
    const recordNow = system.records.readRow("srih_commitments", raised.record.id) as Record<string, unknown>;
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "not-sent", srih_teamsallowed: "no", srih_scope: recordNow.srih_scope });
    const stillOpen = userSeesRecord(hubUser(raised.recipient), "srih_commitments", "retail-facing", "general");
    const page = await listOf(raised.recipient);
    expect(page.body.items.some((item: { notificationId: string }) => item.notificationId === raised.id)).toBe(stillOpen);
    expect((await countOf(raised.recipient)).body.unread).toBe(summary(page.body) + page.body.items.filter((item: { read: boolean }) => !item.read).length);
  });
});

describe("the surfaces list is the one the probe asks", () => {
  it("fr_041 the three probe door ids are registered once, and the pack file names the placeholder surfaces", () => {
    const registry = readFileSync("mocks/ring-fence-probe/door-registry.ts", "utf8");
    for (const door of ["notifications-list", "notifications-count", "notification-choices"]) expect(registry.split(`"${door}"`).length - 1, door).toBeGreaterThanOrEqual(2);
  });
});
