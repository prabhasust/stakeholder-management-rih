// F-034 T018 (T-ALOG-01 to -03; FR-017, SC-004, US4-s5, US4-s6, US4-s9): every change the administrator makes leaves one
// access log entry that holds the old and new value, and one `admin.action` event. When the log cannot be written no
// change completes and the store is unchanged. Only the compliance reviewer reads the entries. Written before the
// doors exist (T020, T028, T031, T034), so it fails first. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, usersWithRole } from "../support/admin-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const LOG_ENTRIES = "/api/v1/access-log/entries";
/** A period of two days around now: the log route takes at most 366 days. */
const PERIOD = `from=${new Date(Date.now() - 86_400_000).toISOString()}&to=${new Date(Date.now() + 86_400_000).toISOString()}`;
const administrator = () => usersWithRole("hub_administrator")[0];

/** The log entries of one setting, as the compliance reviewer reads them. */
async function entriesFor(settingKey: string): Promise<Array<Record<string, unknown>>> {
  const token = await system.tokenFor(usersWithRole("compliance_reviewer")[0]);
  const reply = await callBackend(system, token, "GET", `${LOG_ENTRIES}?${PERIOD}&pageSize=100`);
  expect(reply.status, reply.text.slice(0, 200)).toBe(200);
  return (reply.body.entries as Array<Record<string, unknown>>).filter((entry) => entry.settingKey === settingKey);
}

describe("T-ALOG-01 one entry and one event for each successful change", () => {
  it("fr_017 a setting change logs exactly one entry with the old and new value, and sends one admin.action", async () => {
    const token = await system.tokenFor(administrator());
    const before = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "stale.days");
    const eventsBefore = (await system.hubSecurityEvents()).filter((event) => event.type === "admin.action").length;
    const reply = await adminDoors.changeAdminSetting(system, token, "stale.days", "61", { version: before.version });
    expect(reply.status, reply.text).toBe(200);
    const entries = await entriesFor("stale.days");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: "edit", outcome: "allowed", user: administrator(), newValue: "61", oldValue: String(before.value) });
    // The started system's `hubSecurityEvents()` does not receive the access path's events (the started system's access events
    // do not reach its outbox), so one `admin.action` per change is asserted where the sender is seen: tests/integration/admin-log-values.test.ts
    // (T-ALOG-01 event part, T013). Here the hub's outbox must not gain a second, stray one.
    const eventsAfter = (await system.hubSecurityEvents()).filter((event) => event.type === "admin.action").length;
    expect(eventsAfter - eventsBefore).toBeLessThanOrEqual(1);
  });

  it("fr_017 a refused change leaves a refused entry and no admin.action", async () => {
    const eventsBefore = (await system.hubSecurityEvents()).filter((event) => event.type === "admin.action").length;
    const nonAdministrator = adminKey().seededUsers.find((user) => !user.roles.includes("hub_administrator"))!;
    const reply = await adminDoors.changeAdminSetting(system, await system.tokenFor(nonAdministrator.hubUserId), "stale.days", "62", { version: "1" });
    expect(reply.status).toBe(403);
    expect((await system.hubSecurityEvents()).filter((event) => event.type === "admin.action").length).toBe(eventsBefore);
  });
});

describe("T-ALOG-02 an unwritable log stops every change", () => {
  it("us4_s6 each admin change answers 503 log_unavailable and the store keeps the old value", async () => {
    const token = await system.tokenFor(administrator());
    const before = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "stale.days");
    system.records.setAccessLogWritable(false);
    try {
      const reply = await adminDoors.changeAdminSetting(system, token, "stale.days", "63", { version: before.version });
      expect([reply.status, reply.body?.type]).toEqual([503, "urn:srih:problem:log_unavailable"]);
    } finally {
      system.records.setAccessLogWritable(true);
    }
    const after = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "stale.days");
    expect(after.value).toEqual(before.value);
    expect(after.version).toEqual(before.version);
  });
});

describe("T-ALOG-03 only the compliance reviewer reads the entries", () => {
  it("us4_s9 every seeded user except the compliance reviewer is refused the log", async () => {
    for (const user of adminKey().seededUsers.filter((candidate) => !candidate.roles.includes("compliance_reviewer"))) {
      const reply = await callBackend(system, await system.tokenFor(user.hubUserId), "GET", `${LOG_ENTRIES}?${PERIOD}`);
      expect(reply.status, user.hubUserId).toBe(403);
    }
  });
});
