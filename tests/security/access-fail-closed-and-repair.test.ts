// T066 (T-FC-01, T-FC-03, T-FC-04, SC-012; FR-028, FR-031, FR-017): fail closed, and the two repairs.
// The settings rows are broken directly in the records mock (the fixture, not a route: no route lets them be broken).
// While they are missing, invalid or incomplete every business request by every user is refused and no opinion field
// is shown. A member of the repair group may read the settings and make exactly two repairs: map the repair group to
// hub_administrator, or restore the last valid version. Each repair writes an `access.repair` entry (log action
// `repair`) whose detail holds `action=repair_map_group` or `action=repair_restore` (data-model section 8, AM-16;
// pr feedback 1 item 4: never `repair=`) and sends one admin.action event, and nothing else. Any other change in
// repair mode is 403, logged, and changes nothing. Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { API } from "../support/records-mock-client";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { accessLogEntryCount, entriesWithUnlistedDetailKeys } from "../support/access-log-detail";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const administrator = key.seededHubUsers.find((user) => user.personaKey === "hub-administrator")!;
const withBusinessRoles = key.seededHubUsers.filter((user) => user.scopes.length > 0 && user.roles.length > 0);
/** The profile's repair administrator group: the hub administrator group (tests/support/access-backend.ts raiseToRepairProfile). */
const REPAIR_GROUP = "0e5a1000-0000-5000-8000-8fe5689e23f2";
const ALL_USERS_GROUP = "0e5a1000-0000-5000-8000-4d57f02b7d59";

type Mapping = { groupId: string; roles: string[] };
interface SettingRow { id: string; etag: string; value: string }

let world: AccessBackend;
let seeded: Record<string, SettingRow>;

/** The setting rows as stored, by key, read straight from the mock as the administrator. */
async function storedRows(): Promise<Record<string, SettingRow>> {
  const reply = await world.records.call(administrator.hubUserId, "GET", `${API}/srih_settings?$select=srih_settingid,srih_key,srih_value`, {
    headers: { prefer: "odata.maxpagesize=100" },
  });
  expect(reply.status, JSON.stringify(reply.body)).toBe(200);
  const rows: Record<string, SettingRow> = {};
  for (const row of reply.body.value as Array<Record<string, string>>) {
    rows[row.srih_key] = { id: row.srih_settingid, etag: row["@odata.etag"], value: row.srih_value };
  }
  return rows;
}

/** The fixture: writes a setting row's raw text in the mock, around the BFF. */
async function writeRaw(settingKey: string, text: string): Promise<void> {
  const row = (await storedRows())[settingKey];
  const reply = await world.records.call(administrator.hubUserId, "PATCH", `${API}/srih_settings(${row.id})`, {
    headers: { "If-Match": row.etag }, body: { srih_value: text },
  });
  expect(reply.status, `${settingKey} ${JSON.stringify(row)} ${JSON.stringify(reply.body)}`).toBeLessThan(300);
}

async function putAsRepairer(settingKey: string, value: unknown) {
  const rows = await storedRows();
  return world.backend.request(`/api/v1/access/settings/${settingKey}`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${fakeTokenFor(administrator)}`, "content-type": "application/json", "if-match": rows[settingKey].etag,
      "idempotency-key": randomUUID(),
    },
    body: JSON.stringify({ value }),
  });
}

const myAccess = (user: SeededHubUserEntry) =>
  world.backend.request("/api/v1/me/access", { headers: { authorization: `Bearer ${fakeTokenFor(user)}` } });

/** Every business user is refused, and a business read gives back no row and so no opinion field. */
async function expectEveryoneRefused(label: string): Promise<void> {
  for (const user of withBusinessRoles) {
    expect((await myAccess(user)).status, `${label} ${user.personaKey}`).toBe(403);
    const listed = await world.recordsFor(user).list("interaction", { pageSize: 5 });
    expect(listed.status, `${label} ${user.personaKey}`).toBe("failure");
  }
}

beforeAll(async () => {
  world = await startAccessBackend();
  seeded = await storedRows();
});
afterAll(async () => { await world.close(); });
// Each test starts from the seeded settings.
beforeEach(async () => {
  const now = await storedRows();
  for (const [settingKey, row] of Object.entries(seeded)) if (now[settingKey].value !== row.value) await writeRaw(settingKey, row.value);
});

describe("T-FC-01 settings missing, invalid or incomplete fail closed", () => {
  it("refuses every business request by every user in each case", async () => {
    const roles = JSON.parse(seeded["identity.hubGroupRoles"].value) as Mapping[];
    const cases: Array<[string, string, string]> = [
      ["invalid", "access.ringFencedScopes", "not json"],
      ["incomplete", "identity.hubGroupClearances", JSON.stringify(JSON.parse(seeded["identity.hubGroupClearances"].value).slice(1))],
      ["no administrator", "identity.hubGroupRoles", JSON.stringify(roles.filter((entry) => !entry.roles.includes("hub_administrator")))],
      ["empty", "access.hiddenFields", ""],
    ];
    for (const [label, settingKey, text] of cases) {
      await writeRaw(settingKey, text);
      await expectEveryoneRefused(label);
      await writeRaw(settingKey, seeded[settingKey].value);
    }
  }, 120_000);
});

describe("T-FC-03 the repair group reads the settings and maps itself to hub_administrator", () => {
  it("logs one repair entry with action=repair_map_group and one admin.action, and business works once the settings validate", async () => {
    const roles = JSON.parse(seeded["identity.hubGroupRoles"].value) as Mapping[];
    await writeRaw("identity.hubGroupRoles", JSON.stringify(roles.filter((entry) => !entry.roles.includes("hub_administrator"))));

    const view = await world.backend.request("/api/v1/access/settings", { headers: { authorization: `Bearer ${fakeTokenFor(administrator)}` } });
    expect(view.status).toBe(200);
    expect(view.json()).toMatchObject({ state: "unusable", problems: [{ key: "identity.hubGroupRoles", problem: "no-administrator-mapping" }] });

    const eventsBefore = world.events.length;
    const mapped = await putAsRepairer("identity.hubGroupRoles", [{ groupId: REPAIR_GROUP, roles: ["hub_administrator"] }]);
    expect(mapped.status).toBe(200);
    const sent = world.events.slice(eventsBefore);
    expect(sent).toHaveLength(1);
    expect(buildAccessEvents(sent[0], new Date().toISOString()).map((built) => built.event.type)).toEqual(["admin.action"]);
    const entry = world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", sent[0].logEntryId);
    expect(entry).toMatchObject({ srih_action: "repair", srih_actinguser: administrator.hubUserId });
    expect(String(entry?.srih_detail)).toContain("action=repair_map_group");
    expect(String(entry?.srih_detail)).not.toContain("repair=");

    // Settings now validate with the administrator mapped; a normal change puts the business mappings back.
    const saved = await world.backend.request("/api/v1/access/settings/identity.hubGroupRoles", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${fakeTokenFor(administrator)}`, "content-type": "application/json",
        "if-match": (await storedRows())["identity.hubGroupRoles"].etag, "idempotency-key": randomUUID(),
      },
      body: JSON.stringify({ value: roles }),
    });
    expect(saved.status).toBe(200);
    for (const user of withBusinessRoles) expect((await myAccess(user)).status, user.personaKey).toBe(200);
  }, 120_000);

  // The restore moved to F-049 (CR-F006-04, pr feedback 2 items 5 and 6). Until it is built a restore is refused:
  // 403, one refused settings-change entry naming the caller, one access.denied, and the row unchanged.
  it("refuses a restore until F-049 builds it: 403, one refused entry, one access.denied, row unchanged", async () => {
    await writeRaw("access.ringFencedScopes", "not json");
    const before = await storedRows();
    const eventsBefore = world.events.length;
    const restored = await putAsRepairer("access.ringFencedScopes", JSON.parse(seeded["access.ringFencedScopes"].value));
    expect(restored.status).toBe(403);
    expect(restored.json().type).toBe("urn:srih:problem:not_allowed");
    const sent = world.events.slice(eventsBefore);
    expect(sent).toHaveLength(1);
    expect(buildAccessEvents(sent[0], new Date().toISOString()).map((built) => built.event.type)).toEqual(["access.denied"]);
    const entry = world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", sent[0].logEntryId);
    expect(entry).toMatchObject({ srih_action: "settings-change", srih_outcome: "refused", srih_actinguser: administrator.hubUserId });
    expect(await storedRows()).toEqual(before);
  });

  it.todo("restores the last valid version of an invalid row, logged with action=repair_restore (F-049, CR-F006-04)");
});

describe("T-FC-04 any other change in repair mode is refused", () => {
  it("refuses a self-grant, a new scope, a hidden-field change, a value never saved and another group's mapping, logged, nothing changed", async () => {
    await writeRaw("access.ringFencedScopes", "not json");
    const before = await storedRows();
    const roles = JSON.parse(seeded["identity.hubGroupRoles"].value) as Mapping[];
    const scopes = JSON.parse(seeded["identity.hubGroupScopes"].value) as Array<{ groupId: string; scope: string }>;
    const attempts: Array<[string, unknown]> = [
      ["identity.hubGroupRoles", [...roles, { groupId: ALL_USERS_GROUP, roles: ["engager"] }]],
      ["identity.hubGroupScopes", [...scopes, { groupId: ALL_USERS_GROUP, scope: "network" }]],
      ["access.hiddenFields", []],
      ["access.ringFencedScopes", ["network", "retail-facing"]],
      ["identity.hubGroupRoles", [{ groupId: ALL_USERS_GROUP, roles: ["hub_administrator"] }]],
    ];
    for (const [settingKey, value] of attempts) {
      const eventsBefore = world.events.length;
      const reply = await putAsRepairer(settingKey, value);
      expect(reply.status, settingKey).toBe(403);
      expect(world.events.slice(eventsBefore), settingKey).toHaveLength(1);
    }
    expect(await storedRows()).toEqual(before);
  }, 60_000);
});

// pr feedback 1 item 4: every entry this suite wrote (repairs, refusals, settings changes) holds only the detail keys
// data-model section 8 lists. Runs last in the file, so it reads what the tests above wrote.
describe("data-model section 8 detail keys", () => {
  it("every access log entry written in this suite uses only the listed detail keys", () => {
    expect(accessLogEntryCount(world)).toBeGreaterThan(0);
    expect(entriesWithUnlistedDetailKeys(world)).toEqual([]);
  });
});
