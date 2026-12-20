// F-034 T030 (T-AUSE-01, -02, -03, -05, -07 and the store-call budget D-34-01; FR-019 to FR-022, US5-s1 to s3, s5, SC-005): the
// usage report on a started system, as the hub administrator. The figures are checked against the usage weeks of the
// administration answer key. Written before the usage door exists (T031), so every case fails first (501). Synthetic data only.
// A run that crosses Monday 00:00 Canberra time changes the current week; each case reads the week at its start.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addWeeks, weekStartOf } from "../../packages/canonical-model/weeks";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, usersWithRole } from "../support/admin-doors";

// The marks are written after the reply, so some cases wait for them (up to 20 seconds).
vi.setConfig({ testTimeout: 60_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface KeyWeek {
  weekOffset: number; pilotUsers: number; activeUsers: number; captures: number; confirmations: number;
  aiSuggestions: { made: number; accepted: number; edited: number; rejected: number; acceptedIncludingEdited: number };
  openedBy?: string[];
}
const keyWeeks = () => adminKey().usageWeeks as KeyWeek[];
const keyWeek = (offset: number) => keyWeeks().find((week) => week.weekOffset === offset)!;
const currentWeek = () => weekStartOf(new Date());
const administrator = () => usersWithRole("hub_administrator")[0];

/** The figures of a report, without the week names, as the key holds them. */
const figuresOf = (report: Record<string, unknown>) => ({
  pilotUsers: report.pilotUsers, activeUsers: report.activeUsers, captures: report.captures, confirmations: report.confirmations,
  aiSuggestions: report.aiSuggestions,
});
const figuresOfKey = (week: KeyWeek) => ({
  pilotUsers: week.pilotUsers, activeUsers: week.activeUsers, captures: week.captures, confirmations: week.confirmations, aiSuggestions: week.aiSuggestions,
});

async function report(week?: string, requestId?: string) {
  return adminDoors.readUsageReport(system, await system.tokenFor(administrator()), week, requestId);
}

/** Waits until the marks the hub writes after a reply or a pick-up have reached the store (they are not waited for). */
async function marksSettledAt(count: (mark: string) => number, expected: { held: number; opened: number }): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (count("held-business-role") >= expected.held && count("opened") >= expected.opened) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
const markCount = (mark: string): number => system.records.readRows("srih_weeklyactivities").filter((row) => row.srih_mark === mark && row.srih_weekstart === currentWeek()).length;

describe("T-AUSE-02 past weeks", () => {
  it.each([-2, -1])("fr_019 week offset %i shows the figures of the answer key, with 'accepted (including edited)' = accepted + edited", async (offset) => {
    const week = addWeeks(currentWeek(), offset);
    const reply = await report(week);
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    const sunday = new Date(Date.parse(`${week}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
    expect(reply.body.week).toEqual({ start: week, end: sunday, timeZone: "Australia/Sydney" });
    expect(figuresOf(reply.body)).toEqual(figuresOfKey(keyWeek(offset)));
    expect(reply.body.aiSuggestions.acceptedIncludingEdited).toBe(reply.body.aiSuggestions.accepted + reply.body.aiSuggestions.edited);
  });
});

describe("T-AUSE-01 the current week", () => {
  it("fr_019 after one pick-up run and the key's users opening the hub, the current week is the default and equals the key's offset 0", async () => {
    await system.runDirectoryPickup();
    const opened = keyWeek(0).openedBy ?? [];
    for (const userId of opened) {
      const me = await callBackend(system, await system.tokenFor(userId), "GET", "/api/me");
      expect(me.status).toBe(200);
    }
    await marksSettledAt(markCount, { held: keyWeek(0).pilotUsers, opened: opened.length });
    const week = currentWeek();
    const byDefault = await report();
    expect(byDefault.status, byDefault.text.slice(0, 300)).toBe(200);
    expect(byDefault.body.week.start).toBe(week);
    expect(byDefault.body.currentWeek).toBe(week);
    // The other capture seeds carry no dates of their own, so the mock dates them at the start time, in this week; the key's
    // offset 0 lists none (OPEN QUESTION in implementation-notes.md). Captures and confirmations are therefore a floor here.
    const { captures, confirmations, ...rest } = figuresOf(byDefault.body);
    const { captures: keyCaptures, confirmations: keyConfirmations, ...keyRest } = figuresOfKey(keyWeek(0));
    expect(rest).toEqual(keyRest);
    expect(captures).toBeGreaterThanOrEqual(keyCaptures);
    expect(confirmations).toBeGreaterThanOrEqual(keyConfirmations);
    expect((await report(week)).body).toEqual(byDefault.body);
  });

  it("fr_019 the earliest week is 104 weeks before the current one, and a week outside the range is refused naming week", async () => {
    const week = currentWeek();
    expect((await report()).body.earliestWeek).toBe(addWeeks(week, -104));
    for (const bad of [addWeeks(week, 1), addWeeks(week, -105), "2026-12-02", "not-a-date", "2026-13-01"]) {
      const reply = await report(bad);
      expect(reply.status, bad).toBe(400);
      expect(reply.body.field, bad).toBe("week");
    }
  });

  it("sc_005 the past weeks are unchanged by the run's own sign-ins and pick-up", async () => {
    for (const offset of [-2, -1]) {
      const reply = await report(addWeeks(currentWeek(), offset));
      expect(figuresOf(reply.body)).toEqual(figuresOfKey(keyWeek(offset)));
    }
  });
});

describe("T-AUSE-03 a pilot user who has not been active", () => {
  it("fr_020 the report says N of M with N below M, and holds no name or id", async () => {
    const reply = await report(addWeeks(currentWeek(), -2));
    expect(reply.body.activeUsers).toBeLessThan(reply.body.pilotUsers);
    const everyone = adminKey().seededUsers.map((user) => user.hubUserId);
    for (const id of everyone) expect(reply.text).not.toContain(id);
    expect(Object.keys(reply.body).sort()).toEqual(["activeUsers", "aiSuggestions", "captures", "confirmations", "currentWeek", "earliestWeek", "hasActivity", "pilotUsers", "week"]);
  });
});

describe("T-AUSE-05 a week with no data", () => {
  it("us5_s5 every figure is 0 and hasActivity is false", async () => {
    const reply = await report(addWeeks(currentWeek(), -20));
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(reply.body).toMatchObject({
      pilotUsers: 0, activeUsers: 0, captures: 0, confirmations: 0, hasActivity: false,
      aiSuggestions: { made: 0, accepted: 0, edited: 0, rejected: 0, acceptedIncludingEdited: 0 },
    });
  });

  it("fr_019 a week with figures has hasActivity true", async () => {
    expect((await report(addWeeks(currentWeek(), -1))).body.hasActivity).toBe(true);
  });
});

describe("T-AUSE-07 the pick-up marks every business-role holder", () => {
  it("fr_021 each pilot user of the current week has one held-business-role row, and no administrator-only account has one", async () => {
    await system.runDirectoryPickup();
    await marksSettledAt(markCount, { held: keyWeek(0).pilotUsers, opened: 0 });
    const rows = system.records.readRows("srih_weeklyactivities").filter((row) => row.srih_weekstart === currentWeek() && row.srih_mark === "held-business-role");
    expect(rows).toHaveLength(keyWeek(0).pilotUsers);
    expect(new Set(rows.map((row) => row.srih_user)).size).toBe(rows.length);
    const businessRoles = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
    const holders = new Set(adminKey().seededUsers.filter((user) => user.roles.some((role) => businessRoles.includes(role))).map((user) => user.hubUserId));
    for (const row of rows) expect(holders.has(String(row.srih_user)), String(row.srih_user)).toBe(true);
  });
});

describe("D-34-01 the store-call budget", () => {
  it("fr_019 one usage page makes at most 12 $count calls, all as the service identity and count-only", async () => {
    const requestId = randomUUID();
    const reply = await report(undefined, requestId);
    expect(reply.status).toBe(200);
    const counts = system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId && entry.outcome.startsWith("countRecordsByScope"));
    expect(counts.length).toBeGreaterThan(0);
    expect(counts.length).toBeLessThanOrEqual(12);
    // A count asks for a filter and nothing else: no field list, no page.
    for (const entry of counts) expect(entry.fieldNames).toEqual(["$filter"]);
  });
});
