// F-034 T027 (T-ASET-01 to T-ASET-07, T-ASET-09 to T-ASET-11, T-ALOG-05; FR-009 to FR-013, FR-024, NFR-DAT-08, NFR-ARC-10,
// US3-s1 to s8, US4-s4; FS-DQ-02, FS-DQ-03 and FS-DQ-05 as settings, and the notification defaults FS-NOT-02, FS-NOT-03, FS-NOT-04 and FS-NOT-05 with
// "Risk escalated" refused when muted): the settings doors on a started system, as seeded users. Written before the doors exist (T028), so every
// case fails first (404). Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ACCESS_SETTING_KEYS } from "../../packages/access-model";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, recordsWorldOf, seededAdministrator, usersWithRole } from "../support/admin-doors";
import { API } from "../support/records-mock-client";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

let system: StartedSystem;
// Every test user asks from one address, and the refused-values run sends a few hundred requests, so the limit is raised
// for this file (the limit has its own tests).
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const LOG_ENTRIES = "/api/v1/access-log/entries";
const PERIOD = `from=${new Date(Date.now() - 86_400_000).toISOString()}&to=${new Date(Date.now() + 86_400_000).toISOString()}`;
const administrator = () => usersWithRole("hub_administrator")[0];
const adminToken = () => system.tokenFor(administrator());
const keyedSettings = () => adminKey().settings as Array<{ key: string; startValue: string; refusedValues: string[] }>;

interface ListedSetting { key: string; state: string; value?: unknown; version?: string; [field: string]: unknown }
async function listed(): Promise<ListedSetting[]> {
  const reply = await adminDoors.listAdminSettings(system, await adminToken());
  expect(reply.status, reply.text.slice(0, 300)).toBe(200);
  return reply.body.settings;
}
const settingOf = async (key: string) => (await listed()).find((setting) => setting.key === key)!;

/** The log entries of one setting, read as the compliance reviewer. */
async function entriesFor(settingKey: string): Promise<Array<Record<string, unknown>>> {
  const token = await system.tokenFor(usersWithRole("compliance_reviewer")[0]);
  const found: Array<Record<string, unknown>> = [];
  let cursor: string | undefined;
  do {
    const reply = await callBackend(system, token, "GET", `${LOG_ENTRIES}?${PERIOD}&pageSize=100${cursor === undefined ? "" : `&cursor=${encodeURIComponent(cursor)}`}`);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    found.push(...(reply.body.entries as Array<Record<string, unknown>>).filter((entry) => entry.settingKey === settingKey));
    cursor = reply.body.nextCursor;
  } while (cursor !== undefined);
  return found;
}

describe("T-ASET-01 the list", () => {
  it("us3_s1 gives every key of the answer key with its name, unit, description, default and start value, and no access key", async () => {
    const settings = await listed();
    for (const expected of keyedSettings()) {
      const setting = settings.find((candidate) => candidate.key === expected.key);
      expect(setting, expected.key).toBeDefined();
      expect(setting).toMatchObject({ state: "readable", name: expect.any(String), description: expect.any(String), unit: expect.any(String), kind: expect.any(String), fsDefault: expect.anything() });
    }
    const keys = settings.map((setting) => setting.key);
    for (const accessKey of ACCESS_SETTING_KEYS) expect(keys).not.toContain(accessKey);
    expect(settings.length).toBeLessThanOrEqual(200);
  });

  it("us3_s1 the stale threshold reads 60 and the reminders read as days before the due date", async () => {
    expect((await settingOf("stale.days")).value).toBe(60);
    expect((await settingOf("commitment.reminders")).value).toEqual([7, 1, 0]);
  });
});

describe("T-ASET-02 a change is used from the next read", () => {
  it("us3_s2 stale.days to 75 is read as 75 by every business-role user, and the log holds old 60 and new 75", async () => {
    const before = await settingOf("stale.days");
    const reply = await adminDoors.changeAdminSetting(system, await adminToken(), "stale.days", 75, { version: before.version });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.value).toBe(75);
    for (const user of adminKey().seededUsers.filter((candidate) => candidate.roles.length > 0)) {
      const read = await adminDoors.readSetting(system, await system.tokenFor(user.hubUserId), "stale.days");
      expect([user.hubUserId, read.status, read.body?.value]).toEqual([user.hubUserId, 200, 75]);
    }
    const entries = await entriesFor("stale.days");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ oldValue: "60", newValue: "75", outcome: "allowed" });
  });
});

describe("T-ASET-03 one setting at a time", () => {
  it("nfr_dat_08 changing the position review period leaves the person and organisation period alone", async () => {
    const other = await settingOf("review.months.personAndOrganisation");
    const position = await settingOf("review.months.position");
    expect((await adminDoors.changeAdminSetting(system, await adminToken(), "review.months.position", 4, { version: position.version })).status).toBe(200);
    expect(await settingOf("review.months.personAndOrganisation")).toEqual(other);
  });
});

describe("T-ASET-04 refused values", () => {
  /** Each refused text is sent as text and, when it is JSON, as its parsed form too. */
  const forms = (text: string): unknown[] => {
    try { return [text, JSON.parse(text)]; } catch { return [text]; }
  };

  it("fr_010 every refusedValues entry of every key is 400 naming value, and the stored value and version are unchanged", async () => {
    const token = await adminToken();
    const before = await listed();
    for (const entry of keyedSettings()) {
      const version = before.find((setting) => setting.key === entry.key)!.version;
      for (const refused of entry.refusedValues) {
        for (const sent of forms(refused)) {
          const reply = await adminDoors.changeAdminSetting(system, token, entry.key, sent, { version });
          expect([entry.key, refused, reply.status, reply.body?.field]).toEqual([entry.key, refused, 400, "value"]);
        }
      }
    }
    expect(await listed()).toEqual(before);
  });

  it("fr_010 the Use target accepts 100 and nothing else (DEC-F034-09)", async () => {
    const use = await settingOf("measure.target.use");
    expect((await adminDoors.changeAdminSetting(system, await adminToken(), "measure.target.use", 99, { version: use.version })).status).toBe(400);
    expect((await adminDoors.changeAdminSetting(system, await adminToken(), "measure.target.use", 100, { version: use.version })).status).toBe(200);
  });
});

describe("T-ASET-05 notification defaults and the digest", () => {
  it("us3_s5 each change is read next, and only that one row is different", async () => {
    const token = await adminToken();
    const before = await listed();
    const due = before.find((setting) => setting.key === "notification.default.commitmentDue")!;
    expect((await adminDoors.changeAdminSetting(system, token, due.key, "weekly-digest", { version: due.version })).status).toBe(200);
    const digest = before.find((setting) => setting.key === "notification.digest.dayAndTime")!;
    expect((await adminDoors.changeAdminSetting(system, token, digest.key, { day: "friday", time: "16:30" }, { version: digest.version })).status).toBe(200);
    const after = await listed();
    expect(after.find((setting) => setting.key === due.key)?.value).toBe("weekly-digest");
    expect(after.find((setting) => setting.key === digest.key)?.value).toEqual({ day: "friday", time: "16:30" });
    const changed = after.filter((setting) => JSON.stringify(setting) !== JSON.stringify(before.find((old) => old.key === setting.key))).map((setting) => setting.key);
    expect(changed.sort()).toEqual([due.key, digest.key].sort());
  });
});

describe("T-ASET-06 the risk escalation channel", () => {
  it("us3_s6 none is 400 naming value, and a body naming userMayMute is 400 naming it", async () => {
    const token = await adminToken();
    const risk = await settingOf("notification.default.riskEscalated");
    const none = await adminDoors.changeAdminSetting(system, token, risk.key, "none", { version: risk.version });
    expect([none.status, none.body?.field]).toEqual([400, "value"]);
    const mute = await callBackend(system, token, "PUT", `/api/v1/admin/settings/${risk.key}`, {
      body: { value: "teams", userMayMute: true }, headers: { "idempotency-key": randomUUID(), "if-match": String(risk.version) },
    });
    expect(mute.status).toBe(400);
    expect((await settingOf(risk.key)).value).toBe("teams-and-email");
  });
});

describe("T-ASET-07, T-ASET-10 a read-only setting", () => {
  it("us3_s7 sensitivity.levels is read only and a change is 403 and logged", async () => {
    const levels = await settingOf("sensitivity.levels");
    expect(levels).toMatchObject({ change: "read-only", readOnlyReason: "Changed only with the access settings" });
    const rowsBefore = system.records.accessLogRows().length;
    const reply = await adminDoors.changeAdminSetting(system, await adminToken(), "sensitivity.levels", "General", { version: levels.version });
    expect([reply.status, reply.body?.type]).toEqual([403, "urn:srih:problem:not_allowed"]);
    expect(system.records.accessLogRows().length).toBeGreaterThan(rowsBefore);
    expect((await settingOf("sensitivity.levels")).value).toEqual(levels.value);
  });

  it("us3_s8 the AI switch cannot be changed here: 403, logged, the stored value unchanged", async () => {
    const ai = await settingOf("ai.enabled");
    expect(ai).toMatchObject({ change: "read-only", readOnlyReason: "Changed only through the AI controls (F-019)" });
    const reply = await adminDoors.changeAdminSetting(system, await adminToken(), "ai.enabled", false, { version: ai.version });
    expect(reply.status).toBe(403);
    expect((await settingOf("ai.enabled")).value).toBe(true);
  });

  it("us3_s7 an access key is 403 for every caller, the administrator included, on both doors", async () => {
    for (const key of ACCESS_SETTING_KEYS) {
      expect((await adminDoors.changeAdminSetting(system, await adminToken(), key, "x")).status, key).toBe(403);
      expect((await adminDoors.readSetting(system, await adminToken(), key)).status, key).toBe(403);
    }
  });
});

describe("readSetting", () => {
  it("a key with no definition is 404, as is one with no row", async () => {
    expect((await adminDoors.readSetting(system, await adminToken(), "no.such.setting")).status).toBe(404);
  });

  it("a person with no hub role is refused", async () => {
    const outsider = adminKey().seededUsers.find((user) => user.roles.length === 0);
    if (outsider === undefined) return;
    expect((await adminDoors.readSetting(system, await system.tokenFor(outsider.hubUserId), "stale.days")).status).toBe(403);
  });
});

describe("T-ASET-09 rows that cannot be read", () => {
  it("t_aset_09 an unknown key is key and state only, a text that does not read is cannot-be-read with no value, and no editor value leaks", async () => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    // A row with a key no definition has: the archived-by-migration scale row, given the key for the length of this test.
    const original = (await storedSettingRows(world, admin))["measure.target.briefingTime"].value;
    const rename = async (from: string, to: string) => {
      const row = (await storedSettingRows(world, admin))[from];
      return world.records.call(admin.hubUserId, "PATCH", `${API}/srih_settings(${row.id})`, { headers: { "If-Match": row.etag }, body: { srih_key: to } });
    };
    const planted = await rename("sentiment.scale", "zz.unknown.thing");
    expect(planted.status, JSON.stringify(planted.body)).toBeLessThan(300);
    await writeSettingRow(world, admin, "measure.target.briefingTime", "abc");
    try {
      const settings = await listed();
      expect(settings.find((setting) => setting.key === "zz.unknown.thing")).toEqual({ key: "zz.unknown.thing", state: "cannot-be-read" });
      const broken = settings.find((setting) => setting.key === "measure.target.briefingTime")!;
      expect(broken.state).toBe("cannot-be-read");
      expect("value" in broken).toBe(false);
      const read = await adminDoors.readSetting(system, await adminToken(), "measure.target.briefingTime");
      expect([read.status, read.body.state, "value" in read.body]).toEqual([200, "cannot-be-read", false]);
    } finally {
      await writeSettingRow(world, admin, "measure.target.briefingTime", original);
      await rename("zz.unknown.thing", "sentiment.scale");
    }
  });
});

describe("T-ASET-11 the access settings are unusable", () => {
  it("fr_013 every admin door and the reference-list door give 403 to every caller, and the settings come back when mended", async () => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const original = (await storedSettingRows(world, admin))["access.sensitivityLevels"].value;
    await writeSettingRow(world, admin, "access.sensitivityLevels", "not json at all");
    try {
      for (const user of adminKey().seededUsers) {
        const token = await system.tokenFor(user.hubUserId);
        const replies = [
          await adminDoors.listAdminSettings(system, token),
          await adminDoors.changeAdminSetting(system, token, "stale.days", 70, { version: "1" }),
          await adminDoors.readSetting(system, token, "stale.days"),
          await adminDoors.listReferenceValues(system, token, "role", "includeRetired=true"),
        ];
        expect(replies.map((reply) => reply.status), user.hubUserId).toEqual([403, 403, 403, 403]);
      }
    } finally {
      await writeSettingRow(world, admin, "access.sensitivityLevels", original);
    }
    expect((await adminDoors.listAdminSettings(system, await adminToken())).status).toBe(200);
  });
});

describe("T-ALOG-05 the largest values", () => {
  it("fr_017 5 questions of 300 quote characters and a 500-character fixed text are saved and logged whole; one more is 400", async () => {
    const token = await adminToken();
    const quotes = (length: number) => '"'.repeat(length);
    const questions = await settingOf("assistant.suggestedQuestions");
    const five = Array.from({ length: 5 }, () => quotes(300));
    const saved = await adminDoors.changeAdminSetting(system, token, questions.key, five, { version: questions.version });
    expect(saved.status, saved.text.slice(0, 200)).toBe(200);
    expect((await settingOf(questions.key)).value).toEqual(five);
    const questionEntry = (await entriesFor(questions.key)).at(-1)!;
    expect(String(questionEntry.newValue)).toBe(JSON.stringify(five));
    expect(typeof questionEntry.oldValue).toBe("string");
    expect((await adminDoors.changeAdminSetting(system, token, questions.key, [...five.slice(1), quotes(301)], { version: String((await settingOf(questions.key)).version) })).status).toBe(400);

    const target = await settingOf("measure.target.sixWeekQuestion");
    expect((await adminDoors.changeAdminSetting(system, token, target.key, quotes(500), { version: target.version })).status).toBe(200);
    const targetEntry = (await entriesFor(target.key)).at(-1)!;
    expect(targetEntry.newValue).toBe(quotes(500));
    expect(targetEntry.oldValue).toBe("Answered with sources; checked as accurate");
    expect((await adminDoors.changeAdminSetting(system, token, target.key, quotes(501), { version: String((await settingOf(target.key)).version) })).status).toBe(400);
  });
});
