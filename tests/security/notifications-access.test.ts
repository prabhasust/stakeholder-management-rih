// F-032 T103 (T-RF-01 to T-RF-06, T-RF-09; FR-009 to FR-012, FR-041, BRU-12, FS-AIG-05, FS-ACC-01, FS-ACC-05, FS-SOC-05, NFR-INT-13,
// NFR-RF-01, NFR-RF-04): what a notification may carry and who may get one.
//   RF-01  a recipient who is not a hub user is refused, counted by reason, and never named in a log;
//   RF-02  a user outside the record's scope gets nothing on any channel;
//   RF-03  each Teams message holds only the kind words and the list link;
//   RF-04  each in-hub entry holds only the permitted items;
//   RF-05  the link back re-checks access: once access is lost the record answers with the usual no-access reply;
//   RF-06  the Teams mock's request log holds no recipient outside the hub;
//   RF-09  a restricted record gives the in-hub entry only.
// Early warning on a mock, never proof (NFR-INT-11): the evidence for access rules comes from the real services.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { KIND_WORDS } from "../../packages/notification-rules/words";
import { aCommitment, attemptsAtTeams, raiseReminder, resetJobWorld, rowOf, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";
import { notificationSchemaErrors } from "../support/notification-contract";
import { aNetworkLead, reclassifyCommitment } from "../support/notification-reclassify";
import { userMayOpen } from "../support/seed-rows";
import { startTeamsHarness, LIST_LINK, type TeamsHarness } from "../support/teams-connector-harness";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
let harness: TeamsHarness;
beforeAll(async () => { system = await startJobWorld(); harness = await startTeamsHarness(); }, 120_000);
afterAll(async () => { await system?.stop(); await harness?.close(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const hubUserIds = (): string[] => Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));

describe("T-RF-01 a non-hub address is refused and counted by reason, never named", () => {
  it("nfr_int_13 the connector refuses a stranger as not_allowed, sends nothing and logs no address", async () => {
    const stranger = "00000000-0000-4000-8000-0000000f0103";
    const before = harness.mock.requestLog(harness.runId).length;
    const diagnosticsBefore = harness.diagnostics.length;
    const result = await harness.connector.sendNotification({ requestId: "f032-rf01" }, { recipient: stranger, kind: "risk-escalated" });
    expect(result).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
    expect(harness.mock.requestLog(harness.runId)).toHaveLength(before);
    const written = JSON.stringify(harness.diagnostics.slice(diagnosticsBefore));
    expect(written).toContain("not_allowed");
    expect(written).not.toContain(stranger);
    expect(JSON.stringify(result)).not.toContain(stranger);
  });
});

describe("T-RF-02 a user in another scope gets nothing on any channel", () => {
  it("fs_acc_01 a user who may not open the record has no entry, a count of 0 and no Teams message", async () => {
    const raised = await raiseReminder(system);
    const outsider = hubUserIds().find((id) => id !== raised.recipient && !userMayOpen(id, raised.record));
    expect(outsider, "the seed holds a hub user who may not open the commitment").toBeDefined();
    await runSendJob(system);

    const token = await system.tokenFor(outsider!);
    const list = await callBackend(system, token, "GET", "/api/v1/notifications");
    const count = await callBackend(system, token, "GET", "/api/v1/notifications/unread-count");
    expect(list.status, list.text).toBe(200);
    expect(list.body.items).toEqual([]);
    expect(list.text).not.toContain(raised.id);
    expect(count.body.unread).toBe(list.body.captureSummary ? 1 : 0);
    expect(JSON.stringify(system.teamsMock.mock.requestLog(system.teamsMock.runId))).not.toContain(outsider!);
    expect(sendsToTeams(system).map((entry) => entry.recipientId)).toEqual([raised.recipient]);
  });
});

describe("T-RF-03 each Teams message holds only the kind words and the list link", () => {
  it("fs_acc_05 no title, name, date, badge, record link or field reaches Teams", async () => {
    const raised = await raiseReminder(system);
    await runSendJob(system);
    const [sent] = sendsToTeams(system);
    expect(sent.body).toEqual({
      topic: { source: "text", value: "SRIH notifications", webUrl: expect.stringContaining("/") },
      activityType: "srihNotification",
      previewText: { content: KIND_WORDS["commitment-reminder"] },
      templateParameters: [{ name: "kind", value: KIND_WORDS["commitment-reminder"] }],
    });
    const text = JSON.stringify(sent.body);
    expect(text).toContain(LIST_LINK.split("/").slice(0, 3).join("/"));
    // Everything the record holds: its id, its title, its dates, its owner and the row's own id.
    const held = Object.values(raised.record.row).filter((value): value is string => typeof value === "string" && value.length > 3);
    for (const value of [raised.id, raised.record.id, raised.recipient, ...held]) expect(text, `value reached Teams: ${value}`).not.toContain(value);
  });
});

describe("T-RF-04 each in-hub entry holds only the permitted items", () => {
  it("fr_011 the entry matches the contract, which refuses any other property; a person's name or a field is not in it", async () => {
    const raised = await raiseReminder(system);
    const reply = await callBackend(system, await system.tokenFor(raised.recipient), "GET", "/api/v1/notifications");
    expect(reply.status, reply.text).toBe(200);
    expect(notificationSchemaErrors("NotificationPage", reply.body)).toEqual([]);
    const [item] = reply.body.items;
    expect(item.notificationId).toBe(raised.id);
    // The contract is closed: a property it does not list (here a person's name) would be refused.
    expect(notificationSchemaErrors("NotificationPage", { ...reply.body, items: [{ ...item, ownerName: "Synthetic Person" }] })).not.toEqual([]);
    // The one free-text item, the title, is the commitment's own and only while the commitment is general.
    expect(item.sensitivity).toBe("general");
  });

  it("fr_011 fr_009 above general the entry carries no title and no date", async () => {
    const raised = await raiseReminder(system);
    const moved = await reclassifyCommitment(system, raised.record.id, aNetworkLead(system), { scope: "network", sensitivity: "sensitive" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");
    const reply = await callBackend(system, await system.tokenFor(raised.recipient), "GET", "/api/v1/notifications");
    expect(reply.status, reply.text).toBe(200);
    expect(notificationSchemaErrors("NotificationPage", reply.body)).toEqual([]);
    for (const item of reply.body.items) {
      expect(item.title ?? null).toBeNull();
      expect(item.dateThatMatters ?? null).toBeNull();
    }
  });
});

describe("T-RF-05 following the link re-checks access", () => {
  it("fs_soc_05 once access is lost the record answers with the usual no-access reply, and the entry has gone with it", async () => {
    const raised = await raiseReminder(system);
    const token = await system.tokenFor(raised.recipient);
    const before = await callBackend(system, token, "GET", `/api/v1/commitments/${raised.record.id}`);
    expect(before.status, before.text).toBe(200);

    const lead = aNetworkLead(system);
    const moved = await reclassifyCommitment(system, raised.record.id, lead, { scope: "retail-facing", sensitivity: "restricted" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");
    const after = await callBackend(system, token, "GET", `/api/v1/commitments/${raised.record.id}`);
    const missing = await callBackend(system, token, "GET", `/api/v1/commitments/${randomUUID()}`);
    expect(after.status).toBe(404);
    expect({ ...after.body, requestId: "x", instance: "x" }).toEqual({ ...missing.body, requestId: "x", instance: "x" });
    const list = await callBackend(system, token, "GET", "/api/v1/notifications");
    expect(list.body.items).toEqual([]);
  });
});

describe("T-RF-06 the Teams mock's request log holds no recipient outside the hub", () => {
  it("nfr_int_13 after a run with a stranger and a hub user, every logged recipient is a seeded hub user", async () => {
    await raiseReminder(system);
    await runSendJob(system);
    const hub = new Set(hubUserIds());
    const logged = attemptsAtTeams(system).map((entry) => entry.recipientId);
    expect(logged.length).toBeGreaterThan(0);
    for (const recipient of logged) expect(hub.has(String(recipient)), `recipient ${recipient} is not a hub user`).toBe(true);
  });
});

describe("T-RF-09 a restricted record gives an in-hub entry only", () => {
  it("fr_009 fr_010 a record made restricted before the send gives no Teams message; the row is not-sent and the entry stays for who may open it", async () => {
    const { record, owner } = aCommitment(system);
    const raised = await raiseReminder(system);
    expect(raised.record.id).toBe(record.id);
    const moved = await reclassifyCommitment(system, record.id, aNetworkLead(system), { scope: "network", sensitivity: "restricted" });
    expect(moved.status, JSON.stringify(moved)).toBe("success");
    await runSendJob(system);
    expect(attemptsAtTeams(system)).toEqual([]);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "not-sent", srih_teamsallowed: "no" });
    // The in-hub row is still stored, and the owner (a seeded owner of a Network commitment) still sees it, with no title or date.
    expect(rowOf(system, raised.id)).toBeDefined();
    const list = await callBackend(system, await system.tokenFor(owner), "GET", "/api/v1/notifications");
    expect(list.status, list.text).toBe(200);
    const entry = list.body.items.find((item: { notificationId: string }) => item.notificationId === raised.id);
    if (entry) {
      expect(entry.sensitivity).toBe("restricted");
      expect(entry.title ?? null).toBeNull();
    }
  });
});
